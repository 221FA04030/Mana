import { describe, expect, it } from 'vitest';

/** Every page uses the tokens in styles/index.css and the shared components. See DESIGN.md. features/credits is no longer routed. */
const files = Object.entries(
  import.meta.glob('../**/*.{js,jsx}', { query: '?raw', import: 'default', eager: true }),
).filter(([path]) => !/\.test\.|\/test\/|\/features\/credits\//.test(path));
const pages = files.filter(([path]) => path.startsWith('../features/') || path.startsWith('./'));

const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white';
/** Size keywords Tailwind ships with; ours are named by role. */
const STOCK =
  'text-(?:xs|sm|base|lg|[2-9]?xl)|rounded(?:-(?:xs|sm|md|lg|[2-4]?xl))?|shadow(?:-(?:2?xs|sm|md|lg|2?xl))?';

/** [rule, what breaks it, where it applies] */
const RULES = [
  ['no one-off sizes', /(?<=[\s"'`:])[a-z][a-z-]*-\[(?!env\(|min\(|''\])[^\]]+\]/g, files],
  ['no raw colours', /(?<=[\s"'`])(?:#[0-9a-f]{6}|(?:rgb|hsl|oklch)a?\()/gi, files],
  [
    'no stock palette',
    new RegExp(`(?<=[\\s"'\`:])(?:bg|text|border|from|via|to)-(?:${PALETTE})(?:-\\d+)?(?=[\\s"'\`/])`, 'g'),
    files,
  ],
  [
    'no stock type, radius or shadow',
    new RegExp(`(?<=className=[^>]*[\\s"'\`:])(?:${STOCK})(?=[\\s"'\`])`, 'g'),
    files,
  ],
  ['headings come from Heading.jsx', /<h[12]\b(?![^>]*sr-only)/g, pages],
  [
    'filled buttons come from Button.jsx',
    /<(?:button|a|Link)\b[^>]*\bbg-(?:brand-green|coral-red)\b/g,
    pages,
  ],
  ['choices and long text come from Field.jsx', /<(?:select|textarea)\b/g, pages],
];

describe('one design system', () => {
  it.each(RULES)('%s', (_rule, pattern, where) => {
    expect(where.length).toBeGreaterThan(20);
    const broken = where.flatMap(([path, code]) =>
      [...code.matchAll(pattern)].map(([found]) => `${path}: ${found.slice(0, 60)}`),
    );
    expect(broken).toEqual([]);
  });
});
