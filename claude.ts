// The same system in the file layout a Design System page on claude.ai reads:
// tokens.json is the one source of every value the page can edit, tokens.css is
// compiled from it, components/bundle.css holds the classes with no token value
// in it, and each card is a preview plus its guidelines. Fed by build.ts.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export interface Card {
  path: string
  group: string
  css?: string
  body: string
}

export interface ClaudeLayout {
  cards: Card[]
  /** tokens.css as dist/ ships it, and the component classes. */
  tokens: string
  kit: string
  readme: string
  /** The preview pages' own helpers: panes, rows, stacks. */
  docCss: string
}

const TITLE = 'Guren UI'
const NAMESPACE = 'GurenUI_95e05a'

/** The card's folder, which the page reads as the component's name. */
const NAMES: Record<string, string> = {
  'brand/mark.html': 'Mark',
  'components/badges.html': 'Badges',
  'components/buttons.html': 'Buttons',
  'components/callouts.html': 'Callouts',
  'components/card.html': 'Cards',
  'components/code.html': 'Code',
  'components/empty.html': 'EmptyState',
  'components/form.html': 'Form',
  'components/inputs.html': 'Inputs',
  'components/modal.html': 'Modal',
  'components/nav.html': 'Navigation',
  'components/notices.html': 'Notices',
  'components/press.html': 'PressableCard',
  'components/table.html': 'Table',
  'components/tabs.html': 'Tabs',
  'patterns/crud.html': 'CrudIndex',
  'patterns/dashboard.html': 'Dashboard',
  'patterns/login.html': 'Login',
}

/** First guess at the row's height; the page grows it to fit. */
const HEIGHTS: Record<string, number> = {
  Mark: 370, Badges: 230, Buttons: 260, Callouts: 320, Cards: 300, Code: 230, EmptyState: 290, Form: 420, Inputs: 430,
  Modal: 270, Navigation: 400, Notices: 480, PressableCard: 420, Table: 250, Tabs: 210, CrudIndex: 860, Dashboard: 1100, Login: 510,
}

const USAGE: Record<string, string> = {
  'g-page': 'The ground: a warm paper in light, the warm near-black of the guren.dev home page in dark.',
  'g-panel': 'Cards, the topbar, modals. White on the paper in light.',
  'g-raised': 'Table headers, hover washes, the current nav item.',
  'g-field': 'The inside of an input.',
  'g-ink': 'Terminal surface, dark in both themes.',
  'g-line': 'The hairline that separates. Decorative, never the edge of a control.',
  'g-line-strong': 'The edge of something you can press or type in. 2.0:1 on g-panel in light and 2.4:1 on g-page in dark, under the 3:1 a control border should reach, so a control also has its label or fill.',
  'g-heading': 'Headings, on g-page, g-panel and g-raised.',
  'g-text': 'Body text, on g-page, g-panel and g-raised.',
  'g-text-2': 'Secondary text and help lines, on g-page, g-panel, g-raised and the tints.',
  'g-muted': 'Placeholders, dates, IDs, on g-page, g-panel and g-raised.',
  'g-accent': 'crimson-600. Primary fills only, one per screen, with g-on-accent on it.',
  'g-accent-down': 'The primary fill, hovered or pressed.',
  'g-accent-text': 'Links and accent text, on g-page, g-panel, g-raised and g-accent-tint. crimson-800 in light, a lighter crimson in dark where crimson-600 fails.',
  'g-accent-tint': 'A wash behind accent text.',
  'g-on-accent': 'Text on g-accent and g-accent-down.',
  'g-focus': 'The focus ring, a 2px outline.',
  'g-ok': 'Success text, on g-page, g-panel, g-raised and g-ok-tint.',
  'g-ok-chip': 'A success dot or border.',
  'g-ok-tint': 'The ground of a success notice or badge.',
  'g-warn': 'Warning text, on g-page, g-panel, g-raised and g-warn-tint.',
  'g-warn-chip': 'A warning dot or border.',
  'g-warn-tint': 'The ground of a warning notice or badge.',
  'g-danger': 'Destructive and error text, on g-page, g-panel, g-raised and g-danger-tint.',
  'g-danger-chip': 'A danger dot or border. Never under white text.',
  'g-danger-line': 'The outline of a destructive button.',
  'g-danger-tint': 'The ground of an error notice, badge or invalid field.',
  'g-r-ctl': 'Buttons, inputs, notices.',
  'g-r-card': 'Cards, modals, code surfaces.',
  'g-shadow-card': 'Transparent: a resting surface has an edge and no shadow. Set it to lift every card.',
  'g-shadow-btn': 'The primary button.',
  'g-shadow-float': 'Modals and toasts, nothing else.',
}

