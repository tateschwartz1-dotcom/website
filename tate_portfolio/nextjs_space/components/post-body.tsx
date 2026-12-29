'use client';

import { Fragment } from 'react';
import { Block, Footnote, Inline } from '@/lib/markdown';
import type { Enlarged } from '@/components/image-lightbox';

// A `/`-relative href is same-tab navigation, with one exception: a link
// straight to a file (the games packet PDF, say) opens in a new tab so the
// post the reader was in stays put behind it.
const FILE_HREF = /\.[a-z0-9]{2,4}(?:[?#]|$)/i;

function opensInNewTab(href: string) {
  return !href.startsWith('/') || FILE_HREF.test(href);
}

function renderInline(spans: Inline[], keyPrefix: string) {
  return spans.map((span, i) => {
    const key = `${keyPrefix}-${i}`;
    switch (span.type) {
      case 'bold':
        return <strong key={key} className="font-semibold">{span.value}</strong>;
      case 'italic':
        return <em key={key}>{span.value}</em>;
      case 'strike':
        return <s key={key}>{span.value}</s>;
      case 'link':
        return (
          <a
            key={key}
            href={span.href}
            target={opensInNewTab(span.href) ? '_blank' : '_self'}
            rel={opensInNewTab(span.href) ? 'noopener noreferrer' : undefined}
            className="underline underline-offset-[3px] decoration-[0.06em] hover:opacity-70 transition-opacity"
          >
            {span.value}
          </a>
        );
      case 'footnoteRef':
        return (
          <sup key={key} id={`fnref-${span.index}`} className="ml-[0.1em]">
            <a
              href={`#fn-${span.index}`}
              className="text-[0.72em] no-underline hover:opacity-70 transition-opacity"
              aria-label={`Footnote ${span.index}`}
            >
              {span.index}
            </a>
          </sup>
        );
      default:
        return <Fragment key={key}>{span.value}</Fragment>;
    }
  });
}

interface PostBodyProps {
  blocks: Block[];
  footnotes: Footnote[];
  title: string;
  /** Pre-mixed rule color — Tailwind can't apply an opacity modifier to currentColor. */
  ruleColor: string;
  invertImages?: boolean;
  /** Opens an image in the reader's lightbox. */
  onEnlarge: (image: Enlarged) => void;
}

export function PostBody({
  blocks,
  footnotes,
  title,
  ruleColor,
  invertImages,
  onEnlarge,
}: PostBodyProps) {
  return (
    <>
      {blocks.map((block, i) => {
        const key = `block-${i}`;

        switch (block.type) {
          case 'heading':
            return (
              <h2 key={key} className="text-[1.32em] font-semibold mt-[1.9em] mb-[0.55em] leading-tight">
                {renderInline(block.content, key)}
              </h2>
            );

          case 'quote':
            return (
              <blockquote
                key={key}
                className="my-[1.7em] pl-[1.1em] border-l-2 text-[1.15em] italic leading-snug"
                style={{ borderColor: ruleColor }}
              >
                {renderInline(block.content, key)}
              </blockquote>
            );

          case 'divider':
            return <hr key={key} className="my-[1.8em] border-0 border-t" style={{ borderColor: ruleColor }} />;

          case 'list':
            return (
              <ul key={key} className="my-[1.2em] space-y-[0.6em]">
                {block.items.map((item, j) => (
                  <li key={`${key}-${j}`}>
                    <div className="flex">
                      <span className="mr-[0.7em] flex-shrink-0" aria-hidden="true">•</span>
                      <span>{renderInline(item.content, `${key}-${j}`)}</span>
                    </div>
                    {item.children && (
                      <ul className="mt-[0.6em] ml-[1.4em] space-y-[0.6em]">
                        {item.children.map((child, k) => (
                          <li key={`${key}-${j}-${k}`} className="flex">
                            <span className="mr-[0.7em] flex-shrink-0" aria-hidden="true">◦</span>
                            <span>{renderInline(child, `${key}-${j}-${k}`)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            );

          case 'image': {
            const alt = block.caption ?? `Image from ${title}`;
            const isLineArt = block.invert ?? false;
            return (
              <figure key={key} className="my-[2em]">
                {/* Inline images keep their own proportions — charts, maps and
                    screenshots come in every shape, and a fixed frame would
                    letterbox the wide ones down to nothing. Only images marked
                    `| invert` are line art that should flip on dark
                    backgrounds; a photograph inverted is a negative. */}
                <button
                  type="button"
                  onClick={() =>
                    onEnlarge({ src: block.src, alt, invert: !!(isLineArt && invertImages) })
                  }
                  className={`block cursor-zoom-in ${block.small ? 'w-[11em] max-w-full mx-auto' : 'w-full'}`}
                  aria-label={`Enlarge image: ${alt}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={block.src}
                    alt={alt}
                    className="w-full h-auto"
                    style={isLineArt && invertImages ? { filter: 'invert(1)' } : undefined}
                  />
                </button>
                {block.caption && (
                  <figcaption className="mt-[0.7em] text-center text-[0.8em] italic opacity-70">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );
          }

          default:
            return (
              <p key={key} className="my-[1.1em]">
                {renderInline(block.content, key)}
              </p>
            );
        }
      })}

      {footnotes.length > 0 && (
        <section className="mt-[3em] pt-[1.5em] border-t" style={{ borderColor: ruleColor }}>
          <ol className="space-y-[0.9em] text-[0.85em] leading-relaxed">
            {footnotes.map((footnote) => (
              <li key={footnote.index} id={`fn-${footnote.index}`} className="flex">
                <a
                  href={`#fnref-${footnote.index}`}
                  className="mr-[0.7em] flex-shrink-0 no-underline hover:opacity-70 transition-opacity"
                  aria-label={`Back to footnote ${footnote.index} reference`}
                >
                  {footnote.index}.
                </a>
                <span>{renderInline(footnote.content, `fn-${footnote.index}`)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
