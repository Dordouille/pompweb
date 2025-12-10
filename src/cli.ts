#!/usr/bin/env node

import { Command } from 'commander';
import { DocumentationCrawler } from './crawler';
import * as path from 'path';

const program = new Command();

program
  .name('pompweb')
  .description('Web documentation crawler that converts websites to Markdown for RAG applications')
  .version('1.0.0');

program
  .argument('<url>', 'URL of the documentation website to crawl')
  .option('-o, --output <directory>', 'Output directory for markdown files', './output')
  .option('-m, --max-pages <number>', 'Maximum number of pages to crawl', '100')
  .option('-i, --include <paths...>', 'Include only URLs matching these paths (e.g., /docs /wiki)')
  .option('-e, --exclude <paths...>', 'Exclude URLs matching these paths (e.g., /blog /api)')
  .action(async (url: string, options) => {
    console.log('\n🌐 PompWeb - Documentation to Markdown Crawler\n');

    // Validate URL
    try {
      new URL(url);
    } catch (error) {
      console.error('❌ Invalid URL provided. Please provide a valid URL (e.g., https://example.com/docs)');
      process.exit(1);
    }

    // Parse options
    const maxPages = parseInt(options.maxPages, 10);
    if (isNaN(maxPages) || maxPages < 1) {
      console.error('❌ Invalid max-pages value. Must be a positive number.');
      process.exit(1);
    }

    // Resolve output directory to absolute path
    const outputDir = path.resolve(options.output);

    // Create crawler instance
    const crawler = new DocumentationCrawler({
      startUrl: url,
      outputDir,
      maxPages,
      includePaths: options.include,
      excludePaths: options.exclude,
    });

    // Start crawling
    try {
      await crawler.crawl();
      console.log('✅ Success! Your documentation has been converted to Markdown.');
      console.log(`📂 Check the files in: ${outputDir}\n`);
    } catch (error) {
      console.error('\n❌ An error occurred during crawling:', error);
      process.exit(1);
    }
  });

// Parse command line arguments
program.parse();
