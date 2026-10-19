# Portfolio — Pablo Interiano

Static site, no runtime dependencies. Published at https://interiano17.github.io/portfolio/ (English) and `/es/` (Spanish).

## Editing

`index.html` and `es/index.html` are **generated**. Edit the sources and rebuild:

| What | Where |
| --- | --- |
| Page structure | `src/template.html` (uses `{{key}}` placeholders) |
| Every text, both languages | `src/content.js` (keys prefixed `js_` are also available to the browser through `t()`) |
| Styles / behaviour | `css/`, `js/` |

```sh
npm run build   # or: node scripts/build.js
```

Commit the generated pages together with the sources — GitHub Pages serves them as-is.

## Assets

- **CV:** drop `cv/Pablo-Interiano-CV-en.pdf` and/or `cv/Pablo-Interiano-CV-es.pdf`, then rebuild. The CV buttons (navbar, hero, mobile menu, palette) appear only when a PDF exists.
- **Photo:** `img/profile.jpg`, portrait 3:4. Until it exists the hero shows a placeholder.
- **Fonts:** self-hosted in `fonts/` (Instrument Sans, JetBrains Mono — SIL OFL).
