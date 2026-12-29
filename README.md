# guren-ui

Application design system for products built on [Guren](https://guren.dev) —
the app-side sibling of guren-deck (talk slides). Published to a Claude Design
system project so agents and designers can build Guren apps that look like
Guren.

## Build

```bash
bun build.ts
```

Everything is generated into `dist/` by the single generator in `build.ts`:
21 preview cards, `tokens.css` (variables only), `guren-ui.css` (variables +
component classes), and a local contact sheet at `sheet.html` for reviewing
all cards at once (serve the repo root statically; the cards load `dist/`).
`dist/` is not committed — it is fully reproducible from this repo.

`fonts/` is vendored source, not build output (Noto Sans JP + JetBrains Mono,
both SIL OFL 1.1 — the licence texts travel with the files). The generator
copies it into `dist/fonts/` so a clean build cannot leave the `@font-face`
rules pointing at nothing.

## Layout

| Path | What it is |
| --- | --- |
| `build.ts` | The whole system. Tokens, the component kit, every card. |
| `fonts/` | Vendored woff2 + the OFL licence texts. |
| `dist/` | Generated. This is what gets uploaded. |
| `dist/README.md` | The design system's own documentation, generated too. |

Each preview is standalone — the tokens and component classes are inlined into
every HTML file — so a card renders without resolving any relative asset
except its fonts.

## Where the design comes from

Every value traces to a surface the project already ships: the crimson scale in
`web/resources/css/app.css`, the warm grounds of the guren.dev home page, the
flame gradient in `web/public/logo.svg`, the terminal surface `#1a1212` from
`CodeBlock.tsx`, and the rose-pine colours the docs print code in.

Decisions worth knowing before changing anything:

- **Both themes stand on the home page's grounds.** Dark is its warm near-black
  (`#141112`), light is white panels on a warm paper. Neither is red or blue, so
  crimson is the signal and never the surface. The docs keep their navy dark
  theme; the two no longer match.
- **Edges, not shadows.** A resting surface has a hairline edge. `--g-line`
  separates; `--g-line-strong`, one step stronger, edges what can be pressed or
  typed in. The one shadow belongs to modals and toasts.
- **The red budget.** One crimson-600 fill per screen — the primary action.
  Destructive actions are outline + explicit verb; the red fill moves to them
  only inside a confirm step. A repeated row action, the current page number
  and the current nav item are neutral.
- **Accent text moves per theme, fills do not.** crimson-600 is too dim as text
  on the dark ground, so dark accent text is a lighter crimson, `#ff8a80`.
- **One structural device.** The ember tick (a 3px slice of the logo
  gradient) marks the current place: page title or active nav item, never
  both at once.
- **A notice speaks to the person using the app**: a tinted surface, an icon
  whose shape differs per tone, a title, a sentence, one next step. A toast is
  the same notice, floated.
- **A callout speaks to a developer**: the diagnostic row (note / ok / rule /
  never), the shape of `guren check` output, for docs and consoles.
- **A pressable card is one link**, stretched over the card. A second control is
  a sibling of that link, never inside it.
- **The code surface has no theme** — ink `#1a1212` in light and dark alike.
- **Machine-issued values are mono**: IDs, dates, counts, page numbers. Numbers
  are mono and right-aligned, always. Table headers and badges are words, so
  they are set in the body face, Japanese included.
- **Every text colour clears 4.5:1** on every ground it is printed on;
  `build.ts` stops otherwise.

## Publishing

The bundle is pushed to a Claude Design system project (`Guren UI`) with the
DesignSync tool: finalize a plan over `dist/`, then write the files. Fonts
also need registering through the pane's own **Upload fonts** control —
writing them into `fonts/` does not populate the pane's font registry.

## License

MIT for everything in this repo except `fonts/`, which is distributed under
the SIL Open Font License 1.1 (see `fonts/LICENSE-*.txt`).
