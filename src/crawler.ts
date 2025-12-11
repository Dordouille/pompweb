import { PlaywrightCrawler, ProxyConfiguration } from 'crawlee';
import { HtmlToMarkdownConverter } from './converter';
import * as fs from 'fs';
import * as path from 'path';

export interface CrawlerOptions {
  startUrl: string;
  outputDir?: string;
  maxPages?: number;
  urlPattern?: string;
  includePaths?: string[];
  excludePaths?: string[];
}

export class DocumentationCrawler {
  private converter: HtmlToMarkdownConverter;
  private options: CrawlerOptions;
  private visitedUrls: Set<string> = new Set();
  private pageCount: number = 0;

  constructor(options: CrawlerOptions) {
    this.options = {
      outputDir: './output',
      maxPages: 100,
      ...options,
    };

    // Create subdirectory based on domain name
    const domainName = this.extractDomainName(options.startUrl);
    this.options.outputDir = path.join(this.options.outputDir!, domainName);

    this.converter = new HtmlToMarkdownConverter();
  }

  async crawl(): Promise<void> {
    console.log(`🚀 Starting crawl of: ${this.options.startUrl}`);
    console.log(`📁 Output directory: ${this.options.outputDir}`);
    console.log(`📄 Max pages: ${this.options.maxPages}\n`);

    // Ensure output directory exists
    if (!fs.existsSync(this.options.outputDir!)) {
      fs.mkdirSync(this.options.outputDir!, { recursive: true });
    }

    const startUrlObj = new URL(this.options.startUrl);
    const baseDomain = startUrlObj.hostname;

    const crawler = new PlaywrightCrawler({
      maxRequestsPerCrawl: this.options.maxPages,
      requestHandler: async ({ request, page, enqueueLinks, log }) => {
        const url = request.loadedUrl || request.url;

        // Skip if already visited
        if (this.visitedUrls.has(url)) {
          return;
        }

        this.visitedUrls.add(url);
        this.pageCount++;

        log.info(`📄 [${this.pageCount}/${this.options.maxPages}] Crawling: ${url}`);

        try {
          // Wait for the page to be fully loaded
          await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {
            log.warning('Network idle timeout - continuing anyway');
          });

          // Get the page title
          const title = await page.title();

          // Get the main content HTML
          const html = await page.content();

          // Extract main content if possible (for Docusaurus sites)
          let mainContent = html;
          try {
            const articleContent = await page.$eval('article, main, .markdown, .doc-content, [role="main"]',
              (el) => el.innerHTML
            ).catch(() => null);

            if (articleContent) {
              mainContent = articleContent;
            }
          } catch (error) {
            // Use full page if main content extraction fails
            log.warning('Could not extract main content, using full page');
          }

          // Convert to Markdown
          const markdown = this.converter.convert(mainContent, url);

          // Create a filename from the URL path
          const filename = this.createFilename(url, title);
          const filepath = path.join(this.options.outputDir!, filename);

          // Add metadata header
          const fullContent = this.addMetadata(markdown, url, title);

          // Save to file
          fs.writeFileSync(filepath, fullContent, 'utf-8');
          log.info(`✅ Saved: ${filename}`);

          // Enqueue links from the same domain
          await enqueueLinks({
            globs: this.buildGlobs(baseDomain),
            exclude: this.buildExcludes(),
            strategy: 'same-hostname',
            transformRequestFunction: (req) => {
              // Skip already visited URLs
              if (this.visitedUrls.has(req.url)) {
                return false;
              }
              return req;
            },
          });

        } catch (error) {
          log.error(`Error processing ${url}: ${error}`);
        }
      },

      failedRequestHandler: async ({ request, log }) => {
        log.error(`❌ Failed to crawl: ${request.url}`);
      },

      maxConcurrency: 2,
      navigationTimeoutSecs: 30,
      requestHandlerTimeoutSecs: 60,
    });

    await crawler.run([this.options.startUrl]);

    console.log(`\n✨ Crawling complete!`);
    console.log(`📊 Total pages crawled: ${this.pageCount}`);
    console.log(`📁 Output saved to: ${this.options.outputDir}\n`);
  }

  private buildGlobs(baseDomain: string): string[] {
    const globs = [`https://${baseDomain}/**`];

    if (this.options.includePaths && this.options.includePaths.length > 0) {
      return this.options.includePaths.map(
        (p) => `https://${baseDomain}${p}/**`
      );
    }

    return globs;
  }

  private buildExcludes(): string[] {
    const defaultExcludes = [
      '**/*.pdf',
      '**/*.jpg',
      '**/*.jpeg',
      '**/*.png',
      '**/*.gif',
      '**/*.zip',
      '**/*.tar.gz',
    ];

    if (this.options.excludePaths && this.options.excludePaths.length > 0) {
      const urlObj = new URL(this.options.startUrl);
      const baseDomain = urlObj.hostname;
      return [
        ...defaultExcludes,
        ...this.options.excludePaths.map(
          (p) => `https://${baseDomain}${p}/**`
        ),
      ];
    }

    return defaultExcludes;
  }

  private createFilename(url: string, title: string): string {
    const urlObj = new URL(url);
    let pathname = urlObj.pathname;

    // Remove trailing slash
    if (pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }

    // Use path as filename, or index for root
    let filename = pathname.replace(/\//g, '_') || 'index';

    // Remove leading underscore
    if (filename.startsWith('_')) {
      filename = filename.slice(1);
    }

    // If empty, use sanitized title or index
    if (!filename) {
      filename = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'index';
    }

    // Ensure .md extension
    if (!filename.endsWith('.md')) {
      filename += '.md';
    }

    return filename;
  }

  private addMetadata(markdown: string, url: string, title: string): string {
    const metadata = `---
title: ${title}
url: ${url}
scraped_at: ${new Date().toISOString()}
---

`;
    return metadata + markdown;
  }

  private extractDomainName(url: string): string {
    const urlObj = new URL(url);
    let hostname = urlObj.hostname;

    // Remove 'www.' prefix if present
    if (hostname.startsWith('www.')) {
      hostname = hostname.substring(4);
    }

    // Remove domain extension (.com, .org, .net, etc.)
    const parts = hostname.split('.');
    if (parts.length > 1) {
      // Remove the last part (TLD)
      parts.pop();
      hostname = parts.join('.');
    }

    return hostname;
  }
}