type Values = Map<string, string>

function strip(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function declarations(block: string): Values {
  return new Map([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
}

function markdown(html: string): string {
  return html
    .replace(/<code>(.*?)<\/code>/g, '`$1`')
    .replace(/<span style="font-family:var\(--g-font-mono\);font-size:12px">(.*?)<\/span>/g, '`$1`')
    .replace(/<b>(.*?)<\/b>/g, '**$1**')
    .replace(/<br>/g, ' ')
    .replaceAll('&amp;', '&')
    .trim()
}

/** A card's words, apart from what it renders. */
function split(card: Card): { heading: string; words: string[]; content: string } {
  const heading = /<h1 class="h">(.*?)<\/h1>/.exec(card.body)?.[1]
  if (heading === undefined) throw new Error(`${card.path}: no heading`)
  const words = [...card.body.matchAll(/<p class="(?:sub|note)">([\s\S]*?)<\/p>/g)].map((m) => markdown(m[1]!))
  const content = card.body
    .replace(/^<div class="doc">/, '')
    .replace(/<\/div>\s*$/, '')
    .replace(/<p class="eyebrow">[\s\S]*?<\/p>/, '')
    .replace(/<h1 class="h">.*?<\/h1>/, '')
    .replace(/<p class="(?:sub|note)">[\s\S]*?<\/p>/g, '')
    .trim()
  for (const text of [heading, ...words]) if (/<[a-z/]/i.test(text.replace(/`[^`]*`/g, ''))) throw new Error(`${card.path}: markup left in "${text}"`)
  return { heading: markdown(heading), words, content }
}

/** The page switches themes with data-theme, so each pane names its own and an edited token reaches both. */
function themed(html: string): string {
  return html
    .replace(/class="((?:pane|lockup) ?dark|dark)"/g, 'class="$1" data-theme="dark"')
    .replace(/class="(pane|lockup) ?"/g, 'class="$1" data-theme="light"')
    .replace(/(<div class="pair2">\s*)<div class="screen">/, '$1<div class="screen" data-theme="light">')
}

const PREVIEW_CSS = `body{padding:4px}
.pair,.pair2,.hero,.budget{margin-top:0}
.pair{grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr))}
.pane{padding:clamp(14px,4vw,24px);min-width:0}
.pane,.lockup{background:var(--g-page);color:var(--g-text)}
.pane .g-card:has(> .g-table){overflow-x:auto}
.hero{flex-wrap:wrap;margin-bottom:24px}
.lockup .wd{color:var(--g-heading)}`

export function emitClaudeLayout({ cards, tokens, kit, readme, docCss }: ClaudeLayout, fontsDir: string, out: string): string[] {
  rmSync(out, { recursive: true, force: true })
  const written: string[] = []
  const emit = (path: string, body: string): void => {
    written.push(path)
    const abs = join(out, path)
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, body)
  }

  const css = strip(tokens)
  const light = declarations(/:root\s*\{([\s\S]*?)\n\}/.exec(css)![1]!)
  const dark = declarations(/:root\.dark, \.dark\s*\{([\s\S]*?)\n\}/.exec(css)![1]!)
  const faces = [...css.matchAll(/@font-face\s*\{([\s\S]*?)\}/g)].map((m) => {
    const get = (key: string): string | undefined => new RegExp(`${key}:\\s*([^;]+);`).exec(m[1]!)?.[1]?.trim()
    const range = get('unicode-range')?.split(',').join(', ').replace(/U\+0+(?=[0-9A-F])/g, 'U+')
    return {
      family: get('font-family')!.replace(/'/g, ''),
      file: /url\('([^']+)'\)/.exec(get('src')!)![1]!,
      weight: get('font-weight')!,
      style: 'normal',
      ...(range ? { unicodeRange: range } : {}),
    }
  })

  const named = (pattern: RegExp) => [...light.keys()].filter((name) => pattern.test(name))
  const usage = (name: string): string => {
    const text = USAGE[name]
    if (!text) throw new Error(`claude.ts: no usage note for --${name}`)
    return text
  }
  const perTheme = (name: string) => ({ light: light.get(name)!, ...(dark.has(name) ? { dark: dark.get(name)! } : {}) })
  const shadows = named(/^g-shadow-/)
  const radii = named(/^g-r-/)
  // A gradient is no colour and a font stack is a family: these two keep their names in bundle.css.
  const kept = ['g-font-sans', 'g-font-mono', 'g-tick']
  const colors = [...light.keys()].filter((name) => ![...shadows, ...radii, ...kept].includes(name))
  for (const name of colors) if (!/^#[0-9a-f]{6}$/i.test(light.get(name)!)) throw new Error(`claude.ts: --${name} is not a hex colour`)

  const style = (name: string, family: 'sans' | 'mono', size: string, weight: number, lineHeight: number, letterSpacing: string, sample: string, note: string) => ({
    name, family, fontSize: size, fontWeight: weight, lineHeight, letterSpacing, sample, usage: note,
  })
  const styles = [
    style('text-stat', 'mono', '30px', 500, 1.6, '-0.03em', '31,204', 'The figure of a stat.'),
    style('text-title', 'sans', '22px', 700, 1.35, '-0.015em', 'Page title', 'The page title, which carries the tick.'),
    style('text-heading', 'sans', '15px', 700, 1.6, '0', 'Card heading', 'Card headings.'),
    style('text-body', 'sans', '14px', 400, 1.6, '0', 'Body text 日本語もこの一家族で組まれる。', 'Body text; form values share this size.'),
    style('text-help', 'sans', '13px', 400, 1.6, '0', 'Help text, secondary lines.', 'Help text, secondary lines.'),
    style('text-label', 'sans', '12px', 700, 1.7, '0', 'Table header · 状態 · badge · nav section', 'Table headers, badges, nav sections.'),
    style('text-code', 'mono', '12.5px', 400, 1.7, '0', 'post_2041 · 2026-08-20 14:32', 'IDs, timestamps, keys, code.'),
  ]
  const families = { sans: light.get('g-font-sans')!.replaceAll("'", '"'), mono: light.get('g-font-mono')!.replaceAll("'", '"') }

  emit(
    'tokens.json',
    `${JSON.stringify(
      {
        name: TITLE,
        version: 1,
        color: {
          themes: [{ id: 'light', name: 'Light' }, { id: 'dark', name: 'Dark' }],
          tokens: colors.map((name) => ({ name, value: perTheme(name), usage: usage(name) })),
        },
        type: { fonts: faces, families, groups: [{ name: 'Text', family: 'sans', styles }] },
        spacing: { tokens: [] },
        radius: { tokens: radii.map((name) => ({ name, value: light.get(name)!, usage: usage(name) })) },
        shadow: { tokens: shadows.map((name) => ({ name, value: perTheme(name), usage: usage(name) })) },
      },
      null,
      2,
    )}\n`,
  )

  const line = (name: string, value: string): string => `  --${name}: ${value};`
  emit(
    'tokens.css',
    [
      `/* ${TITLE} — generated from tokens.json */`,
      ...faces.flatMap((face) => [
        '@font-face {',
        `  font-family: "${face.family}";`,
        `  src: url("${face.file}") format("woff2");`,
        `  font-weight: ${face.weight};`,
        `  font-style: ${face.style};`,
        '  font-display: swap;',
        ...('unicodeRange' in face ? [`  unicode-range: ${face.unicodeRange};`] : []),
        '}',
      ]),
      ':root, [data-theme="light"] {',
      ...[...colors, ...shadows].map((name) => line(name, light.get(name)!)),
      '}',
      '[data-theme="dark"] {',
      ...[...colors, ...shadows].filter((name) => dark.has(name)).map((name) => line(name, dark.get(name)!)),
      '}',
      ':root {',
      ...radii.map((name) => line(name, light.get(name)!)),
      ...Object.entries(families).map(([key, stack]) => line(`font-${key}`, stack)),
      '}',
      ...styles.flatMap((s) => [
        `.${s.name} {`,
        `  font-family: var(--font-${s.family});`,
        `  font-size: ${s.fontSize};`,
        `  line-height: ${s.lineHeight};`,
        `  font-weight: ${s.fontWeight};`,
        `  letter-spacing: ${s.letterSpacing};`,
        '}',
      ]),
      '',
    ].join('\n'),
  )

  emit(
    'components/bundle.css',
    `/* What tokens.json cannot hold under these names: two font stacks and a gradient. */
:root {
  color-scheme: light;
  --g-font-sans: var(--font-sans);
  --g-font-mono: var(--font-mono);
  --g-tick: ${light.get('g-tick')};
}
[data-theme="light"] { color-scheme: light; }
[data-theme="dark"], .dark { color-scheme: dark; }

/* A .dark class on any subtree still turns it dark. These values repeat the
   dark theme of tokens.json, which has no selector for the class: change both. */
.dark:not([data-theme]) {
${[...dark].map(([name, value]) => line(name, value)).join('\n')}
}

${kit}`,
  )

  for (const card of cards) {
    const { heading, words, content } = split(card)
    const guidelines = `# ${heading}\n\n${words.join('\n\n')}\n`
    const name = NAMES[card.path]
    if (!name) {
      // A page of values the token views show, or of words alone, is a section of the brand book.
      if (card.group !== 'Foundations') throw new Error(`claude.ts: ${card.path} has no component name`)
      const rules = [...content.matchAll(/<div class="g"><p class="t">(.*?)<\/p><p class="v">(.*?)<\/p><\/div>/g)].map((m) => `- **${m[1]}**: ${markdown(m[2]!)}`)
      emit(card.path.replace(/\.html$/, '.md'), rules.length ? `${guidelines}\n${rules.join('\n')}\n` : guidelines)
      continue
    }
    emit(`components/${name}/README.md`, guidelines)
    emit(
      `components/${name}/preview.html`,
      `<!-- @dsCard group="${card.group}" height=${HEIGHTS[name] ?? 300} -->
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${heading.replaceAll('&', '&amp;')} — preview</title>
<style>
${docCss.split('\n').filter((rule) => /^\.(pair|pane|row|stack)\b/.test(rule)).join('\n')}
${(card.css ?? '').split('\n').filter((rule) => !/^\.lockup(\.dark| \.wd)\{(background|color)/.test(rule)).join('\n')}
${PREVIEW_CSS}
</style>
</head>
<body class="g-body">
<div id="root">
${themed(content).replace(/(<span class="wd") style="color:[^"]*"/g, '$1')}
</div>
</body>
</html>
`,
    )
  }

  emit(
    'components/bundle.js',
    `/* @ds-bundle: {"format":4,"namespace":"${NAMESPACE}","components":[],"sourceHashes":{},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.${NAMESPACE} = window.${NAMESPACE} || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

})();
`,
  )

  const fonts = faces.map((face) => `\`project/${face.file}\``)
  const fontList = `${fonts.slice(0, -1).join(', ')} and ${fonts.at(-1)}`
  const moved: [string, string][] = [
    ['- `tokens.css` — variables only (fonts, colours, geometry, `.dark` overrides)', '- `tokens.json` — every value, with a note on its use; `tokens.css` is compiled from it (fonts, colours, geometry, `[data-theme="dark"]` overrides)'],
    ['- `guren-ui.css` — tokens + the component classes every preview uses', '- `components/bundle.css` — the component classes every preview uses, and the `.dark` class'],
    ['- `foundations/` `brand/` `components/` `patterns/` — preview cards', '- `foundations/` — colour, typography and surface; `components/` — preview cards'],
  ]
  let book = readme
  for (const [from, to] of moved) {
    if (!book.includes(from)) throw new Error(`claude.ts: the README no longer has "${from}"`)
    book = book.replace(from, to)
  }
  emit(
    'README.md',
    `${book.trimEnd()}

---

## Consuming this system (generated — do not edit)

- **Slides deck:** take values from \`project/tokens.json\`. Copy ${fontList} to the same path under the deck’s \`project/ds/<folder>/\`, and name each in the deck’s faces; a deck loads no stylesheet or script of the system.
- **Design canvas:** copy \`project/tokens.css\`, \`project/components/bundle.css\` and \`project/components/bundle.js\` in full, each to the same path under the canvas’s \`project/ds/<folder>/\`. Load the stylesheets in that order, before the script; \`project/tokens.json\` lists the values. \`project/tokens.css\` names these fonts by relative path: ${fontList}. Copy each to the same path under the canvas’s \`project/ds/<folder>/\` too. Set \`data-theme="dark"\` on an element for the dark theme. \`project/components/bundle.js\` defines \`window.${NAMESPACE}\` and holds no components: use the classes, with the markup of the component’s \`preview.html\`.
`,
  )

  cpSync(fontsDir, join(out, 'fonts'), { recursive: true })
  return written
}
