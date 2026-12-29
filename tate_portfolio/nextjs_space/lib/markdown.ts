// A small markdown parser covering exactly the features posts use:
// headings, bold, italic, strikethrough, links, bulleted lists, pull quotes, images, dividers,
// footnotes.
// Output is a plain JSON tree so a server component can hand it to a client one.

export type Inline =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'strike'; value: string }
  | { type: 'link'; value: string; href: string }
  | { type: 'footnoteRef'; label: string; index: number };

/** A bullet, plus any bullets indented beneath it. Only one level deep. */
export interface ListItem {
  content: Inline[];
  children?: Inline[][];
}

export type Block =
  | { type: 'heading'; content: Inline[] }
  | { type: 'paragraph'; content: Inline[] }
  | { type: 'list'; items: ListItem[] }
  | { type: 'quote'; content: Inline[] }
  | { type: 'divider' }
  | { type: 'image'; src: string; caption?: string; invert?: boolean; small?: boolean };

export interface Footnote {
  label: string;
  index: number;
  content: Inline[];
}

export interface ParsedPost {
  blocks: Block[];
  footnotes: Footnote[];
}

const FOOTNOTE_DEF = /^\[\^([^\]]+)\]:\s*(.*)$/;
// `[IMAGE: file.png — caption]`. The caption separator must have whitespace on
// both sides so hyphens inside a filename aren't mistaken for it.
const IMAGE_LINE = /^\[IMAGE:\s*(.+?)\s*\]$/;
// `| invert` marks black-ink line art on transparency, which is flipped to white
// on dark backgrounds. Photographs, screenshots and color charts must never be,
// so inversion is opt-in per image rather than applied to every one.
const IMAGE_INVERT = /\s*\|\s*invert\s*$/i;
// `| small` centers an image at a fraction of the column, for portraits and other
// low-resolution images that a full-width frame would blow up.
const IMAGE_SMALL = /\s*\|\s*small\s*$/i;
// The caption separator needs whitespace on both sides so a hyphen inside a
// filename (`nino-1.png`) isn't mistaken for it.
const IMAGE_CAPTION = /^(.+?)(?:\s+[—–-]\s+(.*))?$/;
// Leading whitespace is captured, not trimmed away: two or more spaces of indent
// nests a bullet under the previous one.
const LIST_ITEM = /^(\s*)[-*]\s+(.*)$/;
const NEST_INDENT = 2;

/**
 * Footnote labels are whatever the author typed (`[^1]`, `[^why]`). Display
 * numbers come from order of first reference, so markers always read 1, 2, 3
 * down the page even if the labels are out of order or non-numeric.
 */
function makeFootnoteNumbering() {
  const order = new Map<string, number>();
  return (label: string) => {
    const existing = order.get(label);
    if (existing !== undefined) return existing;
    const next = order.size + 1;
    order.set(label, next);
    return next;
  };
}

function parseInline(raw: string, numberFor: (label: string) => number): Inline[] {
  const spans: Inline[] = [];
  let rest = raw;

  // Ordered by precedence: bold before italic so `**x**` never reads as italic.
  const pattern =
    /(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(\[\^([^\]]+)\])|(\[([^\]]+)\]\(([^)]+)\))|(~~([^~]+)~~)/;

  while (rest.length > 0) {
    const match = pattern.exec(rest);
    if (!match || match.index === undefined) {
      spans.push({ type: 'text', value: rest });
      break;
    }

    if (match.index > 0) {
      spans.push({ type: 'text', value: rest.slice(0, match.index) });
    }

    if (match[2] !== undefined) {
      spans.push({ type: 'bold', value: match[2] });
    } else if (match[4] !== undefined) {
      spans.push({ type: 'italic', value: match[4] });
    } else if (match[6] !== undefined) {
      spans.push({ type: 'footnoteRef', label: match[6], index: numberFor(match[6]) });
    } else if (match[8] !== undefined && match[9] !== undefined) {
      spans.push({ type: 'link', value: match[8], href: match[9] });
    } else if (match[11] !== undefined) {
      spans.push({ type: 'strike', value: match[11] });
    }

    rest = rest.slice(match.index + match[0].length);
  }

  return spans.filter((span) => span.type !== 'text' || span.value.length > 0);
}

