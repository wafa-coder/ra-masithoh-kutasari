import sanitizeHtml from 'sanitize-html';
import { isSafeUrl } from '../src/lib/validators';

export function sanitizeRichText(dirtyHtml: string): string {
  return sanitizeHtml(dirtyHtml, {
    allowedTags: [
      'p',
      'br',
      'strong',
      'b',
      'em',
      'i',
      'u',
      'ul',
      'ol',
      'li',
      'a',
      'img',
      'h2',
      'h3',
      'blockquote',
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt'],
    },
    allowedSchemes: ['http', 'https'],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href && isSafeUrl(attribs.href) ? attribs.href : '#';
        return {
          tagName,
          attribs: {
            href,
            target: href.startsWith('http') ? '_blank' : '_self',
            rel: 'noopener noreferrer',
          },
        };
      },
      img: (tagName, attribs) => {
        const src = attribs.src && isSafeUrl(attribs.src) ? attribs.src : '';
        if (!src) {
          return { tagName: 'span', attribs: { 'aria-hidden': 'true' } as Record<string, string> };
        }
        return {
          tagName,
          attribs: {
            src,
            alt: (attribs.alt || 'Foto kegiatan sekolah').slice(0, 200),
          },
        };
      },
    },
  });
}
