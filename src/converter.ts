import TurndownService from 'turndown';

export class HtmlToMarkdownConverter {
  private turndownService: TurndownService;

  constructor() {
    this.turndownService = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced',
      bulletListMarker: '-',
      emDelimiter: '_',
    });

    // Custom rules for better conversion
    this.setupCustomRules();
  }

  private setupCustomRules(): void {
    // Remove navigation elements
    this.turndownService.remove(['nav', 'footer', 'header', 'script', 'style', 'noscript']);

    // Preserve code blocks
    this.turndownService.addRule('codeBlock', {
      filter: ['pre'],
      replacement: (content, node) => {
        const codeNode = node.querySelector('code');
        const language = codeNode?.className?.match(/language-(\w+)/)?.[1] || '';
        return `\n\`\`\`${language}\n${content}\n\`\`\`\n\n`;
      },
    });

    // Handle images with better alt text
    this.turndownService.addRule('images', {
      filter: 'img',
      replacement: (content, node) => {
        const alt = (node as HTMLImageElement).alt || 'image';
        const src = (node as HTMLImageElement).src || '';
        const title = (node as HTMLImageElement).title || '';

        if (title) {
          return `![${alt}](${src} "${title}")`;
        }
        return `![${alt}](${src})`;
      },
    });
  }

  convert(html: string, baseUrl?: string): string {
    // Clean up the HTML before conversion
    let cleanHtml = html;

    // Remove common documentation site elements
    const selectorsToRemove = [
      '.navbar',
      '.sidebar',
      '.toc',
      '.breadcrumb',
      '.footer',
      '.header',
      '.navigation',
      '.search',
      '.advertisement',
    ];

    // Create a temporary DOM to clean
    const cleanedHtml = this.removeElementsBySelectors(cleanHtml, selectorsToRemove);

    // Convert to Markdown
    let markdown = this.turndownService.turndown(cleanedHtml);

    // Post-processing cleanup
    markdown = this.postProcess(markdown);

    return markdown;
  }

  private removeElementsBySelectors(html: string, selectors: string[]): string {
    // Simple regex-based removal for common patterns
    let result = html;

    selectors.forEach(selector => {
      const className = selector.replace('.', '');
      const regex = new RegExp(`<[^>]*class="[^"]*${className}[^"]*"[^>]*>.*?</[^>]+>`, 'gis');
      result = result.replace(regex, '');
    });

    return result;
  }

  private postProcess(markdown: string): string {
    // Remove excessive newlines
    markdown = markdown.replace(/\n{4,}/g, '\n\n\n');

    // Fix list spacing
    markdown = markdown.replace(/(\n- .+)\n{3,}(\n- .+)/g, '$1\n$2');

    // Trim whitespace
    markdown = markdown.trim();

    return markdown;
  }
}
