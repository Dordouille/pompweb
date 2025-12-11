# PompWeb - Documentation to Markdown Crawler

A powerful web crawler that automatically converts documentation websites into clean Markdown files, perfect for feeding into RAG (Retrieval-Augmented Generation) systems.

## Features

- **Intelligent Crawling**: Uses Playwright to handle both static and dynamic documentation sites
- **Clean Conversion**: Converts HTML to well-formatted Markdown with metadata
- **Smart Extraction**: Automatically identifies and extracts main content, removing navigation and headers
- **Customizable**: Configure max pages, include/exclude paths, and output directory
- **RAG-Ready**: Outputs include metadata (title, URL, timestamp) for easy indexing

## Installation

```bash
npm install
npm run build
```

## Quick Start

### Basic Usage

Crawl a documentation website and convert it to Markdown:

```bash
npm start https://www.betaflight.com/docs/wiki
```

This will:
1. Crawl the entire documentation site
2. Convert each page to Markdown
3. Save files to `./output/betaflight/` (domain-based subdirectory)

### With Custom Options

```bash
npm start https://example.com/docs \
  --output ./my-docs \
  --max-pages 50 \
  --include /docs /wiki \
  --exclude /blog /api
```

## Command Line Options

| Option | Description | Default |
|--------|-------------|---------|
| `<url>` | URL of the documentation website to crawl | Required |
| `-o, --output <dir>` | Output directory for markdown files | `./output` |
| `-m, --max-pages <number>` | Maximum number of pages to crawl | `100` |
| `-i, --include <paths...>` | Include only URLs matching these paths | All paths |
| `-e, --exclude <paths...>` | Exclude URLs matching these paths | None |

## Examples

### Crawl Betaflight Documentation

```bash
npm start https://www.betaflight.com/docs/wiki
```

### Crawl with Limits

```bash
npm start https://docs.example.com \
  --max-pages 20 \
  --output ./example-docs
```

### Include Only Specific Sections

```bash
npm start https://docs.example.com \
  --include /getting-started /tutorials \
  --max-pages 50
```

### Exclude Certain Sections

```bash
npm start https://docs.example.com \
  --exclude /blog /changelog \
  --output ./docs-only
```

## Output Format

### Directory Structure

Files are automatically organized by domain name. The domain name is extracted from the URL with `www.` and the TLD (`.com`, `.org`, etc.) removed.

Examples:
- `https://www.betaflight.com/docs/wiki` → `./output/betaflight/`
- `https://docs.python.org/guide` → `./output/docs.python/`
- `https://en.wikipedia.org/wiki/Main` → `./output/en.wikipedia/`

You can override the base output directory with the `--output` option, and the domain subdirectory will be created inside it.

### Markdown Files

Each crawled page is saved as a Markdown file with metadata:

```markdown
---
title: Page Title
url: https://example.com/docs/page
scraped_at: 2025-12-11T12:00:00.000Z
---

# Page Content

The actual content converted to clean Markdown...
```

## Use Cases

### RAG Applications

Perfect for creating a knowledge base for:
- Chatbots trained on your documentation
- Semantic search systems
- AI-powered documentation assistants
- Vector database ingestion (with LangChain, LlamaIndex, etc.)

### Documentation Backup

- Create offline copies of documentation
- Archive documentation versions
- Migrate documentation between platforms

### Content Analysis

- Analyze documentation structure
- Extract information at scale
- Process documentation programmatically

## How It Works

1. **Crawling**: Uses Crawlee with Playwright to navigate and render pages (handles JavaScript)
2. **Content Extraction**: Identifies main content areas (article, main, .markdown selectors)
3. **Conversion**: Converts HTML to Markdown using Turndown with custom rules
4. **Post-Processing**: Cleans up formatting, removes navigation elements
5. **Output**: Saves with metadata headers for easy indexing

## Supported Sites

Works best with:
- Docusaurus sites
- GitBook
- ReadTheDocs
- Confluence
- Static documentation sites
- Most modern documentation platforms

## Development

### Project Structure

```
pompweb/
├── src/
│   ├── cli.ts          # Command-line interface
│   ├── crawler.ts      # Main crawler logic
│   ├── converter.ts    # HTML to Markdown conversion
│   └── index.ts        # Library exports
├── output/             # Default output directory
├── package.json
├── tsconfig.json
└── README.md
```

### Build from Source

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run in development mode
npm run dev <url>
```

### Using as a Library

```typescript
import { DocumentationCrawler } from 'pompweb';

const crawler = new DocumentationCrawler({
  startUrl: 'https://docs.example.com',
  outputDir: './my-output',  // Will create './my-output/docs.example/'
  maxPages: 50,
  includePaths: ['/docs'],
});

await crawler.crawl();
// Files will be saved to './my-output/docs.example/*.md'
```

## Requirements

- Node.js 18 or higher
- npm or yarn

## Troubleshooting

### "Navigation timeout" errors

Some sites are slow to load. The crawler has a 30-second timeout, but you can modify this in `src/crawler.ts` if needed.

### "No content extracted" warnings

The crawler tries multiple selectors to find main content. If warnings appear, the full page HTML is used instead.

### Rate limiting

The crawler uses 2 concurrent requests by default to be respectful. Increase `maxConcurrency` in `src/crawler.ts` if needed.

## License

MIT

## Contributing

Issues and pull requests welcome!

## Author

Created for converting documentation websites to Markdown for RAG applications.
