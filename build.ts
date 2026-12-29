// Generator for the "Guren UI" design system bundle — application UI for
// products built on Guren (https://guren.dev). Sibling of guren-deck, which
// covers talk slides; this one covers the surfaces an app renders for hours.
//
// Writes standalone, self-contained preview files into ./dist so the design
// pane can render each card without resolving any relative asset except fonts.
//
// Every visual decision derives from surfaces the project already ships:
//   - the crimson scale in web/resources/css/app.css (gurenjs)
//   - the home page's grounds in the same file (--home-*): the warm near-black
//     #141112 / #1c1819 in dark, and its light band #f5f2f1 / #1c1617 in light,
//     so crimson is the signal and never the surface
//   - the flame mark in web/public/logo.svg (#FF3C28 -> #8B0000)
//   - the terminal surface #1a1212 in CodeBlock.tsx
//   - rose-pine dawn as the light counterpart of the moon palette the docs use
//     for code (foam/gold/pine/iris)

import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { emitClaudeLayout, type Card } from './claude'

const OUT = join(import.meta.dir, 'dist')

/* ────────────────────────────────────────────────────────────── contrast ── */

function srgb(c: number): number {
  const v = c / 255
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
function lum(hex: string): number {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b)
}
function ratio(a: string, b: string): number {
  const la = lum(a)
  const lb = lum(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}
function cr(a: string, b: string): string {
  return ratio(a, b).toFixed(2)
}

/* ─────────────────────────────────────────────────────────────── colours ── */

const C = {
  // light theme (the home page's light band, on white panels)
  page: '#faf8f7',
  panel: '#ffffff',
  raised: '#f5f2f1',
  line: '#e7e1e0',
  lineStrong: '#beb4b3', // the edge of something you can press or type in
  heading: '#1c1617',
  text: '#2e2627',
  text2: '#5d5354',
  muted: '#71676a',
  accent: '#db1b1b', // crimson-600 — fills
  accentDown: '#b91c1c', // crimson-700 — pressed/hover fills
  accentText: '#991b1b', // crimson-800 — links, accent text
  accentTint: '#fdeeed',
  focus: '#db1b1b',
  ok: '#286983', // rose-pine dawn pine — text-safe
  okChip: '#56949f', // dawn foam — chips, borders, icons
  okTint: '#e7f0f2',
  warn: '#944706',
  warnChip: '#ea9d34', // dawn gold — chips, borders, icons
  warnTint: '#fbefdd',
  danger: '#b91c1c',
  dangerChip: '#f23a3a', // crimson-500
  dangerLine: '#eaa5a2',
  dangerTint: '#fdf1f0',
  // dark theme (the home page's ground)
  dPage: '#141112',
  dPanel: '#1c1819',
  dRaised: '#262122',
  dField: '#141112',
  dLine: '#322c2d',
  dLineStrong: '#5a5051',
  dHeading: '#f5f1f1',
  dText: '#e6e0e0',
  dText2: '#b8aeaf',
  dMuted: '#988d8f',
  dAccentText: '#ff8a80', // a lighter crimson; crimson-600 itself fails here
  dAccentTint: '#3a1f1f',
  dFocus: '#ff6a5a',
  dOk: '#9ccfd8', // moon foam
  dOkTint: '#223133',
  dWarn: '#f6c177', // moon gold
  dWarnTint: '#382b1c',
  dDanger: '#ffa5a5', // crimson-300 blush — same reasoning as the deck
  dDangerChip: '#f23a3a',
  dDangerLine: '#7c3d3b',
  dDangerTint: '#2c1a1a',
  // constants across themes
  ink: '#1a1212', // terminal surface
  bone: '#fff5f5', // crimson-50 — text on accent fills and on ink
  smoke: '#c9a9a9', // secondary text on ink
  emberA: '#ff3c28',
  emberB: '#8b0000',
  gold: '#f6c177',
  foam: '#9ccfd8',
  iris: '#c4a7e7',
}

/* Every text colour on every ground it is printed on. A pair under 4.5:1 stops
   the build, so a palette edit cannot quietly make a label unreadable. */
const TEXT_PAIRS: [string, string, string[]][] = [
  ...(
    [
      ['light', { heading: C.heading, text: C.text, 'text-2': C.text2, muted: C.muted, 'accent-text': C.accentText, ok: C.ok, warn: C.warn, danger: C.danger }, [C.page, C.panel, C.raised]],
      ['dark', { heading: C.dHeading, text: C.dText, 'text-2': C.dText2, muted: C.dMuted, 'accent-text': C.dAccentText, ok: C.dOk, warn: C.dWarn, danger: C.dDanger }, [C.dPage, C.dPanel, C.dRaised]],
    ] as const
  ).flatMap(([theme, colours, grounds]) => Object.entries(colours).map(([name, hex]): [string, string, string[]] => [`${theme} ${name}`, hex, [...grounds]])),
  ['light notice body', C.text2, [C.okTint, C.warnTint, C.dangerTint]],
  ['dark notice body', C.dText2, [C.dOkTint, C.dWarnTint, C.dDangerTint]],
  ['light callout text', C.text, [C.raised, C.okTint, C.warnTint, C.dangerTint]],
  ['dark callout text', C.dText, [C.dRaised, C.dOkTint, C.dWarnTint, C.dDangerTint]],
  ['light ok on its tint', C.ok, [C.okTint]],
  ['light warn on its tint', C.warn, [C.warnTint]],
  ['light danger on its tint', C.danger, [C.dangerTint]],
  ['light accent text on its tint', C.accentText, [C.accentTint]],
  ['dark ok on its tint', C.dOk, [C.dOkTint]],
  ['dark warn on its tint', C.dWarn, [C.dWarnTint]],
  ['dark danger on its tint', C.dDanger, [C.dDangerTint]],
  ['dark accent text on its tint', C.dAccentText, [C.dAccentTint]],
  ['text on the accent fill', C.bone, [C.accent, C.accentDown]],
]
const failing = TEXT_PAIRS.flatMap(([name, hex, grounds]) =>
  grounds.filter((ground) => ratio(hex, ground) < 4.5).map((ground) => `${name} ${hex} on ${ground}: ${cr(hex, ground)}:1`),
)
if (failing.length > 0) throw new Error(`Under 4.5:1:\n  ${failing.join('\n  ')}`)

/* ──────────────────────────────────────────────────────────────── tokens ── */

const FONT_FACES = `/* ── Fonts. Self-hosted; no proprietary face is named anywhere in this sheet:
      a name the app cannot supply is a name some machine renders differently
      forever. Both families are SIL OFL 1.1 — see fonts/LICENSE-*.txt. ────── */

@font-face {
  font-family: 'Noto Sans JP';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('__FONTS__/noto-sans-jp-japanese-400-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Noto Sans JP';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url('__FONTS__/noto-sans-jp-japanese-700-normal.woff2') format('woff2');
}
/* Latin after Japanese so it wins the overlap: same design, 13KB not 1MB. */
@font-face {
  font-family: 'Noto Sans JP';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('__FONTS__/noto-sans-jp-latin-400-normal.woff2') format('woff2');
  unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;
}
@font-face {
  font-family: 'Noto Sans JP';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url('__FONTS__/noto-sans-jp-latin-700-normal.woff2') format('woff2');
  unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('__FONTS__/jetbrains-mono-latin-400-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url('__FONTS__/jetbrains-mono-latin-500-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url('__FONTS__/jetbrains-mono-latin-700-normal.woff2') format('woff2');
}
`

const TOKENS = `/* Guren UI — design tokens
   Application UI for products built on Guren. Both themes stand on the
   grounds of the guren.dev home page: a warm near-black in dark, white panels
   on a warm paper in light. Neither ground is red, so crimson stays the
   signal. Toggle with a .dark class on any ancestor — :root.dark for the
   whole app.                                                              */

${FONT_FACES}
:root {
  /* Paired with the .dark block below: the UA chrome (scrollbars, native
     controls, Chrome's autofill wash) follows the class, not the OS. */
  color-scheme: light;

  --g-font-sans: 'Noto Sans JP', sans-serif;
  --g-font-mono: 'JetBrains Mono', monospace;

  /* surfaces */
  --g-page: ${C.page};
  --g-panel: ${C.panel};
  --g-raised: ${C.raised};
  --g-field: ${C.panel};           /* the inside of an input */
  --g-ink: ${C.ink};             /* terminal surface — dark in both themes */
  --g-line: ${C.line};
  --g-line-strong: ${C.lineStrong};     /* the edge of a control or a pressable card */

  /* text */
  --g-heading: ${C.heading};
  --g-text: ${C.text};
  --g-text-2: ${C.text2};
  --g-muted: ${C.muted};           /* ${Math.min(...[C.page, C.panel, C.raised].map((g) => ratio(C.muted, g))).toFixed(2)}:1 on --g-raised, the lowest of the three grounds */

  /* the red budget */
  --g-accent: ${C.accent};        /* crimson-600 — primary fills only */
  --g-accent-down: ${C.accentDown};
  --g-accent-text: ${C.accentText}; /* crimson-800 — links, accent text */
  --g-accent-tint: ${C.accentTint};
  --g-on-accent: ${C.bone};       /* crimson-50 on accent fills */
  --g-focus: ${C.focus};

  /* signals — text-safe value + chip value + wash */
  --g-ok: ${C.ok};
  --g-ok-chip: ${C.okChip};
  --g-ok-tint: ${C.okTint};
  --g-warn: ${C.warn};
  --g-warn-chip: ${C.warnChip};
  --g-warn-tint: ${C.warnTint};
  --g-danger: ${C.danger};
  --g-danger-chip: ${C.dangerChip};
  --g-danger-line: ${C.dangerLine};     /* the outline of a destructive button */
  --g-danger-tint: ${C.dangerTint};

  /* the one structural device */
  --g-tick: linear-gradient(180deg, ${C.emberA}, ${C.emberB});

  /* geometry. Resting surfaces are edged, not lifted: --g-shadow-card is a
     transparent shadow rather than none, which a shadow list cannot hold. */
  --g-r-ctl: 6px;
  --g-r-card: 10px;
  --g-shadow-card: 0 0 #0000;
  --g-shadow-btn: inset 0 1px 0 rgba(255,255,255,0.18), 0 1px 2px rgba(127,29,29,0.3);
  --g-shadow-float: 0 14px 32px -8px rgba(40,20,20,0.22), 0 3px 8px -2px rgba(40,20,20,0.08);
}

:root.dark, .dark {
  color-scheme: dark;

  --g-page: ${C.dPage};
  --g-panel: ${C.dPanel};
  --g-raised: ${C.dRaised};
  --g-field: ${C.dField};
  --g-line: ${C.dLine};
  --g-line-strong: ${C.dLineStrong};

  --g-heading: ${C.dHeading};
  --g-text: ${C.dText};
  --g-text-2: ${C.dText2};
  --g-muted: ${C.dMuted};

  /* fills stay crimson in both themes; accent TEXT lightens, because
     crimson-600 measures ${cr(C.accent, C.dPage)}:1 on this ground. */
  --g-accent-text: ${C.dAccentText};
  --g-accent-tint: ${C.dAccentTint};
  --g-focus: ${C.dFocus};

  --g-ok: ${C.dOk};
  --g-ok-chip: ${C.dOk};
  --g-ok-tint: ${C.dOkTint};
  --g-warn: ${C.dWarn};
  --g-warn-chip: ${C.dWarn};
  --g-warn-tint: ${C.dWarnTint};
  --g-danger: ${C.dDanger};
  --g-danger-chip: ${C.dDangerChip};
  --g-danger-line: ${C.dDangerLine};
  --g-danger-tint: ${C.dDangerTint};

  --g-shadow-btn: inset 0 1px 0 rgba(255,255,255,0.14), 0 1px 2px rgba(0,0,0,0.5);
  --g-shadow-float: 0 16px 36px -8px rgba(0,0,0,0.7);
}
`

/* ─────────────────────────────────────────────────────────────────── kit ── */

const KIT = `/* Guren UI — component classes. Everything reads the tokens above, so the
   whole kit follows a .dark toggle with no per-component work. Below 640px
   the last block widens the touch targets and folds tables and the sidebar. */

.g-body, .g-body *, .g-body ::before, .g-body ::after { box-sizing: border-box; }
.g-body {
  margin: 0;
  background: var(--g-page);
  color: var(--g-text);
  font: 400 14px/1.6 var(--g-font-sans);
  -webkit-font-smoothing: antialiased;
}

/* page heading carries the tick — the only decorated element on a screen.
   .bare drops it where the nav already carries one. */
.g-title {
  position: relative;
  display: block;
  margin: 0;
  padding-left: 14px;
  font: 700 22px/1.35 var(--g-font-sans);
  color: var(--g-heading);
  letter-spacing: -0.015em;
}
.g-title::before {
  content: '';
  position: absolute;
  left: 0; top: 5px; bottom: 5px;
  width: 3px;
  border-radius: 2px;
  background: var(--g-tick);
}
.g-title.bare { padding-left: 0; }
.g-title.bare::before { display: none; }

/* layout helpers */
.g-main { max-width: 1120px; margin: 0 auto; padding: 28px 32px 40px; }
.g-stack { display: flex; flex-direction: column; gap: 16px; }
.g-actions { display: flex; justify-content: flex-end; gap: 10px; }

/* ── buttons — 36px, the height of an input, so a row of both lines up ───── */
.g-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 36px;
  padding: 0 15px;
  border-radius: var(--g-r-ctl);
  border: 1px solid transparent;
  font: 700 13.5px/1 var(--g-font-sans);
  white-space: nowrap;
  cursor: pointer;
  text-decoration: none;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}
.g-btn:focus-visible { outline: 2px solid var(--g-focus); outline-offset: 2px; }
.g-btn-primary { background: var(--g-accent); color: var(--g-on-accent); box-shadow: var(--g-shadow-btn); }
.g-btn-primary:hover { background: var(--g-accent-down); }
.g-btn-secondary {
  background: var(--g-panel);
  border-color: var(--g-line-strong);
  color: var(--g-heading);
}
.g-btn-secondary:hover { background: var(--g-raised); }
/* ghost is neutral: red text is a link, never a button's resting colour */
.g-btn-ghost { background: transparent; color: var(--g-text-2); }
.g-btn-ghost:hover { background: var(--g-raised); color: var(--g-heading); }
/* destructive shares the brand hue, so it is never a second red fill:
   outline + explicit verb, and the fill appears only inside a confirm step */
.g-btn-danger {
  background: transparent;
  border-color: var(--g-danger-line);
  color: var(--g-danger);
}
.g-btn-danger:hover { background: var(--g-danger-tint); }
.g-btn-sm { height: 30px; padding: 0 11px; font-size: 12.5px; }
.g-btn[disabled] {
  background: var(--g-raised);
  border-color: var(--g-line);
  color: var(--g-muted);
  box-shadow: none;
  cursor: not-allowed;
}
.g-btn[aria-busy='true']::before {
  content: '';
  width: 13px; height: 13px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: g-spin 0.8s linear infinite;
}
@keyframes g-spin { to { transform: rotate(1turn); } }

/* a link in a sentence is accent text; a repeated row action (Edit, View all)
   stays quiet until it is pointed at, so red keeps meaning something */
.g-link {
  color: var(--g-accent-text);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}
.g-act { color: var(--g-text-2); font-size: 13px; text-decoration: none; }
.g-act:hover { color: var(--g-accent-text); text-decoration: underline; text-underline-offset: 3px; }
.g-link:focus-visible, .g-act:focus-visible { outline: 2px solid var(--g-focus); outline-offset: 2px; border-radius: 3px; }

/* ── forms ───────────────────────────────────────────────────────────────── */
.g-field { display: flex; flex-direction: column; gap: 6px; }
.g-label { display: flex; align-items: baseline; gap: 8px; font: 700 13px/1.5 var(--g-font-sans); color: var(--g-heading); }
.g-label .req { color: var(--g-muted); font-weight: 400; font-size: 12px; }
.g-label .end { margin-left: auto; font-weight: 400; font-size: 12.5px; }
.g-input, .g-select, .g-textarea {
  display: block;
  width: 100%;
  height: 36px;
  padding: 0 11px;
  border: 1px solid var(--g-line-strong);
  border-radius: var(--g-r-ctl);
  background: var(--g-field);
  color: var(--g-heading);
  font: 400 14px/1.5 var(--g-font-sans);
}
.g-textarea { height: auto; padding: 8px 11px; resize: vertical; }
.g-input:hover, .g-select:hover, .g-textarea:hover { border-color: var(--g-muted); }
.g-input:focus, .g-select:focus, .g-textarea:focus {
  outline: 2px solid var(--g-focus);
  outline-offset: -1px;
}
.g-input::placeholder, .g-textarea::placeholder { color: var(--g-muted); opacity: 1; }
.g-help { font-size: 12.5px; color: var(--g-text-2); }
.g-error { display: flex; gap: 6px; font-size: 12.5px; color: var(--g-danger); }
.g-error::before {
  content: '!';
  flex: none;
  width: 14px; height: 14px;
  margin-top: 3px;
  border-radius: 50%;
  background: var(--g-danger);
  color: var(--g-panel);
  font: 700 10px/14px var(--g-font-mono);
  text-align: center;
}
.g-field.invalid .g-input,
.g-field.invalid .g-select,
.g-field.invalid .g-textarea { border-color: var(--g-danger); background: var(--g-danger-tint); }
.g-input[disabled] { background: var(--g-raised); border-color: var(--g-line); color: var(--g-muted); }
.g-check { display: inline-flex; gap: 9px; align-items: center; font-size: 14px; }
.g-check input { accent-color: var(--g-accent); width: 16px; height: 16px; margin: 0; }

/* ── cards — a panel on the ground, edged by a hairline; nothing floats ──── */
.g-card {
  background: var(--g-panel);
  border: 1px solid var(--g-line);
  border-radius: var(--g-r-card);
  box-shadow: var(--g-shadow-card);
  overflow: hidden;
}
.g-card-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  min-height: 48px;
  padding: 0 20px;
  border-bottom: 1px solid var(--g-line);
}
.g-card-title { font: 700 15px/1.5 var(--g-font-sans); color: var(--g-heading); }
.g-card-body { padding: 18px 20px; }
.g-cols { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 14px; margin-top: 14px; }

/* figures — one panel ruled into cells, not a card each. .bad is the one that
   needs somebody: tone on the number and the ground, never on a healthy cell. */
.g-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  margin: 20px 0 0;
  background: var(--g-panel);
  border: 1px solid var(--g-line);
  border-radius: var(--g-r-card);
  overflow: hidden;
}
/* each cell's right and bottom rule tucks under its neighbour or the clip */
.g-stat {
  margin: 0 -1px -1px 0;
  padding: 16px 20px 17px;
  border: solid var(--g-line);
  border-width: 0 1px 1px 0;
}
.g-stat dt { font-size: 13px; line-height: 1.5; color: var(--g-text-2); }
.g-stat dd { margin: 0; }
.g-stat .n { margin-top: 3px; font: 500 30px/1.25 var(--g-font-mono); letter-spacing: -0.03em; color: var(--g-heading); }
.g-stat .d { margin-top: 3px; font-size: 12.5px; line-height: 1.5; color: var(--g-text-2); }
.g-stat .d b { font: 500 12.5px/1.5 var(--g-font-mono); color: var(--g-ok); }
.g-stat.bad { background: var(--g-danger-tint); }
.g-stat.bad .n, .g-stat.bad .d { color: var(--g-danger); }

/* ── pressable card — the title is the link and its ::after covers the card,
      so the whole card opens it while a second control keeps its own target.
      No shadow: a control-weight border and an arrow say it can be pressed. ── */
.g-press {
  position: relative;
  display: flex; flex-direction: column; gap: 6px;
  padding: 16px 18px;
  background: var(--g-panel);
  border: 1px solid var(--g-line-strong);
  border-radius: var(--g-r-card);
  -webkit-tap-highlight-color: transparent;
  transition: background 0.12s, border-color 0.12s;
}
.g-press .top {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  font: 400 12.5px/1.5 var(--g-font-mono);
  color: var(--g-muted);
}
.g-press .go {
  color: var(--g-heading);
  font-weight: 700; font-size: 16px; line-height: 1.55;
  text-decoration: none;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
  outline: 0;
}
.g-press .go::after { content: ''; position: absolute; inset: -1px; border-radius: inherit; }
.g-press p { margin: 0; font-size: 13.5px; line-height: 1.7; color: var(--g-text-2); }
.g-press .foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  min-height: 38px;
  margin-top: auto; padding-top: 8px;
  font-size: 12.5px;
  color: var(--g-text-2);
}
.g-press .arrow { flex: none; width: 18px; height: 18px; color: var(--g-text-2); transition: transform 0.15s, color 0.12s; }
.g-press .g-btn { position: relative; z-index: 1; }
@media (hover: hover) {
  .g-press:hover:not(:has(.g-btn:hover)) { border-color: var(--g-heading); }
  .g-press:hover:not(:has(.g-btn:hover)) .go { text-decoration-line: underline; }
  .g-press:hover:not(:has(.g-btn:hover)) .arrow { color: var(--g-accent-text); transform: translateX(4px); }
}
.g-press:has(.go:active) { border-color: var(--g-heading); background: var(--g-raised); }
.g-press:has(.go:focus-visible) { outline: 2px solid var(--g-focus); outline-offset: 2px; }
.g-pressgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 14px; }

/* ── badges ──────────────────────────────────────────────────────────────── */
.g-badge {
  display: inline-flex; align-items: center; gap: 6px;
  height: 22px;
  padding: 0 8px;
  border-radius: 5px;
  font: 700 12px/1 var(--g-font-sans);
  white-space: nowrap;
}
.g-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.g-badge-ok { color: var(--g-ok); background: var(--g-ok-tint); }
.g-badge-warn { color: var(--g-warn); background: var(--g-warn-tint); }
.g-badge-danger { color: var(--g-danger); background: var(--g-danger-tint); }
.g-badge-neutral { color: var(--g-text-2); background: var(--g-raised); box-shadow: inset 0 0 0 1px var(--g-line); }

/* ── notices — what an app tells the person using it: a tinted surface, an
      icon whose shape differs per tone, a title, a sentence, one next step.
      .float is the same notice as a toast, on the panel with the one shadow. */
.g-notice {
  --tone: var(--g-ok); --wash: var(--g-ok-tint);
  display: flex; align-items: flex-start; gap: 12px;
  padding: 12px 14px;
  border-radius: var(--g-r-ctl);
  background: var(--wash);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 22%, transparent);
  line-height: 1.6;
}
.g-notice.warn { --tone: var(--g-warn); --wash: var(--g-warn-tint); }
.g-notice.danger { --tone: var(--g-danger); --wash: var(--g-danger-tint); }
.g-notice .icon { flex: none; width: 18px; height: 18px; margin-top: 2px; color: var(--tone); }
.g-notice .text { flex: 1 1 0; min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 16px; }
.g-notice .msg { flex: 1 1 210px; min-width: 0; color: var(--g-heading); }
.g-notice .msg b { display: block; }
.g-notice .msg span { display: block; font-size: 13.5px; color: var(--g-text-2); }
.g-notice .text a {
  flex: none;
  color: var(--g-heading);
  font-weight: 700; font-size: 13px;
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
}
.g-notice .close {
  flex: none;
  width: 28px; height: 28px;
  margin: -3px -6px -3px 0; padding: 7px;
  border: 0; border-radius: var(--g-r-ctl);
  background: none; color: var(--g-text-2);
  cursor: pointer;
}
.g-notice .close:hover { background: var(--g-raised); color: var(--g-heading); }
.g-notice .text a:focus-visible, .g-notice .close:focus-visible { outline: 2px solid var(--g-focus); outline-offset: 2px; }
.g-notice.float {
  max-width: 400px;
  align-items: center;
  background: var(--g-panel);
  box-shadow: inset 0 0 0 1px var(--g-line-strong), var(--g-shadow-float);
}
.g-notice.float .icon { margin-top: 0; }
.g-notice.float .msg { flex-basis: 130px; }

/* ── callouts — a keyed note for docs, consoles and developer output. The
      surface and the icon are the notice's; the mono key is guren check's.
      Keys: note / ok / rule / never. What an app says to its own users is a
      .g-notice. On a narrow row the text wraps under its key. ─────────── */
.g-callout {
  --tone: var(--g-text-2); --wash: var(--g-raised);
  display: flex; flex-wrap: wrap; align-items: flex-start; gap: 2px 12px;
  position: relative;
  padding: 11px 14px 11px 44px;
  border-radius: var(--g-r-ctl);
  background: var(--wash);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 22%, transparent);
  font-size: 13.5px; line-height: 1.7;
}
.g-callout + .g-callout { margin-top: 8px; }
.g-callout.ok { --tone: var(--g-ok); --wash: var(--g-ok-tint); }
.g-callout.rule { --tone: var(--g-warn); --wash: var(--g-warn-tint); }
.g-callout.never { --tone: var(--g-danger); --wash: var(--g-danger-tint); }
.g-callout .icon { position: absolute; left: 14px; top: 14px; width: 18px; height: 18px; color: var(--tone); }
.g-callout .k { flex: none; width: 42px; font: 700 12.5px/23px var(--g-font-mono); color: var(--tone); }
.g-callout .b { flex: 1 1 240px; min-width: 0; color: var(--g-text); overflow-wrap: anywhere; }
.g-callout .b code {
  font-family: var(--g-font-mono); font-size: 12.5px;
  color: var(--g-heading);
  background: var(--g-panel);
  border-radius: 4px;
  padding: 1px 5px;
}

/* the ink toast screens built before .g-notice.float use; new ones do not */
.g-toast {
  display: inline-grid;
  grid-template-columns: 44px 1fr;
  gap: 14px;
  align-items: baseline;
  padding: 11px 18px 11px 14px;
  border-radius: var(--g-r-ctl);
  background: var(--g-ink);
  border: 1px solid rgba(255, 245, 245, 0.4);
  color: ${C.bone};
  box-shadow: var(--g-shadow-float);
  font-size: 13.5px;
}
.g-toast .k { font: 700 12.5px/1.7 var(--g-font-mono); text-align: right; }
.g-toast.ok .k { color: ${C.foam}; }
.g-toast.rule .k { color: ${C.gold}; }
.g-toast.never .k { color: ${C.dDanger}; }

/* ── table — sans headers, so 状態 and Status are set in the same face ────── */
.g-table { width: 100%; border-collapse: collapse; font-size: 13.5px; line-height: 1.5; }
.g-table th {
  height: 38px;
  padding: 0 20px;
  text-align: left;
  font: 700 12px/1.5 var(--g-font-sans);
  color: var(--g-text-2);
  background: var(--g-raised);
  border-bottom: 1px solid var(--g-line);
  white-space: nowrap;
}
.g-table td { height: 46px; padding: 0 20px; border-bottom: 1px solid var(--g-line); color: var(--g-text-2); }
.g-table tr:last-child td { border-bottom: 0; }
.g-table tbody tr:hover td { background: var(--g-raised); }
.g-table .title { font-size: 14px; color: var(--g-heading); }
.g-table .num { text-align: right; }
.g-table td.num { font-family: var(--g-font-mono); font-size: 12.5px; color: var(--g-text); }
.g-table .id { font-family: var(--g-font-mono); font-size: 12.5px; color: var(--g-muted); white-space: nowrap; }
.g-table .end { text-align: right; }
.g-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 10px 20px;
  border-top: 1px solid var(--g-line);
  font-size: 12.5px;
  color: var(--g-text-2);
}
.g-foot b { font: 500 12.5px/1 var(--g-font-mono); color: var(--g-heading); }

/* ── navigation ──────────────────────────────────────────────────────────── */
.g-topbar {
  display: flex; align-items: center; gap: 14px;
  padding: 0 20px;
  height: 54px;
  background: var(--g-panel);
  border-bottom: 1px solid var(--g-line);
}
.g-topbar .push { margin-left: auto; }
.g-brand { display: flex; align-items: center; gap: 9px; font-size: 15px; font-weight: 700; color: var(--g-heading); white-space: nowrap; }
.g-avatar {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 30px; height: 30px;
  border-radius: 50%;
  background: var(--g-raised);
  box-shadow: inset 0 0 0 1px var(--g-line);
  font-size: 12px; font-weight: 700;
  color: var(--g-text-2);
}
.g-search {
  display: flex; align-items: center; gap: 8px;
  width: 230px; height: 36px;
  padding: 0 7px 0 11px;
  border: 1px solid var(--g-line-strong);
  border-radius: var(--g-r-ctl);
  background: var(--g-field);
  color: var(--g-muted);
  font: 400 13.5px/1 var(--g-font-sans);
}
.g-search svg { width: 14px; height: 14px; flex: none; }
.g-search .g-kbd { margin-left: auto; }
.g-shell { display: flex; }
.g-shell > .g-main { flex: 1; min-width: 0; max-width: none; margin: 0; }
.g-side {
  flex: none;
  width: 208px;
  padding: 14px 10px;
  border-right: 1px solid var(--g-line);
}
.g-side a {
  position: relative;
  display: flex; align-items: center; gap: 10px;
  min-height: 36px;
  padding: 0 12px;
  border-radius: var(--g-r-ctl);
  color: var(--g-text-2);
  font-size: 14px;
  text-decoration: none;
}
.g-side a:hover { color: var(--g-heading); }
/* the ground stays neutral: the tick is the only red the nav spends */
.g-side a.active { color: var(--g-heading); background: var(--g-raised); font-weight: 700; }
.g-side a.active::before {
  content: '';
  position: absolute;
  left: 0; top: 9px; bottom: 9px;
  width: 3px;
  border-radius: 2px;
  background: var(--g-tick);
}
.g-side a:focus-visible, .g-tabs a:focus-visible, .g-pages a:focus-visible { outline: 2px solid var(--g-focus); outline-offset: -2px; }
.g-side .sec { margin: 0; padding: 14px 12px 6px; font: 700 12px/1.5 var(--g-font-sans); color: var(--g-muted); }
.g-side .sec:first-child { padding-top: 4px; }
.g-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
.g-bar .g-title { margin-right: auto; }

/* ── tabs ────────────────────────────────────────────────────────────────── */
.g-tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--g-line); }
.g-tabs a {
  position: relative;
  padding: 9px 14px;
  color: var(--g-text-2);
  font-size: 14px;
  text-decoration: none;
}
.g-tabs a:hover { color: var(--g-heading); }
.g-tabs a.active { color: var(--g-heading); font-weight: 700; }
.g-tabs a.active::after {
  content: '';
  position: absolute;
  left: 10px; right: 10px; bottom: -1px;
  height: 3px;
  border-radius: 2px 2px 0 0;
  background: var(--g-tick);
}

/* ── pagination — the current page is a neutral key, not a red fill ──────── */
.g-pages { display: inline-flex; gap: 4px; font: 500 12.5px/1 var(--g-font-mono); }
.g-pages a {
  min-width: 30px; height: 30px;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: var(--g-r-ctl);
  border: 1px solid transparent;
  color: var(--g-text-2);
  text-decoration: none;
}
.g-pages a:hover { background: var(--g-raised); color: var(--g-heading); }
.g-pages a.active { background: var(--g-raised); border-color: var(--g-line-strong); color: var(--g-heading); font-weight: 700; }

/* ── modal ───────────────────────────────────────────────────────────────── */
.g-modal {
  width: 440px;
  max-width: 100%;
  background: var(--g-panel);
  border: 1px solid var(--g-line);
  border-radius: var(--g-r-card);
  box-shadow: var(--g-shadow-float);
}
.g-modal-head { padding: 20px 20px 0; }
.g-modal-body { padding: 6px 20px 20px; color: var(--g-text-2); font-size: 13.5px; line-height: 1.7; }
.g-modal-foot { display: flex; justify-content: flex-end; gap: 10px; padding: 0 20px 20px; }

/* ── code — the terminal surface, dark in both themes ───────────────────── */
.g-code {
  background: var(--g-ink);
  color: ${C.bone};
  border: 1px solid rgba(255, 245, 245, 0.12);
  border-radius: var(--g-r-card);
  padding: 16px 20px;
  font: 400 12.5px/1.75 var(--g-font-mono);
  white-space: pre;
  overflow-x: auto;
}
.g-code .cm { color: ${C.smoke}; opacity: 0.75; }
.g-code .kw { color: ${C.iris}; }
.g-code .st { color: ${C.gold}; }
.g-code .fn { color: ${C.foam}; }
.g-code .pr { color: #fc6d6d; }
.g-kbd {
  font: 500 11px/1 var(--g-font-mono);
  padding: 4px 6px;
  border: 1px solid var(--g-line);
  border-radius: 5px;
  background: var(--g-raised);
  color: var(--g-text-2);
}

/* ── empty state ─────────────────────────────────────────────────────────── */
.g-empty {
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  padding: 48px 24px;
  text-align: center;
  border: 1px dashed var(--g-line-strong);
  border-radius: var(--g-r-card);
}
.g-empty h3 { margin: 6px 0 0; font-size: 15px; color: var(--g-heading); }
.g-empty p { margin: 0 0 10px; font-size: 13.5px; color: var(--g-text-2); max-width: 34em; }

/* ── one centred card: sign-in and its siblings ──────────────────────────── */
.g-auth { display: flex; flex-direction: column; align-items: center; padding: 64px 20px; }
.g-auth .g-brand { gap: 11px; margin-bottom: 24px; font-size: 19px; }
.g-auth .g-card { width: 100%; max-width: 360px; }
.g-auth .g-card-body { padding: 24px; }
.g-auth .g-btn { width: 100%; }
.g-auth .g-btn, .g-auth .g-input { height: 40px; }

/* ── phones ──────────────────────────────────────────────────────────────── */
@media (max-width: 640px) {
  .g-main { padding: 20px 16px 28px; }
  .g-btn, .g-input, .g-select, .g-search, .g-auth .g-btn, .g-auth .g-input { height: 44px; }
  .g-btn-sm { height: 40px; }
  .g-input, .g-select, .g-textarea { font-size: 16px; } /* under 16px iOS zooms the page on focus */
  .g-topbar { padding: 0 16px; }
  .g-topbar .g-search { width: 44px; padding: 0 14px; }
  .g-topbar .g-search > :not(svg) { display: none; }
  .g-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .g-stat { padding: 13px 14px; }
  .g-stat .n { font-size: 25px; }
  .g-cols { grid-template-columns: minmax(0, 1fr); }
  .g-card-head, .g-foot, .g-table th, .g-table td { padding-inline: 14px; }
  .g-card-body { padding: 16px 14px; }
  /* the sidebar becomes a row that scrolls; the tick turns under the name */
  .g-shell { display: block; }
  .g-side { width: auto; display: flex; gap: 4px; padding: 0 4px; overflow-x: auto; border-right: 0; border-bottom: 1px solid var(--g-line); }
  .g-side .sec { display: none; }
  .g-side a, .g-side a.active { min-height: 46px; background: none; white-space: nowrap; }
  .g-side a.active::before { left: 12px; right: 12px; top: auto; bottom: 0; width: auto; height: 3px; }
  .g-bar { flex-wrap: wrap; }
  .g-bar .g-search { order: 3; width: 100%; }
  /* .stack: each row reads as title and action, then its facts on one line */
  .g-table.stack, .g-table.stack tbody { display: block; }
  .g-table.stack thead { display: none; }
  .g-table.stack tr { display: flex; flex-wrap: wrap; align-items: center; gap: 7px 12px; padding: 13px 14px; border-bottom: 1px solid var(--g-line); }
  .g-table.stack tr:last-child { border-bottom: 0; }
  .g-table.stack td { order: 3; height: auto; padding: 0; border: 0; text-align: left; }
  .g-table.stack .title { order: 1; flex: 1 1 calc(100% - 64px); font-size: 15px; }
  .g-table.stack .end { order: 2; flex: none; }
  .g-table.stack .g-act { display: inline-block; padding: 6px 0 6px 12px; }
  .g-table.stack .id { margin-left: auto; }
  .g-table.stack .num[data-unit]::after { content: ' ' attr(data-unit); color: var(--g-muted); font-family: var(--g-font-sans); }
  .g-pages a { min-width: 40px; height: 40px; }
  .g-auth { padding: 44px 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .g-btn, .g-press, .g-press .arrow { transition: none; }
  .g-btn[aria-busy='true']::before { animation: none; }
}
`

/* ────────────────────────────────────────────────────────────── plumbing ── */

const files: { path: string; body: string }[] = []
const cards: Card[] = []

function emit(path: string, content: string) {
  files.push({ path, body: content })
  const abs = join(OUT, path)
  mkdirSync(dirname(abs), { recursive: true })
  writeFileSync(abs, content)
}

const DOC_CSS = `.doc{padding:44px 52px}
.eyebrow{font:500 12px/1.6 var(--g-font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--g-muted);margin:0 0 10px}
.eyebrow b{color:var(--g-accent-text);font-weight:500}
.h{font-size:26px;font-weight:700;margin:0;letter-spacing:-.01em;color:var(--g-heading)}
.sub{margin:10px 0 0;font-size:14px;line-height:1.7;color:var(--g-text-2);max-width:56em}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:28px;align-items:start}
.pane{border:1px solid var(--g-line);border-radius:14px;background:var(--g-page);padding:24px;color:var(--g-text)}
.pane .tag{font:500 11px/1.6 var(--g-font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--g-muted);margin:0 0 16px}
.row{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.stack{display:flex;flex-direction:column;gap:14px}
.note{margin-top:24px;font-size:12.5px;color:var(--g-text-2);line-height:1.7;max-width:62em}
.note code{font-family:var(--g-font-mono);font-size:11.5px;color:var(--g-accent-text)}`

function eyebrow(html: string): string {
  return `<p class="eyebrow">${html}</p>`
}

function page(opts: {
  path: string
  group: string
  title: string
  css?: string
  body: string
  width?: number
}) {
  const html = `<!-- @dsCard group="${opts.group}" -->
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${opts.title}</title>
<style>
${TOKENS.replaceAll('__FONTS__', '../fonts')}
${KIT}
${DOC_CSS}
body{width:${opts.width ?? 1080}px}
${opts.css ?? ''}
</style>
</head>
<body class="g-body">
${opts.body}
</body>
</html>
`
  emit(opts.path, html)
  cards.push({ path: opts.path, group: opts.group, css: opts.css, body: opts.body })
}

/* Render the same fragment on a light and a dark pane, side by side. */
function pair(fragment: string): string {
  return `<div class="pair">
  <div class="pane"><p class="tag">light</p>${fragment}</div>
  <div class="pane dark"><p class="tag">dark</p>${fragment}</div>
</div>`
}

function flame(height: number, id: string, opacity = 1): string {
  return `<svg viewBox="0 0 299 516" width="${Math.round(height * (299 / 516))}" height="${height}" fill="none" xmlns="http://www.w3.org/2000/svg" style="opacity:${opacity}" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M120.853 0C169.647 25.1364 195.255 83.7877 184.353 136.5C175.756 178.065 136.039 208.749 137.372 253.138C138.729 298.251 168.879 330.194 161.353 377.5C181.444 352.982 200.458 332.078 208.353 300.5C214.367 261.839 179.943 229.848 190.898 190.72C194.731 177.22 208.153 147.3 231.353 136.5C218.919 181.573 237.455 211.003 266.353 245C300.243 280.246 308.266 343.188 284.853 386C253.141 442.376 189.378 465.573 149.853 515.5C121.558 476.749 77.5264 459.842 48.8528 424C-12.4118 347.419 -19.5127 245.133 47.3528 169C80.8397 130.872 165.348 59.327 120.853 0Z" fill="url(#${id})"/><defs><linearGradient id="${id}" x1="149.117" y1="0" x2="149.117" y2="515.5" gradientUnits="userSpaceOnUse"><stop stop-color="#FF3C28"/><stop offset="1" stop-color="#8B0000"/></linearGradient></defs></svg>`
}

/* ═══════════════════════════════════════════════════════════ foundations ══ */

type Swatch = { name: string; hex: string; role: string; on: string }

const lightSwatches: Swatch[] = [
  { name: 'page', hex: C.page, role: 'The ground: a warm paper. Panels are white on it.', on: C.text },
  { name: 'raised', hex: C.raised, role: 'Table headers, hover washes, the current nav item.', on: C.text },
  { name: 'heading', hex: C.heading, role: 'Headings.', on: C.page },
  { name: 'text', hex: C.text, role: 'Body text.', on: C.page },
  { name: 'text-2', hex: C.text2, role: 'Secondary text, help lines.', on: C.page },
  { name: 'muted', hex: C.muted, role: 'Placeholders, dates, IDs.', on: C.page },
  { name: 'accent', hex: C.accent, role: 'crimson-600. Primary fills; measured against bone.', on: C.bone },
  { name: 'accent-text', hex: C.accentText, role: 'crimson-800. Links and accent text.', on: C.page },
  { name: 'ok', hex: C.ok, role: 'Success text. rose-pine dawn pine.', on: C.page },
  { name: 'warn', hex: C.warn, role: 'Warning text. A darkened amber.', on: C.page },
  { name: 'danger', hex: C.danger, role: 'Destructive text. crimson-700.', on: C.page },
]

const darkSwatches: Swatch[] = [
  { name: 'page', hex: C.dPage, role: 'The ground of the guren.dev home page: warm near-black.', on: C.dText },
  { name: 'raised', hex: C.dRaised, role: 'Raised surfaces.', on: C.dText },
  { name: 'text', hex: C.dText, role: 'Headings and body.', on: C.dPage },
  { name: 'text-2', hex: C.dText2, role: 'Secondary text.', on: C.dPage },
  { name: 'muted', hex: C.dMuted, role: 'Placeholders, dates, IDs.', on: C.dPage },
  { name: 'accent', hex: C.accent, role: 'Fills stay crimson-600; measured against bone.', on: C.bone },
  { name: 'accent-text', hex: C.dAccentText, role: 'A lighter crimson; crimson-600 fails here.', on: C.dPage },
  { name: 'ok', hex: C.dOk, role: 'Success. rose-pine moon foam.', on: C.dPage },
  { name: 'warn', hex: C.dWarn, role: 'Warning. moon gold.', on: C.dPage },
  { name: 'danger', hex: C.dDanger, role: 'Destructive text. crimson-300 blush.', on: C.dPage },
  { name: 'ink', hex: C.ink, role: 'Terminal surface — identical in both themes.', on: C.bone },
]

function swatchRows(list: Swatch[], ground: string): string {
  return list
    .map((s) => {
      const r = ratio(s.hex, s.on)
      const cls = r >= 4.5 ? 'pass' : r >= 3 ? 'large' : 'fill'
      const label = r >= 4.5 ? 'AA text' : r >= 3 ? 'large text' : 'fill only'
      return `<div class="sw">
  <div class="chip" style="background:${s.hex};${lum(s.hex) > 0.5 && ground === 'light' ? 'border:1px solid var(--g-line);' : ''}"></div>
  <div class="meta">
    <span class="nm">${s.name}</span><span class="hex">${s.hex}</span>
    <div class="rl">${s.role}</div>
    <div class="crr ${cls}">${r.toFixed(2)}:1 · ${label}</div>
  </div>
</div>`
    })
    .join('\n')
}

page({
  path: 'foundations/colors.html',
  group: 'Foundations',
  title: 'Guren UI — Colour',
  css: `.cols{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:28px}
.col{border:1px solid var(--g-line);border-radius:14px;padding:20px}
.col.dark{background:var(--g-page);color:var(--g-text)}
.col .tag{font:500 11px/1.6 var(--g-font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--g-muted);margin:0 0 14px}
.sw{display:flex;gap:14px;align-items:center;padding:9px 0;border-top:1px solid var(--g-line)}
.chip{flex:0 0 64px;height:48px;border-radius:8px}
.meta{min-width:0}
.nm{font-family:var(--g-font-mono);font-size:13px;color:var(--g-heading)}
.hex{font-family:var(--g-font-mono);font-size:11.5px;color:var(--g-muted);margin-left:8px}
.rl{font-size:12px;color:var(--g-text-2);margin-top:1px;line-height:1.5}
.crr{font-family:var(--g-font-mono);font-size:11px;margin-top:1px}
.crr.pass{color:var(--g-ok)}
.crr.large{color:var(--g-warn)}
.crr.fill{color:var(--g-muted)}`,
  body: `<div class="doc">
  ${eyebrow('Foundations / <b>colour</b>')}
  <h1 class="h">Two themes, one red</h1>
  <p class="sub">Both themes stand on the grounds of the guren.dev home page: white panels on a warm paper, and a warm near-black. Neither ground is red or blue, so crimson is the signal and never the surface. The crimson-600 fill is shared by both themes; only accent <b>text</b> moves. Every ratio below is measured, and the build stops when a text colour falls under 4.5:1 on any ground it is printed on.</p>
  <div class="cols">
    <div class="col"><p class="tag">light · on ${C.page}</p>${swatchRows(lightSwatches, 'light')}</div>
    <div class="col dark"><p class="tag">dark · on ${C.dPage}</p>${swatchRows(darkSwatches, 'dark')}</div>
  </div>
  <p class="note">crimson-600 <code>${C.accent}</code> measures ${cr(C.accent, C.dPage)}:1 on the dark ground, so accent text lightens there to <code>${C.dAccentText}</code> (${cr(C.dAccentText, C.dPage)}:1). Success, warning and code colours stay the rose-pine ones the docs print code in.</p>
</div>`,
})

page({
  path: 'foundations/typography.html',
  group: 'Foundations',
  title: 'Guren UI — Typography',
  css: `.spec{display:grid;grid-template-columns:190px 1fr;gap:10px 24px;margin-top:26px;align-items:baseline}
.spec .m{font:500 11.5px/1.7 var(--g-font-mono);color:var(--g-muted)}
.s32{font-size:30px;font-family:var(--g-font-mono);font-weight:500;color:var(--g-heading);letter-spacing:-.03em}
.s20{font-size:22px;font-weight:700;color:var(--g-heading);letter-spacing:-.01em}
.s15{font-size:15px;font-weight:700;color:var(--g-heading)}
.s14{font-size:14px;color:var(--g-text)}
.s13{font-size:13px;color:var(--g-text-2)}
.s12m{font:700 12px/1.7 var(--g-font-sans);color:var(--g-text-2)}
.s12d{font:400 12.5px/1.7 var(--g-font-mono);color:var(--g-text)}`,
  body: `<div class="doc">
  ${eyebrow('Foundations / <b>typography</b>')}
  <h1 class="h">One gothic family; the contrast is spent on mono</h1>
  <p class="sub">UI text is Noto Sans JP at 400/700 only — one family covering Latin, kana and kanji, so a bilingual Guren app never falls back mid-sentence. The second face is JetBrains Mono, and in an app only machine-issued values — IDs, timestamps, counts, keys, code — get to be mono. A table header or a badge is a word, often a Japanese one, so it is set in the body face.</p>
  <div class="spec">
    <span class="m">30 mono / 500 / -3%</span><span class="s32">31,204</span>
    <span class="m">22 / 700 / -1.5%</span><span class="s20">Page title (carries the tick)</span>
    <span class="m">15 / 700</span><span class="s15">Card heading</span>
    <span class="m">14 / 400 / 1.6</span><span class="s14">Body text — form values share this size. 日本語もこの一家族で組まれる。</span>
    <span class="m">13 / 400</span><span class="s13">Help text, secondary lines.</span>
    <span class="m">12 / 700</span><span class="s12m">Table header · 状態 · badge · nav section</span>
    <span class="m">12.5 mono</span><span class="s12d">post_2041 · 2026-08-20 14:32 · guren check --json</span>
  </div>
  <p class="note">Columns of numbers (amounts, counts) are always mono and right-aligned — digits that do not line up vertically cannot be read. The only names in <code>font-family</code> are the two self-hosted families; fallbacks are generic keywords only. Never name a face you cannot supply.</p>
</div>`,
})

page({
  path: 'foundations/surface.html',
  group: 'Foundations',
  title: 'Guren UI — Surface & geometry',
  css: `.geo{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:26px}
.g{border:1px solid var(--g-line);border-radius:12px;padding:16px}
.g .t{font:500 11.5px/1.7 var(--g-font-mono);color:var(--g-muted);margin:0 0 8px}
.g .v{font-size:13px;color:var(--g-text);line-height:1.65}
.g .v code{font-family:var(--g-font-mono);font-size:11.5px;color:var(--g-accent-text)}`,
  body: `<div class="doc">
  ${eyebrow('Foundations / <b>surface</b>')}
  <h1 class="h">A 4px grid, two radii, one shadow</h1>
  <p class="sub">Keep the vocabulary of dimensions small. Controls round at 6px, cards at 10px. A resting surface has an edge and no shadow; the one shadow belongs to what floats. Theming is one class, <code>:root.dark</code> (or <code>.dark</code> on any subtree); every component follows through the tokens.</p>
  <div class="geo">
    <div class="g"><p class="t">spacing</p><p class="v">4 · 8 · 12 · 16 · 20 · 24 · 32 · 48. Use 8–16 inside a component, 20–32 between components.</p></div>
    <div class="g"><p class="t">radius</p><p class="v"><code>--g-r-ctl: 6px</code>: buttons, inputs, notices.<br><code>--g-r-card: 10px</code>: cards, modals, code surfaces.</p></div>
    <div class="g"><p class="t">elevation</p><p class="v"><code>--g-shadow-float</code> for modals and toasts, nothing else. <code>--g-shadow-card</code> stays as a token and is transparent.</p></div>
    <div class="g"><p class="t">edges</p><p class="v"><code>--g-line</code> separates; <code>--g-line-strong</code>, one step stronger, is the edge of something you can press or type in.</p></div>
    <div class="g"><p class="t">control height</p><p class="v">36px for buttons, inputs and search, so a row lines up. 30px small. 44px below 640px wide.</p></div>
    <div class="g"><p class="t">tick</p><p class="v">The ember tick (a 3px slice of the logo gradient) appears <b>once per screen</b>: page title or current nav item. When both are visible, the nav wins.</p></div>
    <div class="g"><p class="t">theme</p><p class="v">Fills (crimson) and the ink surface never move with theme. Only text, ground and line tokens do.</p></div>
    <div class="g"><p class="t">focus</p><p class="v"><code>--g-focus</code>, a 2px outline: crimson on light, a lighter crimson on dark where crimson-600 is too dim to find.</p></div>
  </div>
</div>`,
})

/* ═════════════════════════════════════════════════════════════════ brand ══ */

/* One shape per tone — square, disc, triangle, octagon — so a message reads without its
   colour. The square is the callout's `note`; a notice has no neutral tone. */
const ICONS = {
  note: '<rect x="1" y="1" width="16" height="16" rx="4" fill="currentColor"/><path d="M9 8.3v4.4M9 5.3v.1" stroke="var(--g-panel)" stroke-width="1.8" stroke-linecap="round"/>',
  ok: '<circle cx="9" cy="9" r="8.2" fill="currentColor"/><path d="m5.6 9.3 2.3 2.3 4.6-4.9" stroke="var(--g-panel)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  warn: '<path d="M7.7 1.9a1.5 1.5 0 0 1 2.6 0l6.7 11.8a1.5 1.5 0 0 1-1.3 2.3H2.3A1.5 1.5 0 0 1 1 13.7z" fill="currentColor"/><path d="M9 6.2v4M9 12.9v.1" stroke="var(--g-panel)" stroke-width="1.8" stroke-linecap="round"/>',
  danger: '<path d="M5.7 1h6.6L17 5.7v6.6L12.3 17H5.7L1 12.3V5.7z" fill="currentColor"/><path d="m6.4 6.4 5.2 5.2m0-5.2-5.2 5.2" stroke="var(--g-panel)" stroke-width="1.8" stroke-linecap="round"/>',
}

const CALLOUT_ICON = { note: ICONS.note, ok: ICONS.ok, rule: ICONS.warn, never: ICONS.danger }
const callout = (key: keyof typeof CALLOUT_ICON, body: string): string => `<div class="g-callout ${key}"><svg class="icon" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">${CALLOUT_ICON[key]}</svg><span class="k">${key}</span><span class="b">${body}</span></div>`

page({
  path: 'brand/mark.html',
  group: 'Brand',
  title: 'Guren UI — Mark & the red budget',
  css: `.hero{display:flex;gap:36px;align-items:center;margin-top:26px}
.lockup{display:flex;align-items:center;gap:18px;padding:28px 34px;border:1px solid var(--g-line);border-radius:14px}
.lockup.dark{background:${C.dPage};border-color:${C.dLine}}
.lockup .wd{font-size:30px;font-weight:700;letter-spacing:-.01em}
.budget{margin-top:30px}`,
  body: `<div class="doc">
  ${eyebrow('Brand / <b>mark</b>')}
  <h1 class="h">One flame, and a budget for red</h1>
  <p class="sub">The mark is the guren.dev flame (<span style="font-family:var(--g-font-mono);font-size:12px">#FF3C28 → #8B0000</span>). Inside an app, red is the brand and the danger colour at once — so its uses are budgeted.</p>
  <div class="hero">
    <div class="lockup"><span>${flame(56, 'f1')}</span><span class="wd" style="color:${C.heading}">Guren</span></div>
    <div class="lockup dark"><span>${flame(56, 'f2')}</span><span class="wd" style="color:${C.dHeading}">Guren</span></div>
  </div>
  <div class="budget">
    ${callout('note', `One crimson fill per screen — the primary action. The only other red text is a link (accent-text).`)}
    ${callout('rule', `Destructive actions never get a red fill. With a single hue, the fill is reserved for the protagonist; destruction is an <b>outline + explicit verb</b> (“Delete”), and the red fill appears only inside a confirm step.`)}
    ${callout('never', `No flame watermarks or background decoration. No repeating the tick as a border ornament. No gradient text.`)}
  </div>
</div>`,
})

/* ════════════════════════════════════════════════════════════ components ══ */

const ARROW = '<svg class="arrow" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 9h11M10 4.5 14.5 9 10 13.5"/></svg>'
const SEARCH = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="m10.5 10.5 3 3"/></svg>'

interface NoticeContent {
  tone: 'ok' | 'warn' | 'danger'
  title: string
  body?: string
  action?: string
  float?: boolean
}
function notice({ tone, title, body, action, float }: NoticeContent): string {
  const message = body ? `<b>${title}</b><span>${body}</span>` : title
  const close = '<button class="close" aria-label="Close"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m2.5 2.5 9 9m0-9-9 9"/></svg></button>'
  return `<div class="g-notice ${tone}${float ? ' float' : ''}" role="${tone === 'danger' ? 'alert' : 'status'}"><svg class="icon" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">${ICONS[tone]}</svg><div class="text"><div class="msg">${message}</div>${action ? `<a href="#">${action}</a>` : ''}</div>${float ? close : ''}</div>`
}

const badge = (tone: 'ok' | 'warn' | 'danger' | 'neutral', label: string): string => `<span class="g-badge g-badge-${tone}">${label}</span>`

const BTN_ROWS = `<div class="stack">
  <div class="row">
    <button class="g-btn g-btn-primary">Save</button>
    <button class="g-btn g-btn-secondary">Cancel</button>
    <button class="g-btn g-btn-ghost">Revert to draft</button>
    <button class="g-btn g-btn-danger">Delete</button>
  </div>
  <div class="row">
    <button class="g-btn g-btn-sm g-btn-primary">Add</button>
    <button class="g-btn g-btn-sm g-btn-secondary">Duplicate</button>
    <button class="g-btn g-btn-primary" disabled>Save</button>
    <button class="g-btn g-btn-primary" aria-busy="true">Saving</button>
  </div>
</div>`

page({
  path: 'components/buttons.html',
  group: 'Components',
  title: 'Guren UI — Buttons',
  body: `<div class="doc">
  ${eyebrow('Components / <b>buttons</b>')}
  <h1 class="h">Buttons</h1>
  <p class="sub">primary / secondary / ghost / danger plus a small size. The red fill belongs to primary alone — danger being an outline is not decoration, it is how a red-brand app tells destruction from the protagonist.</p>
  ${pair(BTN_ROWS)}
  <p class="note">One primary per screen; in a row of actions, primary sits rightmost. A button is 36px tall, the height of an input beside it. <code>disabled</code> turns neutral, since a faded red still reads as the primary; <code>aria-busy="true"</code> adds the spinner.</p>
</div>`,
})

const INPUT_ROWS = `<div class="stack">
  <div class="g-field">
    <label class="g-label">Title<span class="req">required</span></label>
    <input class="g-input" value="Guren v2.5 release notes">
    <span class="g-help">Up to 100 characters. The URL slug is generated automatically.</span>
  </div>
  <div class="g-field invalid">
    <label class="g-label">Slug</label>
    <input class="g-input" value="release notes!">
    <span class="g-error">Only lowercase letters, digits and hyphens are allowed</span>
  </div>
  <div class="g-field">
    <label class="g-label">Category</label>
    <select class="g-select"><option>Releases</option></select>
  </div>
  <div class="row">
    <label class="g-check"><input type="checkbox" checked><span>Publish</span></label>
    <label class="g-check"><input type="checkbox"><span>Allow comments</span></label>
  </div>
</div>`

page({
  path: 'components/inputs.html',
  group: 'Components',
  title: 'Guren UI — Inputs',
  body: `<div class="doc">
  ${eyebrow('Components / <b>inputs</b>')}
  <h1 class="h">Inputs</h1>
  <p class="sub">Labels are 13px/700; values share the 14px body size. An error marks the field three ways, border, wash and an icon beside the message, so it does not rest on colour alone. It is the shape the 422 field errors from <span style="font-family:var(--g-font-mono);font-size:12px">validateBody()</span> flow into.</p>
  ${pair(INPUT_ROWS)}
  <p class="note">Focus is a 2px <code>--g-focus</code> ring (<code>outline-offset: -1px</code>). A required field says so in a word, not a red asterisk. The ring beats the error border, so the field being fixed is always the loudest thing on screen.</p>
</div>`,
})

const FORM_BODY = `<div class="g-card" style="max-width:460px">
  <div class="g-card-head"><span class="g-card-title">Edit post</span><span class="g-badge g-badge-neutral">draft</span></div>
  <div class="g-card-body stack">
    <div class="g-field invalid">
      <label class="g-label">Title<span class="req">required</span></label>
      <input class="g-input" value="">
      <span class="g-error">Title is required</span>
    </div>
    <div class="g-field">
      <label class="g-label">Body<span class="req">required</span></label>
      <textarea class="g-textarea" rows="3" placeholder="Markdown is supported"></textarea>
    </div>
    <div class="row" style="justify-content:flex-end;gap:10px;margin-top:4px">
      <button class="g-btn g-btn-secondary">Cancel</button>
      <button class="g-btn g-btn-primary">Save</button>
    </div>
  </div>
</div>`

page({
  path: 'components/form.html',
  group: 'Components',
  title: 'Guren UI — Form',
  body: `<div class="doc">
  ${eyebrow('Components / <b>form</b>')}
  <h1 class="h">Form</h1>
  <p class="sub">An edit form on a card. Errors from a 422 sit directly under their fields — no summary box, because an error is read where it happened. The action row is right-aligned, primary rightmost.</p>
  ${pair(FORM_BODY)}
</div>`,
})

const BADGE_ROWS = `<div class="stack">
  <div class="row">
    <span class="g-badge g-badge-ok">published</span>
    <span class="g-badge g-badge-warn">pending</span>
    <span class="g-badge g-badge-danger">failed</span>
    <span class="g-badge g-badge-neutral">draft</span>
  </div>
  <div class="row">
    <span class="g-badge g-badge-ok">migrated</span>
    <span class="g-badge g-badge-warn">waiting</span>
    <span class="g-badge g-badge-neutral">v2.5.0</span>
  </div>
  <div class="row">
    ${badge('ok', '公開中')}
    ${badge('warn', '確認待ち')}
    ${badge('danger', '失敗')}
    ${badge('neutral', '下書き')}
  </div>
</div>`

page({
  path: 'components/badges.html',
  group: 'Components',
  title: 'Guren UI — Badges',
  body: `<div class="doc">
  ${eyebrow('Components / <b>badges</b>')}
  <h1 class="h">Badges</h1>
  <p class="sub">One word of state (published / failed / 下書き) in the body face, so a Japanese label is set like an English one. The dot is currentColor: if the text is readable, so is the indicator.</p>
  ${pair(BADGE_ROWS)}
  <p class="note">ok is the foam family, warn is gold, danger is crimson, everything else is neutral. When four kinds are not enough, grow the label vocabulary, not the palette.</p>
</div>`,
})

const NOTICE_ROWS = `<div class="stack">
  ${notice({ tone: 'ok', title: 'Post published', body: 'Readers can see it now.', action: 'View post' })}
  ${notice({ tone: 'warn', title: 'A draft is past its publish date', body: '“Guren on Cloudflare D1” is still a draft.', action: 'Review' })}
  ${notice({ tone: 'danger', title: '保存できませんでした', body: '接続を確認して、もう一度試してください。', action: 'もう一度試す' })}
  ${notice({ tone: 'danger', title: 'The email or password is wrong' })}
</div>
<div style="margin-top:22px" class="stack">
  ${notice({ tone: 'ok', title: 'Post saved', action: 'Undo', float: true })}
  ${notice({ tone: 'danger', title: 'Could not save', action: 'Try again', float: true })}
</div>`

page({
  path: 'components/notices.html',
  group: 'Components',
  title: 'Guren UI — Notices',
  body: `<div class="doc">
  ${eyebrow('Components / <b>notices</b>')}
  <h1 class="h">Notices</h1>
  <p class="sub">What an app tells the person using it. A tinted surface, an icon whose shape differs per tone (disc, triangle, octagon), a title, one sentence, and the next step as a link. A one-line notice drops the title and keeps the rest.</p>
  ${pair(NOTICE_ROWS)}
  <p class="note"><code>.g-notice.float</code> is the same notice as a toast: on the panel, with the one shadow the kit has, and a close button. Say what happened in the reader's words; the mono keys of <code>guren check</code> belong to callouts.</p>
</div>`,
})

const CALLOUT_ROWS = `<div>
  ${callout('note', `Migrations are applied with <code>bun run db:migrate</code>.`)}
  ${callout('ok', `42 routes checked — controllers and pages all agree.`)}
  ${callout('rule', `Always set <code>keyGenerator</code> in production; the default rate-limit key is Bun-only.`)}
  ${callout('never', `Never trust the <code>X-Testing-User</code> header in production.`)}
</div>`

page({
  path: 'components/callouts.html',
  group: 'Components',
  title: 'Guren UI — Callouts',
  body: `<div class="doc">
  ${eyebrow('Components / <b>callouts</b>')}
  <h1 class="h">Callouts are keyed notes for developers</h1>
  <p class="sub">For documentation, consoles and developer output. The tinted surface and the icon are the ones a notice has; the mono key in front of the text is guren check's: note / ok / rule / never. Each key has its own icon shape (square, disc, triangle, octagon), so it reads without its colour.</p>
  ${pair(CALLOUT_ROWS)}
  <p class="note">A callout states what holds for whoever writes the code: a key, a sentence, no title and no action. What just happened in the app, told to the person using it, is a notice: a title, a sentence and a next step. <code>.g-toast</code>, the ink toast, stays in the sheet for screens already built with it. New screens float a notice.</p>
</div>`,
})

const stat = (label: string, value: string, note: string, bad = false): string => `<div class="g-stat${bad ? ' bad' : ''}"><dt>${label}</dt><dd class="n">${value}</dd><dd class="d">${note}</dd></div>`

const CARD_ROWS = `<div class="stack">
  <dl class="g-stats" style="margin:0">${stat('Posts', '128', '<b>+12</b> this week')}${stat('Queue', '3', '2 workers idle')}${stat('Failed jobs', '1', 'SendDigestJob', true)}</dl>
  <div class="g-card">
    <div class="g-card-head"><span class="g-card-title">Recent deploys</span><a href="#" class="g-act">View all</a></div>
    <div class="g-card-body" style="font-size:13px;color:var(--g-text-2)">2026-08-20 14:32 · <span style="font-family:var(--g-font-mono);font-size:12px">fc22c89</span> · production</div>
  </div>
</div>`

page({
  path: 'components/card.html',
  group: 'Components',
  title: 'Guren UI — Cards',
  body: `<div class="doc">
  ${eyebrow('Components / <b>cards</b>')}
  <h1 class="h">Cards</h1>
  <p class="sub">A panel with a hairline edge and no shadow. Figures share one panel ruled into cells, and only the one that needs somebody takes a tone. A card head carries the title and exactly one thing on the right: a quiet link or a badge.</p>
  ${pair(CARD_ROWS)}
</div>`,
})

const POSTS = [
  { title: 'Guren v2.5 release notes', body: 'Typed forms, and a faster check.', badge: badge('ok', 'published'), date: '2026-08-19' },
  { title: 'Inertia の型付きフォーム', body: 'ルートのスキーマから、入力欄の制限を自動で付ける話。', badge: badge('neutral', '下書き'), date: '2026-08-18' },
]
const PRESS_ROWS = `<div class="g-pressgrid">
${POSTS.map((post) => `  <article class="g-press"><div class="top">${post.badge}<time>${post.date}</time></div><a class="go" href="#">${post.title}</a><p>${post.body}</p><div class="foot"><button class="g-btn g-btn-secondary g-btn-sm" aria-label="Edit ${post.title}">Edit</button>${ARROW}</div></article>`).join('\n')}
</div>`

page({
  path: 'components/press.html',
  group: 'Components',
  title: 'Guren UI — Pressable card',
  body: `<div class="doc">
  ${eyebrow('Components / <b>pressable card</b>')}
  <h1 class="h">Pressable card</h1>
  <p class="sub">A card that opens something. Without a shadow it says so with an arrow and the control-weight edge that inputs and buttons have. Pointing at it darkens the edge, underlines the title and moves the arrow; pressing it takes the raised ground.</p>
  ${pair(PRESS_ROWS)}
  <p class="note">The title is the only link, and its <code>::after</code> covers the card, so a screen reader hears one short name and the whole card still opens it. A second control is a sibling of that link, never inside it, and keeps its own target and focus ring.</p>
</div>`,
})

const TABLE_ROWS = `<div class="g-card"><table class="g-table">
  <thead><tr><th>Title</th><th>Status</th><th>Author</th><th class="num">Views</th><th>Updated</th></tr></thead>
  <tbody>
    <tr><td class="title">Guren v2.5 release notes</td><td><span class="g-badge g-badge-ok">published</span></td><td>Daiki Urata</td><td class="num">4,182</td><td class="id">2026-08-19</td></tr>
    <tr><td class="title">Typed forms with Inertia</td><td><span class="g-badge g-badge-neutral">draft</span></td><td>Daiki Urata</td><td class="num">—</td><td class="id">2026-08-18</td></tr>
    <tr><td class="title">Guren on Cloudflare D1</td><td><span class="g-badge g-badge-warn">pending</span></td><td>Daiki Urata</td><td class="num">903</td><td class="id">2026-08-12</td></tr>
  </tbody>
</table></div>`

page({
  path: 'components/table.html',
  group: 'Components',
  title: 'Guren UI — Table',
  width: 1180,
  body: `<div class="doc">
  ${eyebrow('Components / <b>table</b>')}
  <h1 class="h">Table</h1>
  <p class="sub">Headers are words, 12px/700 in the body face on the raised ground. Numeric columns are mono and right-aligned; dates and IDs are muted mono. The title is the one full-strength column. Below 640px, <code>.stack</code> turns each row into a title with its facts under it.</p>
  ${pair(TABLE_ROWS)}
</div>`,
})

const NAV_ROWS = `<div style="border:1px solid var(--g-line);border-radius:var(--g-r-card);overflow:hidden">
  <div class="g-topbar">
    <span class="g-brand">${flame(22, 'nf')}Guren Blog</span>
    <span class="g-kbd push">⌘K</span>
    <span class="g-avatar">DU</span>
  </div>
  <div class="g-shell">
    <nav class="g-side" style="min-height:250px">
      <p class="sec">Content</p>
      <a href="#" class="active" aria-current="page">Posts</a>
      <a href="#">Categories</a>
      <a href="#">Comments</a>
      <p class="sec">System</p>
      <a href="#">Jobs</a>
      <a href="#">Settings</a>
    </nav>
    <div class="g-main"><span class="g-title bare">Posts</span></div>
  </div>
</div>`

page({
  path: 'components/nav.html',
  group: 'Components',
  title: 'Guren UI — Navigation',
  width: 1240,
  body: `<div class="doc">
  ${eyebrow('Components / <b>navigation</b>')}
  <h1 class="h">Navigation</h1>
  <p class="sub">Topbar plus sidebar. The current place is the ember tick on a neutral ground, so the tick is the only red the nav spends. On a screen where the nav carries it, the page title goes without one (<span style="font-family:var(--g-font-mono);font-size:12px">.g-title.bare</span>). Below 640px the sidebar becomes a row under the topbar.</p>
  ${pair(NAV_ROWS)}
</div>`,
})

const TABS_ROWS = `<div class="stack">
  <div class="g-tabs">
    <a href="#" class="active">Overview</a>
    <a href="#">Revisions</a>
    <a href="#">Comments<span style="margin-left:6px" class="g-badge g-badge-neutral">3</span></a>
  </div>
  <div class="row" style="justify-content:space-between">
    <span style="font-size:12.5px;color:var(--g-text-2)">Showing 21–40 of 128</span>
    <nav class="g-pages">
      <a href="#" aria-label="Previous">←</a><a href="#">1</a><a href="#" class="active" aria-current="page">2</a><a href="#">3</a><a href="#">…</a><a href="#">7</a><a href="#">→</a>
    </nav>
  </div>
</div>`

page({
  path: 'components/tabs.html',
  group: 'Components',
  title: 'Guren UI — Tabs & pagination',
  body: `<div class="doc">
  ${eyebrow('Components / <b>tabs</b>')}
  <h1 class="h">Tabs & pagination</h1>
  <p class="sub">The active tab reuses the title's tick as an underline. Page numbers are mono — they are digits at work. The current page is a neutral key with an edge, so it never competes with the screen's one crimson fill.</p>
  ${pair(TABS_ROWS)}
</div>`,
})

const MODAL_ROWS = `<div class="g-modal">
  <div class="g-modal-head"><span class="g-card-title">Delete this post?</span></div>
  <div class="g-modal-body">This deletes “Guren v2.5 release notes”. It cannot be undone, and the published URL will return 404.</div>
  <div class="g-modal-foot">
    <button class="g-btn g-btn-secondary">Cancel</button>
    <button class="g-btn g-btn-primary">Delete post</button>
  </div>
</div>`

page({
  path: 'components/modal.html',
  group: 'Components',
  title: 'Guren UI — Modal',
  body: `<div class="doc">
  ${eyebrow('Components / <b>modal</b>')}
  <h1 class="h">Modal</h1>
  <p class="sub">The confirm step for destruction — this is where the red fill finally moves to “Delete”. The body says exactly what happens and what will not come back. The button repeats the verb and its object.</p>
  ${pair(MODAL_ROWS)}
  <p class="note">The confirm modal's primary is a red fill because destruction is this screen's protagonist — the one-fill-per-screen budget holds. It is the same crimson-600 as any primary: crimson-500 under white text measures ${cr(C.dangerChip, C.bone)}:1.</p>
</div>`,
})

const CODE_ROWS = `<div class="g-code"><span class="pr">$</span> guren check
<span class="fn">routes</span>     42 checked, 0 drift
<span class="fn">console</span>    7 commands registered
<span class="st">schema</span>     1 warning — posts.published_at is timestamp, expected timestamptz
<span class="cm"># fix: db/schema.ts:18 → timestamp('published_at', { withTimezone: true })</span></div>`

page({
  path: 'components/code.html',
  group: 'Components',
  title: 'Guren UI — Code & terminal',
  body: `<div class="doc">
  ${eyebrow('Components / <b>code</b>')}
  <h1 class="h">The code surface has no theme</h1>
  <p class="sub">ink <span style="font-family:var(--g-font-mono);font-size:12px">${C.ink}</span> is the surface CodeBlock.tsx uses even in light mode, and this kit keeps it identical in both themes. Syntax is the rose-pine colours the docs print code in: foam / gold / iris.</p>
  ${pair(CODE_ROWS)}
  <p class="note">Text on ink is bone <code>${C.bone}</code> (${cr(C.bone, C.ink)}:1). gold marks the one line that needs attention; iris is keywords only. The UI signal colours (ok/warn/danger) and the code syntax colours are cousins with different jobs — never mix them.</p>
</div>`,
})

const EMPTY_ROWS = `<div class="g-empty">
  ${flame(44, 'ef', 0.45)}
  <h3>No posts yet</h3>
  <p>Create your first post and the list will appear here. From the CLI, <span style="font-family:var(--g-font-mono);font-size:12px">bunx guren make:feature Post</span> scaffolds the whole set.</p>
  <button class="g-btn g-btn-primary">Create post</button>
</div>`

page({
  path: 'components/empty.html',
  group: 'Components',
  title: 'Guren UI — Empty state',
  body: `<div class="doc">
  ${eyebrow('Components / <b>empty</b>')}
  <h1 class="h">Empty state</h1>
  <p class="sub">The one place a flame watermark is allowed (44px at 0.45 opacity). Say what is missing and offer exactly one next step. The dashed border is the sign of “nothing here yet” — distinct from any resting card.</p>
  ${pair(EMPTY_ROWS)}
</div>`,
})

/* ═══════════════════════════════════════════════════════════════ patterns ══ */

const SCREEN_CSS = `.screen{border:1px solid var(--g-line);border-radius:14px;overflow:hidden;background:var(--g-page);color:var(--g-text)}
.pair2{display:grid;grid-template-columns:1fr;gap:26px;margin-top:28px}`

page({
  path: 'patterns/login.html',
  group: 'Patterns',
  title: 'Guren UI — Login',
  css: SCREEN_CSS,
  body: `<div class="doc">
  ${eyebrow('Patterns / <b>login</b>')}
  <h1 class="h">Login</h1>
  <p class="sub">The screen make:auth generates. One centered card, one brand lockup, and the only red fill is “Sign in”.</p>
  <div class="pair">
    ${['', 'dark']
      .map(
        (d) => `<div class="pane ${d}" style="padding:0"><div class="g-auth" style="min-height:460px">
      <span class="g-brand">${flame(30, 'lf' + (d || 'l'))}Guren Blog</span>
      <div class="g-card"><div class="g-card-body g-stack">
        <div class="g-field"><label class="g-label">Email</label><input class="g-input" value="daiki@example.com"></div>
        <div class="g-field"><span class="g-label">Password<a href="#" class="g-act end">Forgot your password?</a></span><input class="g-input" type="password" aria-label="Password" value="········"></div>
        <button class="g-btn g-btn-primary">Sign in</button>
      </div></div>
    </div></div>`,
      )
      .join('\n')}
  </div>
</div>`,
})

function crudScreen(idSuffix: string): string {
  const row = (title: string, state: string, views: string, date: string): string =>
    `<tr><td class="title">${title}</td><td>${state}</td><td class="num"${views === '—' ? '' : ' data-unit="views"'}>${views}</td><td class="id">${date}</td><td class="end"><a href="#" class="g-act" aria-label="Edit ${title}">Edit</a></td></tr>`
  return `<div class="screen">
  <div class="g-topbar">
    <span class="g-brand">${flame(22, 'cf' + idSuffix)}Guren Blog</span>
    <span class="g-avatar push">DU</span>
  </div>
  <div class="g-shell">
    <nav class="g-side">
      <p class="sec">Content</p>
      <a href="#" class="active" aria-current="page">Posts</a>
      <a href="#">Categories</a>
      <p class="sec">System</p>
      <a href="#">Jobs</a>
    </nav>
    <div class="g-main">
      <div class="g-bar">
        <span class="g-title bare">Posts</span>
        <span class="g-search">${SEARCH}<span>Search posts</span></span>
        <button class="g-btn g-btn-primary">New post</button>
      </div>
      <div class="g-card">
        <table class="g-table stack">
          <thead><tr><th>Title</th><th>Status</th><th class="num">Views</th><th>Updated</th><th></th></tr></thead>
          <tbody>
            ${row('Guren v2.5 release notes', badge('ok', 'published'), '4,182', '2026-08-19')}
            ${row('Typed forms with Inertia', badge('neutral', 'draft'), '—', '2026-08-18')}
            ${row('Guren on Cloudflare D1', badge('warn', 'pending'), '903', '2026-08-12')}
          </tbody>
        </table>
        <div class="g-foot"><span>Page <b>1</b> of <b>2</b></span><nav class="g-pages"><a href="#" aria-label="Previous">←</a><a href="#" class="active" aria-current="page">1</a><a href="#">2</a><a href="#" aria-label="Next">→</a></nav></div>
      </div>
    </div>
  </div>
</div>`
}

page({
  path: 'patterns/crud.html',
  group: 'Patterns',
  title: 'Guren UI — CRUD index',
  width: 1280,
  css: SCREEN_CSS,
  body: `<div class="doc">
  ${eyebrow('Patterns / <b>crud</b>')}
  <h1 class="h">CRUD index</h1>
  <p class="sub">The index make:feature Post assembles. The nav tick marks the current place, so the page title goes bare. The one red fill is “New post”; Edit repeats on every row, so it stays quiet until it is pointed at.</p>
  <div class="pair2">
    ${crudScreen('l')}
    <div class="dark">${crudScreen('d')}</div>
  </div>
</div>`,
})

function dashScreen(idSuffix: string): string {
  return `<div class="screen">
  <div class="g-topbar">
    <span class="g-brand">${flame(22, 'df' + idSuffix)}Guren Blog</span>
    <span class="g-search push">${SEARCH}<span>Search</span><kbd class="g-kbd">⌘K</kbd></span>
  </div>
  <div class="g-main">
    <span class="g-title">Dashboard</span>
    <dl class="g-stats">
      ${stat('Posts', '128', '<b>+12</b> this week')}
      ${stat('Views, 7 days', '31,204', '<b>+8.4%</b>')}
      ${stat('Queue', '3', '2 workers idle')}
      ${stat('Failed jobs', '1', 'SendDigestJob', true)}
    </dl>
    <div class="g-cols">
      <div class="g-card">
        <div class="g-card-head"><span class="g-card-title">Recent posts</span><a href="#" class="g-act">View all</a></div>
        <table class="g-table">
          <tbody>
            <tr><td class="title">Guren v2.5 release notes</td><td class="end">${badge('ok', 'published')}</td></tr>
            <tr><td class="title">Typed forms with Inertia</td><td class="end">${badge('neutral', 'draft')}</td></tr>
          </tbody>
        </table>
      </div>
      <div class="g-card">
        <div class="g-card-head"><span class="g-card-title">System</span></div>
        <div class="g-card-body g-stack" style="gap:10px">
          ${notice({ tone: 'danger', title: 'SendDigestJob failed 3 times', action: 'View logs' })}
          ${notice({ tone: 'ok', title: 'All 42 routes agree with their pages' })}
        </div>
      </div>
    </div>
  </div>
</div>`
}

page({
  path: 'patterns/dashboard.html',
  group: 'Patterns',
  title: 'Guren UI — Dashboard',
  width: 1280,
  css: SCREEN_CSS,
  body: `<div class="doc">
  ${eyebrow('Patterns / <b>dashboard</b>')}
  <h1 class="h">Dashboard</h1>
  <p class="sub">A ruled panel of figures, a table, notices. Every number is mono, and the only figure with a tone is the one that needs somebody. There is no primary button here — a dashboard is a reading screen; it has no protagonist action.</p>
  <div class="pair2">
    ${dashScreen('l')}
    <div class="dark">${dashScreen('d')}</div>
  </div>
</div>`,
})

/* ══════════════════════════════════════════════════════════════ artefacts ══ */

emit('tokens.css', TOKENS.replaceAll('__FONTS__', 'fonts'))
emit('guren-ui.css', TOKENS.replaceAll('__FONTS__', 'fonts') + '\n' + KIT)

const README = `# Guren UI

Application design system for products built on [Guren](https://guren.dev) —
the app-side sibling of Guren Deck (slides). Generated by \`build.ts\`; do not
edit files in \`dist/\` by hand.

## Files

- \`tokens.css\` — variables only (fonts, colours, geometry, \`.dark\` overrides)
- \`guren-ui.css\` — tokens + the component classes every preview uses
- \`foundations/\` \`brand/\` \`components/\` \`patterns/\` — preview cards
- \`fonts/\` — self-hosted Noto Sans JP + JetBrains Mono (SIL OFL 1.1)

## The decisions

- **Both themes stand on the guren.dev home page's grounds.** Dark is its warm
  near-black (\`#141112\`), light is white panels on a warm paper. Neither is
  red or blue, so crimson is the signal and never the surface. (Until December
  2026 dark was the docs' rose-pine-moon navy, which the docs still ship.)
- **Edges, not shadows.** A resting surface has a hairline edge. \`--g-line\`
  separates; \`--g-line-strong\`, one step stronger, edges what can be pressed or
  typed in. The one shadow belongs to modals and toasts. Figures share one
  panel ruled into cells.
- **The red budget.** crimson-600 fills appear once per screen (the primary
  action). Destructive actions are outline + explicit verb; the red fill moves
  to them only inside a confirm step. A repeated row action, the current page
  number and the current nav item are neutral.
- **Accent text moves per theme, fills do not.** crimson-600 measures
  ${cr(C.accent, C.dPage)}:1 on the dark ground, so dark accent text is a lighter crimson,
  \`${C.dAccentText}\`.
- **One structural device.** The ember tick (3px slice of the logo gradient)
  marks the current place: page title or active nav item, never both.
- **A notice speaks to the person using the app**: a tinted surface, an icon
  whose shape differs per tone, a title, a sentence, one next step. A toast is
  the same notice, floated.
- **A callout speaks to a developer**: the notice's surface and icon, with the
  mono key of \`guren check\` (note / ok / rule / never) in place of a title
  and an action. For docs and consoles.
- **A pressable card is one link.** The title's \`::after\` covers the card, an
  arrow and the control-weight edge say it can be pressed, and a second control
  is a sibling of the link.
- **The code surface has no theme.** ink \`#1a1212\` in light and dark alike,
  with the rose-pine syntax colours the docs print code in.
- **Machine-issued values are mono.** IDs, dates, counts, page numbers.
  Numbers are mono and right-aligned, always. Table headers and badges are
  words, so they are set in the body face, Japanese included.
- **Every text colour clears 4.5:1** on every ground it is printed on; the
  build stops otherwise.
- **Controls are 36px tall**, 44px below 640px wide, so a row lines up.
`
emit('README.md', README)

/* contact sheet at repo root for local review */
const sheet = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Guren UI — contact sheet</title>
<style>
body{margin:0;background:#0c0a0a;font-family:sans-serif;padding:24px}
h1{color:#f5f1f1;font-size:18px}
.c{margin:18px 0}
.c p{color:#b8aeaf;font-family:monospace;font-size:12px;margin:0 0 6px}
iframe{border:1px solid #322c2d;border-radius:8px;background:#fff;width:100%;height:640px}
</style>
</head>
<body>
<h1>Guren UI — ${files.filter((f) => f.path.endsWith('.html')).length} cards</h1>
${files
  .filter((f) => f.path.endsWith('.html'))
  .map((f) => `<div class="c"><p>${f.path}</p><iframe src="dist/${f.path}"></iframe></div>`)
  .join('\n')}
</body>
</html>
`
writeFileSync(join(import.meta.dir, 'sheet.html'), sheet)

cpSync(join(import.meta.dir, 'fonts'), join(OUT, 'fonts'), { recursive: true })

const claude = emitClaudeLayout(
  { cards, tokens: TOKENS.replaceAll('__FONTS__', 'fonts'), kit: KIT, readme: README, docCss: DOC_CSS },
  join(import.meta.dir, 'fonts'),
  join(import.meta.dir, 'dist-claude/project'),
)

console.log(`built ${files.length} files into dist/ and ${claude.length} into dist-claude/`)
for (const f of files) console.log('  ' + f.path)
