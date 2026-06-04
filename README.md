# my-react

A React clone built from scratch in TypeScript, for learning how React works under the hood.

> **Status:** Phase 0 — `createElement` (virtual DOM) and `render` (DOM renderer) working.
> Full roadmap in [plan.md](plan.md).

## How it works

- **`src/react.ts`** — the core: `createElement(type, props, ...children)` builds a virtual-DOM tree.
- **`src/react-dom.ts`** — the renderer: `render(element, container)` turns that tree into real DOM.
- **`src/index.ts`** — public API (barrel).
- Built with esbuild into a single global bundle (`dist/my-react.js` → `window.MyReact`).
- **`react-user/`** — a demo app that consumes the build.

## Commands

```bash
npm install        # install dev dependencies (esbuild, typescript)
npm run build      # bundle src/ -> dist/my-react.js
npm run typecheck  # type-check with tsc (esbuild does not type-check)
```

## Run the demo

```bash
npm run build
```

Then open `react-user/index.html` in your browser (just double-click it — no server needed).

You should see the demo rendered by your own React.

## License

ISC