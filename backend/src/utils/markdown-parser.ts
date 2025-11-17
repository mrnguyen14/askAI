import MarkdownIt from 'markdown-it';

export interface ParsedSection {
  content: string;
  heading: string | null;
  lineStart: number;
  lineEnd: number;
}

export interface MarkdownMetadata {
  title?: string;
  headings: string[];
  totalLines: number;
}

/**
 * Parses markdown content and extracts sections with metadata
 * @param markdown - Raw markdown content
 * @returns Array of parsed sections with context
 */
export function parseMarkdown(markdown: string): ParsedSection[] {
  const lines = markdown.split('\n');
  const sections: ParsedSection[] = [];
  let currentHeading: string | null = null;
  let currentContent: string[] = [];
  let lineStart = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);

    if (headingMatch) {
      if (currentContent.length > 0) {
        sections.push({
          content: currentContent.join('\n').trim(),
          heading: currentHeading,
          lineStart,
          lineEnd: i - 1,
        });
      }

      currentHeading = headingMatch[2].trim();
      currentContent = [];
      lineStart = i + 1;
    } else if (line.trim()) {
      currentContent.push(line);
    }
  }

  if (currentContent.length > 0) {
    sections.push({
      content: currentContent.join('\n').trim(),
      heading: currentHeading,
      lineStart,
      lineEnd: lines.length - 1,
    });
  }

  return sections.filter((s) => s.content.length > 0);
}

/**
 * Extracts metadata from markdown content
 * @param markdown - Raw markdown content
 * @returns Metadata object
 */
export function extractMetadata(markdown: string): MarkdownMetadata {
  const lines = markdown.split('\n');
  const headings: string[] = [];
  let title: string | undefined;

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const heading = headingMatch[2].trim();
      headings.push(heading);

      if (!title && headingMatch[1] === '#') {
        title = heading;
      }
    }
  }

  return {
    title,
    headings,
    totalLines: lines.length,
  };
}

/**
 * Removes markdown formatting from text
 * @param markdown - Markdown text
 * @returns Plain text
 */
export function stripMarkdown(markdown: string): string {
  const md = new MarkdownIt();
  const tokens = md.parse(markdown, {});

  let text = '';
  for (const token of tokens) {
    if (token.type === 'inline' && token.content) {
      text += token.content + ' ';
    }
  }

  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~`#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