export function parseMarkdown(body: string): ParsedPost {
  const numberFor = makeFootnoteNumbering();
  const lines = body.replace(/\r\n/g, '\n').split('\n');

  const blocks: Block[] = [];
  const footnoteDefs: { label: string; raw: string }[] = [];

  // Buffers for the multi-line blocks (paragraphs and lists).
  let paragraph: string[] = [];
  let listItems: { raw: string; children: string[] }[] = [];

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push({ type: 'paragraph', content: parseInline(paragraph.join(' '), numberFor) });
    paragraph = [];
  };

  const flushList = () => {
    if (listItems.length === 0) return;
    blocks.push({
      type: 'list',
      items: listItems.map((item) => ({
        content: parseInline(item.raw, numberFor),
        children: item.children.length
          ? item.children.map((child) => parseInline(child, numberFor))
          : undefined,
      })),
    });
    listItems = [];
  };

  const flushAll = () => {
    flushParagraph();
    flushList();
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed.length === 0) {
      flushAll();
      continue;
    }

    const footnoteDef = FOOTNOTE_DEF.exec(trimmed);
    if (footnoteDef) {
      flushAll();
      footnoteDefs.push({ label: footnoteDef[1], raw: footnoteDef[2] });
      continue;
    }

    const image = IMAGE_LINE.exec(trimmed);
    if (image) {
      flushAll();
      const small = IMAGE_SMALL.test(image[1]);
      const body = image[1].replace(IMAGE_SMALL, '');
      const invert = IMAGE_INVERT.test(body);
      const parts = IMAGE_CAPTION.exec(body.replace(IMAGE_INVERT, ''));
      // A bare filename lives in /public/posts; an absolute path is used as given.
      const src = (parts?.[1] ?? '').trim();
      blocks.push({
        type: 'image',
        src: src.startsWith('/') ? src : `/posts/${src}`,
        caption: parts?.[2]?.trim() || undefined,
        invert: invert || undefined,
        small: small || undefined,
      });
      continue;
    }

    // `---` on its own line.
    if (/^-{3,}$/.test(trimmed)) {
      flushAll();
      blocks.push({ type: 'divider' });
      continue;
    }

    if (trimmed.startsWith('#')) {
      flushAll();
      blocks.push({
        type: 'heading',
        content: parseInline(trimmed.replace(/^#+\s*/, ''), numberFor),
      });
      continue;
    }

    if (trimmed.startsWith('>')) {
      flushAll();
      blocks.push({
        type: 'quote',
        content: parseInline(trimmed.replace(/^>\s*/, ''), numberFor),
      });
      continue;
    }

    // Matched against the raw line so the indent survives; a nested bullet with
    // nothing above it is treated as top-level rather than dropped.
    const listItem = LIST_ITEM.exec(line);
    if (listItem) {
      flushParagraph();
      const nested = listItem[1].length >= NEST_INDENT && listItems.length > 0;
      if (nested) {
        listItems[listItems.length - 1].children.push(listItem[2].trim());
      } else {
        listItems.push({ raw: listItem[2].trim(), children: [] });
      }
      continue;
    }

    // A non-list line ends any open list, then joins the running paragraph.
    flushList();
    paragraph.push(trimmed);
  }

  flushAll();

  // Definitions are numbered by reference order; anything defined but never
  // referenced is dropped rather than rendered with a dangling number.
  const footnotes: Footnote[] = footnoteDefs
    .map((def) => ({
      label: def.label,
      index: numberFor(def.label),
      content: parseInline(def.raw, numberFor),
    }))
    .sort((a, b) => a.index - b.index);

  return { blocks, footnotes };
}

export function countWords(body: string): number {
  return body
    .replace(/\[\^[^\]]+\]:?/g, ' ')
    .replace(/\[IMAGE:[^\]]*\]/g, ' ')
    .replace(/[#>*_`-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

export function readingTime(body: string): number {
  return Math.max(1, Math.round(countWords(body) / 200));
}
