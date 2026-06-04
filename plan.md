# my-react — Roadmap to a Full React Library

> A phase-by-phase plan for building React from scratch, in TypeScript, **by hand**, understanding every layer.
> This document was designed to be built incrementally: every phase is independently buildable and **verifiable in the browser** before you move on.

---

## Vision

Reimplement React end to end — from `createElement` to fiber, hooks, a synthetic event system, context, concurrent rendering, and server-side rendering — as a learning project where *you write all the code*. The goal is not feature-parity for production use; it's to **understand how React actually works** by rebuilding it, one verifiable layer at a time.

## Guiding principles

1. **Core vs renderer separation.** `react` (core: `createElement`, hooks, component model) never touches the DOM. `react-dom` (renderer) is the only place `document` appears. This split is what lets React target browsers, native, canvas, and strings — preserve it.
2. **Every phase is observable.** Each phase ends with something you can *see* or *click* in `react-user/index.html`. If you can't verify it in the browser, the phase isn't done.
3. **Build the cheap thing first, optimize later.** Get correct behavior with simple code, then restructure (e.g. recursive render → fiber) once you understand why.
4. **Incremental & reversible.** Small milestones, frequent `npm run build` + `npm run typecheck`, reload, confirm.

## How to use this plan

- Phases are ordered so each builds on the last. **Two tracks run in parallel:** the **JSX compiler** (Phase 3) only needs a stable `createElement`, and **dev-mode warnings** (Phase 18) can be added incrementally.
- Each phase lists: **Goal · Why · Concepts · What to build · Milestones · Acceptance criteria · Pitfalls · Real-React mapping**.
- The big architectural turning point is **Phase 4 (Fiber)** — everything before it is simple recursion; everything after (reconciliation, hooks, concurrency) depends on the fiber restructure.

## Current status

| | Phase | State |
|---|---|---|
| ✅ | **Phase 0 — Foundation: `createElement` + `render`** | **Done** |
| 🔜 | Phase 1 onward | Planned (this document) |

**Phase 0 (already built):** `createElement(type, props, ...children)` builds the virtual-DOM object tree (raw text normalized into `TEXT_ELEMENT` nodes). `render(element, container)` recursively walks that tree and creates real DOM via `document.createElement` / `createTextNode` / `appendChild`. Bundled by esbuild into an IIFE global (`dist/my-react.js` → `window.MyReact`) and consumed by `react-user/` over `file://`. **Known gaps Phase 1 fixes:** the naive `domNode[key]=value` prop loop (events, `className`, `style` don't work correctly), and there is no diffing yet (render only ever *creates*).

---

## Phase map

| # | Phase | Difficulty | Unlocks |
|---|-------|-----------|---------|
| 1 | Harden the Baseline | 🟡 Intermediate | Turn the naive `domNode[key]=value` renderer and the children-as-sibling element shape into a correct, well-sp… |
| 2 | Function Components | 🟢 Beginner | Teach the renderer to detect `typeof element.type === "function"`, invoke it with its props (plus children), a… |
| 3 | Build Your Own JSX Compiler _(PARALLEL TRACK)_ | 🟠 Advanced | Let the developer WRITE JSX that compiles down to their existing MyReact.createElement calls — first by config… |
| 4 | Fiber Architecture and the Incremental Work Loop | 🟠 Advanced | Replace the single recursive render() with a fiber tree processed by an interruptible work loop (render phase)… |
| 5 | Reconciliation | 🟠 Advanced | Replace the one-shot create-only `render` with a fiber-tree reconciler that diffs the new vdom against the pre… |
| 6 | Normalize the Child Data-Shape | 🟡 Intermediate | Make createElement and render handle children of ANY shape — nested arrays, iterables, numbers/strings, null/f… |
| 7 | The Unwinding Engine | 🟠 Advanced | Build the reconciler's throw/catch-and-unwind mechanism so a value thrown during render walks up the fiber ret… |
| 8 | useState on top of the fiber reconciler | 🟠 Advanced | Add a useState hook to the core (react.ts) and wire setState-triggered re-renders into the fiber renderer (rea… |
| 9 | useEffect | 🟠 Advanced | Add a useEffect hook that schedules side-effects to run AFTER commit, re-runs them only when a dependency arra… |
| 10 | Context | 🟠 Advanced | Add a context system so any descendant can read the nearest provider's value during render without prop-drilli… |
| 11 | Round out the hook set on the fiber machinery | 🟠 Advanced | Extend the existing hooks-on-fiber dispatcher so a single linked list of hook objects on each function fiber p… |
| 12 | A Real Event System | 🟡 Intermediate | Replace the broken `domNode[key] = value` prop loop so that `onClick`-style handlers actually fire, first via … |
| 13 | Form Controls & the Controlled-Input Feedback Loop | 🟡 Intermediate | Teach the renderer to apply input/textarea/select value & checked as live DOM properties (re-asserted on every… |
| 14 | dangerouslySetInnerHTML _(PARALLEL-ish)_ | 🟡 Intermediate | Add the dangerouslySetInnerHTML={{ __html }} prop so a DOM node's contents come from a raw HTML string (set vi… |
| 15 | SVG/MathML Namespacing and the Attribute-Name Mapping Table | 🟡 Intermediate | Make render() create namespaced DOM nodes for SVG/MathML and route props through a correct property-vs-setAttr… |
| 16 | Refs, Fragments, and Portals | 🟡 Intermediate | Add ref forwarding/attachment (object + callback refs, forwardRef, useImperativeHandle), Fragments that render… |
| 17 | Class Components, Lifecycle, and Error Boundaries | 🟠 Advanced | Add a stateful Component/PureComponent base class with this.props/this.state/this.setState and the full lifecy… |
| 18 | Dev-Mode Warning Subsystem _(INCREMENTAL)_ | 🟡 Intermediate | Add a production-strippable __DEV__ warning layer that surfaces key/nesting/prop/controlled-input mistakes and… |
| 19 | Concurrent Core | 🔴 Expert | Replace the ad-hoc work loop with a cooperative priority scheduler that makes rendering interruptible and rest… |
| 20 | Server-Side Rendering and Hydration | 🟠 Advanced | Add a DOM-free renderToString that emits HTML from the existing vdom, and a hydrateRoot that adopts that serve… |
| 21 | Productionize | 🟠 Advanced | Turn my-react from a single IIFE demo into a tested, multi-format (ESM + CJS + .d.ts) npm package with a react… |

---

## Phase 1 — Harden the Baseline: Correct Prop Application, Reserved Props, and a Clean Element Shape

**🟡 Intermediate** · _4-7 focused hours (roughly a half to full day); the setProp decision tree and the createElement key/ref extraction are the substantive parts, the rest is verification._

**Goal.** Turn the naive `domNode[key]=value` renderer and the children-as-sibling element shape into a correct, well-specified baseline that applies props the way the DOM actually wants them and reserves `key`/`ref` for later phases.

> 📌 **Fold minimal events in here:** wire `on*` props via `addEventListener` so `onClick` fires from this phase onward — many later phases assume a clickable demo. (Root-level event *delegation* is a later upgrade, Phase 12.)

**Why this phase.** Everything after this phase (function components, reconciliation/diffing, hooks, your own JSX transform) reads and writes props and walks the element tree. If the prop layer is wrong (onClick set as a property instead of a listener, `class` ignored because the DOM property is `className`, `style` object stringified to `[object Object]`) and the element shape is ad hoc (children as a sibling of props, redundant raw-string handling in render), every later phase inherits and amplifies those bugs. A diffing phase in particular needs ONE canonical place to "apply the difference between old props and new props" — that function does not exist yet, and `domNode[key]=value` cannot express "remove this prop" or "swap this event handler." This phase pays down that debt and produces a single, reusable prop-application path plus a stable element contract, so later phases add behavior instead of fighting the foundation.

### Concepts to learn
- DOM properties vs HTML attributes (node.className vs setAttribute('class'), node.htmlFor vs for, the id property vs attribute)
- Event handling via addEventListener('click', fn) and why React-style onClick props are NOT real DOM properties
- Boolean attributes/properties (disabled, checked, selected) and the difference between presence-based attributes and live properties
- The CSSStyleDeclaration object and setting node.style.<camelCaseProp>
- Why React reserves `key` and `ref` and removes them from the props passed to the DOM
- value/checked as 'controlled' live properties that the user can mutate out from under you
- The tradeoff of nesting children inside props (React's actual shape: props.children) vs keeping children as a separate field
- Single-responsibility: isolating prop application into a function so a future reconciler can diff old vs new props in one place

### What to build
- **src/react-dom.ts: setProp(domNode, key, value)** — New helper holding the prop-application DECISION TREE. Order of checks: (1) if key is reserved (key/ref/children) -> return, defensively; (2) if key starts with 'on' -> domNode.addEventListener(key.slice(2).toLowerCase(), value); (3) if key === 'className' || key === 'class' -> domNode.className = value; (4) if key === 'htmlFor' -> domNode.htmlFor = value; (5) if key === 'style' && typeof value === 'object' -> Object.assign(domNode.style, value); (6) if key === 'value' || key === 'checked' -> set as a live PROPERTY domNode[key] = value; (7) if typeof value === 'boolean' (disabled/checked-like) -> set as property domNode[key] = value so false removes it; (8) else -> domNode.setAttribute(key, value). This replaces the (domNode as any)[key]=value loop.
- **src/react-dom.ts: applyProps(domNode, props)** — Thin wrapper that iterates props and calls setProp per entry; render() calls this instead of the inline for-loop. Keeps render() readable and gives the future reconciler one entry point.
- **src/react-dom.ts: removeProp(domNode, key, value)** — The inverse of setProp (on* -> removeEventListener with the SAME fn reference; style -> clear listed keys; else removeAttribute / set property to null|false|''). No caller yet on purpose; add a comment that the diffing phase will combine setProp+removeProp into updateDom(prev, next). Defining it now forces the listener-reference decision early.
- **src/types.ts: MyElement.key and MyElement.ref** — Add optional `key?: string | number` and `ref?: any` to the MyElement interface so the extracted reserved props have a typed home and the renderer/reconciler can read element.key later.
- **src/react.ts: createElement reserved-prop extraction** — Destructure key/ref off props: `const { key, ref, ...rest } = props ?? {}` and return `{ type, key, ref, props: rest, children: [...] }`. element.props NEVER contains key/ref, so applyProps/setProp never see them. children handling stays as-is (map raw children through createTextElement).
- **src/react.ts: children-in-props decision comment** — A short documented decision (recommendation: KEEP children as a separate canonical field for this project, since it keeps render()'s tree walk simple; note that real React stores them at props.children and that a future JSX-transform phase can still target this shape). No structural code change to children.
- **src/react-dom.ts: render() cleanup** — Delete the `typeof element === 'string' || typeof element === 'number'` branch (createElement already normalizes raw children to TEXT_ELEMENT), and add an invariant comment: 'render assumes children are normalized by createElement.' Swap the prop for-loop for applyProps.

### Milestones
1. Audit the current bug: in react-user/main.js add an onClick and a className to the existing div, run `npm run build`, open react-user/index.html via file://, and confirm in DevTools that onClick does NOTHING and class is missing (the element has an `onclick` JS property set to the function and no class attribute). This makes the problem concrete before fixing it.
2. In src/react-dom.ts, write setProp(domNode, key, value) with the decision tree (reserved keys skip; on* -> addEventListener; className/class; htmlFor; style object; value/checked; boolean props; else setAttribute). Build + typecheck.
3. Replace the `for (const key in element.props)` loop in render() with applyProps(domNode, element.props) that calls setProp per key. Rebuild, reload the demo, confirm onClick now fires and className/style/disabled/htmlFor all render correctly in DevTools.
4. Add removeProp(domNode, key, value) as the inverse (no caller yet) and write a one-line comment that the upcoming diffing phase will use setProp/removeProp together as updateDom. This locks the listener-reference decision now.
5. In src/types.ts add optional `key` and `ref` to MyElement.
6. In src/react.ts, in createElement, destructure key and ref out of props (`const { key, ref, ...rest } = props ?? {}`) and store them as element.key/element.ref, passing only rest as element.props so setProp never sees key/ref. Verify by passing key/ref in the demo and confirming they are NOT applied to the DOM node.
7. Decide the children-in-props question: write a short comment in src/react.ts recording the decision (recommended: keep children as a separate canonical field for this project; explain real React nests them in props.children). Do NOT change the renderer's reading of element.children.
8. Remove the redundant raw string/number branch from render() (createElement already wraps raw children in TEXT_ELEMENT). Rebuild, reload, confirm text still renders.
9. Run `npm run typecheck` clean and `npm run build` clean. Do a final demo pass: click handler fires, styles apply, disabled input is disabled, label[for] associates, key/ref are absent from the DOM.

### Acceptance criteria (verify before moving on)
- Clicking the demo element triggers the onClick handler (alert or console.log fires) — proving onClick became addEventListener('click', fn), not a stray `onclick` property assignment.
- In DevTools Elements panel, the rendered <div> shows `class="..."` (from className) and an inline `style="..."` matching the style object — not a literal `[object Object]`.
- A demo <input> with disabled renders as actually disabled (greyed out, not focusable); a <label htmlFor="id"> produces `for="id"` and clicking the label focuses the input.
- Passing `key` and `ref` props results in NO `key`/`ref` attribute or property on the DOM node (inspect in DevTools), and element.key/element.ref are populated on the vdom object (verify via console.log of the created element).
- Raw text children still render correctly after the string/number branch is deleted from render() (the 'Hello from my-react!' text appears).
- `npm run typecheck` exits 0 and `npm run build` produces dist/my-react.js with no errors; the demo loads over file:// with the existing two-<script> setup unchanged.

### Pitfalls
- Event name casing: `onClick`.slice(2).toLowerCase() === 'click' works, but `onDoubleClick` -> 'doubleclick' is WRONG (DOM wants 'dblclick'). For this phase, document that the simple lowercase scheme covers common events and note the gap; do not over-engineer a mapping table yet.
- Losing the listener reference: addEventListener(type, fn) requires the SAME function reference to removeEventListener. If you ever recreate handlers, removeProp must use the original. This is exactly why removeProp is defined now even with no caller — it forces you to confront where the reference lives before the diffing phase needs it.
- `class` vs `className`: setting domNode.class does nothing (no such property); you must set domNode.className OR setAttribute('class', ...). Test both the 'className' key and a 'class' alias if you support it.
- style as a string vs object: real React/JSX uses an object (style={{color:'red'}}). Object.assign(domNode.style, obj) works for camelCase keys; a string value would need domNode.style.cssText. Decide you only support the object form and ignore/throw on strings, but be explicit — a string would silently produce a useless style object key.
- value/checked are live properties, not attributes: setAttribute('value', x) only sets the DEFAULT value; the user typing changes the property, not the attribute. Set them as properties now so controlled-input behavior in a later phase isn't built on a broken foundation.
- Reserved-prop leakage: even though createElement strips key/ref, make setProp ALSO defensively skip key/ref/children, so neither layer alone is load-bearing and a hand-built element object can't pollute the DOM.
- Deleting the string/number branch prematurely: this is only safe BECAUSE createElement maps raw children through createTextElement. If a future code path ever calls render() with a raw string directly, it will hit the null/boolean guard and silently drop it. Add the invariant comment 'render assumes children are already normalized by createElement.'
- esbuild does not type-check: a wrong `(domNode as any)` cast will build fine and fail silently in the browser. Run `npm run typecheck` after every step, not just `npm run build`.
- TEXT_ELEMENT nodes have no props to apply: ensure applyProps/setProp are never called on the text branch (nodeValue is read directly via document.createTextNode), or you'll try to setAttribute('nodeValue') on a Text node, which has no such method.

### How this maps to real React
"setProp/applyProps maps to react-dom's DOM property layer: setValueForProperty / setValueForAttribute (today in react-dom-bindings/src/client/DOMPropertyOperations.js) and the per-element logic in setInitialDOMProperties. React classifies each prop as property/attribute/boolean/special-case via a registry (historically DOMProperty); your decision tree is a hand-rolled miniature of that registry. The on*->addEventListener mapping corresponds to React's synthetic event system, with the key difference that real React does NOT addEventListener per node — it attaches a SINGLE delegated listener at the React root and dispatches synthetic events (worth flagging as the 'real' approach the developer could build later). removeProp plus the future updateDom(prevProps, nextProps) is exactly react-dom's commitUpdate / updateProperties — the function the commit phase calls to apply a fiber's prop diff. Reserving key/ref and pulling them off props mirrors React's createElement / jsx-runtime jsx(), which extract config.key and config.ref into element.key/element.ref and never pass them through props — key feeds the reconciler's keyed child diffing and ref is handled in commit, never written to the DOM. classNAME/htmlFor exist in React because class/for collide with reserved words and DOM property names, the same reason you special-case them. The children-in-props decision maps to React's element shape where children live at props.children; keeping them as a separate field here is a deliberate simplification — call that divergence out explicitly."

<details><summary>Depends on</summary>

- Existing createElement + render baseline (src/react.ts, src/react-dom.ts, src/types.ts, esbuild IIFE build, file:// demo)

</details>

<details><summary>References</summary>

- https://react.dev/reference/react/createElement
- https://github.com/facebook/react/blob/main/packages/react-dom-bindings/src/client/DOMPropertyOperations.js
- https://pomb.us/build-your-own-react/
- https://react.dev/learn/responding-to-events
- https://developer.mozilla.org/en-US/docs/Web/API/Element/setAttribute

</details>

---

## Phase 2 — Function Components: rendering `type` when it's a function

**🟢 Beginner** · _2-4 hours_

**Goal.** Teach the renderer to detect `typeof element.type === "function"`, invoke it with its props (plus children), and recurse on the single element it returns — unlocking composition and reusable components.

> 📌 A component may eventually return an array / Fragment of siblings — that general case is handled in Phase 6 (Children Normalization); keep this phase to the single-returned-element case.

**Why this phase.** why

### Concepts to learn
- A component is just a function: props in, one vdom element out — there is no class, no lifecycle, nothing magic yet
- Composition: a component's returned element can itself contain other components, so render recurses through function types the same way it recurses through host children
- The 'single root element' rule and WHY it exists in a pre-fiber renderer: render() appends exactly one subtree per element, and a bare function can only return one value
- props vs children in THIS codebase: createElement keeps children as a separate argument list, not inside props — so the component-calling convention must decide how the function receives children
- defaultProps as a simple merge step (props = { ...Component.defaultProps, ...props }) and why it runs at call time
- The implicit 'currently-rendering component' notion: calling the function is the exact seam where hooks will later read/write per-component state

### What to build
- **New branch in render() in src/react-dom.ts** — Insert a `if (typeof element.type === "function")` block BEFORE the existing `document.createElement(element.type as string)` line (currently line 21). The existing string/number, null/boolean, and TEXT_ELEMENT guards stay above it. This branch is the entire feature on the renderer side.
- **A `renderComponent`-style call convention** — Inside the new branch: build the argument the component receives. Two readable options — (a) call `element.type(element.props ?? {})` and pass children via a `children` key you fold in, or (b) call `element.type({ ...element.props, children: element.children })`. Pick ONE and document it. Then capture `const childElement = element.type(propsForComponent);` and recurse: `render(childElement, container);` then `return;`. Note: it appends to the SAME container the component element was being rendered into — the component itself produces no DOM node, only its returned subtree does.
- **defaultProps merge (optional, small)** — Before calling, compute `const props = { ...(element.type as any).defaultProps, ...element.props };`. Spreading defaultProps first and actual props second means caller-supplied props win. This is a function-call-time merge, not a createElement-time one.
- **A TypeScript helper type for components in src/types.ts** — Add e.g. `export type MyComponent = (props: Record<string, any>) => MyElement;` and optionally narrow MyElement['type'] usage. Keep `type: string | Function` working, but the alias documents the intended shape and gives the function branch a name to assert against (`(element.type as MyComponent)(props)`).
- **Demo components in react-user/main.js** — Define plain functions like `function App(props) { return createElement('div', { id: 'box' }, createElement(Greeting, { name: 'world' }), createElement(Card, null, createElement('p', null, 'I am a child'))); }`, a `Greeting` that reads `props.name`, and a `Card` that renders `props.children` (or the children arg, per the chosen convention). Then `render(createElement(App, null), document.getElementById('root'))`. This exercises composition, props, children, and nesting.
- **(Optional) defaultProps demo** — Give `Greeting` a `Greeting.defaultProps = { name: 'stranger' }` and render one `createElement(Greeting, null)` to SEE the default appear.

### Milestones
1. Read src/react-dom.ts and locate the exact line `const domNode = document.createElement(element.type as string);` (line 21). Confirm the order of the existing guards (null/boolean, string/number, TEXT_ELEMENT) so you insert the function branch in the right place.
2. In src/types.ts, add `export type MyComponent = (props: Record<string, any>) => MyElement;` so the function branch has a named type to cast to. Run `npm run typecheck` — should still pass with zero changes to behavior.
3. In src/react-dom.ts, add the function branch directly ABOVE the createElement line: `if (typeof element.type === "function") { ... }`. Inside, pick and implement ONE call convention. Start with the simplest: `const childElement = (element.type as MyComponent)(element.props ?? {}); render(childElement, container); return;` Build (`npm run build`) and open react-user/index.html via file:// — existing host-only demo must STILL render identically (no components used yet, so the branch is never hit).
4. Decide and implement how children reach the component. Recommended: pass `{ ...element.props, children: element.children }` so a component can read `props.children`. Update the branch accordingly and re-build.
5. Rewrite react-user/main.js to define a top-level `App` function component and render it via `render(createElement(App, null), root)`. Re-build, reload file://. The page should look the same as before but now be produced by a component.
6. Add a child component `Greeting` that reads `props.name`, used as `createElement(Greeting, { name: 'world' })` inside App. Re-build, reload — confirm the name string appears, proving props flow into the function.
7. Add a `Card` component that renders `props.children`, used as `createElement(Card, null, createElement('p', null, 'child text'))`. Re-build, reload — confirm nested child content appears, proving children flow through and that a component composes other elements.
8. (Optional) Add `Greeting.defaultProps = { name: 'stranger' }` and the defaultProps merge in the branch. Render one `createElement(Greeting, null)` and confirm 'stranger' shows. Re-build, reload.
9. Run `npm run typecheck` once more to confirm the `MyComponent` cast and any props typing are clean. Add a one-line code comment in the branch noting 'this call is the future seam for the currently-rendering component / hooks'.

### Acceptance criteria (verify before moving on)
- Opening react-user/index.html via file:// renders a tree that is now produced by calling a top-level `App` function component (not a hand-built host tree), and visually matches/extends the previous output.
- A `Greeting`-style child component receives a prop (e.g. name='world') and the value is visible on the page — proving props are passed into the function.
- A `Card`-style component renders `props.children`, and child elements passed to `createElement(Card, null, <p>...)` appear nested inside it on the page — proving children compose through a component.
- Inspecting the DOM (devtools Elements panel) shows NO wrapper element for the component itself — the component contributes only the DOM of its returned subtree, confirming components are transparent in the output tree.
- `npm run typecheck` passes; `npm run build` produces dist/my-react.js with no errors.
- (If implemented) Rendering a component with no prop falls back to its defaultProps value, visible on the page.
- The existing pure-host-element rendering path is unchanged (a tree of only 'div'/'h1'/'p' still renders identically).

### Pitfalls
- Putting the function branch in the WRONG place: it must go ABOVE `document.createElement(element.type as string)` (line 21). If it's below, `createElement` receives a function and throws / produces a bogus `<function...>` element.
- Forgetting `return;` after `render(childElement, container);`. Without it, control falls through into the host-element code and tries `document.createElement(aFunction)`, corrupting the output.
- Passing the wrong thing into the component. In THIS codebase children are a SIBLING of props (see src/react.ts: `children` is its own array, NOT `props.children`). If you naively do `element.type(element.props)` the component can never see its children. You must explicitly fold children in (e.g. `{ ...element.props, children: element.children }`) or pass them as a second arg — and then be consistent everywhere.
- `element.props` can be `null` (createElement allows `props: Record<string,any> | null`). Calling `{ ...null }` is fine, but `element.props.name` inside a component will throw if you pass `null` straight through. Default to `{}` (or merge into an object) before the component reads it.
- Assuming a component can return an array or multiple roots. The renderer recurses on ONE returned element; returning several siblings (no Fragment yet) will silently render only the first or be a type error. Reinforce the single-root rule; Fragments/arrays are a later phase.
- Children-as-render-prop confusion: `props.children` here is an ARRAY (createElement collects `...children`), so a component must iterate or pass the whole array to a host element's children — not treat it as a single element.
- esbuild does NOT type-check (per package.json there's a separate `typecheck` script). The build can succeed while a `null` deref or a bad cast lurks — always run `npm run typecheck` after touching the branch, and remember you must re-run `npm run build` before reloading file:// or you'll be testing stale dist.
- defaultProps merge order: spread `defaultProps` FIRST then real props (`{ ...defaultProps, ...props }`) so explicit props override. Reversing it makes defaults clobber real values.
- Recursion / infinite loop risk: if a component returns `createElement(SameComponent, ...)` with no base case it loops forever (stack overflow) — same as real React, just call it out so the developer recognizes the symptom.

### How this maps to real React
In real React, `<App/>` compiles to createElement(App, props) where `.type` is the function; the reconciler dispatches on `typeof type`: strings go to host createInstance, functions are called via renderWithHooks. This phase is a recursion-based flattening of that begin-work dispatch. The children-folding reproduces React's real convention of putting children inside props.children; defaultProps is a real (now-deprecated-for-function-components) mechanism resolved at element/call time; the component-call line is precisely where React establishes currentlyRenderingFiber for hooks — but no fiber/hooks are implemented here, only the seam.

<details><summary>Depends on</summary>

- Host-element rendering (current render() in src/react-dom.ts)
- createElement / vdom shape (src/react.ts, src/types.ts)
- esbuild IIFE build + file:// demo verification flow

</details>

<details><summary>References</summary>

- https://github.com/facebook/react — react-reconciler/src/ReactFiberBeginWork.js (host vs function component dispatch)
- https://github.com/facebook/react — react-reconciler/src/ReactFiberHooks.js (currentlyRenderingFiber, renderWithHooks)
- https://pomb.us/build-your-own-react/ (Didact: function components step, same pre/early-fiber framing)
- https://react.dev/reference/react/Component#static-defaultprops (defaultProps semantics)

</details>

---

## Phase 3 — Build Your Own JSX Compiler (esbuild quick-win, then a hand-written lexer/parser/codegen)

**🟠 Advanced** · _3-6 days: ~1-2 hours for the esbuild quick-win + Fragment, then 2-4 focused days for the hand-written lexer/parser/codegen and esbuild-plugin integration, plus ~half a day for the automatic-runtime + TypeScript JSX typing track._ · 🔀 **PARALLEL TRACK**

**Goal.** Let the developer WRITE JSX that compiles down to their existing MyReact.createElement calls — first by configuring esbuild, then by hand-building a real JSX tokenizer, parser, and code generator wired into the build.

> 📌 Depends only on a stable `createElement` signature, so you can start it any time after Phase 2 — it does not block the fiber/hooks line. This is your stated stretch goal.

**Why this phase.** Right now react-user/main.js is written by hand as deeply nested createElement(...) calls — the exact verbose pain that JSX was invented to remove. This phase removes that pain AND teaches the single most "magical" part of the React toolchain: JSX is not part of React or the DOM, it is pure syntax sugar that a compiler rewrites into function calls. The quick-win (esbuild jsxFactory) proves that point in five minutes and unblocks every later phase (components, hooks, reconciliation) from being demoed in readable JSX. The deep exercise (writing the lexer/parser/codegen yourself) demystifies how Babel/esbuild/tsc actually turn <div id="x">{a}</div> into a function call — tokens, an AST, and a tree-walking emitter — which is foundational compiler knowledge. It is a true parallel track: it only depends on a stable createElement(type, props, ...children) signature (already frozen in src/react.ts) and touches the build/tooling, not the runtime, so it can proceed alongside reconciliation work without conflict.

### Concepts to learn
- JSX is syntax sugar, not a runtime feature: a compiler rewrites it into function calls before the browser ever sees it
- Classic runtime vs automatic runtime: <div/> -> createElement("div", props, ...children) vs jsx("div", {...props, children}) imported from a jsx-runtime module
- Compiler pipeline: source text -> tokens (lexer/tokenizer) -> AST (parser) -> output code (code generator), the same shape every transpiler uses
- Tokenizing JSX's context-sensitive grammar: when < starts a tag vs is a less-than operator, and how JS expressions inside {} are a different sublanguage
- Recursive-descent parsing: one function per grammar rule (parseElement, parseAttributes, parseChildren), and how recursion mirrors nesting
- How attributes, {expressions}, spread {...props}, text children, fragments <>...</>, and self-closing tags each map to pieces of a createElement call
- esbuild plugins (onLoad) and transform options as the integration point for a custom transform
- TypeScript JSX typing: the jsx tsconfig option, jsxFactory/jsxFragmentFactory, JSX.IntrinsicElements, JSX.Element, and the react/jsx-runtime module shape

### What to build
- **esbuild quick-win: jsxFactory/jsxFragment wired to createElement** — Update the build script in package.json to add --jsx-factory=createElement --jsx-fragment=Fragment (classic runtime). Rename react-user/main.js to a .jsx file (e.g. react-user/main.jsx) and add it as a second esbuild entry/build so the demo can be authored in JSX. Because the demo currently relies on the window.MyReact global, expose createElement at the call-site scope so the emitted createElement(...) resolves — either by destructuring const { createElement, Fragment } = MyReact at the top of main.jsx, or by setting --jsx-factory=MyReact.createElement. This is the 5-minute proof that JSX is just sugar.
- **Fragment export in src/react.ts** — Add and export a Fragment symbol/marker (e.g. export const Fragment = Symbol('MyReact.Fragment') or a sentinel function) so <>...</> has something to compile to. Re-export it from src/index.ts so it lands on window.MyReact. Teach react-dom render to treat a Fragment-typed element as 'render my children directly into the container without creating a wrapper DOM node' (a small render.ts change in src/react-dom.ts).
- **A standalone JSX tokenizer: src/compiler/lexer.ts** — Write tokenize(input: string): Token[]. Define a Token discriminated union: { type: 'JSXTagStart' | 'JSXTagEnd' | 'JSXSelfClose' | 'JSXClose' | 'Identifier' | 'StringLiteral' | 'Equals' | 'LBrace' | 'RBrace' | 'Text' | 'Spread' | 'EOF', value: string, pos: number }. Handle the mode switch between 'inside a tag' (identifiers, =, "...", {, }) and 'between tags' (raw Text and nested < tags). Recognize <, >, </, />, <> and </>.
- **A recursive-descent parser: src/compiler/parser.ts** — Write parse(tokens: Token[]): JSXNode. Define the AST node types: JSXElement { tag: string, attributes: JSXAttr[], children: JSXNode[] }, JSXFragment { children: JSXNode[] }, JSXText { value: string }, JSXExpression { code: string } (the raw JS source inside {}), and JSXSpreadAttr { code: string }. JSXAttr is { name: string, value: JSXAttrValue } where value is a StringLiteral, a JSXExpression, or null (boolean shorthand like disabled). Implement parseElement, parseAttributes, parseChildren as mutually recursive functions with a small cursor/peek/consume helper.
- **A code generator: src/compiler/codegen.ts** — Write generate(node: JSXNode): string emitting classic-runtime calls that match THIS project's signature createElement(type, props, ...children). Rules: element tag 'div' (lowercase) -> string literal "div"; tag 'Foo' (capitalized) -> bare identifier Foo (a component reference); attributes -> an object literal { id: "x", onClick: handler }; {expr} attribute value -> the raw expr; spread {...p} -> use Object.assign({}, {...staticProps}, p) OR an object spread { ...p } in the emitted object; no attributes -> emit null for props (matches createElement(type, null, ...)); text children -> string literals; {expr} children -> raw expr; whitespace-only text between tags collapsed/trimmed like JSX does; fragment -> createElement(Fragment, null, ...children).
- **A tiny end-to-end transform: src/compiler/transform.ts** — Write transformJSX(source: string): string that runs tokenize -> parse -> generate over a whole source file. For a first cut, support a file that is a single returned JSX expression or assignments; document the simplification (you are not writing a full JS parser, only locating and replacing JSX expression regions). Add a Node CLI entry (e.g. node --experimental-strip-types src/compiler/cli.ts in.jsx > out.js, or a small npm script) so the developer can eyeball generated output.
- **esbuild plugin integration: src/compiler/esbuild-plugin.ts** — Wrap transformJSX in an esbuild onLoad plugin that intercepts .myjsx (or .jsx) files, runs your transform, and returns { contents, loader: 'js' }. Add a build script (e.g. build:demo) that uses this plugin so react-user/main.myjsx is compiled by YOUR compiler instead of esbuild's built-in JSX. This is the moment your hand-written compiler replaces esbuild's.
- **TypeScript JSX typing surface: src/jsx-runtime.ts and a JSX namespace** — For the automatic-runtime path: create src/jsx-runtime.ts exporting jsx(type, props), jsxs(type, props), and Fragment, where props.children carries children (note the shape difference from your variadic createElement). Declare a global JSX namespace with interface IntrinsicElements (e.g. an index signature [el: string]: Record<string, any> to start, then specific tags) and type Element = MyElement so .tsx files typecheck. Set tsconfig jsxImportSource (automatic) or jsxFactory/jsxFragmentFactory (classic) accordingly.

### Milestones
1. Quick-win classic runtime: edit the build script to add --jsx-factory=createElement --jsx-fragment=Fragment, copy react-user/main.js to react-user/main.jsx, rewrite the nested createElement calls as JSX, and destructure const { createElement, Fragment } = MyReact at the top so the emitted calls resolve. Build and open index.html via file:// — confirm the same UI renders. This proves JSX is just sugar.
2. Add export const Fragment to src/react.ts, re-export from src/index.ts, and update render in src/react-dom.ts to render a Fragment's children directly into the container (no wrapper node). Demo a <>...</> in main.jsx and confirm no extra wrapper div appears in DevTools.
3. Scaffold src/compiler/ and define the Token union (lexer.ts) and JSXNode AST union (parser.ts) as types only first — no logic — so the data structures are nailed down before writing algorithms.
4. Implement tokenize() for the simplest case: a single self-closing tag with one string attribute, e.g. <img src="a.png" />. Write a throwaway scratch file that console.logs the token array and run it with node to inspect.
5. Extend tokenize() to handle open/close tag pairs, nested elements, raw text children, and {expression} regions (track brace depth so nested {} inside an expression are balanced).
6. Implement parse() recursive descent: parseElement -> parseAttributes -> parseChildren -> back to parseElement for nested tags. Test by logging the AST for <div id="box"><h1>Hello</h1></div>.
7. Implement generate() for elements + string attributes + text children only; assert the output string exactly equals the hand-written createElement("div", {id:"box"}, createElement("h1", null, "Hello")) form.
8. Add codegen support for {expression} attribute values, {expression} children, boolean-shorthand attributes (-> true), spread {...props}, capitalized-tag-as-component, and fragments. Add a parse/codegen case for each and verify generated output by eye.
9. Wire transform.ts + cli.ts: feed react-user/main.myjsx through YOUR transform on the command line, print the generated JS, and diff it against esbuild's output for the same input to validate parity.
10. Write the esbuild onLoad plugin, add a build:demo script that uses it, build the demo, and open index.html via file:// — confirm the page renders identically, now compiled entirely by your hand-written compiler.
11. Add the automatic-runtime + TS typing track: create src/jsx-runtime.ts (jsx/jsxs/Fragment with children-in-props), declare the global JSX namespace (IntrinsicElements, Element), set the matching tsconfig option, author a .tsx demo, and confirm npm run typecheck passes with zero JSX errors.

### Acceptance criteria (verify before moving on)
- After the quick-win build, opening react-user/index.html via file:// shows the exact same 'Hello from my-react!' UI as before, but react-user/main.jsx contains literal JSX (<div id="box">...</div>) instead of createElement calls.
- Running the dist build through a JS beautifier (or reading dist) shows the JSX has been rewritten to createElement("div", { id: "box" }, ...) — visible proof the compiler did the rewrite and the browser never saw JSX.
- A <>...</> fragment in the demo renders its children into #root with NO extra wrapper element visible in the browser DevTools element tree.
- Running node on cli.ts with a small .jsx input prints generated createElement(...) source to stdout; for the input <div id="box"><h1>Hi</h1></div> the output is exactly createElement("div", { id: "box" }, createElement("h1", null, "Hi")).
- Generated code for {expr} children and attributes preserves the raw expression: <p>{name}</p> emits createElement("p", null, name), and <a href={url}> emits { href: url } (NOT a string).
- A capitalized tag <Card title="x"/> compiles to createElement(Card, { title: "x" }) with Card as a bare identifier reference, not the string "Card".
- The build:demo script (using the hand-written esbuild plugin) produces a dist build that renders the demo page identically via file:// — your compiler fully replaces esbuild's JSX handling for that entry.
- npm run typecheck passes on a .tsx demo file with no 'JSX element implicitly has type any' or 'Cannot find module react/jsx-runtime' errors, proving the JSX namespace and jsx-runtime typing are wired correctly.

### Pitfalls
- tsconfig already has "jsx": "react-jsx" (the AUTOMATIC runtime). tsc will look for a 'react/jsx-runtime' module and import jsx/jsxs from it — which does not exist here — so a .tsx file will fail to typecheck until you EITHER switch to the classic runtime ("jsx": "react" + jsxFactory/jsxFragmentFactory) OR create src/jsx-runtime.ts and set jsxImportSource. Decide which runtime you are teaching first; do not leave the default mismatched.
- esbuild and tsc are SEPARATE: esbuild's --jsx-factory does the actual code transform for the browser, but tsc (npm run typecheck) needs its OWN jsxFactory/jsx settings in tsconfig. They must agree or you'll get correct runtime output but red squiggles, or vice versa.
- Scope of the factory: the classic transform emits a BARE createElement(...) call. In this project createElement only exists on window.MyReact, so unless you destructure it into scope (or use --jsx-factory=MyReact.createElement) the emitted call is a ReferenceError at runtime. This is the #1 quick-win gotcha given the IIFE-global setup.
- Children shape mismatch between runtimes: THIS project's createElement is variadic — createElement(type, props, ...children). The AUTOMATIC runtime's jsx(type, props) puts children INSIDE props.children and uses jsxs for multiple children. If you build jsx-runtime.ts, you must adapt: jsx should call createElement(type, propsWithoutChildren, ...[].concat(props.children)). Do not assume the two signatures are interchangeable.
- props===null convention: render in src/react-dom.ts guards with if (element.props). Your codegen must emit null (not {}) for attribute-less tags to match the existing createElement(type, null, ...children) usage and the demo's createElement("h1", null, ...). Emitting {} works at runtime but breaks parity with hand-written code your acceptance tests compare against.
- Lexer mode-sensitivity: < is a tag-start in JSX but a less-than operator inside a {expression}. Whitespace and newlines between tags are TEXT tokens but JSX trims/collapses whitespace-only text and drops lines that are only whitespace — if you emit those as "\n  " string children you'll get stray text nodes. Replicate JSX's whitespace rules deliberately.
- Balanced braces in expressions: a child like {items.map(i => <li>{i}</li>)} contains nested {} AND nested JSX. A naive 'read until }' will stop too early. You need brace-depth tracking, and ideally recursion back into the JSX parser for the inner <li>. Start by NOT supporting JSX-inside-expressions and document the limitation.
- You are NOT writing a full JavaScript parser. transform.ts must only locate JSX expression regions inside otherwise-plain JS and replace them; trying to parse all of JS is a rabbit hole. Be explicit about this boundary in the code and tests.
- Spread props semantics: <div {...a} id="x" /> — later props override earlier ones, and order matters. Emitting Object.assign({}, a, { id: "x" }) or { ...a, id: "x" } must preserve source order or you'll get subtle bugs that only show with overlapping keys.
- file:// has no CORS/server, but it ALSO means you cannot use bare ES module imports across files in the browser — the esbuild IIFE bundle is what makes it work. Keep all new compiler code in the BUILD/tooling side (Node), never shipped to the browser bundle, or you'll bloat dist and possibly break the global build.
- allowImportingTsExtensions/nodenext: your new src/compiler files must use .js extensions in relative imports (import { tokenize } from "./lexer.js") to match the existing src/ convention, even though the source files are .ts.

### How this maps to real React
This phase reproduces the real JSX toolchain precisely. (1) JSX is NOT part of React or any browser — it is a syntax extension transformed at build time by Babel (@babel/plugin-transform-react-jsx), the TypeScript compiler, or esbuild. Your hand-written lexer/parser/codegen mirrors what @babel/parser (Acorn-style recursive descent) plus the transform plugin do. (2) Classic runtime: <div id="x">hi</div> historically compiled to React.createElement("div", { id: "x" }, "hi") — exactly your createElement(type, props, ...children) shape — and <>...</> to React.createElement(React.Fragment, null, ...). This is what your esbuild --jsx-factory/--jsx-fragment quick-win replicates, and why the tsconfig jsxFactory/jsxFragmentFactory options exist. (3) Automatic runtime (React 17+, the default "jsx":"react-jsx" your tsconfig already has): the compiler auto-imports jsx, jsxs, and Fragment from "react/jsx-runtime" and emits jsx("div", { id: "x", children: "hi" }) — single child uses jsx, multiple children use jsxs, and children live INSIDE the props object rather than as trailing args. Your src/jsx-runtime.ts reproduces that module contract; jsxImportSource lets you point it at your own package. React's real jsx() also pulls key out of props into a separate argument and (in dev, via jsxDEV) tracks source location — worth mentioning but not required to implement. (4) The type side: React ships a global JSX namespace where JSX.IntrinsicElements maps lowercase tag names to their allowed props, JSX.Element is the element type, and capitalized tags resolve to component identifiers in scope (the lowercase-string vs capitalized-identifier rule your codegen implements is React's actual disambiguation rule). (5) Your Fragment-as-a-sentinel that render unwraps into the container mirrors how React.Fragment is a special symbol (Symbol.for('react.fragment')) that the reconciler renders transparently without a host DOM node.

<details><summary>Depends on</summary>

- Stable createElement(type, props, ...children) signature (already frozen in src/react.ts)
- Function components (createElement must accept a Function type so capitalized-tag-as-component codegen has a runtime target)

</details>

<details><summary>References</summary>

- esbuild JSX docs (jsxFactory, jsxFragment, jsx: automatic, jsxImportSource, jsx-side-effects): https://esbuild.github.io/api/#jsx
- esbuild plugins / onLoad: https://esbuild.github.io/plugins/
- React docs — Writing Markup with JSX & createElement reference: https://react.dev/learn/writing-markup-with-jsx and https://react.dev/reference/react/createElement
- Introducing the New JSX Transform (classic vs automatic runtime, react/jsx-runtime): https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html
- TypeScript Handbook — JSX (jsx options, JSX.IntrinsicElements, JSX.Element, jsxFactory/jsxFragmentFactory, jsxImportSource): https://www.typescriptlang.org/docs/handbook/jsx.html
- TSConfig reference for jsx / jsxImportSource / jsxFactory: https://www.typescriptlang.org/tsconfig#jsx
- Babel plugin-transform-react-jsx (the canonical classic+automatic transform): https://babeljs.io/docs/babel-plugin-transform-react-jsx
- 'The Super Tiny Compiler' by Jamie Kyle — a readable tokenizer/parser/codegen walkthrough to model your pipeline on: https://github.com/jamiebuilds/the-super-tiny-compiler

</details>

---

## Phase 4 — Fiber Architecture and the Incremental Work Loop

**🟠 Advanced** · _1-2 focused days (a few hours to wire the loop + commit, plus debugging the fiber walk and strict-TS pointer typing)_

**Goal.** Replace the single recursive render() with a fiber tree processed by an interruptible work loop (render phase) followed by a synchronous commit phase, using requestIdleCallback so long renders no longer block the main thread.

**Why this phase.** Right now src/react-dom.ts render() is one synchronous recursive function: it walks the entire vdom and calls appendChild in a single uninterruptible call stack. For a tiny demo that is fine, but it has two fatal limitations the rest of the roadmap depends on removing. (1) It blocks the main thread: a deep/large tree means the browser cannot paint, scroll, or respond to input until the whole tree is built, with no way to yield. (2) It has no persistent representation of the tree it built, so there is nothing to diff against next time; render() can only ever CREATE nodes (confirmed: it never updates or removes). Fibers solve both. A fiber is a plain object that is a 'unit of work' and a node in a linked tree (child/sibling/return pointers instead of a recursive call stack). Because the tree is an explicit data structure traversed by a loop, not the JS call stack, we can stop after each unit, hand control back to the browser via requestIdleCallback, and resume later: rendering becomes interruptible. We split work into a RENDER phase (build the work-in-progress fiber tree, interruptible, mutates no real DOM) and a COMMIT phase (walk the finished tree once and apply to the DOM, synchronous so the user never sees a half-built UI). Keeping a committed 'current' tree around (double buffering via the alternate pointer) is exactly what the NEXT phase needs to diff old-vs-new (reconciliation), and the fiber-as-stack-frame is what later lets hooks hang state off a fiber. This phase is the structural backbone; nothing visible changes for the user, but the architecture flips from 'recursion that only creates' to 'data-structure-driven, resumable, diffable'.

### Concepts to learn
- Why synchronous recursion blocks the main thread: the JS call stack cannot be paused/resumed, so a long recursive render() starves paint and input until it returns
- Fiber as a unit of work AND a linked-tree node: child / sibling / return(parent) pointers replace the implicit recursion stack
- Depth-first traversal expressed as a loop over single units (performUnitOfWork) instead of a recursive function call
- requestIdleCallback and its IdleDeadline.timeRemaining(): cooperative yielding back to the browser, and why a setTimeout-based shim is needed (Safari has no rIC)
- Double buffering: work-in-progress (wip) tree vs current (committed) tree, linked by an alternate pointer
- Render phase (pure, buildable, interruptible, no DOM mutation) vs commit phase (synchronous, applies DOM all at once) and why the split matters
- Function components: a fiber whose type is a function must be run to produce its children, so it has no DOM node of its own
- Where DOM creation moves: from 'create + append inline during recursion' to 'create node during render phase, attach to fiber, append only in commit'

### What to build
- **Fiber interface in src/types.ts** — Add a `Fiber` type alongside the existing MyElement/MyChild. Fields: `type: string | Function | 'TEXT_ELEMENT'`; `props: Record<string,any> | null`; `children: MyChild[]` (the unprocessed element children to reconcile into child fibers, reuse the existing MyElement.children shape); `dom: HTMLElement | Text | null` (the real DOM node this fiber owns; null for function-component fibers and for the root); pointer fields `parent?: Fiber` (the 'return' pointer), `child?: Fiber`, `sibling?: Fiber`; and `alternate?: Fiber` (link to the matching fiber in the current/committed tree). Note: with `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` on, declare pointers as optional (`?`) and treat them as possibly-undefined everywhere, do NOT use a `| undefined` union with a required key. Keep MyElement unchanged; a Fiber is a superset built FROM a MyElement.
- **createDom(fiber) helper in src/react-dom.ts** — Extract the existing node-creation + prop-copying logic out of render(): given a fiber, return a real DOM node. document.createTextNode for type==='TEXT_ELEMENT' (reading fiber.props.nodeValue), document.createElement otherwise. Re-use the current naive `for (const key in props) node[key]=props[key]` prop assignment for now (it stays naive on purpose, fixing onClick/attributes is a later phase). This is pure construction: it must NOT appendChild anywhere. Skip the `children` key when copying props (children live as a sibling field, not in props, but guard anyway).
- **Module-level work-loop state in src/react-dom.ts** — Add `let nextUnitOfWork: Fiber | undefined`, `let wipRoot: Fiber | undefined` (root of the work-in-progress tree), and `let currentRoot: Fiber | undefined` (last committed root, for the alternate link). These are the mutable scheduler globals, acceptable here because there is one renderer instance per page.
- **Rewritten render(element, container) as a scheduler entry point** — render() must keep the SAME public signature `(element: MyChild, container: HTMLElement | null)` so react-user/main.js and the IIFE global are unchanged. Instead of recursing, it sets `wipRoot = { dom: container, props: null, children: [element], type: 'ROOT', alternate: currentRoot }` and `nextUnitOfWork = wipRoot`, then kicks the loop via requestIdleCallback(workLoop). Guard the null/boolean container/element cases as today (don't enqueue work for null).
- **workLoop(deadline) function** — `while (nextUnitOfWork && deadline.timeRemaining() > 1) { nextUnitOfWork = performUnitOfWork(nextUnitOfWork); }` then `if (!nextUnitOfWork && wipRoot) commitRoot();` then re-schedule itself with requestIdleCallback(workLoop) so it keeps running across idle periods. This loop is what makes work resumable.
- **requestIdleCallback shim at top of src/react-dom.ts** — Safari and older targets lack rIC. Add `const requestIdleCallback = window.requestIdleCallback || ((cb) => setTimeout(() => cb({ timeRemaining: () => 16, didTimeout: false }), 1));` typed loosely. Keep it tiny and readable; its only job is to give a deadline object with timeRemaining().
- **performUnitOfWork(fiber) returning the next fiber or undefined** — For a minimal host-only version first: (1) if fiber.dom is null and fiber.type is a host string, create it via createDom(fiber) and store on fiber.dom; (2) reconcile children INLINE via reconcileChildren (create-only) which builds a child fiber per fiber.children entry, linking child->sibling chain and setting each child's parent and dom=undefined; (3) return the next unit using the standard fiber walk: if fiber.child return it; else walk up via fiber.parent following sibling: `let next = fiber; while (next) { if (next.sibling) return next.sibling; next = next.parent; } return undefined;`
- **reconcileChildren(wipFiber, elements) helper (create-only version)** — Pull child-fiber creation into its own function so the NEXT phase has a clear seam to add diffing. For each element in wipFiber.children, build `{ type, props, children, parent: wipFiber, dom: undefined }`, set wipFiber.child for index 0 and prevSibling.sibling for the rest. Normalize/skip null/boolean children (matches today's render() skip behavior).
- **commitRoot() and commitWork(fiber) in src/react-dom.ts** — commitRoot(): `commitWork(wipRoot.child); currentRoot = wipRoot; wipRoot = undefined;` so the next render's alternate points at this committed tree (double buffering groundwork). commitWork(fiber): if !fiber return; find the nearest ancestor with a real dom node by walking fiber.parent (function-component fibers have dom=null so you cannot assume fiber.parent.dom exists, this is why you walk up); `domParent.appendChild(fiber.dom)` if fiber.dom; then `commitWork(fiber.child); commitWork(fiber.sibling);`. Commit is allowed to be recursive/synchronous on purpose; it must apply the whole tree without yielding so the user never sees a partial UI.
- **(Optional, recommended) function-component support in performUnitOfWork** — Add a branch: if typeof fiber.type === 'function', call `fiber.type(fiber.props)` to get a single child element and reconcile [that] as the children, and do NOT create a dom node for this fiber (dom stays null). This proves the fiber model handles the type:Function case the types already allow, and exercises commitWork's 'walk up to find a dom parent' logic. Can be deferred to the start of the hooks phase, but it is small and validates the architecture.

### Milestones
1. Add the Fiber interface to src/types.ts with optional child/sibling/parent/alternate pointers; run `npm run typecheck` to confirm the strict/exactOptionalPropertyTypes config accepts it before touching runtime code.
2. Extract createDom(fiber) from the existing render() body (the createTextNode / createElement + naive prop-copy logic), with NO appendChild inside it. Leave the old render() working for now by temporarily having it call createDom.
3. Add the requestIdleCallback shim and the module-level scheduler globals (nextUnitOfWork, wipRoot, currentRoot) to src/react-dom.ts.
4. Rewrite render(element, container) to build wipRoot (dom=container, children=[element], type='ROOT', alternate=currentRoot), set nextUnitOfWork=wipRoot, and kick requestIdleCallback(workLoop). Keep the null/boolean guards.
5. Write workLoop(deadline): drain units while time remains, call commitRoot() when nextUnitOfWork is empty and wipRoot exists, then re-schedule itself.
6. Write reconcileChildren(wipFiber, elements) (create-only) that links child/sibling and sets parent + dom=undefined, skipping null/boolean children.
7. Write performUnitOfWork(fiber): createDom-if-needed for host fibers, call reconcileChildren(fiber, fiber.children), then return next unit via the child -> sibling -> up-via-parent walk.
8. Write commitRoot() and commitWork(fiber): walk up to the nearest fiber with a real dom, appendChild, then recurse child then sibling; set currentRoot=wipRoot and clear wipRoot.
9. `npm run build`, open react-user/index.html via file://, confirm identical output to the pre-fiber version; set breakpoints/logs to verify per-fiber work and render-before-commit ordering.
10. (Optional) add the function-component branch to performUnitOfWork and render a small component from main.js to validate dom===null fibers commit correctly.
11. Run `npm run typecheck` once more; stress-test with a large generated tree in main.js to confirm the render phase no longer overflows the call stack.

### Acceptance criteria (verify before moving on)
- After `npm run build` and opening react-user/index.html via file://, the rendered DOM is equivalent to the pre-fiber version: a div#box containing an h1 ('Hello from my-react!') and a p ('Rendered with my own React'). The user sees no visual change.
- window.MyReact still exposes createElement and render with the unchanged render(element, container) signature; react-user/main.js was NOT modified (except optionally in the function-component milestone) and still works.
- In DevTools, a breakpoint inside performUnitOfWork is hit once PER fiber (root, div, h1, h1-text, p, p-text) rather than the whole tree building in one stack frame, i.e. work is unit-by-unit.
- Nothing is appended to the real #root container until commit: if you log in performUnitOfWork vs commitWork, all performUnitOfWork logs print before any DOM node is visibly attached (the render phase mutates no real DOM).
- `npm run typecheck` passes under the existing strict / noUncheckedIndexedAccess / exactOptionalPropertyTypes config with the new Fiber pointer types.
- Artificially making the tree large/deep (e.g. render 5000 children from main.js) does NOT throw a RangeError 'Maximum call stack size exceeded' during the render phase, because the render phase is now an iterative loop, not recursion. (Commit may still recurse; note this as a known follow-up.)
- (If function components done) rendering createElement(Greeting,{name:'Akhil'}) shows the produced element in #root, demonstrating a fiber with dom===null still commits by attaching its children to the nearest real DOM ancestor.

### Pitfalls
- Forgetting the alternate link: render() must set `alternate: currentRoot` on wipRoot and commitRoot must set `currentRoot = wipRoot`. If you skip this the code still works for create-only, but the NEXT (reconciliation) phase has nothing to diff against and you will be confused why everything re-creates.
- Appending to the real DOM during the render phase (e.g. leaving an appendChild in createDom or performUnitOfWork). createDom must ONLY construct; all appendChild belongs in commitWork. If you append during render, an interrupted render leaves a half-built UI on screen, the exact problem the phase exists to prevent.
- Assuming fiber.parent.dom is always a real node. Function-component (and root) fibers have dom===null, so commitWork must walk UP via fiber.parent until it finds one with a dom before appending. Hardcoding fiber.parent.dom will throw or append to the wrong place once function components exist.
- Recursing in performUnitOfWork. The whole point is that it processes ONE fiber and RETURNS the next; if you recurse into children there you have re-created the blocking recursion. The child/sibling/parent walk replaces recursion.
- TypeScript strictness traps: exactOptionalPropertyTypes means you cannot assign `undefined` to a property typed without `?`. Declare child/sibling/parent/alternate as optional. noUncheckedIndexedAccess means fiber.children[i] is possibly undefined, handle it. The build (esbuild) will NOT catch these; you must run `npm run typecheck` separately (esbuild strips types without checking).
- The rIC deadline check `deadline.timeRemaining() > 1`: if you forget to re-schedule requestIdleCallback(workLoop) at the end of workLoop, rendering stops after the first idle slice and large trees never finish committing. The loop must re-arm itself.
- commitRoot must fire when nextUnitOfWork is falsy AND wipRoot exists. If you only check `!nextUnitOfWork`, workLoop will keep calling commitRoot every idle tick after the first commit (committing an empty/cleared root). Clear wipRoot in commitRoot and guard on it.
- Losing children normalization: today's render() skips null/boolean children. reconcileChildren must also skip them, or you will try to createDom on a boolean and crash.
- Don't put the work loop / scheduler globals in src/react.ts (core). They belong in src/react-dom.ts (renderer) to preserve the react vs react-dom separation. createElement and the vdom shape in react.ts should not change at all this phase.
- Storing children inside props vs as a sibling field: this project keeps children OUTSIDE props (unlike real React). Keep that convention, build the fiber's children from MyElement.children, and skip a 'children' key if you ever iterate props, so you don't double-process.

### How this maps to real React
This phase recreates the architecture introduced in React 16 ('Fiber'), and the design mirrors Rodrigo Pombo's 'Build Your Own React' (didact), the canonical teaching version. Mappings: (1) A `Fiber` here corresponds to React's FiberNode, which also has `child`, `sibling`, and `return` (parent) pointers and an `alternate` pointer; our `parent` field IS React's `return` (named 'return' because it is where traversal returns to after finishing a subtree). (2) wipRoot/currentRoot and the alternate link are React's double-buffering: React keeps two trees, `current` (committed/on-screen) and `workInProgress`, and swaps `root.current` to the finished wip tree at the end of commit; our `currentRoot = wipRoot` is that pointer swap in miniature. (3) The render-phase vs commit-phase split is real and load-bearing: the render/reconciliation phase is interruptible and must be free of side effects (which is WHY React function components must be pure and can run twice in concurrent mode), and the commit phase is synchronous and applies all mutations at once. (4) performUnitOfWork is named exactly after React's internal `performUnitOfWork`, which calls `beginWork` (descend, create children) and `completeUnitOfWork`/`completeWork` (create DOM, bubble to sibling/return). Our single function fuses beginWork+completeWork for simplicity. (5) requestIdleCallback was React's ORIGINAL yielding mechanism but React replaced it with its own `scheduler` package (MessageChannel + a ~5ms time slice) because rIC fired too infrequently/inconsistently; our `deadline.timeRemaining() > 1` check is the same cooperative-yielding idea. Teach this precisely: modern React does NOT use requestIdleCallback, so note that explicitly so the learner is not misled, while understanding rIC is the conceptually correct starting point. (6) Why this unlocks hooks: in React, hook state lives on the fiber (fiber.memoizedState), so a stable fiber-per-component identity across renders (via alternate) is the precondition for useState/useEffect, exactly what the later phase builds on the alternate link established here.

<details><summary>Depends on</summary>

- Existing recursive render() in src/react-dom.ts and the createElement vdom shape in src/react.ts
- Working esbuild IIFE build (npm run build -> dist/my-react.js) and file:// verification via react-user/index.html

</details>

<details><summary>References</summary>

- https://pomb.us/build-your-own-react/ (Rodrigo Pombo, Build Your Own React, the fiber + workLoop + commit structure this phase follows)
- https://github.com/acdlite/react-fiber-architecture (Andrew Clark's React Fiber Architecture notes: child/sibling/return pointers, work loop, double buffering)
- https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberWorkLoop.js (real performUnitOfWork / commitRoot, for accuracy)
- https://developer.mozilla.org/en-US/docs/Web/API/Window/requestIdleCallback (IdleDeadline.timeRemaining, and the Safari support gap motivating the shim)

</details>

---

## Phase 5 — Reconciliation: Diffing, Effect Tags, the Commit Phase, and Keys

**🟠 Advanced** · _3-5 focused sessions (1-2 days). The createDom/updateDom refactor is quick; the time goes into getting reconcileChildren + commit + the alternate-tree bookkeeping correct, then layering keys on top._

**Goal.** Replace the one-shot create-only `render` with a fiber-tree reconciler that diffs the new vdom against the previous (alternate) tree and commits only the minimal DOM changes (PLACEMENT / UPDATE / DELETION), then make list re-renders correct with keys.

**Why this phase.** Right now `render` in src/react-dom.ts only ever CREATES DOM nodes — calling it twice on the same container appends a whole second tree instead of updating the first. That makes re-rendering impossible, which blocks any future state/hooks. This phase builds the machinery that lets the same UI description be rendered repeatedly while touching the DOM as little as possible: it diffs the incoming element tree against the tree from the previous render and produces a list of effects to apply. This is THE conceptual heart of React — without it, useState re-renders, list updates, and conditional UI cannot work. It directly unlocks the next phase (a re-render entry point / state) because once `render` is idempotent and diff-based, a state setter can simply re-run reconciliation against the saved alternate tree. Keys close the phase by fixing the one case naive index diffing gets visibly wrong (reordering/inserting list items) — a classic, instructive bug the developer can watch happen and then fix.

### Concepts to learn
- Fiber as a mutable work unit wrapping an element, plus the double-buffered current/work-in-progress (alternate) tree
- Render phase (build wip fibers + tag effects, no DOM mutation) vs commit phase (apply all effects in one pass)
- Effect tags PLACEMENT / UPDATE / DELETION and why DELETION needs a separate list (deleted nodes have no new fiber to carry the tag)
- Reconciliation by position+type: when type matches you reuse the DOM node and UPDATE; when it differs you replace (PLACEMENT new + DELETION old)
- Prop diffing: adding/changing/removing attributes and swapping event listeners (removeEventListener/addEventListener) instead of clobbering with domNode[key]=value
- Keys and element identity: why index-based matching breaks on reorder/insert and how a key map preserves the right DOM node and state

### What to build
- **A `Fiber` type in src/types.ts** — Add `interface Fiber` with: `type: string | Function`, `props: Record<string,any> | null`, `children: MyChild[]`, `dom: HTMLElement | Text | null`, `parent: Fiber | null`, `alternate: Fiber | null`, `effectTag?: 'PLACEMENT' | 'UPDATE' | 'DELETION'`, `key?: string | number | null`, and child links (`child`/`sibling`, OR a `childFibers: Fiber[]` array — pick ONE and stay consistent). Keep MyElement/MyChild unchanged; Fiber is the renderer's internal wrapper around an element. Optionally add `type EffectTag = 'PLACEMENT' | 'UPDATE' | 'DELETION'`.
- **Module-level reconciler state in src/react-dom.ts** — `let wipRoot: Fiber | null = null` (work-in-progress root for this render), `let currentRoot: Fiber | null = null` (the committed tree from the previous render = the alternate source), `let deletions: Fiber[] = []` (old fibers with no matching new element). This is the renderer's first persistent memory between calls — the thing that makes a second render() a diff rather than a re-create.
- **Rewrite `render(element, container)` as the reconciler entry point** — Build `wipRoot = { dom: container, type: 'ROOT', props: null, children: [element], alternate: currentRoot, parent: null }`, reset `deletions = []`, then run a synchronous recursive reconcile over the whole tree (no requestIdleCallback/work-loop yet — keep it readable), then call `commitRoot()`, then set `currentRoot = wipRoot`. Keep the existing guard for null/boolean/undefined elements. Net effect: render(app, root) twice now updates in place instead of appending a second tree.
- **`createDom(fiber)` helper** — Move the creation logic out of the old render: TEXT_ELEMENT => `document.createTextNode('')`; else `document.createElement(fiber.type as string)`. Then call `updateDom(dom, {}, fiber.props)` so ALL prop-setting goes through one function. Return the node; do NOT appendChild here (placement happens in commit).
- **`updateDom(dom, prevProps, nextProps)` — the prop diff** — Replaces the naive `for (const key in props) domNode[key]=value` loop and fixes the known onClick bug. Define isEvent (key.startsWith('on')), isProperty (not event, not 'children'/'key'), isNew/isGone helpers. Four passes: (1) remove listeners that are gone or changed: `dom.removeEventListener(key.slice(2).toLowerCase(), prevProps[key])`; (2) remove stale properties: `dom[key] = ''`; (3) set new/changed properties: `dom[key] = nextProps[key]`; (4) add new/changed listeners: `dom.addEventListener(key.slice(2).toLowerCase(), nextProps[key])`. Handle nodeValue for text nodes.
- **`reconcileChildren(wipFiber, elements)`** — The core diff. Iterate by index: `oldFiber = wipFiber.alternate?.<children>[i]`, `element = elements[i]`. Compute `sameType = oldFiber && element && oldFiber.type === element.type`. sameType => new fiber { dom: oldFiber.dom, props: element.props, alternate: oldFiber, effectTag: 'UPDATE' }. element && !sameType => new fiber { dom: null, alternate: null, effectTag: 'PLACEMENT' }. oldFiber && !sameType => `oldFiber.effectTag = 'DELETION'; deletions.push(oldFiber)`. Set each new child's `.parent = wipFiber`, attach to wipFiber's child links, and recurse into each child.
- **`commitRoot()` + `commitWork(fiber)` + `commitDeletion(fiber, domParent)`** — After the whole wip tree is reconciled: first `deletions.forEach(d => commitWork(d))` (or commitDeletion), then commit wipRoot's children. commitWork: find nearest parent fiber with a real dom; PLACEMENT && dom => `domParent.appendChild(fiber.dom)`; UPDATE && dom => `updateDom(fiber.dom, fiber.alternate.props, fiber.props)`; DELETION => `commitDeletion(fiber, domParent)` => `domParent.removeChild(fiber.dom)` (walk down to first real dom child if a fiber has no dom — matters once function components exist; host nodes are direct for now). Recurse into children/siblings.
- **Key support in createElement (src/react.ts) and reconcileChildren** — In createElement, extract key OUT of props (real React keeps key off props): `const { key = null, ...rest } = props ?? {}`, store key on the returned element, use rest as props. Add `key` to MyElement. Then upgrade reconcileChildren to build a Map of old child fibers keyed by `key ?? index`, and match each new element to an old fiber by that key (not raw position). Matched => reuse dom + UPDATE; unmatched new => PLACEMENT; leftover old fibers in the map => DELETION.

### Milestones
1. Add the Fiber interface (and EffectTag) to src/types.ts; run `npm run typecheck` to confirm it compiles before touching runtime code.
2. Extract `createDom(fiber)` from the current render body (TEXT_ELEMENT vs createElement) without changing behavior; rebuild and confirm the demo still renders the same.
3. Write `updateDom(dom, prevProps, nextProps)` with the four passes (remove listeners, remove stale props, set new/changed props, add listeners). Have createDom call `updateDom(dom, {}, fiber.props)`. Add an onClick to the demo's button/div in react-user/main.js and confirm clicking fires (proves the event path that domNode[key]=value never handled).
4. Introduce module-level `wipRoot`, `currentRoot`, `deletions`. Rewrite `render` to build wipRoot, reconcile recursively (still create-only at first — every fiber PLACEMENT), and commit. Confirm a single render(app, root) produces the same DOM as before.
5. Implement `reconcileChildren` with index+type matching producing PLACEMENT / UPDATE / DELETION and pushing deletions. Implement `commitRoot`/`commitWork`/`commitDeletion`. Set `currentRoot = wipRoot` after commit.
6. In react-user/main.js, call render twice with slightly different trees (e.g. change the <h1> text, then a second build with one fewer <p>). Verify in DevTools that the text node is UPDATED (same node, changed value) and the removed <p> disappears — NOT a duplicated subtree appended.
7. Demonstrate the index-diff bug: render a list of 3 items with text/inputs, then re-render with the first item removed (or items reordered). Observe wrong associations (e.g. an <input>'s typed value or focus sticking to the wrong item).
8. Add key extraction to createElement + key-map matching in reconcileChildren. Re-run the reorder/remove demo and confirm each keyed item now keeps its own DOM node (typed input value / focus follows the correct item).

### Acceptance criteria (verify before moving on)
- Calling `render(app, root)` twice in react-user/main.js updates the existing DOM instead of appending a second copy — the #root element contains exactly ONE app subtree (verify by element count in DevTools).
- Changing the <h1> text between two render calls mutates the SAME text node (watch it flash/highlight in DevTools Elements as an update, not a remove+insert of the whole <h1>).
- Removing a child element between renders removes exactly that node from the DOM (DELETION), leaving siblings untouched.
- An onClick handler attached via props actually fires on click (proves updateDom's addEventListener path; the old domNode[key]=value loop set a property React-style onClick that the browser ignores).
- Changing an onClick handler between renders runs the NEW handler and not the old one (proves the remove-old/add-new listener swap, no double-firing).
- Before keys: re-rendering a reordered/inserted list visibly mis-associates per-node state (typed <input> value or focus lands on the wrong item). After keys: the same reorder keeps each item's DOM node, value, and focus correct.
- `npm run build` produces dist/my-react.js and `npm run typecheck` passes with the new Fiber types; the react-user demo still loads via file:// with no console errors.

### Pitfalls
- Forgetting to set `currentRoot = wipRoot` after commit — every render then diffs against null, so everything is PLACEMENT and you re-create (and re-append) the whole tree every time. The duplication bug you were trying to kill comes right back.
- DELETION can't ride on a new fiber (there isn't one) — if you only tag effects on wip fibers, deletions silently never happen. That's exactly why a separate `deletions` array exists and must be committed before placements/updates.
- Setting event handlers as DOM properties (domNode.onClick) instead of `addEventListener('click', ...)` — onClick (capital C) is not a real DOM property, so it silently does nothing. updateDom must lowercase and strip 'on' (onClick -> 'click').
- Not removing the OLD listener on UPDATE before adding the new one — you accumulate listeners and the handler fires multiple times (or the stale closure keeps running). Always removeEventListener(prev) then addEventListener(next).
- Mutating the alternate/currentRoot fibers in place during reconcile (e.g. reusing the same fiber object for both trees) — you lose the 'previous props' you need for updateDom's diff. The wip fiber must keep `alternate: oldFiber` and read prevProps from `fiber.alternate.props`.
- Reusing oldFiber.dom for the new fiber but forgetting it on PLACEMENT (type changed) — you must create a fresh dom and let commit remove the old one; reusing a node across a type change yields a <div> that's secretly the old <span>.
- Keeping `key` inside props (like the current createElement would) and then spreading props onto the DOM — `key` leaks as a DOM attribute and your reconcile can't find it cleanly. Extract key OUT of props in createElement, mirroring real React.
- Using array index as the key — it 'works' until reorder/insert, then behaves exactly like index diffing (the bug keys are supposed to fix). Use a stable id from the data; index keys are an antipattern.
- Text children: TEXT_ELEMENT fibers store value in props.nodeValue, not props.children — updateDom must handle nodeValue or text won't update. Also remember createTextElement already wraps raw strings/numbers, so reconcileChildren sees element objects, not raw strings.
- Recursing into children before linking `.parent`/dom correctly — commitWork walks up to find the parent dom; if parent links are wrong, appendChild targets the wrong container and nodes land in the wrong place.
- esbuild does NOT type-check — a Fiber typo that tsc would catch will still build and only blow up at runtime in the browser. Run `npm run typecheck` alongside `npm run build` each milestone.

### How this maps to real React
"This phase mirrors React's reconciler (packages/react-reconciler) closely, in simplified synchronous form. Fiber here = React's FiberNode, a mutable work unit wrapping an element; `alternate` is React's exact term for the double-buffered current vs work-in-progress trees, and `currentRoot`/`wipRoot` map to the current and WIP HostRoot fibers. The render-phase-vs-commit-phase split is real React's architecture: React builds the WIP tree and tags fibers during render, then applies all mutations in a single commit pass (commitRoot). Our effectTag strings PLACEMENT/UPDATE/DELETION correspond to React's fiber flags Placement/Update/Deletion (formerly the 'effect list'; modern React uses subtreeFlags + a deletions array on the parent fiber — our top-level `deletions` array is the same idea, and modern React likewise stores deletions separately because a deleted child has no WIP fiber). reconcileChildren maps to reconcileChildren / reconcileChildrenArray in ReactChildFiber.js, including the 'same type at this slot => reuse, else replace' rule and the key-map step (mapRemainingChildren) for the second pass over keyed children. updateDom maps to react-dom's diffProperties / updateProperties (setValueForProperty etc.). IMPORTANT honesty for the teaching artifact: two things here are deliberately simpler than real React. (1) Real React schedules work incrementally and interruptibly via the work loop (performUnitOfWork over a fiber linked list, time-sliced under Concurrent rendering); we do a plain synchronous recursion. (2) Real React does NOT attach DOM listeners per node via addEventListener the way our updateDom does — it uses synthetic events with a single delegated listener at the root container (modern React 17+) plus a SyntheticEvent wrapper. Our per-node addEventListener is a legitimate, simpler renderer choice and is fine to call out as the difference."

<details><summary>Depends on</summary>

- Virtual DOM element shape (createElement / MyElement / createTextElement) — already built
- The recursive render in src/react-dom.ts — this phase replaces it
- esbuild IIFE build + window.MyReact + file:// browser verification flow — already in place

</details>

<details><summary>References</summary>

- https://pomb.us/build-your-own-react/ — Didact; the fiber/reconcile/commit model this phase mirrors, including effect tags and the deletions array
- https://github.com/acdlite/react-fiber-architecture — Andrew Clark's fiber architecture overview (alternate, work-in-progress, effect list)
- https://react.dev/learn/preserving-and-resetting-state — user-facing framing of identity/keys and the reorder bug
- https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key — keys, and why index-as-key is an antipattern
- React source: packages/react-reconciler/src/ReactChildFiber.js (reconcileChildrenArray, mapRemainingChildren) and packages/react-dom-bindings/src/client/ReactDOMComponent.js (diffProperties) for the precise real-React mechanisms

</details>

---

## Phase 6 — Normalize the Child Data-Shape: Flatten, Coalesce, Skip, and Render Components That Return Many Siblings

**🟡 Intermediate** · _3-5 focused sessions (roughly 4-8 hours): ~1 session for normalizeChildren + array/falsy cases, 1 for iterables + browser verification, 1 for the component-return seam, 1 for nested/compose demos and key-reading setup._

**Goal.** Make createElement and render handle children of ANY shape — nested arrays, iterables, numbers/strings, null/false/undefined — and let a component (Function type) return an array of elements that fans out into multiple sibling DOM nodes.

> 📌 The critic folds this into Reconciliation — keep them adjacent. Children diffing (Phase 5) and this normalization are two halves of "handle any children shape correctly."

**Why this phase.** The current createElement uses `children.map(child => typeof child === "object" ? child : createTextElement(child))`, which silently breaks the single most common React idiom: `{items.map(...)}`. An array child has `typeof === "object"`, so it slips through the ternary completely un-normalized, and then `render`'s `element.children.forEach` tries to render a raw JS Array as if it were one MyChild. This phase builds the data-shape normalization layer that EVERY later phase silently assumes: Fragments, function components, hooks-driven re-renders, and keyed reconciliation all depend on the invariant 'children is a flat list of normalized nodes' and on the seam 'one logical element can map to many sibling DOM nodes'. Without this, the developer cannot render a list, and a component cannot return `[<a/>, <b/>]`. It is deliberately the layer BELOW the `<></>` syntax phase: here we make the renderer comfortable producing N siblings from one input; the Fragment phase later just adds sugar on top.

### Concepts to learn
- Variadic children vs. a single array child: why `createElement('ul', null, items.map(...))` passes ONE array, not N elements
- Recursive flattening of arbitrarily-nested arrays (React allows `[[a],[b,[c]]]`)
- Iterables vs arrays: why React accepts any iterable (Set, Map.values(), generators) but NOT a bare string as a list of children, and why strings/numbers are leaf text, not iterables to expand
- Falsy-child semantics: null/undefined/false/true are skipped; 0 and '' (empty string) are NOT skipped (they render)
- The 'one element -> many sibling DOM nodes' fan-out and why it forces render to take a container + return-nothing model rather than 'create one node'
- Component-return normalization: a Function component can return a single element, a string/number, null, or an array of elements (React 16+)
- Why keys are needed on array children and where the warning/identity lives (sets up the later reconciliation phase, but no diffing yet)
- Separation of concerns: normalization belongs to react (core, createElement), fan-out belongs to react-dom (renderer)

### What to build
- **src/react.ts — new `normalizeChildren(children: unknown[]): MyChild[]` helper** — A recursive function that takes the raw variadic `children` array and returns a FLAT array of normalized MyChild. Rules, in order: if a child is an array OR a non-string iterable (`typeof child?.[Symbol.iterator] === 'function'` and not a string), recurse/spread and flatten its results in place; if it is null/undefined/boolean, DROP it (do not wrap it); if it is string/number, wrap via createTextElement; if it is an object (already a MyElement), keep as-is. Note 0 and '' must survive because they are number/string, not boolean/null.
- **src/react.ts — change `createElement` to call `normalizeChildren(children)`** — Replace the current `children.map(child => typeof child === 'object' ? child : createTextElement(child))` with `children: normalizeChildren(children)`. This is the one-line behavioral swap; the logic lives in the helper so it stays readable and testable.
- **src/react.ts — keep createTextElement but make it the sole text-wrapping path** — Ensure createTextElement is only ever reached for string|number (not boolean/null) so TEXT_ELEMENT props.nodeValue is always a real string/number. Tighten its parameter type to `string | number`.
- **src/types.ts — widen `MyChild` and add a component-return alias** — Keep MyChild as scalar|element|falsy (an array is NOT a single MyChild). Introduce `type MyComponentReturn = MyChild | MyChild[]` to type what a Function component may return. Keep `MyElement.children: MyChild[]` as the post-normalization invariant (always flat, no nested arrays, no bare falsy except the text-wrapped scalars).
- **src/types.ts — type the function-component signature** — Add `type MyComponent = (props: Record<string, any>) => MyComponentReturn;` and allow `MyElement.type: string | MyComponent`. This documents the seam render will use.
- **src/react-dom.ts — extract `renderChildren(children: MyChild[], container)` (optional readability split)** — A thin wrapper around `children.forEach(c => render(c, container))`. Trivial now, but it names the 'append N siblings to one container' operation that Fragments and reconciliation reuse.
- **src/react-dom.ts — handle `typeof element.type === 'function'` in render (the component-return seam)** — Before the `document.createElement` branch, if `element.type` is a function: call it with its props (e.g. `const result = element.type(element.props ?? {})`), normalize the result into a flat array (reuse normalizeChildren or a small `toChildArray(result)`), then `forEach(child => render(child, container))` — appending DIRECTLY to the parent container so a component that returns `[a,b]` produces TWO sibling DOM nodes with NO wrapper element. This is the crux: a component is NOT a DOM node, so it renders its result into the SAME container.
- **react-user/main.js — a list demo and a multi-return component demo** — Add a list usage: `createElement('ul', null, ['a','b','c'].map(t => createElement('li', { key: t }, t)))` (note: the .map array is passed as a SINGLE child arg — exactly the case the old code broke on). Add a function component `function Pair() { return [createElement('span', null, 'x'), createElement('span', null, 'y')]; }` and render `createElement(Pair, null)` to see two sibling spans with no wrapper. Keep using the global `MyReact` from the IIFE build.

### Milestones
1. 1. Read src/react.ts and src/react-dom.ts again side-by-side; on paper, list every shape a child can take today and what the current `typeof child === 'object'` ternary does with each (especially: array, null, false, 0, '').
2. 2. Write `normalizeChildren` in src/react.ts handling ONLY the array+scalar+falsy cases first (defer iterables). Flatten recursively. Run `npm run typecheck`, then `npm run build`.
3. 3. Swap createElement to use `normalizeChildren(children)`. Build. In react-user/main.js, add the `createElement('ul', null, [...].map(...))` list and reload index.html over file:// — verify three <li> appear (this is the bug-fix moment: the old code rendered nothing/garbage for the array).
4. 4. Add null/false/0/'' children to the demo list (e.g. `[null, false, 0, '', createElement('li',null,'real')]`) and confirm in the browser: 0 and '' render (0 visible as text, '' as empty text node), null/false/true produce NO nodes. Inspect with devtools (or count childNodes) to confirm no stray empty wrappers.
5. 5. Extend normalizeChildren to accept non-string iterables (guard: has Symbol.iterator AND typeof !== 'string' && typeof !== 'number'). Add a `Set` or generator to the demo to confirm it flattens. Build + reload.
6. 6. In src/react-dom.ts, add the `typeof element.type === 'function'` branch: invoke the component, normalize its return into an array, render each into the SAME container. Build.
7. 7. Add the `Pair` component returning an array to main.js, plus a component returning a single element and one returning `null`. Reload and confirm: array-returning component yields sibling nodes with no wrapper; null-returning component yields nothing.
8. 8. Add a nested case: a component whose returned array contains another component element, and a `.map` inside children, to prove flattening + component fan-out compose. Final `npm run typecheck` + `npm run build` + reload.
9. 9. (Setup-only, no diffing) Make render READ `child.props?.key` for array-produced children and log/console.warn if a list child lacks a key, so the later reconciliation phase has the hook in place — but do NOT implement keyed matching here.

### Acceptance criteria (verify before moving on)
- Opening react-user/index.html over file:// shows a <ul> with three <li> items produced by `createElement('ul', null, ['a','b','c'].map(t => createElement('li',{key:t}, t)))` — the array child is flattened, not rendered as one broken node.
- A list containing `[null, false, 0, '', createElement('li',null,'real')]` renders exactly the '0', '' (empty), and 'real' items; null/false produce zero DOM nodes (verifiable by counting `ul.childNodes.length`).
- A deeply nested array child like `[[a],[b,[c]]]` renders a, b, c as flat siblings (no nesting artifacts).
- A function component `Pair` that `return [span('x'), span('y')]` renders TWO sibling spans directly inside the parent container with NO wrapper div around them (inspect: the spans are direct children of #root or its parent, not wrapped).
- A function component that returns a single element renders that one element; a component that returns null renders nothing — neither throws.
- Passing a `Set` or generator as a child flattens correctly; passing a string child still renders as a single text node (NOT spread into one node per character).
- `npm run typecheck` passes (no `any`-leak errors from the new types) and `npm run build` produces dist/my-react.js with the new behavior; `MyReact.createElement`/`render` still work as globals.
- `createElement('ul', null, [...].map(...))` and `createElement('ul', null, li, li, li)` (variadic) produce identical DOM — proving normalization treats both shapes the same.

### Pitfalls
- `typeof [] === 'object'` — the EXISTING ternary in createElement treats an array child as an already-built element and passes it through untouched. This is the precise bug; flattening must happen BEFORE the object check.
- Treating strings as iterables: a string has `[Symbol.iterator]`, so a naive 'is it iterable?' flatten will explode 'abc' into 'a','b','c'. Guard with `typeof child !== 'string'` (and exclude numbers) BEFORE the iterable check.
- Dropping 0 and '' by mistake: a `child && ...` truthiness filter, or `if (!child) skip`, will wrongly drop the number 0 and the empty string. Skip ONLY `null`, `undefined`, and booleans — check types explicitly, not truthiness.
- createTextElement currently accepts boolean/undefined and wraps them into a TEXT_ELEMENT with `nodeValue: false/undefined`; after this phase those must be SKIPPED at normalization, never wrapped — otherwise you get literal 'false'/'undefined' text or empty text nodes.
- Component fan-out wrapper trap: rendering a component's returned array by FIRST creating a wrapper DOM node defeats the whole point. The component result must be appended to the parent container directly so N returns become N true siblings.
- Component branch ordering in render: the `typeof element.type === 'function'` check must come BEFORE `document.createElement(element.type as string)`, or you'll call createElement with a Function and get an invalid tag name.
- render's signature returns nothing and mutates the container — fan-out fits this model, but if any later refactor makes render 'return a node', the array/Fragment/component cases break. Keep the container-append model.
- Infinite recursion / non-termination: a component that returns itself, or normalizeChildren that recurses into a value it then re-wraps as an array, can loop. Flatten only genuine arrays/iterables; never re-wrap a MyElement into an array.
- props.key lives on `props` (a SIBLING of children in this codebase, not nested), so reading keys means `child.props?.key`; don't assume React's top-level `element.key` field — this project hasn't hoisted key out of props.
- The variadic-vs-single-array distinction: `createElement('ul', null, arr)` sends arr as children[0] (one arg) while `createElement('ul', null, a, b)` sends two; normalizeChildren must produce the same flat result for both. Test both explicitly.

### How this maps to real React
{"description":"This phase mirrors React's child-normalization and host-vs-composite distinction. (1) `normalizeChildren` corresponds to React's internal traversal in ReactChildren/traverseAllChildren and the public React.Children.toArray, which flattens arrays, accepts any iterable via Symbol.iterator (React special-cases iterables and warns on Maps/generators used directly as children), and coerces strings/numbers to text while skipping null/undefined/boolean. React's exact skip rule: null, undefined, true, false are ignored; 0 and '' render — identical to what we implement. (2) In real React, children live INSIDE props (props.children); this project keeps children as a sibling of props, so this is an intentional simplification to note to the learner — the normalization SEMANTICS are faithful even though the storage location differs. (3) The component-return seam maps to React 16's change allowing render/function components to return arrays, strings, numbers, and Fragments (before 16 you needed a single wrapped element). In React this is handled in the reconciler's reconcileChildFibers/mountChildFibers, which accept an array or iterable at the top of a component's output and create sibling fibers. Our 'append component result directly to the parent container, no wrapper' is the plain-DOM analog of fibers having no host node for composite/Fragment components — a function component and a Fragment produce NO DOM node of their own, only their children do. (4) Reading child.props.key (without acting on it yet) maps to React assigning keys during this same traversal (getElementKey) to give array children stable identity for the later diff; React's 'each child in a list should have a unique key' warning originates exactly here, in child normalization, NOT in the diffing pass. We deliberately stop at READING/warning to set up the future reconciliation phase without implementing keyed matching now."}

<details><summary>Depends on</summary>

- The existing createElement/createTextElement in src/react.ts
- The existing recursive render in src/react-dom.ts (container-append, returns nothing)
- The esbuild IIFE build + react-user/ file:// verification flow

</details>

<details><summary>References</summary>

- React docs — React.Children.toArray / Children API: https://react.dev/reference/react/Children
- React 16 release notes — components can return arrays and strings: https://legacy.reactjs.org/blog/2017/09/26/react-v16.0.html
- React 'Rendering Lists' & keys: https://react.dev/learn/rendering-lists
- React source — ReactChildren.js traverseAllChildren / iterable handling: https://github.com/facebook/react/blob/main/packages/react/src/ReactChildren.js
- Build-your-own-React (Rodrigo Pombo) — child handling baseline this project resembles: https://pomb.us/build-your-own-react/

</details>

---

## Phase 7 — The Unwinding Engine: throw-based control flow for error boundaries and Suspense

**🟠 Advanced** · _6-10 focused sessions (the iterative-loop refactor in milestone 2 is the bulk; the throw/unwind/ping logic is conceptually hard but small in code)_

**Goal.** Build the reconciler's throw/catch-and-unwind mechanism so a value thrown during render walks up the fiber return chain to the nearest boundary, distinguishes a thrown Error (render an error fallback) from a thrown thenable (render a suspense fallback and re-render on resolution), and resumes work — the single shared engine that both error boundaries and Suspense will sit on top of.

> 📌 **NEW (critic-added).** Build the shared throw/catch-and-unwind machinery ONCE here. Both Error Boundaries (Phase 17) and Suspense (Phase 19) sit on top of it — without this they'd each reinvent it.

**Why this phase.** In real React, error boundaries and Suspense look like two unrelated features, but they are the same machine: both are implemented by THROWING a value out of a component during render and having the reconciler catch it, walk up the tree to find a fiber that can handle it, and re-render that subtree with a fallback. The draft roadmap scatters error boundaries into the class-component phase and Suspense into the concurrent phase, which hides the fact that the hard part — the unwinding control flow — is shared and must exist before either feature can work. This phase isolates that engine. It also forces the project past its current recursive create-only `render` into a fiber-with-return-pointer model, because once you want to (a) catch a throw from deep in the tree, (b) find an ancestor, and (c) restart only part of the work, you can no longer express that with the JS call stack and a try/catch around recursion: the JS stack is gone the moment you intend to make rendering interruptible/resumable. Establishing this now unlocks BOTH features cleanly and teaches the central insight that React's effects-as-data and throw-to-suspend tricks are control-flow, not magic.

### Concepts to learn
- A fiber as a unit of work with a `return` pointer (parent link) so the tree can be walked UPWARD without the JS call stack
- Why an interruptible/resumable work loop cannot use a plain recursive try/catch: the stack frame that threw is gone, so the catch must live at the loop level, not around the recursion
- Throwing a value as control flow: a component can `throw` a Promise (thenable) or an Error to signal the reconciler
- Distinguishing a thrown thenable (suspend) from a thrown Error (error boundary) via duck-typing (`typeof value.then === 'function'`)
- Unwinding: from the fiber that threw, follow `return` pointers upward to find the nearest fiber that can HANDLE the throw (a boundary)
- Marking a boundary fiber with a flag/state so the next render produces a fallback instead of the failed children
- The 'ping': a suspended thenable's `.then(...)` callback that re-schedules the render so the now-resolved data can be retried
- Idempotent restart: discarding partial work below the boundary and beginning that subtree again from a clean state
- Why this must live in the renderer's work loop (react-dom) while the thrown values originate from user code consumed via the core (react)

### What to build
- **Fiber data structure (in src/react-dom.ts, or a new src/fiber.ts) ** — A `Fiber` type extending the vdom: `{ type, props, children, return: Fiber|null, child: Fiber|null, sibling: Fiber|null, dom: Node|null, flags: number, memoizedState: any }`. The critical new field is `return` (parent pointer) — it is what makes UPWARD traversal possible without the call stack. Keep the existing `MyElement`/`MyChild` shapes in src/types.ts untouched; a fiber WRAPS an element.
- **A non-recursive work loop `workLoop()` plus `performUnitOfWork(fiber)` and `beginWork(fiber)` in src/react-dom.ts** — Replace the recursive `render`'s tree-walk with a loop that processes one fiber at a time and returns the next unit (child, then sibling, then walk up via `return`). `beginWork` creates the children fibers and the DOM node (reuse the existing `domNode[key]=value` prop-copy and createTextNode logic). This is the surface that a throw can escape from.
- **`throwException(rootFiber, sourceFiber, thrownValue)` — the unwinding function** — Given the fiber that threw, walk `sourceFiber.return` upward. For each ancestor, ask `canHandle(ancestor, thrownValue)`. Return the first handling boundary, or null (which means: rethrow to crash, matching React's 'unhandled error' behavior).
- **`isThenable(value)` discriminator** — `value != null && typeof value.then === 'function'`. Used inside `throwException` to branch: thenable -> look for a Suspense-capable boundary and register a ping; Error -> look for an error boundary.
- **Two boundary kinds expressed as fiber types: a `SuspenseBoundary` and an `ErrorBoundary`** — For THIS phase keep them minimal and test-driven by special sentinel component types (e.g. `MyReact.Suspense` and a `MyReact.ErrorBoundary` marker) exported from src/react.ts so the demo can build a tree containing them. `canHandle` checks: a thenable is handled by the nearest `Suspense` fiber; an Error is handled by the nearest `ErrorBoundary` fiber.
- **A `wipFlags` / boundary-state mechanism: `ShouldCapture` and `DidCapture` flags** — When `throwException` finds a boundary it sets a flag (e.g. on `boundary.flags |= ShouldCapture`) and records the thrown value (e.g. `boundary.memoizedState = { error }` or `{ thenable }`). On the restart, `beginWork` for that boundary sees the flag and renders the FALLBACK child instead of its normal children, converting `ShouldCapture` -> `DidCapture`.
- **`pingSuspendedRoot(thenable)` — the resolution path** — When suspending, attach `thenable.then(retry, retry)` where `retry` re-enters the work loop on the same root from the top. Track pinged thenables in a Set on the suspense boundary so the same promise is not subscribed twice.
- **A top-level `renderRoot(element, container)` that wraps the loop in the ONE try/catch** — This is the linchpin: a single `try { workLoop() } catch (thrownValue) { const boundary = throwException(root, workInProgress, thrownValue); if (!boundary) throw thrownValue; /* loop again to render fallback */ }`. Demonstrates why the catch is at the loop level, not inside the recursion.
- **A demo tree in react-user/main.js exercising both paths** — One subtree contains a component that `throw`s an Error wrapped in an `ErrorBoundary`; another contains a component that `throw`s a Promise (resolving after setTimeout) wrapped in `Suspense fallback={<div>Loading…</div>}`. Verifiable purely via file:// + the dist IIFE build.

### Milestones
1. 1. Introduce the `Fiber` type and a `createFiber(element, returnFiber)` helper. Do NOT change behavior yet — just wrap elements in fibers. Build (`npm run build`) and confirm the existing demo still renders.
2. 2. Convert the recursive `render` into an iterative `workLoop` + `performUnitOfWork` + `beginWork`, using `child`/`sibling`/`return` pointers. Keep create-only behavior. Verify the original react-user demo renders pixel-identically — this proves the loop refactor is behavior-preserving before adding throw logic.
3. 3. Add `isThenable(value)`. Add sentinel boundary component types (`Suspense`, `ErrorBoundary`) exported from src/react.ts and re-exported through src/index.ts so the IIFE exposes `MyReact.Suspense`/`MyReact.ErrorBoundary`.
4. 4. Define the `ShouldCapture`/`DidCapture` flag constants and the boundary `memoizedState` slot. Teach `beginWork` to render a boundary's FALLBACK children when `DidCapture` is set.
5. 5. Implement `throwException(root, sourceFiber, value)`: walk `return` pointers; on a thenable find nearest `Suspense`, on an Error find nearest `ErrorBoundary`; set `ShouldCapture` + store the value; return the boundary (or null).
6. 6. Wrap the loop in the single try/catch inside `renderRoot`: on catch, call `throwException`; if it returns a boundary, reset `workInProgress` to that boundary and re-enter the loop so it re-renders with the fallback; if null, rethrow.
7. 7. Add the ping: when handling a thenable in `throwException`, call `thenable.then(retry, retry)` where `retry` re-runs `renderRoot` for the same container; dedupe via a `Set` on the boundary so one promise pings once.
8. 8. Build the two-subtree demo in react-user/main.js (an error-throwing component under ErrorBoundary, a promise-throwing component under Suspense). Build and open via file:// to verify both fallbacks appear, and that the Suspense fallback is REPLACED by real content after the promise resolves.
9. 9. Write a short comment block at the top of the throw logic in src/react-dom.ts explaining WHY the catch is at the loop level and not around recursion (the teaching note).

### Acceptance criteria (verify before moving on)
- After milestone 2, opening react-user/index.html via file:// shows the SAME output as before the refactor (the 'Hello from my-react!' box) — proving the iterative loop is behavior-preserving.
- A component that does `throw new Error('boom')` while rendering, when wrapped in `<ErrorBoundary>`, causes the page to show the error fallback (e.g. 'Something went wrong') instead of a blank page or a thrown exception in the console.
- The same throwing component WITHOUT an enclosing ErrorBoundary causes the error to propagate to the console (renderRoot rethrows) — observably different from the wrapped case, proving the upward search returns null and rethrows.
- A component that does `throw somePromise` while rendering, when wrapped in `<Suspense fallback={...}>`, shows the fallback (e.g. 'Loading…') immediately.
- When that promise resolves (e.g. via setTimeout), the page automatically swaps the 'Loading…' fallback for the real content WITHOUT any manual re-render call — proving the ping rescheduled the work.
- In DevTools you can set a breakpoint and observe the unwinding: starting at the fiber that threw, the code follows `.return` pointers and lands on the correct boundary fiber (Suspense for the thenable, ErrorBoundary for the Error).
- A thenable thrown with NO enclosing Suspense, and an Error thrown with NO enclosing ErrorBoundary, are each handled by the correct (or absent) boundary — they do not cross-trigger (a thrown Error never lands on a Suspense boundary, and vice-versa).

### Pitfalls
- The current `render` is recursive and uses the JS call stack to remember parents. If you try to bolt a try/catch around that recursion, the catch CAN find an ancestor (because the stack is still live) — which is exactly the trap: it works for the synchronous case and hides why React needs `return` pointers. You MUST do the iterative-loop refactor (milestone 2) FIRST so the lesson lands; otherwise the developer will conclude the fiber machinery is pointless.
- Forgetting to set the `return` pointer when creating child fibers in `beginWork`. Without it, `throwException`'s upward walk has nothing to follow and every throw becomes 'unhandled'.
- On restart after capturing, you must render the boundary's FALLBACK, not silently re-run the children that just threw — otherwise an error boundary will infinite-loop (throw, capture, restart, throw…). Flip `ShouldCapture` to `DidCapture` so the boundary knows it is already in fallback mode and does not re-attempt the failed subtree this pass.
- Not discarding the partial work BELOW the boundary before restarting: leftover child fibers / half-appended DOM nodes from the failed attempt will leak. Because there is no commit/diff phase yet, the simplest correct approach in this phase is to restart `renderRoot` from the top with the captured flags preserved on the boundary, rather than trying to surgically reset one subtree.
- Duck-typing the thenable wrong: `value instanceof Promise` is too narrow (React accepts any thenable). Use `typeof value.then === 'function'`. Conversely, do not treat an Error that happens to have a `.then` method as a thenable in practice this is fine, but be explicit that the discriminator is 'has then', matching React.
- The ping must be deduped. If the same promise is thrown on every render attempt and you re-subscribe each time, you get exponentially many `.then` callbacks and redundant re-renders. Track subscribed thenables in a `Set` on the boundary.
- Because the build is an IIFE exposing `window.MyReact`, the new `Suspense`/`ErrorBoundary` sentinels must be EXPORTED through src/index.ts or the demo in react-user/main.js cannot reference them — easy to forget after adding them only in src/react.ts.
- Keep the core/renderer split: the THROW originates in user component code (conceptually 'react' land) but the CATCH/unwind/ping logic belongs in the renderer (src/react-dom.ts). Do not put the work loop in src/react.ts.
- esbuild does not type-check; a wrong fiber field name will build fine and fail silently at runtime. Run `npm run typecheck` after the fiber type changes, not just `npm run build`.
- `render` currently has no notion of function components, so 'a component that throws' needs a minimal function-component call path in `beginWork` (call `fiber.type(fiber.props)`), which is where the throw will surface. Make sure that call is INSIDE the try-covered work loop, not outside it.

### How this maps to real React
"This phase models react-reconciler's unwind machinery precisely. Real React's work loop (workLoopSync/workLoopConcurrent in ReactFiberWorkLoop) runs performUnitOfWork, and the loop is wrapped in a try/catch whose catch calls handleThrow -> throwException (ReactFiberThrow). throwException walks sourceFiber.return upward looking for a fiber that can handle the value. The discriminator is exactly typeof value.then === 'function' (a wakeable/thenable) -> suspend path, otherwise -> error path. On the suspend path it finds the nearest SuspenseComponent fiber, attaches the wakeable, and calls attachPingListener (the 'ping') which subscribes wakeable.then(ping, ping); when it resolves, pingSuspendedRoot schedules a re-render. On the error path it finds the nearest fiber whose class component defines getDerivedStateFromError/componentDidCatch (a class error boundary) — real React error boundaries are CLASS components only, which the project's later class-component phase builds on top of THIS engine. The ShouldCapture/DidCapture flags are real React fiber flags: throwException sets ShouldCapture on the boundary, unwindWork flips it to DidCapture, and beginWork on a Suspense/error boundary with DidCapture renders the fallback. The deep reason the catch lives at the loop level and not around recursion is React's premise that rendering is interruptible (time-slicing) and the work-in-progress tree is heap data linked by child/sibling/return, NOT the JS call stack — so when work resumes after yielding there is no stack frame to catch into; the return pointer IS the reconstructed stack. The project's Fiber.return is React's fiber.return; memoizedState on a Suspense boundary mirrors React's use of memoizedState for suspense state. The one simplification: this phase restarts the whole root rather than React's selective prepareFreshStack with current/alternate double-buffering, which is fine pedagogically and can be refined when the commit/diff phase lands."

<details><summary>Depends on</summary>

- A fiber-based work loop (this phase introduces the minimal version, but it presupposes the project is ready to move past the recursive create-only render)
- Function-component rendering (a minimal `fiber.type(props)` call path must exist so user code can throw)

</details>

<details><summary>References</summary>

- React source: packages/react-reconciler/src/ReactFiberThrow.js (throwException, attachPingListener)
- React source: packages/react-reconciler/src/ReactFiberWorkLoop.js (workLoopSync, performUnitOfWork, handleThrow, pingSuspendedRoot)
- React source: packages/react-reconciler/src/ReactFiberFlags.js (ShouldCapture, DidCapture)
- 'Build your own React' by Rodrigo Pombo (pomb.us/build-your-own-react) — the fiber/return-pointer work loop this project's loop is closest to
- React docs: Error Boundaries (legacy.reactjs.org/docs/error-boundaries.html) and <Suspense> (react.dev/reference/react/Suspense)

</details>

---

## Phase 8 — useState on top of the fiber reconciler

**🟠 Advanced** · _1-2 focused sessions (4-8 hours), assuming the fiber reconciler with function-component support and event handling already works from the prior phase_

**Goal.** Add a useState hook to the core (react.ts) and wire setState-triggered re-renders into the fiber renderer (react-dom.ts) so a function component can hold state and a counter re-renders on click.

**Why this phase.** Up to now every render is a top-down, create-only pass driven by an explicit render(element, container) call from main.js. Components are pure functions of their props and have no memory: there is no way for the UI to change in response to user interaction without the consumer manually re-calling render. useState is the first piece of *internal* state in the whole system, and it is the payoff that justifies the entire fiber/reconciliation machinery built in the prior phase. It introduces three foundational ideas the rest of React is built on: (1) state is stored on the fiber, not in the component closure, so it survives across renders; (2) calling setState *schedules* work (sets a fresh work-in-progress root) rather than synchronously mutating the DOM; (3) hook identity is positional (call-order based), which is the entire reason the Rules of Hooks exist. Completing this phase unlocks every interactive example from here on (forms, toggles, lists) and sets up useEffect, useReducer, and useRef, which are all variations on the same hooks-array-on-the-fiber pattern.

### Concepts to learn
- Why state must live ON the fiber (which persists across renders via the alternate/current pointer) and NOT in a module variable or the component's closure
- The work-in-progress fiber concept: a global wipFiber pointer set while a function component runs so useState knows which fiber it belongs to
- Positional hooks: a hooks array on the fiber plus a hookIndex counter incremented on each useState call within one render
- Rules of Hooks as a direct consequence of positional identity: stable call order means no hooks inside if/for/early-return, because hook N must map to the same logical state every render
- An update queue: setState pushes an action into a per-hook queue instead of mutating state immediately; the queue is drained at the START of the next render
- Scheduling a re-render: setState builds a fresh wipRoot from currentRoot (with alternate set) and resets nextUnitOfWork, so the existing work loop picks it up
- Functional updates (setState(prev => next)) vs value updates, and why functional form is the fix for stale closures
- Stale closures: the setState captured in an onClick closes over the state value from the render that created it; reading that captured variable inside the handler can be out of date

### What to build
- **Global render-context variables in src/react-dom.ts** — Add module-level mutables alongside the existing fiber globals: let wipFiber: Fiber | null = null (the fiber currently being evaluated) and let hookIndex = 0 (reset to 0 at the start of each function-component render). These must live in the SAME module that runs function components so useState can reach them.
- **updateFunctionComponent(fiber) in src/react-dom.ts** — The function that invokes a function component must, BEFORE calling fiber.type(fiber.props), do: wipFiber = fiber; hookIndex = 0; wipFiber.hooks = []. Then children = [fiber.type(fiber.props)] and reconcile them. This is the hook plumbing: every useState call during fiber.type(...) reads wipFiber/hookIndex.
- **A Hook type and a useState implementation** — Define interface Hook { state: any; queue: Array<any | ((prev:any)=>any)> }. Implement useState<T>(initial: T): [T, (action: T | ((prev:T)=>T)) => void]. It reads the OLD hook at the same index from the alternate fiber (wipFiber.alternate?.hooks?.[hookIndex]), seeds hook.state from oldHook.state if present else from initial, drains oldHook.queue applying each action (typeof action === 'function' ? action(hook.state) : action) to compute the current state, pushes the new hook onto wipFiber.hooks, increments hookIndex, and returns [hook.state, setState].
- **The setState dispatcher closure** — setState(action) pushes action into hook.queue, then SCHEDULES a re-render by rebuilding the root: wipRoot = { dom: currentRoot.dom, props: currentRoot.props, alternate: currentRoot }; nextUnitOfWork = wipRoot; deletions = []. It must NOT touch the DOM directly. The work loop (requestIdleCallback / your scheduler from the prior phase) then re-runs the whole tree and commits.
- **Decide where useState lives and how the renderer reaches the globals** — useState belongs conceptually in the core (react.ts) to preserve the react vs react-dom split, BUT it must read wipFiber/hookIndex which live in the renderer. Resolve this honestly: either (a) keep useState in react-dom.ts for now and re-export it from index.ts (simplest, accept the temporary split bleed and add a code comment noting real React uses a 'current dispatcher' to fix exactly this), or (b) introduce a tiny shared dispatcher object that react-dom assigns and react.ts reads. Pick (a) for this phase and note (b) as the real-React-accurate refinement.
- **Extend the Fiber type** — In src/types.ts (or wherever Fiber was defined in the prior fiber phase) add hooks?: Hook[] to the Fiber interface so wipFiber.hooks and oldHook are typed. Keep MyElement/MyChild unchanged — hooks are a fiber concern, not a vdom concern.
- **Export useState from the public API** — Add export { useState } from its module to src/index.ts so window.MyReact.useState exists after esbuild bundles the IIFE (--global-name=MyReact).
- **A Counter demo in react-user/main.js** — Replace the static demo with: const { createElement, render, useState } = MyReact; function Counter(){ const [count, setCount] = useState(0); return createElement('button', { onClick: () => setCount(c => c + 1) }, 'Count: ', count); } render(createElement(Counter, null), document.getElementById('root')). Note the prior fiber phase must already render function components AND attach onClick as a real event listener (not domNode.onclick = via the naive key loop) for the click to fire.

### Milestones
1. Confirm prerequisites from the prior fiber phase exist in src/react-dom.ts: a Fiber type, currentRoot, wipRoot, nextUnitOfWork, deletions, a performUnitOfWork/work loop, updateFunctionComponent (function components rendered via fiber.type(fiber.props)), a commit phase, and event-listener handling for on* props. If updateFunctionComponent or on* event handling is missing, build that first — useState cannot work without it.
2. Add hooks?: Hook[] to the Fiber type and define the Hook interface (state + queue).
3. Add wipFiber and hookIndex module globals to react-dom.ts, and inside updateFunctionComponent set wipFiber = fiber; hookIndex = 0; wipFiber.hooks = [] BEFORE invoking fiber.type. Build (npm run build) and reload react-user/index.html to confirm nothing regressed (existing static render still works).
4. Implement a minimal useState that ONLY returns [initialOrStored, noop] — read oldHook from wipFiber.alternate, seed state, push to wipFiber.hooks, bump hookIndex. No setState behavior yet. Wire a Counter that just displays useState(0)'s value (0). Build, reload, confirm it shows 0 and the typecheck (npm run typecheck) passes.
5. Add the queue: give each hook a queue, and have useState DRAIN oldHook.queue (apply each action) to compute current state before returning it.
6. Implement setState: push the action onto hook.queue, then schedule by setting wipRoot = { dom: currentRoot.dom, props: currentRoot.props, alternate: currentRoot }, nextUnitOfWork = wipRoot, deletions = []. Do NOT mutate the DOM here.
7. Wire setCount(c => c + 1) into the button's onClick. Build, reload, click the button, and watch the number increase on each click.
8. Add a second, independent useState in the same component (e.g. a second counter) and confirm the two states stay separate — this proves positional indexing works.
9. Demonstrate the stale-closure trap deliberately: a handler that calls setCount(count + 1) twice in a row and observe it only advances by 1; then switch to setCount(c => c + 1) twice and observe it advances by 2. Keep this as a documented teaching example.
10. Run npm run typecheck to confirm the Hook/Fiber types are sound, then npm run build for the final IIFE and verify via file:// reload.

### Acceptance criteria (verify before moving on)
- Opening react-user/index.html directly via file:// (no server) shows a button reading 'Count: 0'.
- Clicking the button increments the visible number by exactly 1 each click, with no manual re-call of render() from main.js — the re-render is triggered entirely by setState scheduling a new wipRoot.
- window.MyReact.useState is defined (typeof MyReact.useState === 'function' in the browser console) after npm run build.
- A component with two separate useState calls keeps the two values independent when each is updated (incrementing counter A does not change counter B).
- Calling setCount(c => c + 1) twice inside one handler advances the count by 2 (functional updates compose), whereas calling setCount(count + 1) twice advances it by only 1 (demonstrating, and the functional form fixing, the stale closure).
- npm run typecheck passes with the new Hook type and the hooks?: Hook[] field on Fiber.
- The DOM node is reused/updated across clicks rather than a new button being appended each time (the reconciler updates in place via the alternate tree); the page does not accumulate duplicate buttons.

### Pitfalls
- Storing state in a closure or module variable instead of on the fiber. If you do let stateValue outside the component, all instances share it and it does not survive the next render's function call. State MUST be read back from wipFiber.alternate.hooks[hookIndex] each render.
- Forgetting to reset hookIndex = 0 (and reassign wipFiber and wipFiber.hooks = []) at the START of each function-component render. If hookIndex is not reset, the second render reads hooks at the wrong offset and you get undefined/garbage state or a crash.
- Conditional or looped useState calls. Because identity is positional, putting a useState behind an if or returning early before later hooks shifts every subsequent hook's index on the next render and silently corrupts state. This is the concrete reason for the Rules of Hooks — call them unconditionally at the top level, same order every render.
- Draining the queue at the wrong time. Apply queued actions during the NEXT render inside useState (reading oldHook.queue), not synchronously inside setState. setState should only push to the queue and schedule.
- Mutating the DOM inside setState, or calling render() again from setState. setState must ONLY enqueue + set wipRoot/nextUnitOfWork and let the existing work loop + commit phase do the DOM work. Calling render() recreates the tree and loses reconciliation.
- Rebuilding wipRoot without alternate: currentRoot. If alternate is not set to the current root, the reconciler can't find old fibers/old hooks and will recreate DOM (duplicate buttons) and lose state. The new wipRoot must reuse currentRoot.dom and point alternate at currentRoot.
- The stale-closure trap with value updates: setCount(count + 1) captures count from the render that built the handler. Two calls in one handler both see the same captured count, so the second overwrites the first. Use setState(prev => ...) to read the latest queued value.
- Event handlers not firing at all. The original react-dom.ts copies props via domNode[key] = value, which makes onClick set the .onclick property — that actually works for a single handler, but if the prior fiber phase switched to addEventListener you must REMOVE old listeners and add new ones across re-renders, or each click fires stale handlers. Verify the on* path before blaming useState.
- Reading the count too early: if the Counter's child is the number count passed as a child to createElement, ensure your reconciler treats the changed text child as an update (updates nodeValue) rather than appending a new text node, otherwise the count appears to duplicate.

### How this maps to real React
"This mirrors React's real hooks architecture closely. (1) Hooks-on-the-fiber: React stores hooks as a singly-linked list on fiber.memoizedState (each hook has memoizedState, queue, next); this project's hooks ARRAY indexed by hookIndex is the pedagogically simpler equivalent of that linked list. (2) wipFiber + hookIndex map to React's module-internal currentlyRenderingFiber and workInProgressHook/currentHook cursors in ReactFiberHooks. (3) The update queue: React's useState queue is a circular linked list of update objects with an .action field and a pending pointer; setState (the dispatch function) appends to it and the queue is processed at the next render — this project's plain array + drain loop is the same idea. (4) Scheduling: setState building a fresh wipRoot from currentRoot is the toy version of dispatchSetState marking the fiber as needing work and scheduling via the Scheduler; real React does NOT synchronously re-render — it schedules a re-render, exactly as this phase does. (5) Functional updates: setState(prev => next) is real React's updater-function form; React applies queued updaters in order during render reduce-style, which is why two functional updates compose. (6) Rules of Hooks: React enforces stable call order for the very reason here — hook position determines identity; the eslint-plugin-react-hooks rule exists to catch conditional hooks. Honest divergences to note in comments: real React uses a 'dispatcher' object (ReactCurrentDispatcher.current) swapped between mount and update so the same useState import resolves to different implementations and so react-core never imports renderer internals — that dispatcher is the proper fix for the react/react-dom split this phase temporarily bends. Real React also has a bailout/eager-state optimization (Object.is comparison; skip re-render if state is unchanged) which this phase omits for clarity."

<details><summary>Depends on</summary>

- Fiber reconciler phase (work loop, performUnitOfWork, wipRoot/currentRoot/nextUnitOfWork/deletions, alternate pointers, commit phase)
- Function component support in the reconciler (updateFunctionComponent calling fiber.type(fiber.props))
- Reconciliation/diffing so re-renders UPDATE existing DOM rather than re-create it
- Correct event-handler (on*) prop handling so onClick fires

</details>

<details><summary>References</summary>

- https://pomb.us/build-your-own-react/ (Didact — step 8 'Function Components' and step 9 'Hooks'; this project's render history closely tracks this article)
- https://react.dev/reference/react/useState
- https://react.dev/reference/rules/rules-of-hooks
- https://react.dev/learn/state-as-a-snapshot (stale closures / state-as-snapshot mental model)
- https://react.dev/learn/queueing-a-series-of-state-updates (functional updaters composing)
- https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberHooks.js (real memoizedState linked list, dispatch queue, dispatcher)

</details>

---

## Phase 9 — useEffect: Effects, Dependency Arrays, and Cleanup

**🟠 Advanced** · _6-10 hours_

**Goal.** Add a useEffect hook that schedules side-effects to run AFTER commit, re-runs them only when a dependency array changes, and invokes a returned cleanup function on deps-change and on unmount.

**Why this phase.** So far the renderer can build and update DOM from state (useState + reconciliation), but a component has no sanctioned way to touch the world OUTSIDE the returned vdom: subscriptions, timers, manual DOM measurement, document.title, fetch, event listeners on window. Doing those in the render function body is the cardinal React sin because render runs at unpredictable times and possibly more than once. This phase introduces the discipline that makes React usable for real apps: side-effects are declared during render but DEFERRED until after the DOM is committed, and they are paired with cleanup so resources do not leak across re-renders or unmounts. It unlocks the mental model of "render is pure, effects are the escape hatch," and it forces the developer to make the commit phase a real, observable thing (mutations land, THEN effects fire). It also teaches dependency-array semantics — the single most misunderstood part of real React — by implementing the comparison themselves.

### Concepts to learn
- Render purity vs. side-effects: why mutating the world during render is wrong and effects must be deferred
- Commit phase as the boundary: DOM mutations happen first, effects fire after
- Storing effects on the fiber (hook slot) rather than running them inline in the component body
- Dependency-array shallow comparison (Object.is per element, same length) to decide re-run vs. skip
- Cleanup (destroy) functions: when they run (before next run + on unmount) and in what order across the tree
- Passive (useEffect, deferred/async) vs. layout (useLayoutEffect, sync after mutation) effect timing
- Mapping to class lifecycles: componentDidMount, componentDidUpdate, componentWillUnmount
- Effect-flush ordering: all cleanups across the committed tree run before any new setups

### What to build
- **useEffect(create, deps?) in src/react.ts** — New exported hook. Reads the current fiber + hook index from the same dispatcher cursor useState uses. Computes whether deps changed vs the previous fiber's (alternate's) hook at the same index via shallow areDepsEqual. Stores a hook { tag:'passive', deps, create, destroy, hasEffect }; hasEffect is true on mount, true when deps changed or deps undefined, false when deps equal. Returns nothing and does NOT call create — only records it.
- **useLayoutEffect(create, deps?) in src/react.ts** — Same bookkeeping as useEffect but tag:'layout'. Shares one internal pushEffect(tag, create, deps) so the only difference is the tag string and thus the flush moment.
- **areDepsEqual(prev, next) in src/react.ts** — Pure. null/undefined either side => false (always re-run); different length => false; else Object.is element-by-element. This is the hand-written dependency-array semantics.
- **Effect storage on the fiber** — Extend the useState-phase per-fiber hooks array so a slot can be an effect hook, plus a per-fiber fiber.effects array collected during render so commit need not rescan all hooks. Each effect hook carries its destroy across commits (copied from the alternate when deps are equal) so cleanup retains the right closure for a later unmount.
- **commitLayoutEffects in src/react-dom.ts** — After the existing mutation walk in commitRoot, synchronously walk committed fibers: run destroy() for every layout effect with hasEffect===true that has a stored destroy, THEN run create() for those same effects, storing the returned cleanup back as hook.destroy, then set hasEffect=false. Cleanups-first-then-setups across the committed subtree.
- **flushPassiveEffects + scheduling in src/react-dom.ts** — After commit, schedule passive effects to run AFTER paint, not synchronously: queueMicrotask at minimum, setTimeout(fn,0) closer to React. flushPassiveEffects walks pending fibers doing cleanups-first-then-setups for tag==='passive' with hasEffect===true. Guard with an alreadyScheduled boolean to avoid double-scheduling.
- **Unmount cleanup in the deletion path (src/react-dom.ts)** — When reconciliation deletes a fiber (DELETION effect-tag), before detaching its DOM node run destroy() for ALL its effect hooks (passive and layout) regardless of hasEffect, recursing into child fibers so a subtree unmounts bottom-up. The componentWillUnmount equivalent.
- **EffectHook in src/types.ts** — Add EffectHook { tag:'passive'|'layout'; create:()=>(void|(()=>void)); destroy?:()=>void; deps:any[]|undefined; hasEffect:boolean }, exported and distinct from the state-hook type so the hook union is explicit and checked by npm run typecheck.
- **Demo components in react-user/main.js** — Add: (a) a Clock using useEffect setInterval/clearInterval with deps []; (b) useEffect(()=>{document.title=`count: ${count}`},[count]); (c) a toggle that mounts/unmounts Clock so the developer SEES the interval stop on unmount; (d) a useLayoutEffect vs useEffect console.log pair to observe ordering.

### Milestones
1. Read the useState-phase machinery first
2. Add EffectHook type + per-fiber effects field
3. Implement areDepsEqual
4. Implement shared pushEffect + useEffect/useLayoutEffect
5. Export from barrel and build
6. Commit layout effects in commitRoot
7. Schedule + flush passive effects
8. Wire deps-driven re-run demo
9. Implement unmount cleanup in deletion path
10. Final typecheck + build + browser walkthrough

### Acceptance criteria (verify before moving on)
- In the browser console (file:// open of react-user/index.html), a useEffect with deps [] logs its message exactly ONCE on mount and never again across many state-driven re-renders.
- An effect with deps [count] re-runs ONLY on the renders where count actually changed: clicking a button that bumps an unrelated piece of state does NOT re-run it; clicking the count button does.
- The cleanup function runs in the correct moments: before the effect re-runs (you see 'cleanup' logged immediately before the next 'run' for the same effect) and once on unmount.
- A Clock component using setInterval + clearInterval cleanup: toggling it OFF stops the visible ticking AND throws no errors, proving clearInterval ran (you can also confirm in the Performance/console that no further ticks fire).
- Ordering is observable: a useLayoutEffect logs BEFORE the corresponding useEffect, and BOTH log AFTER the new DOM text/elements are already visible in the page (effects never run before commit).
- Putting setCount() inside a useEffect with NO dependency array reproduces an infinite update loop you can observe (then fixing it by adding correct deps stops it) — demonstrating you understand the failure mode, not that the bug ships.
- npm run typecheck passes with the new EffectHook type and useEffect/useLayoutEffect signatures; npm run build produces a dist/my-react.js exposing window.MyReact.useEffect and window.MyReact.useLayoutEffect.
- Cleanups-before-setups across the tree: with two sibling components both using effects whose deps changed, ALL cleanups log before ANY new setup logs in that flush.

### Pitfalls
- Calling create() during render (inside useEffect itself) instead of only RECORDING it. This is the whole point of the phase — effects must fire from commit, not from the render walk in src/react.ts. If you call it inline you've just reinvented the render-side-effect anti-pattern.
- Reading deps from the wrong fiber. The previous deps live on the ALTERNATE (old) fiber's hook at the same index, not on the current work-in-progress fiber. If your useState phase didn't keep an alternate/oldHook link, you must add it here or every effect will look brand-new every render and always re-run.
- Losing the destroy closure. When deps are equal and you SKIP the effect, you must still carry forward the prevHook.destroy so that a LATER unmount or a later deps-change cleans up the resource created on the original mount. Forgetting this leaks intervals/listeners.
- Hook index drift / conditional hooks. Because effects share the single hookIndex cursor with useState, calling useEffect inside an if/loop shifts every subsequent hook slot and silently corrupts deps comparison. The fixed call-order rule from the useState phase still applies — the symptom here is effects mysteriously re-running or comparing against the wrong previous deps.
- Infinite loop from missing deps + setState. useEffect(() => setCount(c=>c+1)) with no deps schedules a re-render, which re-runs the effect, forever. With your queueMicrotask scheduling this can hard-freeze the tab. Guard your demo and understand WHY: deps===undefined means run-every-commit.
- Object/array deps that are recreated each render (e.g. deps: [{}] or [[...]] or an inline arrow). Object.is sees a new reference every time so the effect runs every render even though it 'looks' stable — the classic real-React footgun, reproducible here because you implemented Object.is comparison yourself.
- Running passive effects synchronously. If flushPassiveEffects runs inside commitRoot synchronously, useEffect becomes useLayoutEffect and you lose the teaching distinction (and block paint). It MUST be deferred (queueMicrotask at minimum, setTimeout/rAF for after-paint).
- Wrong cleanup ordering: running each effect's cleanup-then-setup interleaved per fiber instead of ALL cleanups first then ALL setups across the flushed set. Sibling effects can then observe a half-torn-down world. Match React: cleanups sweep first, setups second.
- Forgetting the unmount path entirely. Reconciliation deletions must trigger destroy() for the removed subtree's effects; otherwise the Clock keeps ticking after it's gone from the DOM. This is a different code path from the deps-change cleanup and is easy to miss.
- Double-scheduling the passive flush on rapid re-renders. Without a 'already scheduled' boolean you queue N microtasks and run effects N times. Set the flag on schedule, clear it when the flush actually runs.

### How this maps to real React
"Maps directly to React's effect machinery. useEffect and useLayoutEffect share an implementation (mountEffect/updateEffect -> pushEffect) differing only by fiber flags and the HookHasEffect bit, exactly like the shared pushEffect(tag,...) here. React stores effects in a circular linked list on the fiber's updateQueue (this project simplifies to a per-fiber effects array) and tags the fiber with Passive / Update (layout) flags so commit knows which fibers have effects to run. The destroy function carried forward when deps are unchanged mirrors React copying the previous effect's destroy. areDepsEqual is React's areHookInputsEqual, comparing with Object.is over equal-length arrays and treating null deps as 'always run'. Timing: layout effects run synchronously in commit's layout sub-phase (commitLayoutEffects) AFTER mutations (commitMutationEffects) and before paint — matching this phase's commitRoot ordering; passive effects are scheduled to run after paint (React uses Scheduler/MessageChannel; queueMicrotask or setTimeout is the teaching stand-in for flushPassiveEffects). React's flushPassiveEffects does all destroys (commitHookEffectListUnmount) before all creates (commitHookEffectListMount) across the tree — the cleanups-first-then-setups rule reproduced here. Lifecycle mapping is exact: useEffect(()=>{},[]) ≈ componentDidMount, deps-driven re-run ≈ componentDidUpdate, returned cleanup ≈ componentWillUnmount (with React's subtlety, faithfully reproduced, that cleanup also runs between renders). The infinite-loop pitfall mirrors React: a setState in a depsless effect re-triggers it every commit."

<details><summary>Depends on</summary>

- Function components (type can be a Function; render calls it to get its vdom)
- Fiber tree + commit phase (work-in-progress tree, commitRoot mutating the DOM)
- Reconciliation/diffing with effect-tags including DELETION (the deletion path effects rely on)
- useState hook (the dispatcher: current-fiber pointer, hookIndex cursor, per-fiber hooks array, alternate/oldHook link)

</details>

<details><summary>References</summary>

- https://react.dev/reference/react/useEffect
- https://react.dev/reference/react/useLayoutEffect
- https://react.dev/learn/synchronizing-with-effects
- https://react.dev/learn/lifecycle-of-reactive-effects
- https://pomb.us/build-your-own-react/
- https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberHooks.js

</details>

---

## Phase 10 — Context: createContext, Provider, Consumer & useContext

**🟠 Advanced** · _2-4 focused sessions (assuming the fiber + function-component + hooks/useState phases are already complete; roughly 1 session for createContext+Provider+Consumer render-prop on the value-stack, 1-2 for useContext + subscription + re-render-on-change, plus a session for the demo and the identity/scoping experiments)_

**Goal.** Add a context system so any descendant can read the nearest provider's value during render without prop-drilling, and re-render only the consumers when that value's identity changes.

> 📌 **Single authoritative home for Context.** `useContext` is implemented here, NOT in the hook-roundup phase (the critic flagged a duplication).

**Why this phase.** Context is the first piece of state that flows DOWN the tree implicitly instead of through explicit props. Building it forces three deep ideas: (1) render is a top-down walk, so a provider visited before its descendants can publish a value they later read; (2) consumers must subscribe and be re-rendered when the value changes, which only works once a fiber tree + hooks dispatcher + scheduled re-render exist from earlier phases; (3) value identity (===) is the unit of change, which is why inline value={{...}} objects cause render storms. It unlocks realistic patterns (theme, current user, i18n, store) and reinforces the core/renderer split by giving react.ts a new element kind that react-dom.ts special-cases.

### Concepts to learn
- Implicit top-down data flow vs explicit prop-drilling
- Reference identity (===) as the change signal, and why useMemo-less inline objects/arrays defeat it
- Provider as an ancestor that publishes; consumer as a descendant that reads the NEAREST matching provider (lexical/tree nesting, not module order)
- A per-context runtime stack: push value on the way down into a Provider, pop on the way out, so siblings don't leak values
- Default value returned only when NO provider is found above the consumer
- Subscription model: how a consumer fiber registers interest and gets scheduled for re-render when its provider's value changes
- Why context bypasses normal prop comparison — a value change must reach consumers even if intermediate components 'bail out'
- Separation of core (createContext lives in react.ts and is renderer-agnostic) vs renderer (the actual push/pop + scheduling lives in react-dom.ts's fiber walk)

### What to build
- **src/context.ts (new file in core)** — Export createContext<T>(defaultValue: T). It returns a context OBJECT with a stable identity: { $$typeof: 'my.context', _currentValue: defaultValue, _defaultValue: defaultValue, Provider, Consumer }. Provider and Consumer are themselves element 'types' (special marker objects/functions) that carry a back-reference to their context via a _context field so the renderer can recognize them: e.g. Provider = { $$typeof: 'my.provider', _context: ctx } and Consumer = { $$typeof: 'my.consumer', _context: ctx }. Keep it framework-pure: NO DOM, NO scheduling here.
- **Type additions in src/types.ts** — Add a MyContext<T> interface, MyProviderType, MyConsumerType, and widen MyElement['type'] to also allow these marker objects (it is currently string | Function). Add an optional _context field threading. This makes the renderer's switch on element.type type-safe.
- **A runtime context value stack in src/react-dom.ts** — For each context, track its 'current' published value during the render walk. Simplest teaching approach: store a per-context stack array on the context object (ctx._valueStack: T[]) OR a single ctx._currentValue that you push/restore. When the walk ENTERS a Provider fiber: save the old value, set ctx._currentValue = provider.props.value. When it EXITS (after rendering children): restore the old value. This guarantees correct nearest-provider + sibling isolation.
- **Renderer special-casing for Provider in the fiber/reconcile function** — In whatever function turns an element into a fiber and recurses into children (from the earlier fiber phase — e.g. performUnitOfWork / reconcileChildren), detect element.type.$$typeof === 'my.provider'. A Provider renders its children directly (it has no DOM node of its own — treat it like a fragment/host-less fiber). Around processing its children, do the push/restore described above. Read the published value from props.value (NOT props.children-adjacent — value is a normal prop).
- **useContext(ctx) hook in the hooks module (e.g. src/hooks.ts from the hooks phase)** — During a function component's render, useContext reads ctx._currentValue (the value published by the nearest enclosing Provider at this point in the walk) and returns it. If no provider pushed a value, it returns ctx._defaultValue. It must ALSO register the currently-rendering fiber as a dependent of this context so it can be re-rendered when the value changes (push the fiber into a ctx._subscribers set, or mark wipFiber.dependencies). Reuse the existing 'currently rendering fiber' pointer the hooks dispatcher already maintains.
- **Context.Consumer support (render-prop form)** — Detect element.type.$$typeof === 'my.consumer'. A Consumer's single child is a FUNCTION; the renderer calls child(ctx._currentValue ?? ctx._defaultValue) and renders the returned element. This is the no-hooks path and is the bridge for the demo. Implement it in the same renderer switch as Provider.
- **Change-propagation / re-render-on-change logic** — When a Provider re-renders with a value !== its previous value (compare by ===, store previous on the provider fiber as prevValue), schedule re-render of all subscribing consumer fibers in this subtree. In the teaching version this can be: walk the provider's child subtree and mark any fiber whose dependencies include this context as dirty (or simpler: trigger a full re-render from the provider fiber). Keep the === comparison explicit and commented so the identity lesson is visible.
- **Barrel export update in src/index.ts** — Re-export createContext (and useContext if hooks live in their own module) so the IIFE build exposes window.MyReact.createContext / window.MyReact.useContext for react-user/main.js.
- **Demo additions in react-user/main.js** — A ThemeContext = createContext('light'); a <ThemeContext.Provider value={theme}> wrapping a tree; a deep child function component that calls useContext(ThemeContext) to render the theme; a button (onClick from the events phase) that toggles theme and triggers re-render, proving consumers update and non-consumers don't. Also a Consumer render-prop example to prove both APIs work.

### Milestones
1. Confirm prerequisites exist from earlier phases: function components are rendered, there is a fiber tree, a hooks dispatcher tracks a 'currently rendering fiber', and a setState/scheduleUpdate triggers a re-render. Context CANNOT be built on the current create-only recursive render in src/react-dom.ts — note explicitly which earlier phase functions (performUnitOfWork/reconcile, useState) you are extending.
2. Create src/context.ts with createContext returning the context object (with $$typeof markers, _currentValue, _defaultValue, Provider, Consumer). No DOM, no scheduling. Add the MyContext/MyProviderType/MyConsumerType types to src/types.ts and widen MyElement['type']. Wire createElement so <Ctx.Provider> and <Ctx.Consumer> produce normal elements whose .type is the marker object.
3. Add createContext to src/index.ts, run npm run build + npm run typecheck. In react-user/main.js create a context, render a <Ctx.Provider value={'x'}> wrapping a plain <div> child, open react-user/index.html via file:// and confirm the Provider renders its children with NO extra wrapper DOM node (Provider is host-less).
4. Implement Context.Consumer (render-prop) in the renderer switch: it calls its child function with the published value (or default) and renders the result. Demo a Consumer with NO provider above it to prove the DEFAULT value path, then add a Provider above it to prove the override path. Verify both strings appear in the browser.
5. Implement the push/restore value stack in src/react-dom.ts around Provider children, then add useContext(ctx) in the hooks module reading ctx._currentValue and falling back to _defaultValue. Demo a deeply nested function component reading the value via useContext; verify it shows the provider's value, and the default when moved outside the provider.
6. Add subscription: useContext registers the current fiber as a dependent of the context (ctx._subscribers / fiber.dependencies). Add prevValue tracking on the Provider and a === comparison. Wire a button (onClick) + setState in the demo to change the provider value; verify consumers re-render and display the new value.
7. Prove re-render scoping and the identity trap: add a sibling component that does NOT use the context and log/observe that it does not need to re-render on a value change; then change value={{theme}} to an inline object created each render and observe consumers re-render every time even when the logical value is unchanged — document this as the identity lesson.
8. Final pass: npm run typecheck clean, npm run build, reload index.html via file://, and confirm all four pieces (createContext, Provider override, Consumer default+override, useContext + re-render on change) work together in one demo.

### Acceptance criteria (verify before moving on)
- In the browser (react-user/index.html via file://), a function component nested several levels under <Ctx.Provider value={'dark'}> displays 'dark' via useContext, and displays the createContext default (e.g. 'light') when rendered with no provider above it.
- The <Ctx.Provider> itself produces NO DOM element — inspecting the DOM shows the provider's children mounted directly under the provider's parent, with no extra wrapper node.
- Context.Consumer with a render-prop child renders the same value useContext would, and falls back to the default value when no provider is present.
- Clicking a button that toggles the provider's value updates every consumer's displayed text on screen, and the change is visible after a single click (proving scheduled re-render reaches consumers).
- A sibling subtree that does not consume the context shows it is not forced to re-render on a value change (e.g. a console.log render counter in the non-consumer does not increment, while the consumer's does).
- Passing an inline object literal as value (value={{ theme }}) causes consumers to re-render on every provider render even when theme is logically unchanged, while passing a stable/memoized value does not — observable via render counters.
- Nested providers of the SAME context resolve to the nearest one: a consumer between an outer Provider value='a' and an inner Provider value='b' reads 'b', and a consumer outside the inner one reads 'a'.
- npm run typecheck passes and npm run build produces dist/my-react.js exposing window.MyReact.createContext and window.MyReact.useContext.

### Pitfalls
- Trying to build context on the CURRENT renderer: src/react-dom.ts today only creates nodes and never updates them, has no fibers, no function-component invocation, and no hooks dispatcher. useContext + re-render-on-change are IMPOSSIBLE without the fiber/hooks phases. Don't fake it — either depend on those phases or restrict this phase to the Consumer render-prop + push/pop value (which works on a simpler walk) and add useContext once hooks exist.
- Reading the provider value from the wrong place: value is a normal prop (provider.props.value), but remember this project keeps children as a SIBLING of props (createElement spreads children separately), so do NOT look for value inside children, and do NOT assume children live in props.children like real React.
- Forgetting to RESTORE the previous context value after rendering a Provider's children. If you only set ctx._currentValue on enter and never restore on exit, a Provider's value leaks to later siblings/uncles in the walk, breaking nearest-provider semantics. Save-old-then-restore (stack discipline) is mandatory.
- Comparing values with deep equality instead of ===. Real React uses Object.is for the value-changed check. If you deep-compare you'll diverge from React's mental model and hide the inline-object footgun the lesson is meant to teach.
- Identity-based default sharing bug: storing the published value on the context object's _currentValue is fine for a single synchronous render pass, but if you later add concurrency/multiple roots it breaks. For this teaching project a single render pass is fine — just document the limitation rather than over-engineering.
- Subscriber set leaks: if useContext pushes the fiber into ctx._subscribers but you never clean up unmounted fibers, you'll re-render stale fibers and grow the set forever. At minimum clear/rebuild subscribers each render or key by live fibers.
- Treating Provider/Consumer as host elements: passing element.type (a marker object) to document.createElement will throw or create a bogus element. The renderer MUST branch on $$typeof BEFORE the document.createElement path in src/react-dom.ts.
- Type widening cascade: MyElement['type'] is currently string | Function. Adding marker-object types can break the existing `domNode = document.createElement(element.type as string)` and the function-component branch — make sure the type guards narrow correctly so typecheck stays clean.
- Consumer child must be a FUNCTION, not an element. If the demo writes <Ctx.Consumer><div/></Ctx.Consumer> instead of <Ctx.Consumer>{value => <div/>}</Ctx.Consumer>, the renderer will try to render a function-call on a non-function. Validate/clearly require the render-prop shape.
- Over-eager full-tree re-render: the easy implementation (re-render from the provider on any value change) works but contradicts the 'only consumers re-render' lesson. Be explicit about which version you implemented and what its cost is, so the acceptance criterion about non-consumers can be honestly evaluated.

### How this maps to real React
createContext returns an object with $$typeof Symbol.for('react.context'), a Provider/Consumer pair, _currentValue and _defaultValue — this project's string-tagged markers + single _currentValue are the faithful simplification. React pushes/pops the value on a stack during the render walk (pushProvider sets context._currentValue and saves the previous on the fiber's stack frame; popProvider restores it on unwind) — the save-old-then-restore here is exactly that. useContext maps to readContext: it returns the nearest provider's _currentValue (or default) AND records a dependency on the fiber. Change detection uses Object.is in updateContextProvider; on a difference, propagateContextChange scans the subtree and marks dependent fibers to re-render even with unchanged props — the === compare + mark-dependents design here mirrors that, and reproduces the real inline-value={{...}} re-render footgun. Honest caveat: React's propagation is more surgical (lanes/bailout) than this simplified mark-subtree/re-render-from-provider version.

<details><summary>Depends on</summary>

- Function components (render must be able to invoke a Function-typed element.type and render its return value)
- Fiber tree + reconciler (a tree walk with begin/complete phases that visits ancestors before descendants and can update/skip nodes, replacing the current create-only render in src/react-dom.ts)
- Hooks dispatcher + useState/useReducer (a 'currently rendering fiber' pointer and a scheduleUpdate/re-render mechanism that useContext and value-change propagation reuse)
- Event handling (onClick) and props/attribute fix (the current naive domNode[key]=value loop must handle event handlers so the demo's toggle button works)

</details>

<details><summary>References</summary>

- React source: packages/react/src/ReactContext.js (createContext shape: $$typeof, _currentValue, _defaultValue, Provider/Consumer)
- React source: packages/react-reconciler/src/ReactFiberNewContext.js (pushProvider/popProvider, readContext, propagateContextChange)
- React source: packages/react-reconciler/src/ReactFiberBeginWork.js (updateContextProvider — Object.is value comparison and bailout)
- React docs: useContext and createContext (default value semantics, render-prop Consumer as legacy API)
- React docs / Kent C. Dodds: 'How to use React Context effectively' (the inline-object value re-render pitfall and useMemo fix)
- Rodrigo Pombo, 'Build your own React' (build-your-own-react.vercel.app) — the fiber/performUnitOfWork/reconcileChildren scaffolding this project's earlier phases follow, the natural place to splice Provider push/pop

</details>

---

## Phase 11 — Round out the hook set on the fiber machinery: useReducer, useRef, useMemo/useCallback, useContext, useLayoutEffect, custom hooks (and useImperativeHandle)

**🟠 Advanced** · _3-5 focused sessions (roughly 8-14 hours): useReducer + useState-on-top is quick; useMemo/useCallback/useRef are each small; useContext (push/pop value, restore) and useLayoutEffect timing are the two that take real care; the demo and the optional forwardRef/useImperativeHandle add the tail._

**Goal.** Extend the existing hooks-on-fiber dispatcher so a single linked list of hook objects on each function fiber powers useReducer (with useState rebuilt on top of it), useRef, useMemo, useCallback, useContext, useLayoutEffect, and user-authored custom hooks, all verifiable in the file:// demo.

> 📌 Scope correction per critic: `useContext` lives in Phase 10; basic `useRef` (mutable box) stays here, but DOM-ref attachment / `forwardRef` / `useImperativeHandle` are deferred to Phase 16 (Refs). This phase also rebuilds `useState` on top of `useReducer` — a refactor of the Phase 8 version, not a second copy.

**Why this phase.** The prior phase establishes the hard part: function-component fibers, a wipFiber/hookIndex cursor, and a hooks linked list that survives across renders by index. Once that machinery exists, every remaining hook is a small, well-defined variation on the SAME pattern (read/create the hook at the current index, return a value, sometimes schedule a re-render). This phase is where the developer internalizes the deep truth of React hooks: they are not magic, they are positional slots on a fiber, and the entire public hook API is composable sugar over two primitives (a state cell that triggers re-render = useReducer, and an effect cell that runs after commit = useEffect). Building useState AS useReducer, and writing a custom hook that composes the others, is the moment the mental model clicks. It also unlocks real apps in the demo (forms, refs to focus inputs, context for theming, memoized derived values) without touching the core/renderer separation.

### Concepts to learn
- Hooks are positional: identified by call order/index within a fiber, not by name — hence the Rules of Hooks (no conditional hook calls)
- useState is literally useReducer with a fixed reducer (action) => typeof action === 'function' ? action(state) : action
- The two fundamental hook kinds: state cells (queue actions, schedule work) vs effect cells (store {effect, deps, cleanup, tag}, run during/after commit)
- Dependency-array comparison: shallow Object.is per element, plus the 'no deps = every render, [] = once' rules, and how useMemo/useCallback are pure caches with NO commit-phase side effects
- useRef is the degenerate memo: a stable mutable {current} box created once and returned every render; DOM refs are just a ref whose .current the renderer assigns during commit
- Context as a runtime: a Provider pushes a value while its subtree renders, useContext reads the nearest provider's current value, and consumers must re-render when the value changes
- useLayoutEffect vs useEffect timing: layout effects run synchronously after DOM mutation but before the browser paints; passive effects run after paint
- Custom hooks: composition of primitives, sharing stateful LOGIC (not state) across components because each call gets its own slots on the calling fiber
- useImperativeHandle as useLayoutEffect that writes a custom object onto a forwarded ref's .current

### What to build
- **src/hooks.ts (new): central hooks module exporting the dispatcher** — Create a dedicated module so react.ts (core) stays focused on createElement. It holds the cursor state shared with the renderer: `let wipFiber`, `let hookIndex`, and setters `prepareToUseHooks(fiber)` / `finishHooks()` that react-dom.ts calls around each function-component invocation. The renderer already owns wipFiber from the prior phase; expose a tiny setter so hooks.ts can read it. Each hook reads/creates `wipFiber.hooks[hookIndex++]`.
- **useReducer(reducer, initialArg, init?) — the new state primitive** — Hook object shape: `{ state, queue: Action[] }`. On mount: state = init ? init(initialArg) : initialArg. On update: drain oldHook.queue by folding each action through reducer to compute current state. dispatch(action) pushes onto queue and calls the renderer's scheduleRerender (the same wipRoot/nextUnitOfWork scheduler from the prior phase). Returns [state, dispatch].
- **useState(initial) rebuilt on top of useReducer** — Replace the prior phase's standalone useState with: `const stateReducer = (state, action) => typeof action === 'function' ? action(state) : action; export const useState = (initial) => useReducer(stateReducer, initial);`. This is the headline teaching moment — keep both names exported from index.ts.
- **useRef(initialValue)** — Hook object `{ current: initialValue }` created once on mount and returned as-is on every subsequent render (read oldHook if present, else create). No re-render is ever scheduled when .current mutates. Returns the SAME object identity across renders.
- **DOM ref wiring in src/react-dom.ts** — In the commit/updateDom path, treat a prop named `ref` specially: do NOT set it as a DOM attribute. After the host DOM node is created/attached, if `props.ref` is a function call `ref(domNode)`, if it's an object set `ref.current = domNode`; on unmount set it back to null. This makes `useRef` usable for focusing inputs.
- **useMemo(factory, deps) and useCallback(fn, deps)** — Hook object `{ value, deps }`. On update compare deps to oldHook.deps with a shared `areDepsEqual(a, b)` helper (handles undefined deps = always recompute, and Object.is per element). If equal, return cached value; else run factory(), store. useCallback is `useMemo(() => fn, deps)`. NO effect scheduling — these are pure caches.
- **areDepsEqual(prevDeps, nextDeps) helper in src/hooks.ts** — Returns false if either is undefined (recompute every render), true only if same length AND Object.is for every index. Reused by useMemo, useCallback, useEffect, useLayoutEffect — single source of truth for dep semantics.
- **Context: createContext(defaultValue), a Provider element type, and useContext(context)** — createContext returns `{ _currentValue: defaultValue, Provider }`. Implement Provider as a function component (its type is a function) that, when the renderer invokes it, pushes context._currentValue = props.value, renders props.children, and the value stays set while the subtree renders synchronously in the same pass. useContext(context) reads context._currentValue at call time and registers the fiber so it re-renders (simplest correct version: rely on the top-down re-render already triggered when the Provider's parent re-renders).
- **useLayoutEffect(effect, deps) + extend the effect machinery from useEffect** — Reuse the prior phase's effect hook object `{ effect, deps, cleanup, tag }`. Add a `tag` distinguishing 'layout' vs 'passive'. In react-dom.ts commit: after DOM mutations, run cleanup+effect for all 'layout' hooks SYNCHRONOUSLY (inline, same task); run 'passive' effects deferred (the prior phase likely used setTimeout/queueMicrotask/requestIdleCallback). useEffect tags 'passive', useLayoutEffect tags 'layout'.
- **forwardRef(component) + useImperativeHandle(ref, createHandle, deps)** — forwardRef wraps a component so the renderer passes `ref` as a second arg instead of via props. useImperativeHandle is implemented as a layout effect that does `ref.current = createHandle()` (or calls ref if function) when deps change. Mark this OPTIONAL/last — only build if forwardRef from the prior phase exists; otherwise note it as a stretch.
- **src/index.ts barrel update** — Re-export the full new surface: useReducer, useState, useRef, useMemo, useCallback, useContext, createContext, useLayoutEffect (and forwardRef/useImperativeHandle if built). Verify window.MyReact exposes them after build.
- **src/types.ts additions** — Add Hook union types (StateHook, EffectHook, MemoHook, RefHook), a Context<T> interface, and extend the Fiber type (from prior phase) if needed. Keep MyElement.props as ref-aware.
- **react-user/main.js demo rewrite exercising every hook** — A small app: a counter using useReducer directly (inc/dec actions) AND a counter using useState (prove they share machinery); a text input that gets focus() via useRef on mount in useLayoutEffect; a useMemo deriving an expensive value from the counter; a useCallback handler passed down; a ThemeContext Provider + useContext consumer showing the theme color; and ONE custom hook (e.g. useToggle or useWindowSize) composing useState/useReducer + useEffect.

### Milestones
1. Read the prior-phase code (src/react-dom.ts function-component path, the wipFiber/hookIndex cursor, the existing useState/useEffect, and the scheduler) and write down the exact hook-object shapes and the scheduleRerender entry point you will reuse.
2. Create src/hooks.ts and MOVE the existing useState/useEffect there (or leave the dispatcher state where it is but centralize). Wire react-dom.ts to call prepareToUseHooks(fiber)/finishHooks() around each function-component call. Build, confirm the existing counter still works in react-user — no behavior change yet.
3. Implement useReducer with the {state, queue} hook object and dispatch->scheduleRerender. Add a demo counter with inc/dec/reset actions. Build + open index.html: clicking buttons updates the count.
4. Re-implement useState as useReducer with the function-or-value stateReducer. Confirm the ORIGINAL useState counter still works AND that the functional updater form setCount(c => c+1) works (batch two updates in one handler to prove the queue folds in order).
5. Implement areDepsEqual, then useMemo and useCallback. Add a demo: an expensive derived value memoized on [count], and a useCallback handler whose identity stays stable across re-renders (log to console to prove identity stability when deps don't change).
6. Implement useRef returning a stable {current}. Add DOM-ref handling in react-dom.ts (skip 'ref' as an attribute, assign .current to the host node on commit). Demo: an <input ref={inputRef}> focused in useLayoutEffect on mount — verify the cursor lands in the input on page load.
7. Implement useLayoutEffect by tagging effects 'layout' and running them synchronously in commit before paint; keep useEffect 'passive'. Demo: measure the input's width in a layout effect and render it, proving no flicker (no intermediate frame with the wrong value).
8. Implement createContext + Provider + useContext. Demo: a ThemeContext.Provider value={theme} wrapping a deeply nested consumer that reads the color via useContext; toggle theme from a button and watch the nested node restyle.
9. Write ONE custom hook (e.g. useToggle returning [on, toggle] or useWindowSize) that composes the primitives; use it in the demo and confirm each component instance gets independent state.
10. (Optional/last) If forwardRef exists from the prior phase, implement useImperativeHandle as a layout effect; demo a child exposing a focus() method to a parent via a forwarded ref.
11. Update src/index.ts barrel + src/types.ts; run npm run typecheck (must pass — esbuild won't catch type errors) then npm run build; reopen react-user/index.html and walk through every demo widget.

### Acceptance criteria (verify before moving on)
- In react-user/index.html (opened via file://) a useReducer counter increments/decrements/resets on button clicks with no console errors.
- The useState counter still works AND setCount(c => c + 1) called twice in one click handler increases the count by 2 — proving the queue folds actions in order through the stateReducer.
- A useCallback'd handler logs the SAME function identity across multiple re-renders while its deps are unchanged, and a NEW identity only when a dep changes (visible via console.log of a counter you bump on identity change).
- A useMemo'd value only recomputes when its dep array changes (add a console.log inside the factory; it fires on first render and on dep change, not on unrelated re-renders).
- An <input> with a useRef is focused automatically on page load via useLayoutEffect (the text cursor is blinking in the field without clicking).
- A useContext consumer nested several levels below a Provider shows the provided theme color, and clicking a 'toggle theme' button updates that nested node's color.
- A layout effect that reads layout (e.g. element width) sees the committed DOM (non-null measurement) and runs before the browser paints (no observable flash of the pre-effect state).
- A custom hook used in two separate component instances maintains independent state per instance.
- npm run typecheck passes with strict tsconfig and npm run build emits dist/my-react.js exposing all new hooks on window.MyReact (verifiable as Object.keys(MyReact) in the console).
- Removing/commenting a hook call so that hook order changes between renders produces visibly WRONG state — demonstrating to the developer why the Rules of Hooks exist (a deliberate teaching experiment, then reverted).

### Pitfalls
- Hook ordering: because hooks are indexed by call order on wipFiber.hooks, any conditional/early-return hook call shifts every later hook's slot and silently corrupts state. Easy to hit when refactoring the demo — make sure prepareToUseHooks resets hookIndex=0 for EACH function-component render, including re-renders.
- useReducer queue draining: you must read the queue from the OLD hook (oldFiber.alternate's hook at the same index), fold ALL queued actions, then CLEAR the queue. Forgetting to clear means actions replay forever; reading the new hook's empty queue means updates are lost.
- useState-as-useReducer functional updates: the stateReducer must detect `typeof action === 'function'` and call it with prev state. If you skip this, setCount(c => c + 1) stores the function itself as state and renders [object Function].
- areDepsEqual edge cases: undefined deps (no array passed) must mean 'recompute every render' for useMemo/useCallback (and 'run every render' for effects), while [] means 'once'. Conflating undefined with [] makes once-effects run forever or memo never recompute.
- DOM ref as attribute: the naive `domNode[key] = value` loop in react-dom.ts will set `domNode.ref = refObject`, which is meaningless and pollutes the node. You MUST special-case 'ref' (and you already need to special-case event handlers / children) before the generic prop copy.
- useRef must NOT schedule a re-render on .current mutation — that is the whole point. If you accidentally route it through useReducer/useState, mutating .current triggers renders and you've reinvented state.
- Context value staleness: with a top-down re-render model, useContext reads context._currentValue at render time, so the Provider MUST set the value BEFORE rendering its children and the consumers must actually be re-rendered in the same pass. If your renderer bails out of re-rendering a subtree (early phase has no bailout, so you're fine), context won't update — note this limitation rather than faking a subscription system.
- Provider value leaking across siblings: if you set context._currentValue on enter but never restore it after the subtree, a sibling without a Provider sees the wrong value. In a synchronous recursive render you can push/pop the value (save previous, restore on the way out) — handle nested Providers of the same context.
- useLayoutEffect timing: it must run synchronously inside the commit, AFTER DOM mutation but BEFORE returning control to the browser. If you accidentally schedule it with the same deferral as useEffect (setTimeout/microtask), you lose the 'before paint' guarantee and measurements/focus can flash.
- Effect cleanup ordering: on update you must run the PREVIOUS effect's cleanup before running the new effect (and on unmount run cleanup). Mixing layout and passive effects in one list requires filtering by tag so layout cleanups run synchronously and passive ones deferred.
- esbuild builds even with type errors: since build (esbuild) strips types without checking, a broken Hook union or Fiber type will ship a build that crashes at runtime in the demo. Always run npm run typecheck before trusting the build.
- Stable identity from useMemo/useCallback is only a hint, not a guarantee in real React, but in THIS implementation it's exact — don't let the demo rely on referential equality for correctness in a way that would break under React's GC of memo caches.

### How this maps to real React
"This mirrors React's real architecture precisely. In React, hooks live on the fiber as `fiber.memoizedState`, a singly-linked list of hook objects walked in order each render via an internal cursor (currentHook/workInProgressHook) — exactly your wipFiber.hooks + hookIndex. The active dispatcher is swapped between mount and update implementations (ReactCurrentDispatcher / HooksDispatcherOnMount vs OnUpdate); your prepareToUseHooks/finishHooks is the simplified equivalent. useState really is implemented in terms of the same update-queue machinery as useReducer with `basicStateReducer = (state, action) => typeof action === 'function' ? action(state) : action` — your stateReducer is verbatim this. State hooks carry an update queue (a circular linked list in React) that the reducer folds over on the next render, just like your `queue`. useRef returns `{ current }` stored once in memoizedState and is the canonical 'escape hatch' for mutable non-render data; DOM refs are committed by the renderer (commitAttachRef / detachRef setting ref.current), which is why ref is a reserved prop, not a DOM attribute — matching your special-casing in react-dom.ts. useMemo/useCallback store `[value, deps]` (callback for useCallback) and recompute on `areHookInputsEqual` using Object.is — your areDepsEqual; React explicitly documents these as caches it MAY discard, so they're not for side effects. Context: createContext gives an object with `_currentValue`; the Provider pushes/pops the value on a stack as the renderer descends/ascends (pushProvider/popProvider) and consumers read `_currentValue` — your push-before-children/restore-after model is the faithful simplification (real React adds a subscription/propagation pass with bailout, which you correctly omit). useLayoutEffect vs useEffect differ only by the commit phase that flushes them: layout effects run synchronously in the commit (commitLayoutEffects, after mutation, before paint) while passive effects are scheduled and flushed asynchronously after paint (flushPassiveEffects) — your 'layout' vs 'passive' tag is exactly React's HookLayout/HookPassive flags. forwardRef makes the renderer pass ref as the component's second argument, and useImperativeHandle is implemented in React as a layout effect (imperativeHandleEffect) that assigns the created handle to ref.current — your design matches. Custom hooks are not a mechanism at all in React: they're plain functions that call hooks, getting fresh slots on whichever fiber is rendering, which is why they share logic but never state — your composition approach is identical."

<details><summary>Depends on</summary>

- Function components + fiber tree (wipFiber, alternate/current, child/sibling/return links)
- Hooks dispatcher foundation: wipFiber.hooks list + hookIndex cursor, plus the FIRST useState and useEffect
- Reconciliation/diffing with a commit phase (so effects have a commit point to run in, refs have a node to attach to, and dispatch can scheduleRerender)
- An update scheduler (wipRoot/nextUnitOfWork or equivalent) that dispatch() can call to re-render from the root

</details>

<details><summary>References</summary>

- React docs: built-in hooks reference (useReducer, useRef, useMemo, useCallback, useContext, useLayoutEffect, useImperativeHandle) — https://react.dev/reference/react
- React docs: Rules of Hooks (why call order matters) — https://react.dev/reference/rules/rules-of-hooks
- React docs: 'Reusing Logic with Custom Hooks' — https://react.dev/learn/reusing-logic-with-custom-hooks
- React docs: 'Passing Data Deeply with Context' + useContext — https://react.dev/learn/passing-data-deeply-with-context
- Build-your-own-React (Rodrigo Pombo, 'Didact') — the function-component + hooks-on-fiber model this project follows — https://pomb.us/build-your-own-react/
- React source: ReactFiberHooks.js (basicStateReducer, areHookInputsEqual, mount/update dispatchers) for verifying the useState=useReducer equivalence
- MDN: Element.focus(), and the difference between layout (sync, pre-paint) and async work for understanding useLayoutEffect timing

</details>

---

## Phase 12 — A Real Event System: from per-node listeners to root delegation with synthetic events

**🟡 Intermediate** · _6-10 hours across two sittings: ~2-3h for the per-node baseline (Steps 1-5) and ~4-6h for the delegation/synthetic/capture/onChange upgrade (Steps 6-9)._

**Goal.** Replace the broken `domNode[key] = value` prop loop so that `onClick`-style handlers actually fire, first via per-node `addEventListener` in a new `updateDom`, then upgraded to a single root-level delegated listener that builds a normalized synthetic event and walks the bubble path.

> 📌 Upgrade-only: the basic `addEventListener` wiring already landed in Phase 1. This phase adds root-level **delegation** + a normalized **synthetic event**.

**Why this phase.** Right now event handlers are a silent no-op: in `src/react-dom.ts` the loop `(domNode as any)[key] = element.props[key]` assigns the camelCase key `onClick` as a DOM *property*, but the DOM only recognizes the lowercase IDL attribute `onclick`. So `createElement("button", { onClick: fn })` attaches `fn` to a non-existent `domNode.onClick` and nothing ever runs. Interactivity is the whole point of a UI library — without working events you cannot build a counter, a toggle, or a form, which means the later state/reconciliation phases have nothing observable to drive. This phase makes the library actually *do something* when the user clicks, and it forces the developer to confront the central design fork React itself faced: attach N listeners to N nodes (simple, leaky on update) vs. attach ONE listener at the root and dispatch (the delegation model React shipped for ~25 years). Building both, in order, teaches why delegation exists rather than just asserting it.

### Concepts to learn
- DOM property vs. attribute vs. event listener — why `node.onClick = fn` fails but `node.onclick = fn` and `addEventListener('click', fn)` work
- addEventListener / removeEventListener and why you must keep the SAME function reference to remove a listener (listener leaks on re-render)
- Event propagation phases: capture (root→target) then target then bubble (target→root); the third `useCapture`/`{capture:true}` arg
- Event delegation: one listener at a container that uses `event.target` + DOM traversal to find which logical handler to run
- The synthetic event pattern: wrapping the native event in a normalized object with a stable cross-browser API and controllable preventDefault/stopPropagation
- Prop-name → event-type mapping conventions: `onClick`→`'click'`, `onClickCapture`→`'click'` capture phase, and why `onChange` in React means the native `input` event
- onChange vs onInput vs native change semantics for text inputs, checkboxes, and selects
- Legacy React event pooling (pre-17) and why React 17+ removed it — historical context, not something to reimplement

### What to build
- **`isEvent`, `isProperty`, `isGone`, `isNew` predicate helpers in src/react-dom.ts** — Small pure functions that classify a prop key. `isEvent = (key) => key.startsWith('on')`. `isProperty = (key) => key !== 'children' && !isEvent(key)`. `isGone(prev, next) = (key) => !(key in next)` and `isNew(prev, next) = (key) => prev[key] !== next[key]`. These replace the blind `for (const key in element.props)` loop and are the seam the whole event system hooks into.
- **`updateDom(domNode, prevProps, nextProps)` function in src/react-dom.ts** — The canonical reconciler-style prop applier. Step A (this phase): remove old/changed event listeners (`removeEventListener(eventType(key), prevProps[key])`), then remove gone plain props (set to ''), set new/changed plain props (`domNode[name] = value`), and add new/changed event listeners (`addEventListener(eventType(key), nextProps[key])`). On initial create call it as `updateDom(node, {}, props)`. This is the BASELINE per-node implementation.
- **`eventType(propKey)` name-mapping helper** — Maps `'onClick'`→`'click'`, `'onMouseEnter'`→`'mouseenter'`, `'onDoubleClick'`→`'dblclick'` (special case), and `'onChange'`→`'input'` (React semantics) or `'change'` for the naive baseline. Strips the `on` prefix and lowercases. Document the casing trap right here in a comment: the native type is all-lowercase, the prop is camelCase.
- **Rewire `render` in src/react-dom.ts to call `updateDom(domNode, {}, element.props ?? {})`** — Delete the `(domNode as any)[key] = element.props[key]` loop entirely and call updateDom instead. This is the minimal change that makes `onClick` fire in the demo. Keep render otherwise unchanged (still create-only, no diffing).
- **BASELINE → DELEGATION upgrade: a `MyEventType` synthetic event + `EVENT_TYPES` registry** — A `SyntheticEvent` factory/class that wraps a native event: `{ nativeEvent, type, target, currentTarget, preventDefault(), stopPropagation(), isPropagationStopped }`. An `EVENT_TYPES` set listing native types you delegate (`['click','input','change','keydown',...]`).
- **`listenToAllSupportedEvents(rootContainer)` + a `dispatchEvent` walker** — On `render`, attach ONE listener per native type to the root container. The dispatcher reads `event.target`, walks UP the parentNode chain to the root collecting nodes, then for each node reads the handler off a per-node store and calls it with the synthetic event until `stopPropagation` is called. This is the delegation core.
- **A per-DOM-node handler store: `nodeToHandlers = new WeakMap<Node, Record<string,Function>>()`** — Because the single root listener can't read handlers from the vdom (render is create-only and discards the tree), stash each node's event props in a WeakMap keyed by the DOM node. `updateDom` writes into it instead of (or in addition to) calling addEventListener. WeakMap avoids leaks when nodes are GC'd.
- **Capture-phase support: recognize the `Capture` suffix** — Detect `onClickCapture` → register the handler under the capture phase. In the delegated dispatcher, run capture handlers root→target FIRST, then bubble handlers target→root, mirroring real DOM phase order.
- **A counter demo in react-user/main.js to make events observable** — A button with `onClick` that does `console.log` and mutates a plain `let count` then calls `render` again into a freshly-cleared root (since there's no state/reconciliation yet). This visibly proves clicks fire and is the acceptance harness for the whole phase.

### Milestones
1. Step 0 — Reproduce the bug: in react-user/main.js add a `button` with `{ onClick: () => alert('hi') }`, run `npm run build`, open react-user/index.html via file://, click it, and observe NOTHING happens. Confirm in DevTools that `$0.onClick` is the function but `$0.onclick` is null and `getEventListeners($0)` is empty. This is the motivating failure.
2. Step 1 — Add the predicate helpers (`isEvent`, `isProperty`, `isGone`, `isNew`) and `eventType(key)` to src/react-dom.ts. `npm run typecheck` stays green.
3. Step 2 — Write `updateDom(domNode, prevProps, nextProps)` implementing the four passes (remove changed listeners, remove gone props, set new props, add new listeners). For now `prevProps` is always `{}` from render.
4. Step 3 — In `render`, delete the `for (const key in element.props)` assignment loop and replace with `updateDom(domNode, {}, element.props ?? {})`. Build, reload, click the button — the alert now fires. BASELINE COMPLETE.
5. Step 4 — Build the counter demo in main.js (`let count`, button `onClick` increments and re-renders into a cleared root). Verify the number on screen goes up on each click. This is the observable feature.
6. Step 5 — Introduce the synthetic event: define `SyntheticEvent` wrapping the native event, and change `updateDom`'s addEventListener to wrap handlers so the developer's `onClick(e)` receives `e.target`, `e.preventDefault()`, `e.stopPropagation()` from the synthetic object. Verify `preventDefault` works by putting `onClick` on a link/checkbox.
7. Step 6 — UPGRADE to delegation: add `nodeToHandlers` WeakMap, have `updateDom` store handlers there instead of per-node addEventListener. Add `listenToAllSupportedEvents(root)` called once in `render`, plus the `dispatchEvent` walker that builds the bubble path from `event.target` up to root and invokes stored handlers. Verify the counter still works with ZERO per-node listeners (confirm via `getEventListeners` on the button is empty but on the root has one 'click').
8. Step 7 — Wire phase order + capture: support `onClickCapture`, run capture handlers root→target then bubble handlers target→root, and honor `stopPropagation` to halt the walk. Verify with nested divs each logging, and a `stopPropagation` that cuts the chain.
9. Step 8 — Handle `onChange`: map it to the native `input` event in the delegated registry, add a controlled-ish text input demo that echoes its value, and document onChange-vs-onInput-vs-change in comments. Verify typing fires on every keystroke (input semantics), not only on blur (change semantics).
10. Step 9 — Cleanup/leak proof: add a `removeEventListener` path / WeakMap eviction note and write a comment block explaining listener leaks on re-render (why the baseline leaked and delegation fixed it), plus the legacy event-pooling history note.

### Acceptance criteria (verify before moving on)
- BEFORE the change: a button with `{ onClick: fn }` does nothing when clicked, and DevTools shows `getEventListeners($0)` empty for that button — proving the bug.
- AFTER Step 3 (baseline): clicking the demo button fires the handler (alert/console.log appears), and `getEventListeners($0)` on the button shows exactly one 'click' listener.
- Step 4: an on-screen counter visibly increments on every click (the rendered number changes), driven only by `onClick`.
- Step 5: calling `e.preventDefault()` inside an `onClick` on a checkbox prevents it from toggling, and `e.target` inside the handler is the clicked DOM node — proving the synthetic wrapper carries a real API.
- Step 6 (delegation): the counter still works, but `getEventListeners(button)` is now EMPTY while `getEventListeners(rootContainer)` shows one 'click' listener — observable proof that one root listener handles all clicks.
- Step 7: with three nested divs each having an `onClick` that logs its name, a single click logs them target→root (bubble order); adding a matching `onClickCapture` logs root→target first; calling `stopPropagation()` in the middle div halts further logs.
- Step 8: a text input with `onChange` echoes its value into a sibling element on EVERY keystroke (input semantics), confirming `onChange`→native `input` mapping.
- `npm run typecheck` passes and `npm run build` succeeds at every step; the demo runs from file:// with no server and no console errors.

### Pitfalls
- The actual current bug: `domNode[key] = value` sets `onClick` (camelCase) which is NOT a DOM property — only `onclick` (lowercase) is. So handlers silently never run. Setting `domNode.onclick = fn` would 'work' but only allows ONE handler and isn't what real React does; jump to addEventListener.
- Name casing: native event types are all-lowercase (`'click'`, `'mouseenter'`, `'dblclick'`), but props are camelCase (`onClick`, `onMouseEnter`, `onDoubleClick`). Naively lowercasing `onMouseEnter` → `'mouseenter'` works, but `onDoubleClick` → `'doubleclick'` is WRONG (native is `'dblclick'`); needs a special-case map.
- Listener leaks on re-render (the reason this phase 'ties into reconciliation'): in the baseline, every `render` call does `addEventListener` again. Re-rendering into the same node N times attaches N copies of the handler that all fire. You MUST `removeEventListener` the OLD handler first — and that only works if you pass the exact same function reference, which means you need access to prevProps. This is precisely why `updateDom` takes `(prevProps, nextProps)` and why this work is the bridge to the reconciler.
- Because there's no reconciliation yet and `render` is create-only, the counter demo must clear the root (`root.innerHTML = ''` or remove children) before re-rendering, or nodes pile up. Be explicit that this is a temporary hack the diffing phase will remove — do NOT let it hide listener-leak bugs.
- onChange vs onInput vs change: real React's `onChange` fires on every keystroke because it binds to the native `input` event, NOT the native `change` event (which only fires on blur/commit for text inputs). If you map `onChange`→native `'change'` you'll get surprising 'only updates on blur' behavior. Map `onChange`→`'input'` for text, and remember checkboxes/selects/radios behave differently.
- Delegation + WeakMap: once you delegate, the root listener has no access to the vdom (render discards it), so handlers must be stored per-DOM-node. Use a WeakMap keyed by the node so removing a node lets its handlers be GC'd; a plain Map or array would leak.
- Delegation path-walking: build the path from `event.target` UP via `parentNode` to the root and dispatch in that order for bubble, REVERSED for capture. If you read handlers off `event.currentTarget` instead, you'll get the root, not the logical target, and nothing dispatches.
- stopPropagation in delegation is simulated, not native: since one real listener catches everything, the developer's `stopPropagation()` only sets a flag on the synthetic event that your walker checks — it does NOT stop the real DOM event. Don't confuse the two.
- Event pooling is a TRAP to avoid reimplementing: pre-React-17 reused (pooled) the synthetic event object and nulled its fields after the handler, so reading `e` asynchronously gave nulls and required `e.persist()`. React 17 removed pooling. Build a fresh synthetic object per dispatch; only mention pooling as history.
- Capturing the root container: `render` is currently called fresh each time and receives `container`. Attaching `listenToAllSupportedEvents` inside render will re-attach root listeners on every re-render — guard it so the root is wired exactly once (e.g. a WeakSet of already-wired roots).

### How this maps to real React
Per-node baseline maps to React's commit-phase updateProperties (event vs. property key classification, diffing prev/next props). The delegation upgrade maps to react-dom's DOMPluginEventSystem: listenToAllSupportedEvents attaches one listener per native type to the ROOT CONTAINER (React 17+ behavior, matching this project's `container` arg), SyntheticBaseEvent provides the normalized cross-browser wrapper, and the parentNode path-walk corresponds to accumulateSinglePhaseListeners/traverseTwoPhase running capture then bubble. onClick→'click'/onClickCapture and onDoubleClick→'dblclick' are React's real registration-name mappings; onChange→native 'input' is React's ChangeEventPlugin normalization. Event pooling is accurate React ≤16 history (removed in 17), intentionally not reimplemented. All of this lives in src/react-dom.ts (renderer), leaving src/react.ts (core) untouched — matching React's package split.

<details><summary>Depends on</summary>

- createElement/render core (already built)
- Naive prop-copy render loop in src/react-dom.ts (the thing being replaced)

</details>

<details><summary>References</summary>

- https://pomb.us/build-your-own-react/ (Didact — the updateDom + isEvent/isProperty/isGone/isNew pattern this phase's baseline mirrors)
- https://legacy.reactjs.org/blog/2020/08/10/react-v17-rc.html#changes-to-event-delegation (React 17 moved delegation from document to the root container; removed pooling)
- https://github.com/facebook/react/blob/main/packages/react-dom-bindings/src/events/DOMPluginEventSystem.js (listenToAllSupportedEvents, two-phase dispatch — real source)
- https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener (capture option, same-reference removal requirement)
- https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Building_blocks/Events#event_delegation
- https://developer.mozilla.org/en-US/docs/Web/API/Element/input_event vs change_event (onChange→input semantics)

</details>

---

## Phase 13 — Form Controls & the Controlled-Input Feedback Loop

**🟡 Intermediate** · _1-2 focused sessions (roughly 3-5 hours): mostly small, the conceptual load (attribute vs property, the guard, select ordering) outweighs the line count._

**Goal.** Teach the renderer to apply input/textarea/select value & checked as live DOM properties (re-asserted on every commit) and normalize textarea-children / select-value, so controlled inputs stay in sync without cursor jumps or reverted text.

> 📌 **NEW (critic-added).** Controlled vs uncontrolled inputs — a major correctness foot-gun. Needs working events (Phase 12) and prop-diffing (Phase 5).

**Why this phase.** The naive `(domNode as any)[key] = element.props[key]` loop in src/react-dom.ts (lines 23-27) silently breaks the single most surprising part of React: form controls. `value` and `checked` are not just attributes you write once — they are LIVE DOM properties the browser mutates on every keystroke/click. The moment you add reconciliation, a basic value diff ("vdom value didn't change since last render, so skip it") will let the browser's mutated DOM value drift away from React's source of truth, producing reverted text and jumping cursors. This phase exists to make the renderer treat form props specially: re-assert the controlled value on every commit, force the DOM back after a native input event, and correctly normalize the project-specific cases (textarea children-as-value, select choosing an option). It unlocks real interactive demos (a typed-into search box, a checkbox toggle, a dropdown) and is the concrete payoff that motivates the upcoming event-system and reconciliation phases. Without it, the developer would "add state + a diff" and be baffled when their text box won't let them type.

### Concepts to learn
- Attribute vs. property: `setAttribute('value', x)` sets the DEFAULT/initial value (the `defaultValue` IDL attribute) while `node.value = x` sets the CURRENT live value — and the browser stops reflecting one into the other after the user interacts (the input becomes 'dirty')
- Controlled vs. uncontrolled inputs: controlled = JS owns the value and re-asserts it every render; uncontrolled = DOM owns the value, JS only seeds an initial value via defaultValue/defaultChecked
- The controlled feedback loop: user types -> native `input` event -> onChange handler -> setState -> re-render -> renderer writes `node.value` back. If state is unchanged, the renderer must STILL write the value to overwrite the browser's edit
- Why writing `node.value` mid-edit moves the caret to the end, and why writing the SAME string it already holds is a no-op that avoids the jump (guard with `if (node.value !== next) node.value = next`)
- `<textarea>` has no `value` attribute in HTML — its initial value is its text children; React normalizes `children` to `value`
- `<select>` value is set by assigning `select.value` (which selects the matching option) rather than toggling `selected` on each `<option>`; multi-select uses an array and per-option `selected`
- Native `input` event fires on every keystroke (the basis of React's onChange), distinct from the native `change` event which fires on blur/commit

### What to build
- **src/react-dom.ts: extract a `setProp(domNode, key, value)` helper** — Replace the inline `for (const key in element.props) (domNode as any)[key] = ...` loop (lines 23-27) with a call to a single `setProp` helper per key. This is the seam every special-case below hooks into, and keeps the recursive render readable. Keep the existing `if (element.props)` null-guard.
- **A `controlled value/checked branch` inside setProp** — When key === 'value' or key === 'checked', write via the DOM PROPERTY but guard it: `if ((domNode as any)[key] !== value) (domNode as any)[key] = value;`. The guard is what prevents caret jumps when the value is unchanged. For `value`, coerce null/undefined to '' (`value == null ? '' : value`) so a missing value clears the box instead of writing the string 'undefined'.
- **A `defaultValue / defaultChecked branch` inside setProp** — When key === 'defaultValue' map to `domNode.setAttribute('value', String(value))` (or set `.defaultValue`); when key === 'defaultChecked' set `.defaultChecked = !!value` / `setAttribute('checked','')`. These write the INITIAL value once and must NOT be re-asserted as the live value — that is the whole point of uncontrolled inputs. Do NOT also pass these through the generic property copy (which would create a `domNode.defaultValue`/`domNode.defaultchecked` that is harmless but also a `value` mismatch).
- **src/react.ts: textarea children-to-value normalization** — In `createElement`, when `type === 'textarea'` and `children.length > 0`, fold the (text) children into `props.value` (build props if it was null) and empty the children array — mirroring React. Alternatively do this normalization in render before the children loop; pick createElement so the vdom object itself matches React's shape. Document the choice in a comment.
- **src/react-dom.ts: select value handling** — For a `<select>` element, do NOT let `setProp` write `value` before the `<option>` children exist (they don't yet — children render AFTER props in the current code, line 29). Restructure render for select: render children FIRST, THEN assign `select.value = props.value` so the matching option is selected. For `multiple`, props.value is an array: after children render, loop options and set `option.selected = value.includes(option.value)`. Add a small `applySelectValue(selectNode, value)` helper.
- **react-user/main.js: a controlled-input demo harness** — Add a tiny module-local `state` object plus a `rerender()` that clears `#root` and calls `render(App(), root)` (a manual stand-in for setState until the real reconciler exists). Build: a controlled text `<input>` whose `value` comes from state and whose `oninput` does `state.text = e.target.value; rerender()`; a controlled checkbox; a `<select>`; an uncontrolled input using `defaultValue`; and a `<textarea>` with text children. This is the browser-visible proof.
- **src/types.ts: optional doc-only prop typing** — Leave `props: Record<string, any>` as-is (intentionally loose) but add a JSDoc comment noting the special-cased keys (value, checked, defaultValue, defaultChecked, multiple, and the textarea/select shapes) so the contract is documented for later phases.

### Milestones
1. Build & open baseline: `npm run build`, open react-user/index.html via file://, confirm the existing demo still renders. This is your before-state.
2. Refactor only: extract `setProp(domNode, key, value)` in src/react-dom.ts and route the existing prop loop through it with NO behavior change. `npm run typecheck` && `npm run build`, reload — demo still identical. Commit-worthy checkpoint.
3. Add the controlled `value`/`checked` branch in setProp WITH the `!==` guard and the null->'' coercion for value. In react-user/main.js add a single hardcoded `<input value="hello">` (no handler yet); rebuild, reload — the box seeds with 'hello'.
4. Build the `rerender()` harness in react-user/main.js (state object + clear #root + re-render). Wire the input's `oninput` to update `state.text` and call rerender. Rebuild, reload: type into the box — characters should appear and STAY, caret should NOT jump to the front. Core controlled-loop proof.
5. Prove the guard matters: temporarily remove the `!==` guard (always assign `node.value`), rebuild, type fast — observe caret jumping / reversed characters. Re-add the guard, confirm fixed. Note it in the demo comments.
6. Add the checkbox: controlled `<input type="checkbox" checked={state.on}>` with `onchange` flipping `state.on` + rerender. Rebuild, reload, click — it toggles and a label reflecting state updates.
7. Add `defaultValue`/`defaultChecked` branch to setProp; add an uncontrolled `<input defaultValue="seed">` with NO handler. Rebuild, reload: shows 'seed', you can type freely, and rerender() does NOT wipe what you typed.
8. Add textarea normalization in src/react.ts createElement; add a `<textarea>` with text children. Rebuild: the textarea shows the children as its value; make it controlled and confirm typing works.
9. Add `<select>` handling: render children first then assign value via `applySelectValue`. Add a controlled `<select>` with options, `onchange` -> state -> rerender. Rebuild, reload: changing the dropdown updates state and selection sticks. Add a `multiple` select with an array value and verify multiple options highlight.
10. Final pass: `npm run typecheck` clean, `npm run build` clean, reload react-user/index.html, exercise every control once. Update demo comments explaining controlled vs uncontrolled.

### Acceptance criteria (verify before moving on)
- Typing into the controlled `<input>` in react-user (over file://) shows characters that persist, and the text caret does NOT jump to the beginning while typing in the middle of the string.
- With the `!==` guard removed, typing visibly breaks (caret jump / reverted chars); with it restored, typing is smooth — the developer can SEE the difference by toggling one line and rebuilding.
- Clicking the controlled checkbox toggles its visual state AND an on-screen label bound to the same state flips in lockstep (proving DOM is driven by state, not by the browser).
- An uncontrolled `<input defaultValue="seed">` displays 'seed' on load, accepts free typing, and survives a `rerender()` call (its text is not reset), demonstrating the DOM owns the value.
- A `<textarea>Hello</textarea>`-style element (children, no value prop) renders with 'Hello' as its editable content.
- A controlled `<select>` shows the option matching state.selected as chosen; changing it via the dropdown updates state and the chosen option persists across rerender. A `multiple` select with an array value visibly highlights all matching options.
- `npm run typecheck` and `npm run build` both succeed with no errors after all changes.

### Pitfalls
- The CURRENT render writes props (line 23-27) BEFORE rendering children (line 29). For `<select>`, assigning `select.value` before the `<option>`s exist silently fails (no matching option) — you MUST reorder so options render first, then set value. This is the #1 trap for this phase.
- Writing `node.value = x` unconditionally (no `!==` guard) moves the caret to the END of the field on every keystroke because the assignment 'replaces' the value. Always guard `if (node.value !== next)`.
- `value == null` (the default when no value prop) must coerce to `''`, not be skipped. If you skip it, an input that WAS controlled and then loses its value keeps stale text; if you write it raw you get the literal string 'undefined'/'null' in the box.
- `setAttribute('value', x)` does NOT update a 'dirty' input's live value — once the user types, the attribute and the live `.value` property diverge. Use the `.value` PROPERTY for controlled inputs and the attribute (or `.defaultValue`) only for the uncontrolled/default case. Confusing the two is the classic attribute-vs-property bug.
- There is NO reconciler yet, so the demo's `rerender()` clears #root and rebuilds — which means focus is LOST on every keystroke unless you re-focus. Expect the input to lose focus after each rerender in THIS phase; call it out as a known limitation that the reconciliation phase (which updates nodes in place instead of recreating them) fixes. Do not try to 'solve' focus here.
- `defaultValue`/`defaultChecked` must NOT also flow through the generic property copy as `value`/`checked`, or you re-introduce the controlled behavior on an input you intended to be uncontrolled. Route them exclusively through their own branch and return early.
- For a controlled checkbox, the relevant property is `checked` (boolean), not `value` (`value` on a checkbox is the form-submit value, usually 'on'). Don't conflate them.
- The native `input` event fires on EVERY keystroke; the native `change` event fires only on blur/commit. For controlled text inputs you want `input` (this is what React's onChange maps to). Wiring only `change` will make the box feel laggy and break the controlled loop mid-typing.
- Textarea normalization: if you do it in render you must build it BEFORE the children loop or the children will ALSO be appended as text nodes in addition to setting .value, double-rendering. Doing it in createElement (emptying children) avoids this cleanly.

### How this maps to real React
["React's DOM renderer special-cases form elements in ReactDOMInput / ReactDOMTextarea / ReactDOMSelect (packages/react-dom-bindings/src/client/). Your setProp branches mirror these wrapper modules.", "The 'always re-assert the controlled value' behavior maps to React's `updateWrapper`/`restoreControlledState`: React re-applies value/checked on commit and, on a native input event, calls `restoreStateIfNeeded` to force the DOM back to the controlled value if the handler didn't change state (the exact mechanism behind 'you can't type in a controlled input with no onChange').", "The `if (node.value !== next)` guard mirrors React's own check (it compares `node.value` to the string value before assigning) precisely to avoid resetting the cursor — React's comment notes assigning the same value still moves the caret in some browsers, so it guards.", "attribute-vs-property: React sets the `value` PROPERTY for the current value and uses the `defaultValue`/`defaultChecked` PROPERTIES (which reflect the HTML `value`/`checked` attributes) for initial/uncontrolled state — exactly your two branches.", "textarea children->value: React's ReactDOMTextarea explicitly converts `children` to an initial `value` and warns if you also pass `value` — your createElement normalization is the same idea (React forbids both; you can just prefer an explicit value prop over children).", "<select> value: React's ReactDOMSelect sets selected options by walking options against the `value` (string) or `value` array (when `multiple`) AFTER children are present, rather than putting `selected` in JSX — matching your applySelectValue + render-children-first ordering.", "onChange semantics: React deliberately maps its synthetic `onChange` to the native `input` event (not the native `change` event) so it fires on every keystroke. Your demo using `oninput` is the temporary stand-in; the dedicated event-system phase will register a single delegated listener and synthesize this onChange, plus the restoreControlledState step that re-forces the value after the event."]

<details><summary>Depends on</summary>

- Generic prop application / setProp refactor (the value/checked branches live inside setProp)
- Event system (onChange wiring) — partially: the demo uses raw `oninput`/`onchange` via the naive property copy as a temporary stand-in, so this phase is verifiable BEFORE the full event-system phase; the proper delegated onChange + restoreControlledState lands in that phase

</details>

<details><summary>References</summary>

- React source: packages/react-dom-bindings/src/client/ReactDOMInput.js, ReactDOMTextarea.js, ReactDOMSelect.js (the wrapper modules this phase mirrors)
- React docs: 'Controlled vs Uncontrolled Components' and the warning 'A component is changing a controlled input to be uncontrolled'
- MDN: HTMLInputElement.value vs the value attribute (the 'dirty value flag' explains why setAttribute stops working after user edits)
- MDN: HTMLSelectElement.value and the `multiple` attribute / selectedOptions

</details>

---

## Phase 14 — dangerouslySetInnerHTML: the raw-HTML escape hatch and how it opts a subtree out of reconciliation

**🟡 Intermediate** · _Half a day to a day: the browser create-path branch + invariant + demo is ~1-2 hours; the SSR escape/contrast and the documented diff/hydration contracts add the rest (more if the SSR module must be stubbed from scratch)._ · 🔀 **PARALLEL-ish**

**Goal.** Add the dangerouslySetInnerHTML={{ __html }} prop so a DOM node's contents come from a raw HTML string (set via node.innerHTML) instead of from reconciled children, in both the browser renderer and the SSR serializer.

> 📌 **NEW (critic-added).** Small and mostly independent; slot it in whenever convenient after prop-diffing.

**Why this phase.** Real apps constantly need to inject pre-built markup (CMS content, sanitized rich text, Markdown output, SVG strings). React deliberately refuses to render an HTML string as text, so without this prop there is NO way to do it — the draft renderer can only build DOM from createElement trees. This phase teaches the single most important security boundary in the DOM-renderer layer: the difference between text (always escaped) and raw HTML (never escaped, the XSS hole). It also forces the developer to confront a deep reconciliation concept: a node can be "opaque" — its subtree is owned by innerHTML, not by the vdom — and the reconciler/SSR/hydration must all agree to NOT walk inside it. That distinction (managed children vs. opaque raw HTML) is the conceptual unlock; it generalizes later to portals, refs to imperative DOM, and uncontrolled inputs.

### Concepts to learn
- The text-vs-HTML escaping boundary: textContent/createTextNode escape automatically; innerHTML parses and executes markup — the XSS surface
- Why React named it deliberately verbose and scary (dangerouslySetInnerHTML with the __html nested key) to make every use a conscious, greppable decision rather than a one-character footgun
- The object shape { __html: string } and why it is an object, not a bare string (forces an explicit, auditable wrapper at the call site)
- 'Opaque subtree' as a reconciliation concept: a node whose contents are NOT described by the vdom child list and therefore must be skipped by any child-walking pass
- Mutual exclusivity invariants: you cannot have both managed children and a raw-HTML payload on the same node
- HTML entity escaping for the SSR path (& < > and attribute-context " ') and why text children are escaped but __html is emitted verbatim
- Identity-vs-content diffing: when to re-assign innerHTML (only on string change) vs. when switching a node between dangerous-HTML mode and normal-children mode
- Hydration adoption: server-emitted raw HTML must be trusted and left in place, not re-parsed or re-diffed against children

### What to build
- **A shared prop-name constant and helper in a new file src/shared.ts (e.g. `export const DANGEROUS = "dangerouslySetInnerHTML"` and `getDangerousHtml(props)` returning the string or undefined)** — Both react-dom.ts (browser) and the future SSR module import this so the magic prop name and the `{ __html }` unwrap logic live in exactly ONE place. getDangerousHtml validates props?.[DANGEROUS] is an object with a string `__html` and returns that string (or undefined). This preserves the core/renderer split: react.ts stays unaware of the prop's meaning; it is purely a renderer concern.
- **A TypeScript type for the prop in src/types.ts** — Add `export interface DangerousHtml { __html: string }` and document on MyElement.props that `dangerouslySetInnerHTML?: DangerousHtml` is a renderer-interpreted prop. Keep props as Record<string, any> so it stays permissive, but the named type lets demo code in react-user/main.js be written against a real shape.
- **An invariant check + raw-HTML branch in react-dom.ts render()** — Immediately after `document.createElement` and BEFORE the `for (const key in element.props)` copy loop, compute `const html = getDangerousHtml(element.props)`. If html !== undefined AND element.children.length > 0, throw `new Error("Can only set one of children or dangerouslySetInnerHTML")`. If html !== undefined, set `domNode.innerHTML = html` and SKIP the children.forEach recursion entirely (the subtree is opaque). Either way, exclude the DANGEROUS key from the prop-copy loop so `domNode["dangerouslySetInnerHTML"] = {...}` never happens.
- **A setProps/applyProps helper extracted from the inline loop in react-dom.ts** — Pull the `for (const key in props)` body into `applyProp(domNode, key, value)` that early-returns for the DANGEROUS key (and 'children' if ever present). This is the natural seam where this phase's filtering lives and where later phases (onClick events, style objects) will hook in. Keeps render() readable.
- **A demo case in react-user/main.js exercising all three states** — Render (a) a node with `{ dangerouslySetInnerHTML: { __html: "<strong>bold</strong> & <em>raw</em>" } }` to SEE parsed bold/italic, (b) a sibling node with the SAME markup string passed as a normal text child to SEE the angle brackets escaped and shown literally, proving the text/HTML contrast, and (c) commented-out code that puts BOTH children and the prop on one node to SEE the thrown error in the console.
- **(Conditional on a diffing phase already existing) update of the diff/commit step** — If/when reconciliation exists, add to the update path: treat presence of __html as a node property. On update, re-set innerHTML ONLY when the new __html string !== the old one. When a node goes raw-HTML -> normal-children, do `domNode.innerHTML = ""` then mount children; when normal-children -> raw-HTML, remove the managed children then set innerHTML. The reconciler must NOT descend into a node that has __html. If no diffing phase exists yet, this is captured as a documented TODO contract, not code.
- **(Conditional on an SSR module existing) a raw-emit branch in renderToString** — In the server serializer, where text children are emitted through an `escapeHtml(str)` helper (escaping & < > " '), add a branch: if getDangerousHtml(props) is defined, emit that string VERBATIM (no escape) as the element's inner content and skip serializing children. This is the concrete contrast: escaped text vs. unescaped raw HTML. If no SSR module exists yet, write the escapeHtml helper + a tiny standalone renderToString stub so the contrast is demonstrable, or capture it as the SSR-phase contract.

### Milestones
1. Read render() in src/react-dom.ts and locate the two relevant spots: the prop-copy `for...in` loop and the `element.children.forEach` recursion — these are exactly what the raw-HTML branch must intercept.
2. Create src/shared.ts with the DANGEROUS constant and getDangerousHtml(props) unwrapper; add the DangerousHtml interface to src/types.ts. Run `npm run typecheck` to confirm types compile.
3. Extract the inline prop-copy loop in render() into applyProp(domNode, key, value), make applyProp early-return for the DANGEROUS key, and verify the existing demo still renders unchanged after `npm run build` + reload.
4. Add the invariant check in render(): if getDangerousHtml(props) is set AND element.children.length > 0, throw the 'Can only set one of children or dangerouslySetInnerHTML' error.
5. Add the raw-HTML branch: when getDangerousHtml(props) returns a string, set domNode.innerHTML = html and return/skip the children.forEach so the subtree is never walked.
6. Update react-user/main.js with the three demo cases (raw HTML node, escaped-text sibling, commented-out both-provided error case). Run `npm run build`, open react-user/index.html via file://, and visually confirm bold/italic render for the raw node while the text sibling shows literal `<strong>` brackets.
7. Uncomment the both-provided case briefly and confirm the Error appears in the browser console; then re-comment it.
8. Write/adjust the SSR path: add escapeHtml() and ensure renderToString emits __html verbatim while text children are escaped (build the minimal stub if the SSR phase doesn't exist yet), and eyeball that the serialized string contains raw `<strong>` for the dangerous node but `<strong>` for the text node.
9. Document the reconciliation + hydration contract (re-set innerHTML only on __html change; clear children when switching modes; reconciler/hydration must treat the node as opaque) as inline comments and/or TODOs so the future diffing and hydration phases honor it.

### Acceptance criteria (verify before moving on)
- Opening react-user/index.html via file:// after `npm run build` shows a node whose content is actual bold and italic text (the `<strong>`/`<em>` were parsed), proving innerHTML was used.
- A sibling node fed the IDENTICAL string as a normal text child displays the literal characters `<strong>bold</strong> & <em>raw</em>` on screen (proving text children are escaped by createTextNode while __html is not).
- Temporarily putting both `children` and `dangerouslySetInnerHTML` on one createElement call throws 'Can only set one of children or dangerouslySetInnerHTML', visible in the browser devtools console; removing one makes it render cleanly.
- Inspecting the rendered dangerous node in devtools shows NO `dangerouslySetInnerHTML` attribute/property leaked onto the DOM element (the prop was consumed, not copied by the generic loop).
- `npm run typecheck` passes with the new DangerousHtml type and shared helper.
- (If SSR exists/stubbed) renderToString output contains the raw substring `<strong>bold</strong>` for the dangerous node and the escaped substring `<strong>` for the equivalent text child.
- The pre-existing Hello-from-my-react demo still renders identically after the applyProp refactor (no regression).

### Pitfalls
- Forgetting to exclude the DANGEROUS key from the prop-copy `for...in` loop: the naive `domNode[key] = value` would assign the `{ __html }` object to a `dangerouslySetInnerHTML` DOM property, doing nothing useful and confusingly leaving the prop 'consumed' inconsistently. The applyProp early-return must run for BOTH the copy loop and conceptually.
- Setting innerHTML AND also recursing into children: if you set innerHTML and then run children.forEach (even on an empty array it's fine, but with children it double-renders), the appended child nodes get clobbered or appended after the parsed HTML. The branch must hard-skip the children walk.
- Order of operations: if you set innerHTML BEFORE the prop-copy loop and the loop then sets something like `domNode.id`, that's fine — but if a later phase's prop sets textContent or similar it could wipe innerHTML. Set innerHTML conceptually as the 'children' step (after attribute props), and never let attribute handling touch content.
- Treating `{ __html }` as a bare string: accepting `dangerouslySetInnerHTML="<b>x</b>"` (string) instead of `{ __html: "<b>x</b>" }` (object). getDangerousHtml must specifically read the `__html` key so the project matches real React's shape and the call site stays auditable.
- Escaping the raw HTML on the SSR side by accident: passing __html through the same escapeHtml() used for text children would defeat the whole feature. The contrast (escape text, emit __html verbatim) is the entire pedagogical point — it must be two distinct branches.
- Conversely, NOT escaping text children on the SSR side: if text children aren't escaped, the 'contrast' demo shows the same output for both nodes and the security lesson is lost. Ensure escapeHtml handles & < > (and " ' in attribute context).
- Identity-vs-content diff confusion (future diff phase): re-assigning innerHTML on every update even when the string is unchanged destroys and recreates the subtree on every render, killing user state/selection inside it and wasting work. Re-set ONLY when the __html string differs.
- Mode-switch leftovers (future diff phase): switching a node from raw-HTML back to normal children without first clearing innerHTML leaves the old raw markup as orphan siblings of the newly-mounted children. Switching from children to raw-HTML without removing the old managed child DOM nodes leaves stale nodes that the reconciler still thinks it owns.
- Hydration mismatch (future hydration phase): re-diffing or re-serializing the server's raw HTML against the client vdom will almost always 'mismatch' (whitespace/attribute normalization by the parser) and blow away correct markup. Server raw HTML must be ADOPTED as-is and the node marked opaque.
- Forgetting that booleans/null children pass element.children.length===0 only after createElement normalizes — but a `false`/`null` child still counts as an array entry, so `children.length > 0` may be true even for `{false}`. Decide whether the invariant fires on falsy-only children (real React only errors when meaningful children exist alongside the prop, but a strict length check is acceptable and simpler for this teaching clone — document the choice).

### How this maps to real React
["The prop is React's real public API: `dangerouslySetInnerHTML={{ __html: string }}`. The object wrapper and the verbose, intentionally-alarming name are genuine React design decisions meant to make the XSS escape hatch conscious and greppable.", "In React DOM, this is handled in the property/attribute setting layer (historically setInnerHTML in DOMComponent / setInitialDOMProperties, today in react-dom's setValueForProperty / updateDOMProperties paths). React reads the special prop name and calls `node.innerHTML = nextHtml.__html`, exactly mirroring this phase's applyProp/innerHTML branch.", "React enforces the same mutual-exclusion invariant: in development it throws 'Can only set one of `children` or `props.dangerouslySetInnerHTML`.' Our error message matches the spirit of this real warnValidStyle/invariant.", "Reconciliation: React stores the html as a fiber prop and, when a node uses dangerouslySetInnerHTML, the children reconciliation for that fiber is effectively bypassed — the subtree is opaque, identical to skipping children.forEach here. On update, react-dom's diffProperties compares prevHtml.__html to nextHtml.__html and only schedules an UPDATE (re-setting innerHTML) when they differ — the identity/content diff rule this phase teaches.", "SSR: react-dom/server (ReactDOMServerFormatConfig / pushStartInstance) emits dangerouslySetInnerHTML.__html WITHOUT escaping, while normal text children go through HTML escaping (escapeTextForBrowser / escapeHtml for & < > and attribute escaping for \" '). That is precisely the escaped-text-vs-raw-HTML contrast built here.", "Hydration: in react-dom hydration, a node with dangerouslySetInnerHTML is not child-hydrated/diffed — the server-rendered inner markup is trusted and adopted (React even warns 'Did not expect server HTML to contain...' only when there's a real structural mismatch, but does not re-diff inside the raw subtree). This phase's 'adopt, don't re-diff' contract matches that.", "Keeping the magic prop name out of react.ts (core) and only interpreting it in react-dom.ts (renderer) mirrors real React's split: createElement/JSX just stores props blindly; only react-dom assigns meaning to dangerouslySetInnerHTML, which is why react-native and react-test-renderer don't support this DOM-specific prop."]

<details><summary>Depends on</summary>

- createElement + render create-path (already built)
- An SSR renderToString module (needed for the full escaped-text-vs-raw-HTML contrast; can be stubbed in this phase if it doesn't exist yet)
- A diffing/reconciliation phase (needed only for the re-set-on-change and mode-switch rules; captured as a contract until that phase lands)
- A hydration phase (needed only for the adopt-don't-re-diff rule; captured as a contract until then)

</details>

<details><summary>References</summary>

- https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html
- https://legacy.reactjs.org/docs/dom-elements.html#dangerouslysetinnerhtml
- https://developer.mozilla.org/en-US/docs/Web/API/Element/innerHTML
- https://github.com/facebook/react/blob/main/packages/react-dom-bindings/src/client/ReactDOMComponent.js
- https://github.com/facebook/react/blob/main/packages/react-dom-bindings/src/server/escapeTextForBrowser.js
- https://owasp.org/www-community/attacks/xss/

</details>

---

## Phase 15 — SVG/MathML Namespacing and the Attribute-Name Mapping Table

**🟡 Intermediate** · _1-2 focused sessions (roughly 4-8 hours): ~1 hour for the namespace threading refactor, ~2-3 hours building and testing the setProp dispatch + tables, ~1-2 hours on demos and DevTools verification._

**Goal.** Make render() create namespaced DOM nodes for SVG/MathML and route props through a correct property-vs-setAttribute(NS) decision so SVG, xlink:href, className->class, and aria-/data- attributes actually render and paint in the browser.

> 📌 **NEW (critic-added).** Namespaced node creation + attribute-name mapping. Can also be folded into Phase 1 if you prefer.

**Why this phase.** Right now src/react-dom.ts line 21 unconditionally calls document.createElement(tag), which produces an HTMLUnknownElement for <svg>, <circle>, <path>, etc. The browser parses them but never lays them out or paints them — you get an empty box and no error. Worse, line 24-26 does (domNode as any)[key] = value, which silently no-ops for SVG: SVG DOM elements do not expose writable plain properties like .cx, .d, .className(string), or .viewBox, so assigning them does nothing. This phase is the first time render() has to admit that the DOM has TWO families of element constructors (createElement vs createElementNS) and TWO families of attribute setters (the IDL property vs setAttribute/setAttributeNS), and that JSX prop names are NOT always DOM names (className->class, htmlFor->for, strokeWidth->stroke-width). It unlocks: any SVG icon/chart demo, MathML, accessibility (aria-*), and a correct attribute pipeline that every later phase (events, reconciliation/diffing) will reuse instead of re-deriving. Without it, the "naive prop copy" is a lie that only happens to work for a handful of HTML props.

### Concepts to learn
- XML namespaces in the DOM: the SVG namespace URI http://www.w3.org/2000/svg, the MathML URI http://www.w3.org/1998/Math/MathML, and the XHTML URI http://www.w3.org/1999/xhtml
- document.createElementNS(namespaceURI, qualifiedName) vs document.createElement, and why an SVG element MUST be created with the SVG namespace to lay out and paint
- Namespace inheritance: children of an <svg> are themselves in the SVG namespace, EXCEPT <foreignObject>, whose subtree returns to the HTML/XHTML namespace
- IDL/reflected properties vs content attributes: element[name]=value sets the JS property; element.setAttribute(name,value) sets the markup attribute; for SVG most things are ONLY settable via setAttribute
- setAttributeNS(namespaceURI, qualifiedName, value) for namespaced attributes like xlink:href (xlink ns) and xml:lang/xml:space (xml ns)
- JSX-name vs DOM-name divergence: className->class, htmlFor->for, and the SVG camelCase->hyphen table (strokeWidth->stroke-width, clipPath->clip-path) versus names that stay camelCase (viewBox, preserveAspectRatio)
- Boolean attributes (disabled, checked) vs enumerated/pseudo-boolean attributes (contentEditable, draggable, spellCheck where the string 'false' is meaningful), and why aria-*/data-* must always go through setAttribute

### What to build
- **A namespace-constants module: src/dom/namespaces.ts (or inline in react-dom.ts to start)** — Export HTML_NS='http://www.w3.org/1999/xhtml', SVG_NS='http://www.w3.org/2000/svg', MATHML_NS='http://www.w3.org/1998/Math/MathML', XLINK_NS='http://www.w3.org/1999/xlink', XML_NS='http://www.w3.org/XML/1998/namespace'. These exact strings are load-bearing; a typo yields a silently non-painting element.
- **A namespace resolver used while walking the tree** — A function getChildNamespace(parentNS, tag) (and an entry getElementNamespace(parentNS, tag)). Rule: if tag==='svg' -> SVG_NS; if tag==='math' -> MATHML_NS; if parentNS===SVG_NS && tag==='foreignObject' -> children become HTML_NS (the foreignObject ELEMENT itself is SVG, but its content is HTML); otherwise inherit parentNS. The current namespace must be THREADED as a parameter down the recursion, not read from a global.
- **Change render()'s signature to thread the namespace** — In src/react-dom.ts, give the internal recursive worker a namespace param, e.g. renderNode(element, container, namespace = HTML_NS). The public render(element, container) keeps its 2-arg signature and seeds namespace=HTML_NS (or detects from container). Element creation: const domNode = namespace === HTML_NS ? document.createElement(tag) : document.createElementNS(namespace, tag). Then compute childNS = getChildNamespace(namespace, tag) and pass it when recursing into element.children.
- **A setProp(domNode, key, value, namespace) function replacing the line 24-26 loop** — Encapsulate the property-vs-attribute decision in one place so events/diffing reuse it later. It consults the name-map and the attribute classification, then either does domNode[idlName]=value, domNode.setAttribute(attrName, value), domNode.setAttributeNS(ns, qualified, value), or removeAttribute for false/null/undefined.
- **An attribute name-map table: ATTRIBUTE_NAME_MAP** — A Record<string,string> mapping JSX prop name -> real attribute name for the irregular HTML cases: className->class, htmlFor->for, plus acceptCharset->accept-charset, httpEquiv->http-equiv. (tabIndex, readOnly etc. are handled as IDL props, not via this map.) Keep it small and explicit.
- **An SVG attribute name-map: SVG_ATTRIBUTE_NAME_MAP (camelCase JSX -> hyphenated/colon DOM)** — e.g. strokeWidth->stroke-width, strokeLinecap->stroke-linecap, strokeDasharray->stroke-dasharray, fillOpacity->fill-opacity, clipPath->clip-path, clipRule->clip-rule, fillRule->fill-rule, stopColor->stop-color, stopOpacity->stop-opacity, xlinkHref->xlink:href (namespaced), xmlLang->xml:lang (namespaced). And an explicit KEEP-AS-IS set: viewBox, preserveAspectRatio, gradientUnits, gradientTransform, patternUnits (these stay camelCase in SVG markup).
- **A namespaced-attribute lookup: NAMESPACED_ATTRIBUTES** — Map qualifiedName -> namespaceURI for the ones that need setAttributeNS: 'xlink:href'->XLINK_NS, 'xlink:title'->XLINK_NS, 'xml:lang'->XML_NS, 'xml:space'->XML_NS. setProp checks this AFTER name-mapping and calls setAttributeNS(ns, qualified, value).
- **Attribute-family rules inside setProp for aria-/data-/boolean/enumerated** — If key starts with 'aria-' or 'data-' -> always setAttribute(key, value) (never as a property; React forces these through setAttribute). Boolean attributes (a BOOLEAN_ATTRIBUTES set: disabled, checked, selected, hidden, multiple, etc.): if value is truthy setAttribute(name,'') else removeAttribute(name). Skip children/key/ref-like keys and skip the special nodeValue path that already exists for TEXT_ELEMENT.
- **An updated demo in react-user/main.js (and optionally a second demo file)** — Add a visible SVG: createElement('svg', {viewBox:'0 0 100 100', width:120, height:120}, createElement('circle', {cx:50, cy:50, r:40, fill:'tomato', strokeWidth:4, stroke:'black'})), an SVG <a> using xlinkHref, a <foreignObject> containing an HTML <div>, and an HTML element using className and aria-label/data-* to prove all branches. This is your in-browser proof.

### Milestones
1. 1) Add the namespace constants (HTML_NS/SVG_NS/MATHML_NS/XLINK_NS/XML_NS) at the top of src/react-dom.ts (or a new src/dom/namespaces.ts re-exported through the barrel if you prefer module separation). npm run build, confirm no errors. Nothing visible changes yet.
2. 2) Refactor render() into a thin public render(element, container) that calls an internal recursive worker carrying a namespace param defaulting to HTML_NS. Keep ALL current behavior identical (still createElement, still the [key]=value loop). npm run build, reopen react-user/index.html via file://, confirm the existing Hello demo is byte-for-byte unchanged. This is a pure refactor checkpoint.
3. 3) Implement getChildNamespace(parentNS, tag): svg->SVG_NS, math->MATHML_NS, foreignObject-under-SVG->HTML_NS for children, else inherit. Switch element creation to namespace===HTML_NS ? createElement : createElementNS(namespace, tag). Recurse with the computed child namespace. Add a bare <svg><circle .../></svg> to main.js but DO NOT set SVG attributes yet — first just confirm via DevTools Elements panel that the <svg> and <circle> nodes now exist in the SVG namespace (they will still be invisible because no geometry attrs are applied).
4. 4) Extract setProp(domNode, key, value, namespace) and replace the line 24-26 loop with element.props && for-each key -> setProp(...). Initially keep the body as domNode[key]=value so behavior is unchanged; build and re-verify the HTML demo. This isolates the dispatch point.
5. 5) Add ATTRIBUTE_NAME_MAP (className->class, htmlFor->for, etc.) and apply it inside setProp for the HTML path; verify in DevTools that an HTML element with className renders class="..." and is styled (e.g. add a CSS rule for .box).
6. 6) Add SVG handling in setProp: when namespace===SVG_NS (or MATHML_NS), DO NOT use property assignment — map the name via SVG_ATTRIBUTE_NAME_MAP (or keep-as-is list) and call setAttribute. Add the geometry attrs (cx/cy/r/fill/strokeWidth/viewBox) to the circle demo. Build, reopen: the tomato circle should now actually PAINT.
7. 7) Add NAMESPACED_ATTRIBUTES and the setAttributeNS branch; add an SVG <a xlinkHref> (and/or <use xlinkHref='#id'>) to the demo. Verify in DevTools the attribute shows as xlink:href and the link/use resolves.
8. 8) Add aria-/data- forced-setAttribute and the BOOLEAN_ATTRIBUTES set (truthy -> setAttribute(name,''), falsy -> removeAttribute). Add an HTML button with aria-label, data-id, and disabled={true} to the demo; inspect attributes in DevTools.
9. 9) Add the <foreignObject> case: an <svg> containing <foreignObject> containing an HTML <div className='inside-svg'>Hi</div>. Build, reopen: the HTML text should render INSIDE the SVG canvas, proving the namespace flips back to HTML for the subtree. Run npm run typecheck to confirm the new signatures type-check.
10. 10) Final pass: run npm run build and npm run typecheck together, reopen react-user/index.html via file://, and walk every demo element in DevTools confirming each node's namespaceURI and each attribute lives where expected.

### Acceptance criteria (verify before moving on)
- After npm run build and opening react-user/index.html via file://, a filled tomato-colored circle with a black stroke is VISIBLE on screen (not an empty box).
- In DevTools Elements panel, the <svg> node and its <circle>/<path> children show namespaceURI === 'http://www.w3.org/2000/svg' (inspect $0.namespaceURI in the console), while the outer demo <div> shows the XHTML namespace.
- An SVG element using xlinkHref renders in markup as xlink:href (with the xlink namespace), confirmable by selecting the node and checking that getAttributeNS('http://www.w3.org/1999/xlink','href') returns the value; a plain getAttribute('href') alone would not be how React sets it.
- An HTML element passed className='box' produces class="box" in the DOM (visible in Elements) and is actually styled by a .box CSS rule; htmlFor='x' produces for="x".
- strokeWidth={4} appears in the DOM as stroke-width="4" (hyphenated), while viewBox='0 0 100 100' stays as viewBox (camelCase) — both verifiable in the Elements panel.
- A button with disabled={true} shows the bare disabled attribute and is actually disabled; disabled={false} produces NO disabled attribute at all (removeAttribute), confirmed in DevTools.
- aria-label and data-id passed as props appear verbatim as aria-label / data-id attributes (not as DOM properties).
- A <foreignObject> containing an HTML <div> renders the HTML text inside the SVG viewport, and that inner <div> reports the XHTML namespace in DevTools while its <foreignObject> parent reports the SVG namespace.
- npm run typecheck passes with the new namespace-threaded render signature and the new setProp/table modules.
- The original Hello-from-my-react HTML demo still renders identically (no regression from the refactor).

### Pitfalls
- Using document.createElement for SVG produces an HTMLUnknownElement that PARSES fine and throws no error but never paints — the failure is silent, so you must verify namespaceURI in DevTools, not just 'does it appear in the tree'.
- Assigning SVG attributes as properties (domNode.cx = 50, domNode.className = 'x') silently no-ops on SVG nodes: SVGElement.className is an SVGAnimatedString (read-mostly), and geometry attrs aren't writable plain props. You MUST go through setAttribute for the SVG namespace, never the property branch.
- viewBox is the classic trap: it is camelCase in SVG markup and must NOT be hyphenated to view-box. Maintain an explicit keep-as-is set (viewBox, preserveAspectRatio, gradientUnits, gradientTransform, patternUnits, etc.) so your camelCase->hyphen logic doesn't mangle them.
- foreignObject namespace boundary: the <foreignObject> ELEMENT is created in the SVG namespace, but its CHILDREN must be HTML — get this backwards and the inner HTML won't render. Also note your createElement tag casing must be exactly 'foreignObject' (camelCase) for the SVG namespace, since SVG is case-sensitive.
- xlink:href must use setAttributeNS with the xlink namespace; setAttribute('xlink:href', ...) creates an attribute with that literal name but no namespace, which <use>/<a> ignore. (Note: modern SVG2 also accepts a plain href on <a>/<use>, but the teaching point is the namespaced path — be explicit about which you implement.)
- Booleans handled as IDL properties vs attributes diverge: domNode.disabled=false correctly un-disables an HTML element, but if you go the attribute route you must removeAttribute on falsy — setAttribute('disabled','false') still disables the element because presence is what matters. Don't mix the two strategies inconsistently.
- aria-* and data-* must NOT be set as properties (element['aria-label']=x just creates a junk expando) — force them through setAttribute. React explicitly special-cases these.
- Don't read the namespace from a module-level mutable global — sibling subtrees can be different namespaces, so threading it as a recursion parameter is required; a global would corrupt across branches.
- The existing TEXT_ELEMENT path and the raw string/number short-circuits in render() must remain BEFORE the namespace logic; text nodes have no namespace and createTextNode is correct for both HTML and SVG.
- Your createElement in src/react.ts keeps children as a SIBLING of props, and props can be null — setProp must guard for element.props == null and must not iterate 'children'/'nodeValue' as if they were attributes.

### How this maps to real React
This mirrors React DOM's real architecture in react-dom/src/client/ReactDOMComponent.js and ReactDOMHostConfig. React decides the namespace with getIntrinsicNamespace/getChildHostContext (HTML_NAMESPACE, SVG_NAMESPACE, MATH_NAMESPACE in DOMNamespaces.js) and creates nodes via createElement that internally branches to ownerDocument.createElementNS(namespaceURI, type) for non-HTML namespaces — exactly your getChildNamespace + createElementNS. React threads namespace through 'host context' on the fiber stack (pushHostContext), which is the production-grade version of your recursion parameter. The foreignObject rule (switch back to HTML for the subtree) is literally in React's getChildNamespace. Your setProp maps to setInitialDOMProperties/setValueForProperty: React maintains a property-information table (originally DOMProperty/HTMLDOMPropertyConfig/SVGDOMPropertyConfig; modern React generates it via getPropertyInfo) classifying each attribute as BOOLEAN, OVERLOADED_BOOLEAN, NUMERIC, or 'must use setAttribute', and storing attributeName plus an optional attributeNamespace (xlink/xml) — that is exactly your ATTRIBUTE_NAME_MAP + NAMESPACED_ATTRIBUTES + BOOLEAN_ATTRIBUTES. React's setValueForProperty calls node.setAttributeNS(namespace, attributeName, value) for namespaced attrs and node.removeAttribute for null/false, just like your branch. The className->class and htmlFor->for renames are React's well-known JSX-attribute aliases (because class/for are reserved words in JS/JSX). One precise caveat for the teaching note: since React 16, React stopped maintaining a giant whitelist and now passes most unknown attributes straight through to setAttribute (the 'attributes work like attributes' change), but it STILL keeps explicit tables for the irregular renames, the namespaced attributes, and boolean/overloaded-boolean classification — so your small explicit tables are faithful to modern React, not the pre-16 whitelist.

<details><summary>Depends on</summary>

- Baseline createElement/render walk (the existing src/react.ts + src/react-dom.ts)
- A props/attribute application step (this phase replaces the naive domNode[key]=value loop, so it should come after that loop exists and ideally alongside or just before the event-handling/onClick phase, since events also flow through the prop-application path)

</details>

<details><summary>References</summary>

- React source: packages/react-dom/src/client/ReactDOMComponent.js (createElement/setInitialDOMProperties)
- React source: packages/react-dom-bindings/src/client/DOMNamespaces.js (HTML_NAMESPACE, SVG_NAMESPACE, MATH_NAMESPACE, getIntrinsicNamespace, getChildNamespace)
- React source: packages/react-dom-bindings/src/shared/DOMProperty.js and SVGDOMPropertyConfig.js / possibleStandardNames (the attribute name + namespace + type tables)
- MDN: Document.createElementNS()
- MDN: Element.setAttributeNS()
- MDN: SVG namespaces crash course / Namespaces in DOM
- React 16 'attributes' change: reactjs.org blog 'React 16.0' (unknown attributes pass through to setAttribute)

</details>

---

## Phase 16 — Refs, Fragments, and Portals

**🟡 Intermediate** · _1-2 focused sessions (refs + Fragment first; Portals + forwardRef/useImperativeHandle second)_

**Goal.** Add ref forwarding/attachment (object + callback refs, forwardRef, useImperativeHandle), Fragments that render children with no wrapper DOM node, and Portals that render a subtree into a different container while staying in the MyReact tree.

> 📌 Owns ALL DOM-ref machinery: object/callback refs, `forwardRef`, `useImperativeHandle` (moved here from the hook-roundup per critic).

**Why this phase.** Up to now src/react-dom.ts is a create-only recursive walk: every MyElement maps 1:1 to a DOM node and the props loop just does domNode[key]=value. Three real-React capabilities break that 1:1 assumption and force you to confront the difference between "the MyReact element tree" and "the actual DOM tree": (1) Refs let imperative code reach a DOM node (focus(), measure) or a component's exposed handle — they require a moment AFTER the node exists to hand it back, which is exactly real React's "commit" concept, even in our tiny create-only renderer. (2) Fragments produce MANY DOM nodes from ONE element with NO wrapper — the renderer can no longer assume one element == one node. (3) Portals produce DOM nodes in a DIFFERENT container than the parent's DOM node, while remaining logically children in the MyReact tree. Implementing these cleanly teaches the core insight that the renderer must distinguish "where this element lives in the component tree" from "which DOM parent its nodes get appended to," and gives you the ref plumbing that forwardRef/useImperativeHandle need. It unlocks portals-based UI (modals/tooltips) and the imperative escape hatch that real apps rely on.

### Concepts to learn
- The ref attribute is a special prop, not a normal DOM attribute — it must NOT be written via domNode[key]=value
- Object refs ({current}) vs callback refs (fn called with node-or-null); attach on mount, detach (null) on unmount
- Why ref attachment happens AFTER the DOM node is created/inserted — this is the seed of a commit phase, distinct from the render/element-building phase
- Fragment as a special element type (a Symbol) that contributes children to the PARENT's DOM container instead of creating its own node
- One-element-to-many-DOM-nodes: the renderer can no longer assume a single return node per element
- forwardRef: a component wrapper that receives (props, ref) so a parent can pass a ref THROUGH a function component to an inner DOM node
- useImperativeHandle: lets a component expose a custom object on a ref instead of the raw DOM node
- Portals: rendering into a target container outside the parent's DOM subtree while keeping the element logically in the tree (matters later for event bubbling and context)

### What to build
- **Symbol-based Fragment export in src/react.ts** — Add `export const Fragment = Symbol("my-react.fragment")`. Widen MyElement["type"] in src/types.ts to `string | Function | symbol` so createElement(Fragment, props, ...children) type-checks. Re-export Fragment from src/index.ts so the IIFE exposes window.MyReact.Fragment.
- **createPortal(children, container) in src/react.ts** — Returns a special element { type: PORTAL, props: { container }, children: [...] } where `export const PORTAL = Symbol("my-react.portal")`. Re-export createPortal from src/index.ts. Keep it in CORE (react.ts) as a plain element factory; the RENDERER decides what to do with it, preserving core/renderer separation.
- **A Ref type and a special-key skip helper in src/types.ts / src/react.ts** — Add `type Ref<T> = { current: T | null } | ((instance: T | null) => void) | null`. Decide where ref lives: simplest is to keep it inside props but ALWAYS skip the keys `ref`, `children`, `key` in the renderer's prop loop. A tiny `isReservedProp(key)` helper documents the intent.
- **createRef() in src/react.ts** — `export const createRef = <T>() => ({ current: null as T | null })`. Re-export from index.ts. Gives a non-hook way to test object refs immediately, even if hook-based useRef already exists.
- **A commitRef(ref, value) helper in src/react-dom.ts** — Centralizes ref semantics: if ref is a function, call ref(value); if it is an object with a `current` field, set ref.current = value; if null/undefined, do nothing. Called with the DOM node (or imperative handle) on attach, and with null on detach.
- **Ref attachment in render() in src/react-dom.ts** — After document.createElement and after appending children (so node + subtree exist), read the element's ref from element.props.ref and call commitRef(ref, domNode). Ensure the `for (const key in element.props)` loop SKIPS `ref` so it is never assigned as a DOM property.
- **Fragment handling in render() in src/react-dom.ts** — Add a branch BEFORE the generic createElement line: `if (element.type === Fragment) { element.children.forEach(child => render(child, container)); return; }` — children append to the SAME container the fragment was given, with no wrapper node.
- **Portal handling in render() in src/react-dom.ts** — Add a branch: `if (element.type === PORTAL) { const target = element.props?.container; if (!target) return; element.children.forEach(child => render(child, target)); return; }` — children render into props.container, NOT the current container; nothing is appended to the original container.
- **forwardRef(render) in src/react.ts** — `export const forwardRef = (renderFn) => { const wrapped = { $$typeof: FORWARD_REF, render: renderFn }; return wrapped; }` (or a function tagged with $$typeof). The component-call branch of render() must detect a forwardRef wrapper and call renderFn(props, ref) with ref pulled from the element, instead of plainComponent(props).
- **useImperativeHandle(ref, createHandle, deps?) in the hooks module** — Computes the handle via createHandle() and commits it to ref using the same commitRef semantics, so the parent's ref.current becomes the custom object, not the DOM node. For this phase, recompute every render and leave a deps-optimization TODO.
- **Demo updates in react-user/main.js + react-user/index.html** — Add <div id="portal-root"> in index.html. In main.js: (a) object ref + callback ref on an <input> that focuses on load and logs the node; (b) a Fragment returning two siblings into #root with no wrapper; (c) createPortal rendering a 'modal' into #portal-root; (d) a forwardRef component whose inner <input> is focused via the parent's ref; (e) a useImperativeHandle example exposing a custom { focus() }.

### Milestones
1. Read src/react-dom.ts render() and confirm the exact point where the DOM node exists and children have been appended — that line is where ref attachment must happen. Confirm the `for (const key in element.props)` loop is what currently mishandles special props.
2. In src/types.ts, widen MyElement["type"] to `string | Function | symbol` and add the `Ref<T>` type. Run npm run typecheck (expect it to still pass before any renderer changes).
3. Add createRef and an isReservedProp helper; add the `ref` skip to the prop loop in render(). Build and reload the file:// page to confirm the existing demo still renders with no regressions.
4. Implement object + callback refs: add commitRef(ref, value) in react-dom.ts; after creating the element's DOM node and appending its children, call commitRef on element.props.ref with the node. In main.js attach a createRef() to an <input> and a callback ref to another node; in DevTools confirm ref.current is the <input>, the callback logged the node, and .focus() worked on load.
5. Add `export const Fragment = Symbol(...)` in react.ts, re-export from index.ts. Add the Fragment branch in render() BEFORE the createElement line (render children into the SAME container, create no node). Update main.js to render createElement(Fragment, null, <h2>, <p>) into #root; verify in DevTools the two siblings are direct children of #root with NO wrapper element.
6. Add `export const PORTAL = Symbol(...)` and createPortal(children, container) in react.ts; re-export createPortal from index.ts. Add <div id="portal-root"> to index.html. Add the Portal branch in render() (render into props.container). In main.js render a portal subtree; verify the portal markup appears inside #portal-root while its createPortal call sits logically among #root's children.
7. Confirm forwardRef works WITH the function-component path. In react.ts add forwardRef returning a $$typeof-tagged wrapper. In the renderer's component branch, detect the wrapper and invoke renderFn(props, ref) where ref comes from the element. Demo: Field = forwardRef((props, ref) => createElement('input', { ref, ...props })); parent passes createRef() and focuses it. Verify focus on load.
8. Add useImperativeHandle(ref, createHandle) to the hooks module: build the handle and commitRef(ref, handle). Demo: a component exposing { focus() } via useImperativeHandle on a forwarded ref; parent calls parentRef.current.focus(). Verify the input focuses and console.log(parentRef.current) shows {focus: f}, not an HTMLInputElement.
9. If a prior phase added unmount/removal logic: wire ref DETACH via commitRef(ref, null) when a node is removed. If removal does not exist yet, leave a clearly-commented TODO that refs currently only attach (never detach) and detach belongs in the reconciliation/unmount phase. Run npm run typecheck and npm run build; reload react-user/index.html via file:// and re-verify all demos.
10. Final pass: npm run build, hard-reload the file:// page, and walk every acceptance criterion in the browser + DevTools console.

### Acceptance criteria (verify before moving on)
- Reloading react-user/index.html via file:// shows the existing demo plus the new sections with no console errors and no regressions.
- An <input> with a createRef() object ref is auto-focused on load, and `myInputRef.current` in DevTools returns the actual HTMLInputElement (not null, not a plain object).
- A callback ref attached to a node logs/receives the real DOM node exactly once on mount (verifiable via a console.log inside the callback).
- DevTools Elements shows that `ref` is NOT present as an attribute or stray property on any DOM node (proving the prop loop skips it).
- A Fragment renders its children as DIRECT children of #root with NO extra wrapper element between #root and the children (verify by inspecting the DOM tree in DevTools).
- A createPortal(...) subtree appears inside #portal-root in the DOM, even though the createPortal call appears among the children passed for #root (verify the modal markup is under #portal-root, not under #root, and is not duplicated).
- A forwardRef component lets the parent's ref reach the inner <input>: the parent-held ref.current is the inner HTMLInputElement and .focus() on it works.
- A useImperativeHandle component makes the parent's ref.current a CUSTOM object: console.log(parentRef.current) shows e.g. { focus: f } (not an HTMLInputElement), and parentRef.current.focus() focuses the input.
- npm run typecheck passes and npm run build produces dist/my-react.js exposing Fragment, createPortal, createRef, and forwardRef on window.MyReact.

### Pitfalls
- The naive `for (const key in element.props) { domNode[key] = element.props[key] }` loop in render() will assign `ref` as a DOM property (domNode.ref = {...}) unless you explicitly skip it. This silently breaks ref semantics and pollutes the node. Skip `ref` (and `children`/`key`).
- Attaching the ref TOO EARLY: do not call commitRef before document.createElement returns or before children are appended. The order matters once useImperativeHandle is involved, whose handle often reads child state.
- Fragment must render children into the SAME container it was given and create NO node. A common bug is hitting the existing `document.createElement(element.type as string)` line with a Symbol, producing createElement('Symbol(...)') or a thrown error. The Fragment branch MUST come BEFORE the generic createElement line.
- Portal children must go into props.container and NOTHING gets appended to the original container — appending to both duplicates the subtree. Also guard for a null target (e.g. #portal-root missing or script-order issues), just like render() already guards container.
- Because the renderer is still CREATE-ONLY (no diffing/unmount), refs currently never DETACH. Do not pretend they do — document that commitRef(ref, null) on unmount belongs to the later reconciliation phase.
- forwardRef only matters once function components are actually CALLED by the renderer. The current render() casts type to string and never invokes Function types, so forwardRef is dead until the component-call branch exists. Sequence this phase after the function-component phase, or stub a minimal component-call branch first.
- Symbol identity across the IIFE boundary: Fragment/PORTAL symbols are created once inside the bundle and exposed on window.MyReact. element.type === Fragment works ONLY because consumer (MyReact.Fragment) and renderer use the SAME instance from the same bundle. Don't recreate the symbol or mix Symbol() with Symbol.for(), or the === check fails.
- useImperativeHandle replaces the ref value with a custom object — if you ALSO attach the DOM node to the same ref elsewhere, the last write wins. Use a SEPARATE local ref for the inner DOM node and commit only the handle to the forwarded ref.
- Callback refs in real React are invoked with null then the node on update; in this create-only renderer they will only ever be called once with the node. That is fine, but note it so the demo expectations match (callback fires once, not the null/node pair).

### How this maps to real React
"Object refs and callback refs match React exactly: React.createRef() returns { current: null }; the renderer sets ref.current during the commit phase, and for callback refs invokes the function with the node (and null on detach). In real React this is commitAttachRef / commitDetachRef in react-reconciler's commit phase — our 'attach after the node exists' step is the toy equivalent, which is precisely why refs are NOT available during render in real React. ref is a reserved prop (alongside key) that React strips and never forwards to the DOM — our 'skip ref in the prop loop' mirrors that. Fragment maps to React.Fragment, the symbol REACT_FRAGMENT_TYPE (Symbol.for('react.fragment')); React renders a fragment's children with no wrapper DOM node — exactly our Symbol-typed element contributing children to the parent container. createPortal maps to ReactDOM.createPortal(children, container): real React creates a fiber tagged HostPortal whose children commit into a different DOM container, yet the portal stays in the React tree so events bubble through the React parent and context flows down (our version achieves DOM placement; event/context propagation is a known limitation until those subsystems exist). forwardRef maps to React.forwardRef, which historically produced an object { $$typeof: REACT_FORWARD_REF_TYPE, render } so the reconciler calls render(props, ref); passing ref as a SECOND argument (not via props) is the accurate detail to teach. useImperativeHandle maps to React.useImperativeHandle(ref, createHandle, deps), which commits createHandle()'s result to the ref instead of a host node — used together with forwardRef, the canonical pattern. Accuracy footnote: in React 19, ref is passed as a regular prop to function components and forwardRef is deprecated, but implementing the classic forwardRef(props, ref) model is the clearer pedagogical path here."

<details><summary>Depends on</summary>

- Function components (render() must actually call Function-typed element.type with props) — required for forwardRef/useImperativeHandle
- Hooks (useState/useEffect and a hook dispatcher) — useImperativeHandle is a hook; useRef ideally exists, though createRef provides a non-hook fallback
- Reconciliation/unmount for ref DETACH — ideal but not required; refs can be introduced attach-only before that exists

</details>

<details><summary>References</summary>

- https://react.dev/reference/react/forwardRef
- https://react.dev/reference/react/useImperativeHandle
- https://react.dev/reference/react/Fragment
- https://react.dev/reference/react-dom/createPortal
- https://react.dev/learn/manipulating-the-dom-with-refs
- https://react.dev/reference/react/createRef

</details>

---

## Phase 17 — Class Components, Lifecycle, and Error Boundaries

**🟠 Advanced** · _3-5 focused sessions (roughly 8-14 hours): ~1 session to land the instance-tree reconciler + function-component calling if not already present, 1 session for Component/setState/re-render, 1 for the lifecycle methods and PureComponent/shouldComponentUpdate, 1 for error boundaries and demo polish._

**Goal.** Add a stateful Component/PureComponent base class with this.props/this.state/this.setState and the full lifecycle (mount, update, unmount), plus error boundaries (getDerivedStateFromError/componentDidCatch), driven by a reconciler that instantiates and reuses class instances across renders.

> 📌 Error Boundaries here **reuse the unwinding engine from Phase 7** rather than rolling their own.

**Why this phase.** This phase is the bridge from a write-once renderer to a real update-capable runtime, and class instances are the clearest vehicle for teaching component identity, the render/commit split, and try/catch-based error recovery.

### Concepts to learn
- Component identity and instance reuse: the reconciler keeps a persistent instance per tree position keyed by element.type, and only creates a NEW instance when the type at that position changes
- Function components are CALLED (type(props) returns children) while class components are INSTANTIATED (new type(props)) then instance.render() is called — the renderer must distinguish them via a marker on the prototype
- Local state as a closure-free, instance-owned object: this.state plus this.setState(partial) merges and schedules a re-render
- Render phase vs commit phase: render() and getDerivedStateFromState/Props must be pure (no DOM); componentDidMount/componentDidUpdate/componentWillUnmount run during commit after the DOM is mutated
- The mount/update/unmount triggers and their exact ordering (e.g. getDerivedStateFromProps before render, componentDidUpdate after, children mount before parents' didMount in bottom-up order)
- shouldComponentUpdate / PureComponent shallow-compare as a render bailout that returns the previous output without re-running render()
- Error boundaries: try/catch around a subtree's render and commit, getDerivedStateFromError to render fallback UI, componentDidCatch for side effects, and unwinding to the nearest boundary ancestor
- Why error boundaries cannot be function components/hooks in real React (there is no hook equivalent of getDerivedStateFromError + componentDidCatch)

### What to build
- **src/component.ts — Component base class** — export class Component<P=any,S=any> { props: P; state: S | null = null; constructor(props){ this.props = props } setState(partial){...}; static isClassComponent = true (or set Component.prototype.isMyReactComponent = true) as the marker the reconciler checks. setState stores the queued partial on the instance (e.g. this._pendingState) and calls the reconciler's scheduleUpdate(this). render(): MyChild must be overridden (throw if not).
- **PureComponent in src/component.ts** — export class PureComponent extends Component { } with a prototype flag isPureMyReactComponent = true; the reconciler reads this flag and, when the user has NOT defined shouldComponentUpdate, does a shallow-equal of props and state to decide whether to bail out.
- **An instance/fiber tree in src/react-dom.ts** — Introduce a node record per tree position: { element, dom, childInstances (or single childInstance for components), publicInstance (the class instance or null for host/function), and for hosts the actual DOM node }. This replaces the stateless recursive render — it is the persistent structure that lets you REUSE class instances across renders. Functions: instantiate(element), reconcile(parentDom, oldInstance, newElement), reconcileChildren(instance, element).
- **scheduleUpdate(publicInstance) in src/react-dom.ts** — Given a class instance whose setState was called, find its instance-tree node, merge _pendingState into state, and re-reconcile only that subtree (replace the old childInstance with the result of reconcile(...)). This is the function setState calls.
- **Lifecycle dispatch in the reconcile/commit code** — On mount: new Instance(props) -> static getDerivedStateFromProps(props,state) merge -> instance.render() -> recurse -> append DOM -> queue componentDidMount. On update: getDerivedStateFromProps -> shouldComponentUpdate(nextProps,nextState) (or PureComponent shallow compare) -> if true: render() + reconcile children + queue componentDidUpdate(prevProps,prevState); if false: keep previous childInstance/DOM. On unmount: walk the removed subtree calling componentWillUnmount bottom-up before removing DOM.
- **Error-boundary support in the reconciler** — Detect a boundary as a class whose constructor has static getDerivedStateFromError OR whose prototype has componentDidCatch. Wrap the render+reconcile of each component in try/catch; on throw, walk up the instance tree to the nearest boundary, call its getDerivedStateFromError(error) to derive fallback state, re-render the boundary with that state, and call componentDidCatch(error, info) during commit. If no boundary is found, rethrow so the app crashes loudly.
- **src/index.ts barrel update** — export { Component, PureComponent } from "./component.js" so window.MyReact.Component is available to react-user/main.js after the IIFE build.
- **react-user/main.js demo additions** — Add a <Counter> class component (button onClick -> this.setState(s=>({count:s.count+1}))), a <Toggle> using shouldComponentUpdate, and a <Boom>/<ErrorBoundary> pair where Boom throws when a state flag flips, to visually verify the fallback UI.

### Milestones
1. 0. PREREQUISITE CHECK: confirm a prior phase has converted src/react-dom.ts from the current create-only recursive `render` into an instance-tree reconciler that can re-render and update/remove DOM. If not, the FIRST sub-steps of this phase must add a minimal persistent instance tree (instantiate/reconcile/reconcileChildren) because this.setState is meaningless without re-render. Keep the public render(element, container) signature stable for react-user/main.js.
2. 1. Make the renderer CALL function components first (smallest step toward non-host types): in reconcile/instantiate, if typeof element.type === 'function' and it is NOT a class, call element.type(element.props) to get a child element and reconcile that. Verify in browser that a function component renders. This isolates 'type is a Function' before adding instances.
3. 2. Create src/component.ts with the Component base class (props, state, setState stub that just logs for now, render() that throws if not overridden) and the prototype marker. Export from src/index.ts. Run npm run build + npm run typecheck.
4. 3. In the reconciler, branch on the marker: if element.type.prototype has the Component marker, do `new element.type(props)`, store the publicInstance on the instance-tree node, set instance.props, then call instance.render() and reconcile its single child. Verify a trivial class component (static markup, no state) renders in the browser.
5. 4. Implement real setState: merge partial (supporting both object and updater-function forms) into _pendingState, and call scheduleUpdate(instance). Implement scheduleUpdate to locate the node, apply pending state to this.state, re-run render(), and reconcile the new child against the old child (reusing the SAME publicInstance). Verify the Counter button increments on screen without re-running the whole tree.
6. 5. Add getDerivedStateFromProps: call the static method before each render (mount and update), merging its return into state. Add a console-visible demo (e.g. a value prop mirrored into state) to confirm it runs before render.
7. 6. Add componentDidMount: queue it during mount and flush the queue AFTER the DOM is committed (so this.* DOM refs would be live). Add componentWillUnmount: when reconcile replaces an instance with a different type or removes a child, walk the old subtree bottom-up calling componentWillUnmount, then remove the DOM. Verify mount/unmount logs by conditionally rendering a child.
8. 7. Add componentDidUpdate(prevProps, prevState): on the update path, after committing the reconciled DOM, call it with the captured previous values. Verify it fires on Counter clicks but not on mount.
9. 8. Add shouldComponentUpdate(nextProps,nextState): on the update path, if it returns false, skip render() and keep the previous childInstance/DOM entirely. Then add PureComponent with the shallow-compare default. Verify with a component that logs in render() and a button that setStates the SAME value — render should NOT log when scU/PureComponent bails.
10. 9. Add error boundaries: identify boundary instances (static getDerivedStateFromError or proto componentDidCatch). Wrap each component's render+reconcile in try/catch; on throw, find nearest boundary ancestor, apply getDerivedStateFromError(error) to its state, re-render it to show fallback, and call componentDidCatch in commit. With no boundary, rethrow. Verify a <Boom> that throws on a button click is replaced by the boundary's fallback UI instead of a blank/broken page.
11. 10. Final pass: rebuild (npm run build), typecheck (npm run typecheck), reopen react-user/index.html via file://, and exercise every demo (counter, toggle/scU bailout, mount/unmount logging, error fallback) end-to-end.

### Acceptance criteria (verify before moving on)
- Opening react-user/index.html via file:// shows a Counter class component whose number visibly increments when its button is clicked, with NO full-page reflicker (only the count text changes) — proving instance reuse and targeted re-render.
- window.MyReact.Component and window.MyReact.PureComponent exist in the browser console and `class C extends MyReact.Component` works.
- Console logs prove lifecycle ordering: on first mount you see constructor -> getDerivedStateFromProps -> render -> (children) -> componentDidMount; on a setState click you see getDerivedStateFromProps -> shouldComponentUpdate -> render -> componentDidUpdate; componentDidMount does NOT fire again on update.
- A component using PureComponent (or a custom shouldComponentUpdate returning false) does NOT log inside its render() when setState is called with shallow-equal state/props, but a sibling plain Component does re-render — observable via console and unchanged DOM.
- Conditionally unmounting a child triggers exactly one componentWillUnmount for that child (and its descendants bottom-up) and the child's DOM is actually removed from the page.
- A child component that throws during render (e.g. when a state flag flips on a button click) is caught by an enclosing ErrorBoundary which swaps in fallback UI (e.g. 'Something went wrong'); the rest of the page stays interactive, and componentDidCatch logged the error. Removing the boundary instead crashes the whole render (rethrow), demonstrating the difference.
- npm run build and npm run typecheck both succeed with strict tsconfig (no `any`-only escapes that break type-check; Component is generic over P and S).

### Pitfalls
- The current src/react-dom.ts render() is CREATE-ONLY and recursive with no persistent state — you literally cannot implement setState on top of it. Do not try to 'patch' render() to re-render; you must have the instance-tree reconciler (this phase's step 0/1) or class state will silently do nothing.
- createElement in src/react.ts stores children as a SIBLING of props, not inside props.children. So when a class component does this.props.children, it will be undefined unless you either (a) thread children through to the instance separately, or (b) decide props.children for components. Pick one explicitly; the current shape means you must pass element.children to the component, not expect props.children.
- element.props is typed `Record<string,any> | null`. A class component constructor receiving null props will break `this.props.x`. Normalize props to {} (and merge children) before `new element.type(props)`.
- The naive `domNode[key]=value` loop in render copies onClick as a property — for many host elements assigning domNode.onClick=fn actually works, but assigning arbitrary props (like className via 'class') does not. Class-component demos that need working buttons rely on onClick; if event handling is still broken from an earlier phase, the Counter won't increment and you'll wrongly blame setState. Confirm onClick works (or fix prop assignment) before debugging state.
- Distinguishing class from function components by checking `element.type.prototype.render` is fragile (arrow-returning function components have no useful prototype, but a plain function COULD have a render). Use an explicit marker set on Component.prototype (e.g. isMyReactComponent=true) and check it with prototype chain awareness, not duck-typing on `.render`.
- setState must support BOTH object form and updater-function form ((prevState) => partial). Real React batches and passes the up-to-date prevState to the updater; if you only support the object form, `setState(s => ({count:s.count+1}))` (the idiomatic counter) won't work.
- getDerivedStateFromProps and render MUST be pure — running componentDidMount/DidUpdate or DOM reads inside render will produce wrong ordering and double side effects. Keep a strict render-phase vs commit-phase split: collect lifecycle callbacks into a queue during reconcile, flush AFTER DOM mutation.
- componentWillUnmount must fire BEFORE the DOM is removed and BOTTOM-UP (deepest child first). If you remove the parent DOM first or call top-down, refs/cleanup will see detached or already-gone nodes.
- Error boundaries: a boundary CANNOT catch errors thrown in its OWN render (only in its children/descendants) — matching real React. Also, after getDerivedStateFromError swaps to fallback, do not let the re-render hit the same throwing child, or you loop forever; the boundary's fallback render must not include the broken subtree.
- An error thrown during the COMMIT phase (e.g. inside componentDidMount) is different from a render-phase error; deciding whether your single try/catch covers both is a real design choice — be explicit. Real React catches both but unmounts the whole tree under the boundary on commit errors.
- Instance reuse hinges on the type at a position being IDENTICAL across renders. If a parent re-render produces a child of a DIFFERENT type at the same position, you must tear down the old instance (componentWillUnmount) and instantiate the new one — reusing across a type change will call render() on a stale instance and corrupt state.

### How this maps to real React
React.Component sets prototype.isReactComponent and PureComponent sets prototype.isPureReactComponent; the reconciler dispatches on fiber.tag (ClassComponent vs FunctionComponent) using shouldConstruct, keeps the instance on fiber.stateNode and reuses it across alternate fibers, runs getDerivedStateFromProps-then-render in the render phase and componentDidMount/Update/WillUnmount in the commit phase, applies checkShouldComponentUpdate / shallowEqual for PureComponent bailout, and routes thrown errors via throwException to the nearest fiber whose class defines static getDerivedStateFromError or componentDidCatch — which is why error boundaries can only be class components in current React.

<details><summary>Depends on</summary>

- Reconciliation / diffing (an instance-or-fiber tree that can update and remove DOM, not just create it)
- Function components (the reconciler must already handle type being a Function before class instances build on top)
- Correct prop/event handling in src/react-dom.ts (working onClick) so stateful demos are actually clickable
- Normalizing/threading children for component types given createElement keeps children as a sibling of props

</details>

<details><summary>References</summary>

- React source: packages/react/src/ReactBaseClasses.js (Component, PureComponent, isReactComponent/isPureReactComponent markers, setState/enqueueSetState)
- React source: packages/react-reconciler/src/ReactFiberClassComponent.js (constructClassInstance, mountClassInstance, updateClassInstance, checkShouldComponentUpdate, applyDerivedStateFromProps)
- React source: packages/react-reconciler/src/ReactFiberThrow.js and createClassErrorUpdate (error boundary handling, getDerivedStateFromError + componentDidCatch)
- React source: packages/shared/shallowEqual.js (PureComponent shallow compare algorithm)
- React docs: legacy.reactjs.org/docs/react-component.html (lifecycle method contracts and ordering) and react.dev 'Catching rendering errors with an error boundary' (no hook equivalent for error boundaries)
- Rodrigo Pombo, 'Build your own React' (didact) — the instance-tree reconcile/reconcileChildren shape and component instantiation pattern this phase mirrors

</details>

---

## Phase 18 — Dev-Mode Warning Subsystem (__DEV__-gated validation, Rules-of-Hooks detection, and component stack traces)

**🟡 Intermediate** · _2-3 focused sessions (roughly 6-9 hours): the __DEV__/build gating and the createElement/render-side detectors are quick and immediately visible; the hook-rules/unmounted/act instrumentation is mostly defining seams plus a small harness since their real trigger points belong to later phases._ · 🔀 **INCREMENTAL**

**Goal.** Add a production-strippable __DEV__ warning layer that surfaces key/nesting/prop/controlled-input mistakes and Rules-of-Hooks violations at runtime, each with a component stack trace, exactly the way real React's invariant/console.error machinery does.

> 📌 **NEW (critic-added).** You can add `__DEV__` warnings incrementally as you build earlier phases; this phase consolidates them (keys, rules-of-hooks, controlled-input, component stacks).

**Why this phase.** Right now my-react fails silently: a missing key, a `<div>` inside a `<p>`, an `onClick` that never fires (because `domNode[key]=value` can't set event handlers), a value flipping from controlled to uncontrolled, or calling hooks in a branch all produce either nothing or a confusing browser crash with no hint about WHERE in the component tree it happened. A huge fraction of what makes real React pleasant to use is its dev-only warning system — it is the safety net that teaches users the rules. Building it here turns silent bugs into actionable messages and, crucially, forces the developer to re-examine the invariants of every earlier phase (positional hooks depend on stable call order; keys depend on identity across renders; rendering is a pure function of props/state). The detectors literally encode those invariants as runtime checks, cementing the concepts. It also establishes the __DEV__/production-build discipline (dead-code elimination via esbuild define) that real React relies on so that none of this validation cost ships to users.

### Concepts to learn
- Dev-only code gating: a __DEV__ boolean compile-time constant that esbuild's --define replaces with a literal so `if (__DEV__) {...}` blocks are dead-code-eliminated (minified away) in production builds — mirrors React's `if (__DEV__)` / `process.env.NODE_ENV !== 'production'` convention
- Deduplicated warning emission via console.error and a Set of already-seen messages, so a warning fires once per unique cause instead of on every render
- Component stack traces: maintaining an explicit stack of the currently-rendering component/host types and formatting it as `in Foo (at ...)\n in Bar` the way React's getStackByFiberInDev / ReactDebugCurrentFrame do
- Rules of Hooks as a RUNTIME invariant: detecting 'rendered more/fewer hooks than during the previous render' by comparing the hook count of the current render to the previous render for the same component instance
- The distinction between a hook called outside any component (currentlyRendering === null) vs. a hook-count mismatch inside a component
- Controlled vs uncontrolled inputs: tracking whether a form element's `value`/`checked` prop was defined on the previous render and warning when it transitions defined<->undefined
- HTML content models well enough to build a small invalid-nesting table (e.g. <p> cannot contain block-level/another <p>; <table> child rules; <li> outside list) — a tiny subset of React's validateDOMNesting
- The DOM property-vs-attribute and known-attribute distinction that powers unknown-prop warnings
- act()-style batching boundaries and why tests warn when state updates happen outside an act() scope (an environment flag + a 'is anything currently acting' boolean)

### What to build
- **src/__dev__.ts (new core module)** — Export a `__DEV__` constant typed as boolean: `declare const __DEV__: boolean` won't survive esbuild bundling cleanly here, so instead define `export const __DEV__ = (globalThis as any).__DEV__ ?? true;` BUT prefer the esbuild --define route: write `if (typeof __DEV__ === 'undefined') var __DEV__ = true` shim only as fallback. The clean approach: add `declare global { const __DEV__: boolean }` in a .d.ts and rely on esbuild --define:__DEV__=true/false. This module also exports `warn(message: string, ...args)` and `warnOnce(key: string, message: string, ...args)` that wrap console.error and (for Once) consult a module-level `const seenWarnings = new Set<string>()`. All warning helpers no-op-guard themselves so calls left in code outside an `if(__DEV__)` still vanish when stripped.
- **Component stack infrastructure in src/__dev__.ts** — A module-level `const componentStack: Array<string | Function> = []` plus `pushFrame(type)`, `popFrame()`, and `getComponentStack(): string` that formats frames as `\n    in p\n    in div`. Because the current render has no function components yet, frames are host type names (the element.type strings); when function-component support lands in an earlier phase, the same pushFrame is called with the component function so `fn.name` shows. `warn`/`warnOnce` automatically append `getComponentStack()`.
- **src/__dom-nesting__.ts (renderer-side data)** — A small lookup: `const invalidNesting: Record<string, string[]>` (e.g. `p: ['div','p','ul','ol','table','h1'...]`, `table: ['div','p']`, `li: []` plus a parent-required check `requiresParent: { li:['ul','ol'], td:['tr'], option:['select','optgroup'] }`). Export `checkDomNesting(childTag: string, parentTag: string | null): string | null` returning a human message or null. Lives in the DOM layer to preserve core/renderer separation.
- **src/__props__.ts (renderer-side data)** — A `Set` of known global HTML attributes/props plus an `isKnownProp(tag, propName)` helper and an `isEventProp(name)` (matches /^on[A-Z]/). Used by render to emit unknown-prop warnings and to detect that the current naive `domNode[key]=value` loop silently drops camelCase event handlers.
- **Key validation in src/react.ts createElement** — Add `if (__DEV__) validateChildKeys(children, type)` near the end of createElement. New helper `validateChildKeys`: when children contains more than one element-typed child, every element child should carry a `key` (read from `props?.key`); emit a warnOnce missing-key warning keyed by the parent component frame. Maintain a per-array `Set` to detect duplicate keys and emit a duplicate-key warnOnce. NOTE: keys live on `props.key` — since this project keeps children as a sibling of props and has no key concept yet, this phase also introduces reading `props?.key` (without yet using it for reconciliation).
- **render() instrumentation in src/react-dom.ts** — Wrap the host-element branch: before creating children, `if (__DEV__) { const msg = checkDomNesting(tag, currentParentTag); if (msg) warnOnce(tag+'>'+parentTag, msg); pushFrame(tag); }` and popFrame after recursing. Thread the current parent tag down through render (add an internal `parentTag` parameter or a renderer-local stack). In the prop-copy loop, `if (__DEV__)` check each key with isKnownProp/isEventProp and warnOnce on unknown props and on event-handler props that the naive loop can't actually attach (teaching that onClick currently no-ops).
- **Controlled/uncontrolled tracker in src/react-dom.ts** — A `WeakMap<HTMLElement, {value:boolean; checked:boolean}>` recording whether `value`/`checked` was defined last time this DOM node was written. On each write, `if (__DEV__)` compare and warnOnce when `value` goes from defined->undefined ('changing a controlled input to be uncontrolled') or undefined->defined. Since there is no reconciliation yet, the WeakMap is the mechanism that survives across render calls for the same node — this is the seam that a later reconciler will reuse.
- **Hook-rules detectors (instrumentation hooks, dependent on the hooks phase)** — Export from src/__dev__.ts: `setCurrentlyRenderingComponent(instance | null)`, `recordHookCall()`, `finishHookRender()`. Internally track `currentlyRendering`, a per-instance `hookCount`, and `previousHookCount`. `recordHookCall()` throws/warns if `currentlyRendering === null` ('invalid hook call outside a component'). `finishHookRender()` compares this render's hookCount to the instance's previousHookCount and emits 'rendered fewer/more hooks than during the previous render'. These functions are CALLED FROM the hooks/useState phase; this phase only defines them and the storage, with a tiny standalone test harness if hooks don't exist yet.
- **Unmounted-component + act() detectors (instrumentation hooks)** — Export `markUnmounted(instance)` and a `warnIfUnmounted(instance)` that the state-setter (from a later phase) calls to emit 'Cannot update state on an unmounted component'. Export `isActingEnvironment` flag and `assertActing()` that emits 'An update was not wrapped in act(...)' when a state update fires while a global `__MY_REACT_ACT__`-style flag is false in a test environment. Again: defined here, invoked by the reconciler/test phases.
- **Build wiring in package.json** — Add two builds: `build:dev` (esbuild ... --define:__DEV__=true) and `build:prod` (--define:__DEV__=false --minify). Update default `build` to dev. Add a `.d.ts` (src/globals.d.ts) declaring `declare const __DEV__: boolean;` so typecheck passes under strict mode.
- **react-user/main.js demo additions** — Add intentional mistakes the developer can SEE: an array of children without keys, a `<div>` inside a `<p>`, an `<img foobar='x'>` unknown prop, and an `onClick` handler — so opening index.html via file:// prints the four warnings (with stacks) in the console. Keep the existing happy-path demo above it.

### Milestones
1. 1. Create src/globals.d.ts with `declare const __DEV__: boolean;` and add a `build:prod` script using esbuild `--define:__DEV__=false`; change default `build` to define `__DEV__=true`. Run `npm run typecheck` and both builds; confirm a bare `if (__DEV__) console.error('hi')` survives in dev output and is absent from prod output (grep dist).
2. 2. Create src/__dev__.ts with `warn`, `warnOnce` (Set-backed dedupe), `componentStack` + `pushFrame`/`popFrame`/`getComponentStack`. Build dev, open react-user/index.html via file://, and confirm a temporarily-exported `MyReact.__dev.warn('test')` prints the message plus an (empty) stack.
3. 3. Add `validateChildKeys` to src/react.ts, called under `if (__DEV__)` in createElement. In main.js render a parent whose children array has 2+ keyless elements; confirm ONE missing-key warning (not one per child); adding `key` silences it; a duplicate `key` triggers the duplicate-key warning.
4. 4. Create src/__dom-nesting__.ts (checkDomNesting + invalidNesting table). Thread a `parentTag` through render() and call checkDomNesting under `if (__DEV__)`, with pushFrame/popFrame around child recursion. In main.js render `<p><div/></p>`; confirm the invalid-nesting warning prints with an `in div / in p` stack.
5. 5. Create src/__props__.ts (known-prop Set + isEventProp). In render()'s prop loop, under `if (__DEV__)`, warnOnce on unknown props and on `on[A-Z]` handlers. In main.js add `<img foobar='x' onClick={...}/>`; confirm both warnings print.
6. 6. Add the controlled/uncontrolled WeakMap tracker in render(). Render `<input value='a'/>` once, then re-render the same node without `value`; confirm the controlled->uncontrolled warning fires once.
7. 7. Add hook-rules instrumentation to src/__dev__.ts (setCurrentlyRenderingComponent, recordHookCall, finishHookRender with per-instance hookCount/previousHookCount). With no real hooks yet, write a tiny harness in main.js: 2 hooks then 1 hook -> 'rendered fewer hooks'; recordHookCall() with no current component -> 'invalid hook call'.
8. 8. Add markUnmounted/warnIfUnmounted and the act() flag + assertActing stubs; exercise them from the harness. Comment which later phase (reconciler/hooks/test-utils) will invoke each seam.
9. 9. Verification: `npm run build:prod`, grep minified dist for warning strings and `__DEV__` -> ABSENT; `npm run build` (dev) -> all demo warnings still print via file://.
10. 10. Tidy: ensure no warning helper is called outside an `if (__DEV__)` guard except inside __dev__.ts internals; key validation stays in react.ts (core), nesting/props/controlled stay in react-dom.ts (renderer).

### Acceptance criteria (verify before moving on)
- Opening react-user/index.html via file:// in the browser shows, in the DevTools console, distinct console.error messages for: (a) missing key on array children, (b) duplicate key, (c) <div> inside <p> invalid nesting, (d) unknown prop foobar, (e) onClick handler not attachable by the current renderer, each followed by a component stack like `in div\n    in p`.
- Each warning appears exactly ONCE no matter how many times the same offending element is rendered in a loop (warnOnce dedupe verified by rendering the same bad tree twice and seeing one message).
- Adding a unique `key` to each array child removes the missing-key and duplicate-key warnings; removing it brings them back — observable by editing main.js and rebuilding.
- Rendering `<input value='a'/>` then re-rendering the same node without `value` prints the controlled-to-uncontrolled warning exactly once.
- `npm run build:prod` produces a dist/my-react.js in which grepping for any warning message string (e.g. 'Each child in a list should have a unique "key"') and for the identifier `__DEV__` returns NOTHING, while `npm run build` (dev) contains them — proving production stripping.
- Calling the hook instrumentation harness: 2 hooks then 1 hook for the same instance prints 'rendered fewer hooks than during the previous render'; a recordHookCall() with no current component prints 'invalid hook call'; warnIfUnmounted on a marked-unmounted instance prints 'Cannot update state on an unmounted component'.
- `npm run typecheck` passes with strict + exactOptionalPropertyTypes, including the `declare const __DEV__` global, with no `any`-casts beyond the existing `(domNode as any)` pattern.

### Pitfalls
- esbuild does NOT type-check, so `__DEV__` must be (a) declared in a .d.ts for tsc AND (b) provided via `--define:__DEV__=true|false` for the bundle. Forgetting the --define means `__DEV__` is `undefined` at runtime and every `if(__DEV__)` block is skipped even in the dev build — warnings silently never fire. Verify by grepping dist, not by assuming.
- If a warning helper is called OUTSIDE an `if (__DEV__)` guard (e.g. `warnOnce(...)` directly in createElement), esbuild cannot dead-code-eliminate it in prod: the call and its string literals stay in the minified bundle. The guard must wrap the CALL SITE, not just live inside the helper. The only self-guarding code is inside __dev__.ts itself.
- Keys in this project live on `props.key`, but the current code keeps `children` as a sibling of props and has NO key handling at all. Reading `child.props?.key` requires the child to be element-typed; TEXT_ELEMENT and raw string/number children have no meaningful key and must be skipped, or you'll false-positive on text. Also `noUncheckedIndexedAccess` makes `props.key` access need null-handling.
- The missing-key warning must only fire for ARRAYS of multiple element children — a single child or text children should never warn. Real React warns based on whether children came from an array/iterable; here you approximate with 'more than one element-typed child'. Don't warn on the spread `...children` rest param having one element.
- Component stack: the current renderer has no function components, so frames are host tags only. Don't fabricate a fake function-component stack now — write pushFrame to accept `string | Function` and format `fn.name || 'Anonymous'` so it's correct once the components phase lands. Pushing/popping must be balanced even when render returns early (null/boolean/text branches) or the stack corrupts.
- The naive `domNode[key]=value` loop is exactly why onClick doesn't work — the unknown-prop / event-prop warning must NOT 'fix' event handling (that's a different phase); it should only WARN. Resist scope creep into proper event binding here.
- Hook-count, unmounted-component, invalid-hook-call, and act() warnings have NO trigger in the current codebase (no hooks, no reconciler, no unmount, no test runner). If you wire them into nothing they appear 'done' but are untested. Build the standalone harness in milestone 7-8 to actually exercise them, and clearly mark them as instrumentation seams for the hooks/reconciler/test-utils phases — otherwise they rot.
- invalid-DOM-nesting is easy to over-engineer. React's validateDOMNesting has a full content-model state machine; a tiny lookup table covering the famous cases (<p>, <table>/<tr>/<td>, <li>, <option>) is the right altitude. Don't try to reproduce the whole HTML spec.
- warnOnce dedupe key must be chosen carefully: keying purely on the message text means two genuinely different parents that both miss keys collapse into one warning. Key on message + component stack frame so each distinct location warns once.
- exactOptionalPropertyTypes is on: the controlled-input tracker storing `{value: boolean}` and any optional fields must not assign `undefined` to a non-optional field — model 'was value present' as a plain boolean, not `value?: something`.

### How this maps to real React
{"summary":"Maps directly to React's dev-only warning machinery.","__DEV__":"React gates all dev code behind `if (__DEV__)` (in source) which the build replaces via `process.env.NODE_ENV !== 'production'` and dead-code-eliminates with a minifier — exactly the esbuild `--define:__DEV__=false` + minify approach here.","warn/warnOnce + dedupe":"Maps to React's `console.error` calls routed through `shared/consoleWithStackDev` and the `didWarnAboutX` boolean/Set guards scattered through the reconciler (e.g. `didWarnForKeyForElement`) that ensure once-per-cause emission.","missing/duplicate key":"Maps to `warnForMissingKey` / the 'Each child in a list should have a unique \"key\" prop' and 'Encountered two children with the same key' warnings emitted in ChildReconciler (react-reconciler) and during `createElement` key extraction in dev.","component stack":"Maps to `ReactDebugCurrentFrame` / `getStackByFiberInDev` / `getCurrentFiberStackInDev`, which produce the `in Component (at file:line)` stack appended to every dev warning. Our pushFrame/popFrame is the simplified analogue of the fiber `return` chain walk.","invalid DOM nesting":"Maps to `validateDOMNesting` in react-dom (ReactDOMHostConfig/validateDOMNesting.js) which uses a content-model table to warn e.g. '<div> cannot appear as a descendant of <p>'.","unknown prop":"Maps to react-dom's `warnUnknownProperties` / `validateProperty` in ReactDOMUnknownPropertyHook, including the known-attribute list and the camelCase event-handler handling.","controlled/uncontrolled":"Maps to ReactDOMInput's `getHostProps`/`updateWrapper` warnings: 'A component is changing a controlled input to be uncontrolled' (and the inverse), driven by comparing `props.value`/`props.checked` defined-ness across commits.","rendered fewer/more hooks":"Maps to react-reconciler's ReactFiberHooks dev check comparing `hookTypesDev`/the hook list length against the previous render, producing 'Rendered fewer hooks than expected' / 'Rendered more hooks than during the previous render. This may be caused by an accidental early return statement.'","invalid hook call":"Maps to the dispatcher being `ContextOnlyDispatcher` outside render, which throws 'Invalid hook call. Hooks can only be called inside of the body of a function component.' — our `currentlyRendering === null` check is the simplified dispatcher-null analogue.","cannot update unmounted":"Historically React's 'Can't perform a React state update on an unmounted component' warning (classComponentUpdater/dispatchAction guarded by the fiber's unmounted flag); later softened/removed in concurrent React but pedagogically canonical.","act() not wrapped":"Maps to `IsThisRendererActing`/`actingUpdatesScopeDepth` and the 'An update to X inside a test was not wrapped in act(...)' warning gated by the `IS_REACT_ACT_ENVIRONMENT` global — our isActingEnvironment flag + assertActing mirrors this exactly."}

<details><summary>Depends on</summary>

- createElement / virtual-DOM element shape (already built)
- render() recursive host rendering (already built)
- esbuild IIFE build + separate tsc typecheck (already built)

</details>

---

## Phase 19 — Concurrent Core: A Priority Scheduler, Automatic Batching, Transitions & Basic Suspense

**🔴 Expert** · _2-4 weeks of focused evenings (longest single phase): ~2-4 days scheduler, ~3-5 days interruptible work loop + batching if fibers already exist (add a week if fibers must be built first), ~2-3 days transitions/useDeferredValue, ~3-4 days Suspense + lazy._

**Goal.** Replace the ad-hoc work loop with a cooperative priority scheduler that makes rendering interruptible and restartable, then build automatic batching, a minimal lane/transition model (startTransition / useDeferredValue), and a throw-a-promise Suspense with React.lazy on top of it.

> 📌 Suspense here **reuses the unwinding engine (Phase 7)**. ⚠️ Caveat: `React.lazy` / dynamic `import()` may be blocked under `file://` in some browsers — this one phase may need a local static server or a pre-bundled async stub.

**Why this phase.** Up to this point the renderer (src/react-dom.ts) is synchronous: render() walks the whole tree in one uninterruptible call, and updates (once hooks exist) are flushed one-at-a-time. This is the phase where my-react stops being a toy that "renders" and becomes a system that "schedules". It unlocks four capabilities that are impossible without a scheduler: (1) long renders no longer freeze the page because work can yield to the browser between units; (2) multiple setState calls in one event collapse into a single re-render (automatic batching); (3) the developer can mark some updates as low-priority (startTransition) so urgent input stays responsive while a heavy list re-renders in the background; (4) a component can suspend by throwing a Promise and show a fallback, which is the foundation of data-fetching and code-splitting (React.lazy). Crucially, this phase teaches the single most misunderstood idea in real React: rendering is a pure, restartable computation that produces a work-in-progress tree, and only commit touches the real DOM. The developer cannot truly understand React.memo, useTransition, or "tearing" until they have built an interruptible work loop themselves.

### Concepts to learn
- Cooperative scheduling and time-slicing: yielding to the browser with MessageChannel/setTimeout instead of blocking; why requestIdleCallback is insufficient (clamped, no priorities)
- Priority/lanes: representing update urgency as a small set of discrete priorities and always picking the most urgent pending work next
- Interruptible, restartable rendering: building a work-in-progress tree off to the side so a render can be thrown away and restarted without corrupting committed UI
- Render phase vs commit phase: why the render phase must be pure and side-effect-free, and the commit phase is the only synchronous DOM mutation
- Automatic batching: collecting multiple state updates within one tick/event into a single scheduled render
- Transitions: startTransition marks updates as non-urgent; useDeferredValue lets a value lag behind to keep input responsive
- Suspense as control flow: throwing a Promise as a signal, catching it at a boundary, showing a fallback, and re-rendering when the promise resolves
- Code-splitting with dynamic import() and React.lazy: turning an async module load into a suspendable component
- Tearing and consistency: why concurrent rendering can read inconsistent external state and why React commits a consistent snapshot

### What to build
- **src/scheduler.ts (new module, conceptually a separate package like real React's 'scheduler')** — Export scheduleCallback(priority, callback), cancelCallback(task), getCurrentTime(), and shouldYield(). Internally keep a task queue (start with a sorted array keyed by priority then enqueue-order; upgrade to a binary-heap minheap as a later milestone). Define a Priority enum: Immediate, UserBlocking, Normal, Low, Idle, each mapped to a timeout that yields an expirationTime = getCurrentTime() + timeout. Drive the loop with a MessageChannel port (postMessage) as the macrotask host callback — NOT requestIdleCallback. shouldYield() returns getCurrentTime() >= deadline where deadline = frameStart + 5ms (the time-slice). Keep this module dependency-free so the core/renderer separation is mirrored by a scheduler/renderer separation.
- **workLoopConcurrent + performUnitOfWork rewrite in src/react-dom.ts** — Replace the recursive render() walk with a fiber work loop driven by the scheduler. workLoopConcurrent(deadline-aware) processes one fiber (performUnitOfWork -> beginWork returns next child or sibling) then checks shouldYield(); if yielding with work remaining, it returns control and asks the scheduler to continue later. When nextUnitOfWork runs out, run commitRoot() synchronously. NOTE: this presupposes the fiber + reconciler from the prior phase; if not yet present, add a 'fiber-prep' milestone.
- **A workInProgress root + double buffering** — Add wipRoot / currentRoot fiber pointers in react-dom.ts so the render phase builds an alternate tree without mutating the committed one. This is what makes a render restartable: throwing away wipRoot and rebuilding from currentRoot must be safe. Track deletions in a separate array committed at commit time.
- **Lane/priority plumbing into setState (src/react.ts hooks)** — Extend the existing/forthcoming useState dispatch so each queued update carries a lane (priority). dispatchSetState calls scheduleUpdateOnFiber(fiber, lane) which calls scheduler.scheduleCallback at the matching priority instead of synchronously rendering. Maintain a module-level currentPriority so updates fired inside startTransition get the Transition lane.
- **Automatic batching via a 'is rendering scheduled' flag** — Add a batchedUpdates mechanism: scheduleUpdateOnFiber sets a pending flag and only schedules ONE scheduler callback per tick even if called many times. Hook this into the event system: wrap event-handler dispatch so all setStates inside one handler share one render. Plain DOM note: attach listeners with a small wrapper (or rely on a microtask flush via queueMicrotask) so file:// demo works without a synthetic-event system.
- **startTransition(callback) and useTransition() in src/react.ts** — startTransition sets currentPriority = Transition for the duration of the synchronous callback so any setState inside is enqueued at low priority. useTransition returns [isPending, startTransition] where isPending is local state flipped true while transition work is in the scheduler queue and false after its commit.
- **useDeferredValue(value) hook in src/react.ts** — Returns a state value that updates at Transition priority: on a new value, schedule a low-priority update to adopt it while returning the previous value immediately at high priority. Simplest correct implementation: a useState holding the deferred value plus a useEffect/transition that setStates the new value at Transition priority.
- **Suspense boundary component + throw-a-promise catch in the work loop (src/react.ts + src/react-dom.ts)** — Define Suspense as a special component type (a sentinel function/symbol) that renders {props.fallback} when a descendant suspends, else {props.children}. In performUnitOfWork wrap beginWork in try/catch; if the thrown value is a thenable, walk up the return chain to the nearest Suspense fiber, mark it as showing fallback, attach thenable.then(retry) where retry re-schedules an update on that boundary. Keep a per-boundary set of pending thenables.
- **lazy(factory) in src/react.ts (React.lazy)** — lazy(() => import('./Thing.js')) returns a component that, on render, checks a cached status: if 'pending' it throws the import promise (caught by Suspense), if 'resolved' it renders the loaded module's default export, if 'rejected' it rethrows the error. Demonstrates code-splitting — note the file:// caveat for dynamic import.
- **Exports + barrel updates (src/index.ts, src/types.ts, build)** — Re-export startTransition, useTransition, useDeferredValue, lazy, Suspense from index.ts so window.MyReact exposes them for react-user/main.js. Add Lane/Priority and Fiber-extension types (alternate, lanes, pendingThenables) to types.ts. The esbuild IIFE build bundles scheduler.ts automatically since it's an internal import — no build-script change needed.
- **react-user/main.js demos (3 small ones)** — (a) a 'janky vs smooth' demo: a button that triggers rendering a few-thousand-item list, with a text input next to it, comparing synchronous vs startTransition. (b) an automatic-batching demo logging render count. (c) a Suspense demo: a lazy component or a fake-fetch component that throws a Promise resolving after 1.5s, wrapped in Suspense fallback='Loading…'.

### Milestones
1. 0. Fiber prerequisite check: confirm a fiber-based reconciler with a work loop and useState exist from the prior phase. If render() in src/react-dom.ts is still the recursive create-only walk, FIRST land a minimal fiber refactor (wipRoot, nextUnitOfWork, beginWork/completeWork, commitRoot, alternate pointers). Everything below assumes this is in place.
2. 1. Build src/scheduler.ts with getCurrentTime() (performance.now), a Priority enum + timeouts, a single-array task queue, scheduleCallback/cancelCallback, and a MessageChannel-driven flushWork loop with a 5ms time-slice and shouldYield(). Unit-verify in isolation: log task execution order for tasks pushed at mixed priorities.
3. 2. Wire react-dom.ts's work loop to the scheduler: workLoopConcurrent calls performUnitOfWork until shouldYield(), then reschedules; commitRoot runs when work is exhausted. Verify the existing demo still renders identically.
4. 3. Add a deliberate slow component (e.g. busy-loop in render) and confirm via console timestamps that rendering now yields to the browser in ~5ms chunks instead of one long block (the page stays responsive).
5. 4. Route setState through scheduleUpdateOnFiber + scheduler at Normal priority. Verify a counter button still updates.
6. 5. Implement automatic batching: multiple setStates in one handler -> one commit. Add a render-count log to react-user/main.js and confirm the count increments once per click despite 3 setStates.
7. 6. Implement startTransition + currentPriority lane. Build the janky-vs-smooth list demo; verify typing in the input stays responsive while the big list re-renders at Transition priority, and that an urgent click can interrupt/restart an in-progress transition render.
8. 7. Implement useTransition (isPending) and wire isPending into the demo (e.g. dim the list while pending). Verify isPending is true during the transition and false after commit.
9. 8. Implement useDeferredValue; build a search-filter demo where the input value is urgent and the filtered list uses the deferred value. Verify the input never stutters.
10. 9. Implement Suspense boundary + throw-a-promise catch in performUnitOfWork, walking up to the nearest boundary and retrying on resolve. Verify a component that throws a Promise shows the fallback then the content after the promise resolves.
11. 10. Implement lazy(); split a component into its own module loaded via dynamic import() wrapped in Suspense. Verify (over http via a tiny static server, since file:// blocks dynamic import) the fallback shows then the chunk loads.
12. 11. (Optional polish) Upgrade the scheduler task queue from a sorted array to a binary minheap; add cancelCallback usage when a higher-priority update preempts. Verify ordering is unchanged.
13. 12. Run npm run typecheck and npm run build; confirm window.MyReact exposes the new APIs and all three demos work.

### Acceptance criteria (verify before moving on)
- With a deliberately slow render (busy-loop), console.time logs show render work executes in multiple ~5ms slices with gaps, and the browser tab does NOT freeze (you can still scroll / the cursor blinks) — observable proof of time-slicing.
- Clicking a button that calls setState three times produces exactly ONE 'commit' log line and ONE DOM update, not three — automatic batching is visible in the console render counter.
- In the list demo, typing in the text input while a several-thousand-item list re-renders via startTransition keeps every keystroke instant (input value updates with no lag); without startTransition the same interaction visibly stutters. Both states are reproducible by toggling a flag.
- useTransition's isPending is observably true (e.g. the list dims or a 'Loading…' label appears) during the transition and flips false exactly when the low-priority render commits.
- useDeferredValue demo: the controlled input always reflects the latest keystroke immediately while the filtered results visibly lag by a frame or two under heavy load.
- A component that throws a Promise renders its Suspense fallback text immediately, and is replaced by the real content automatically once the Promise resolves (~1.5s later) with no manual re-render call.
- React.lazy demo (served over http): the Suspense fallback appears, the dynamically imported chunk loads, and the lazy component then renders — verifiable in the Network tab (separate request) and on screen.
- Starting a high-priority update (e.g. a click) while a Transition render is mid-flight causes the in-progress work-in-progress tree to be discarded and rebuilt (add a 'render restarted' log) — observable proof that rendering is interruptible and restartable.
- npm run typecheck passes with strict tsconfig and npm run build produces dist/my-react.js exposing startTransition, useTransition, useDeferredValue, lazy, and Suspense on window.MyReact.

### Pitfalls
- Trying to add concurrency to the CURRENT recursive render() in src/react-dom.ts is impossible — a recursive walk cannot be paused. You MUST have a flat fiber work loop (nextUnitOfWork + linked beginWork/completeWork) first. If the prior phase didn't deliver fibers, milestone 0 is mandatory and large.
- Using requestIdleCallback as the host: it is heavily clamped (often 50ms+ between calls), unsupported/unreliable, and has no notion of priority. Real React abandoned it for exactly this reason — use MessageChannel postMessage (a macrotask) for the yield, with performance.now() for timing. Do not use setTimeout(0) as the primary host (4ms clamp after nesting).
- Performing DOM mutations during the render phase. With time-slicing, a render can be interrupted and restarted; if you mutate the real DOM in beginWork, an aborted render leaves the page half-updated. ALL DOM writes must be deferred to commitRoot. This is the hardest discipline to maintain and the source of the most confusing bugs.
- Forgetting double buffering: if the work loop mutates currentRoot's fibers in place instead of building an alternate wipRoot, an interrupted+restarted render reads its own partial results and corrupts state. Each render must start clean from currentRoot.
- Automatic batching done by 'just defer to a microtask': beware that an awaited setState OUTSIDE the original event tick should (in React 18) still batch — but for this learning clone it's fine to batch only within a single scheduled tick. Be explicit in comments about the boundary you chose so it isn't mistaken for a bug.
- useDeferredValue/useTransition will tear (show inconsistent UI) if you read mutable module-level state during render instead of going through state/props. Keep everything in the hook state so the committed snapshot is consistent.
- Suspense: throwing a NEW Promise on every render (e.g. lazy() that re-calls the factory) creates an infinite suspend loop. You must CACHE the promise/status on the component (or in a module-level cache) so the second render after resolution returns the value instead of throwing again.
- Suspense retry: attaching thenable.then(retry) without dedup means N suspended children each schedule N retries. Track pending thenables in a Set on the boundary and only schedule one retry per resolution.
- React.lazy uses dynamic import(), which the browser blocks under file:// (the project's normal verification flow). This single demo requires a tiny static server (e.g. npx serve or python3 -m http.server). Call this out so the developer doesn't think lazy is broken.
- Priority comparison bugs: ordering tasks by raw enum value is wrong if you also factor expirationTime. Pick ONE ordering rule (expirationTime ascending, ties broken by insertion id) and apply it consistently in the queue.
- isPending stuck true: if the transition commit doesn't flip isPending back to false (e.g. you forgot to setState false after the low-priority render commits), the UI shows a permanent pending state. Tie the false-flip to the boundary's commit, not to a setTimeout.

### How this maps to real React
"This phase maps directly onto React 18's concurrent architecture. src/scheduler.ts mirrors the real, separate 'scheduler' package (Scheduler.unstable_scheduleCallback, unstable_shouldYield, getCurrentTime); React really does drive its yielding via a MessageChannel host callback with a ~5ms frame budget and abandoned requestIdleCallback for the reasons cited. The Priority enum corresponds to Scheduler's ImmediatePriority/UserBlockingPriority/NormalPriority/LowPriority/IdlePriority. workLoopConcurrent + performUnitOfWork + beginWork/completeWork + commitRoot are the actual names in react-reconciler; nextUnitOfWork and wipRoot/currentRoot double buffering (fiber.alternate) are the real mechanism. The simplified 'priority' is a pedagogical stand-in for React's true Lanes model — a 31-bit bitmask where each lane is a bit and lane subsets are computed with bitwise ops (getHighestPriorityLanes, markRootUpdated); calling out 'this is the lane model simplified to an enum' is accurate. scheduleUpdateOnFiber, automatic batching (React 18 batches across all contexts via the scheduler, replacing the old unstable_batchedUpdates that only batched inside React event handlers), startTransition/useTransition/useDeferredValue are real public APIs that enqueue updates on the TransitionLane(s). Suspense is genuinely implemented by throwing a thenable that the reconciler catches (throwException/the SuspenseComponent fiber), showing the fallback Offscreen subtree and attaching a ping listener (thenable.then) that re-renders on resolve — caching the promise to avoid re-suspending is exactly what React requires of suspense-enabled sources. React.lazy is literally a component whose render throws the import() promise until the module resolves, caching default export — the canonical code-splitting primitive. CONCEPTUAL-ONLY / explicitly out of scope for the clone: the full 31-lane bitmask and lane entanglement/transition-lane recycling; Offscreen/Activity hibernation and state preservation; useSyncExternalStore and the formal tearing-prevention contract; selective hydration and streaming SSR Suspense; the exact expiration/starvation heuristics. Mark these as 'real React does more here' notes rather than implementing them."

<details><summary>Depends on</summary>

- Fiber architecture & reconciliation (work-in-progress tree, alternate pointers, beginWork/completeWork, commitRoot, keyed children diffing)
- Function components & hooks (useState dispatch queue, useEffect, the hooks linked-list per fiber)
- An update-triggering setState path that re-renders (so there is something for the scheduler to schedule)

</details>

<details><summary>References</summary>

- React docs: startTransition / useTransition / useDeferredValue / Suspense / lazy (react.dev/reference/react)
- Andrew Clark, 'React 18 lanes' and the original scheduler design notes (github.com/facebook/react packages/scheduler and react-reconciler/src/ReactFiberLane.js)
- Lin Clark, 'A Cartoon Intro to Fiber' (React Conf) for the interruptible work-loop mental model
- Rodrigo Pombo, 'Build your own React' (pomb.us/build-your-own-react) — the fiber + concurrent workLoop scaffold this project's render() should evolve toward
- Jser / 'How does React Scheduler work' deep dives for the MessageChannel host callback and 5ms time-slice details
- React source: react-reconciler/src/ReactFiberWorkLoop.js (workLoopConcurrent, performUnitOfWork, commitRoot) and packages/scheduler/src/forks/Scheduler.js

</details>

---

## Phase 20 — Server-Side Rendering and Hydration: renderToString + hydrateRoot

**🟠 Advanced** · _3-5 focused sessions (renderToString ~1, demo plumbing over file:// ~1, hydrateRoot + mismatch ~1-2, optional streaming ~0.5)_

**Goal.** Add a DOM-free renderToString that emits HTML from the existing vdom, and a hydrateRoot that adopts that server HTML and wires up event listeners instead of recreating nodes — proving the core/renderer split by adding a SECOND renderer alongside the existing client render.

**Why this phase.** Until now there is exactly one renderer (src/react-dom.ts, which assumes document exists and only ever creates nodes). The single most important architectural claim of React — that the core (createElement / vdom) is renderer-agnostic — has never been tested in this project because there has only ever been one renderer. This phase forces the issue: renderToString must turn the SAME {type, props, children} vdom into an HTML string with NO DOM API available at all (no document.createElement, no appendChild). If the core is truly decoupled, renderToString can be written without touching src/react.ts. That is the validation. Hydration then closes the loop: it teaches that the client does not have to rebuild the DOM the server already produced — it can walk the existing DOM and only attach the dynamic parts (event listeners), which is the entire reason SSR is worth doing (fast first paint from HTML, interactivity attached after). It also surfaces the deepest SSR concept: the server and client must agree on the tree, or hydration mismatches occur, and effects/event handlers fundamentally cannot run on the server.

### Concepts to learn
- A renderer is a strategy over a shared vdom: the same tree can be turned into DOM nodes (client) OR a string (server)
- HTML escaping and why it is a security boundary (XSS) when serializing text/attribute values
- The DOM-property vs HTML-attribute distinction (className vs class, htmlFor vs for, onClick is a property not an attribute) and why string serialization must use attribute names
- Hydration = adopt existing DOM + attach behavior, vs render = create DOM from scratch
- Hydration mismatch: what it means for server HTML and client vdom to disagree, and why React warns/falls back
- Why effects and event handlers cannot run during server rendering (no DOM, single synchronous pass, output is a string)
- Streaming SSR at a conceptual level: emitting HTML in chunks as the tree is walked instead of buffering the whole string (renderToPipeableStream / renderToReadableStream)
- Void/self-closing elements in HTML (br, img, input, hr...) and why the serializer must special-case them

### What to build
- **src/react-dom-server.ts** — A NEW renderer file, parallel to src/react-dom.ts, exporting renderToString(element: MyChild): string. It must NOT import or call any DOM API (no document, no Node). It recurses the vdom mirroring render's branch structure: skip null/undefined/boolean -> ''; string/number child -> escaped text; type==='TEXT_ELEMENT' -> escape(String(props.nodeValue ?? '')); element -> `<${type}${serializedAttrs}>${childrenHtml}</${type}>`. Returns a plain string. Keeps the same core/renderer separation as react-dom.ts.
- **escapeHtml(value: string): string helper** — Inside react-dom-server.ts. Replaces & < > and (for attribute values) " and '. This is the SSR equivalent of the browser doing it for you when you set textContent; in string-land you must do it yourself. Demonstrates the XSS boundary.
- **serializeProps(props: Record<string,any> | null): string helper** — Turns props into an attribute string. Must (a) SKIP function values (onClick etc. — event handlers have no HTML representation; they only attach on the client during hydration), (b) SKIP null/undefined/false, (c) translate DOM-property names to attribute names: className->class, htmlFor->for, (d) handle boolean true attributes (disabled, checked) as bare/attribute="", (e) escape attribute values. This directly contrasts with render's naive `domNode[key]=value` loop and teaches WHY that loop cannot be reused for strings.
- **VOID_ELEMENTS set** — A Set of void tag names (area, base, br, col, embed, hr, img, input, link, meta, param, source, track, wbr). The serializer emits `<img ... />` with no closing tag for these. render (client) never needed this because the DOM enforces it automatically.
- **hydrateRoot(container, element) in src/react-dom.ts (or a new src/react-dom-client.ts)** — A SECOND entry point next to render. Instead of document.createElement, it walks the EXISTING childNodes of container in lockstep with the vdom: for an element node it reuses container.children[i], for a TEXT_ELEMENT/string it reuses the existing text node, and it ONLY does the work render skipped — attaching event listeners (props where typeof value==='function' && key starts with 'on') via addEventListener(key.slice(2).toLowerCase(), value). It does NOT call appendChild for matched nodes.
- **attachEventListeners(domNode, props) helper** — Shared idea used by hydrate: iterate props, detect on* function props, addEventListener. This is the inverse of the server's serializeProps which DROPPED those same props. The two halves (drop on server, attach on client) are the conceptual heart of hydration.
- **A hydration-mismatch detector (console.warn)** — During the lockstep walk, when the expected node type/tag does not match the actual DOM node found, console.warn a clear message (e.g. 'Hydration mismatch: expected <p> but found <span>'). Mirrors React's dev-time hydration warning. Keep it a warning; do not attempt full recovery (that is a later reconciliation phase).
- **src/index.ts barrel update** — Re-export renderToString and hydrateRoot so they appear on window.MyReact via the existing esbuild IIFE build. No build-config change needed — same `npm run build`.
- **react-user/ssr demo files** — A way to SEE SSR work over file://. Two concrete options described in milestones: (A) a tiny Node script (scripts/ssr.mjs) that imports the BUILT bundle (or a node build), calls renderToString on a shared app, and writes the HTML into react-user/ssr.html; (B) for a pure-browser demo, a page that calls MyReact.renderToString in the browser, document.write/innerHTML it into #root, THEN calls hydrateRoot on that same #root and shows a click handler firing. Both preserve the file:// flow.

### Milestones
1. Read src/react-dom.ts render() and list every place it touches the DOM (document.createTextNode, document.createElement, domNode[key]=value, appendChild). This is the spec for what renderToString must produce as a STRING instead.
2. Create src/react-dom-server.ts with renderToString(element). Start with ONLY the text + element + null/boolean branches, mirroring render's branch order. For elements emit `<${type}>${children}</${type}>` with NO attributes yet. Recurse children and concatenate strings. Export it.
3. Add escapeHtml and use it for TEXT_ELEMENT nodeValue and raw string children. Verify by feeding a string containing < and & and confirming the output contains < and &.
4. Add VOID_ELEMENTS handling so renderToString('img'...) emits a self-closing tag with no children/closing tag.
5. Add serializeProps: translate className->class and htmlFor->for, skip function props, skip null/undefined/false, handle boolean-true attributes, escape values. Wire it into the element branch: `<${type}${serializeProps(props)}>`.
6. Update src/index.ts to export renderToString. Run `npm run build` and `npm run typecheck`. Confirm renderToString is now on window.MyReact.
7. VERIFY renderToString in isolation: open a scratch page (or console on react-user/index.html) and run MyReact.renderToString(app) where app is the existing main.js vdom; confirm the returned string is the HTML you expect (e.g. `<div id="box"><h1>Hello from my-react!</h1><p>Rendered with my own React 🎉</p></div>`) and that the onClick handler from any element is ABSENT from the string.
8. Set up the SSR-into-HTML demo: create scripts/ssr.mjs (Node) that imports a shared app definition and renderToString, and writes the produced HTML string INTO react-user/ssr.html's #root (so the page already shows content with NO client JS run). Open ssr.html over file:// and confirm the content is visible even before any MyReact client script executes.
9. Now implement hydrateRoot(container, element) in react-dom.ts (or react-dom-client.ts). Walk container's existing childNodes alongside element.children in lockstep, REUSING existing nodes; for each element add attachEventListeners; for text nodes do nothing (already correct from server). Do NOT create or append nodes for matched positions.
10. Add the hydration-mismatch console.warn when the existing DOM node's tagName/nodeType does not match the expected vdom node.
11. Wire the demo: ssr.html loads dist/my-react.js then a hydrate script that calls MyReact.hydrateRoot(document.getElementById('root'), app) with the SAME app used to produce the server HTML. Add an onClick to one element (e.g. a button with a counter or an alert).
12. VERIFY hydration: open ssr.html over file://. (a) Content shows immediately (server HTML). (b) After hydrate runs, clicking the button fires the handler. (c) In DevTools, confirm the original server-rendered DOM node was NOT replaced (e.g. set a data-server attribute or a unique node reference before hydrate and confirm it persists; or observe no flash/reflow).
13. Demonstrate a mismatch on purpose: make the hydrate-time vdom differ from the server HTML (e.g. server emitted <p>, client app says <span>) and confirm the console.warn fires. Then fix it back.
14. Write a short note (in code comments) explaining why effects/handlers can't run in renderToString: it is one synchronous pass producing a string, with no DOM and no event loop attachment — handlers are intentionally dropped by serializeProps and only attached later by hydrateRoot.
15. OPTIONAL streaming concept: add renderToStringChunks(element, onChunk) that calls onChunk(str) as it walks instead of returning one buffer, and in the demo log each chunk. This makes the renderToPipeableStream idea concrete without real streams.

### Acceptance criteria (verify before moving on)
- MyReact.renderToString(app) returns a correct HTML string for the existing react-user/main.js app, e.g. `<div id="box"><h1>Hello from my-react!</h1><p>Rendered with my own React 🎉</p></div>`.
- The returned string contains NO onClick / on* attributes and NO function values — event handlers are absent from server output.
- Text containing < > & is escaped in the output (< > &), confirmable by passing a string with those characters.
- renderToString runs successfully in a context with NO DOM (a plain Node script via scripts/ssr.mjs), proving it never touches document.
- react-user/ssr.html shows the rendered content immediately on file:// open, BEFORE any client/hydration script runs (view-source or disable JS to confirm the markup is already there).
- After hydrateRoot runs on ssr.html, clicking the wired button/element fires its handler (alert or counter increments) — interactivity works.
- A unique marker placed on a server DOM node (e.g. a data-* attribute or stored node reference) survives hydration, proving hydrateRoot adopted the existing node rather than recreating it.
- Intentionally mismatching the client vdom against the server HTML produces a console.warn hydration-mismatch message; matching them again silences it.
- src/react.ts (the core) is UNCHANGED across this entire phase — the new renderer was added without modifying createElement or the vdom shape.
- `npm run build` and `npm run typecheck` both pass with renderToString and hydrateRoot exported on window.MyReact.

### Pitfalls
- Trying to reuse render's naive `domNode[key]=value` loop logic for the string serializer. On the DOM, setting .className works and .onclick attaches a handler; in a STRING you must emit class="..." (not className) and you must DROP functions entirely. Copying the loop will emit className="..." and try to stringify functions — wrong output.
- Forgetting to escape attribute values and text. Because the project's render relies on the browser to neutralize content (createElement/textContent), the developer has never had to escape anything. In string land, unescaped < or " is both broken HTML and an XSS hole.
- Emitting closing tags for void elements: `<img></img>` or `<br></br>` is invalid; the serializer must special-case VOID_ELEMENTS.
- Whitespace/text-node mismatches during hydration. If ssr.html has indentation/newlines between tags, the browser parses extra whitespace text nodes that the vdom does not contain, so the lockstep childNodes walk drifts. Either compare only against element/significant nodes, filter whitespace, or emit the server HTML without inter-tag whitespace.
- Re-appending nodes during hydration. The whole point is to NOT call appendChild for already-present nodes; accidentally falling through to render's create-and-append path defeats hydration and causes duplicated DOM.
- Assuming hydrateRoot can fix a mismatch. This project has no reconciliation/diffing yet (explicitly noted as a later phase), so hydrate should only warn on mismatch, not attempt to patch — promising recovery here is inventing a mechanism that does not exist yet.
- Putting an onClick that depends on closure/state into the server app and expecting it to 'work' from the server HTML alone — it cannot; nothing is interactive until hydrateRoot attaches listeners on the client. This is the lesson, not a bug.
- Boolean attributes: serializing checked={false} as checked="false" makes it truthy in HTML. Must omit false booleans entirely and emit bare/empty for true.
- Loading order in the demo: dist/my-react.js must load before the hydrate script (same pattern as existing index.html), or MyReact is undefined.
- TEXT_ELEMENT vs raw string children: render handles both an inline string child AND a normalized TEXT_ELEMENT. renderToString must mirror BOTH branches or text produced one way will be missing/double-handled.

### How this maps to real React
react (core, src/react.ts) vs react-dom/client (src/react-dom.ts, hydrateRoot) vs react-dom/server (src/react-dom-server.ts, renderToString) — the new module is the project's react-dom/server. renderToString ~ ReactDOMServer.renderToString; hydrateRoot ~ ReactDOM.hydrateRoot (React 18, replacing legacy hydrate); dropping handlers server-side and attaching them client-side mirrors React's real event model (real React uses one delegated root listener); the mismatch console.warn maps to React's 'Hydration failed' dev warning (real React discards and client-renders the bad subtree, this clone only warns since it has no reconciler); renderToStringChunks is a stand-in for renderToPipeableStream/renderToReadableStream; effects never running server-side and the className->class / htmlFor->for / void-element handling all match real React's server serializer.

<details><summary>Depends on</summary>

- createElement / vdom core (src/react.ts)
- Client render walking the vdom (src/react-dom.ts)
- Correct prop/event handling on the client (an onClick that actually attaches via addEventListener) — hydration is most meaningful once events work, so this should come after or alongside the props/events phase

</details>

<details><summary>References</summary>

- https://react.dev/reference/react-dom/server/renderToString
- https://react.dev/reference/react-dom/server/renderToPipeableStream
- https://react.dev/reference/react-dom/client/hydrateRoot
- https://react.dev/reference/react-dom/client/createRoot
- https://html.spec.whatwg.org/multipage/syntax.html#void-elements
- Pomb.us / 'Build your own React' (Didact) — the vdom walk this project is based on

</details>

---

## Phase 21 — Productionize: Test Strategy, Multi-Format Builds, npm Publish, and a DevTools Inspector

**🟠 Advanced** · _2-3 weeks of evenings (the build/exports/publish slice is ~2-3 days; tests are spread throughout; memo/useMemo/StrictMode and the DevTools inspector are the meatier multi-day items)_

**Goal.** Turn my-react from a single IIFE demo into a tested, multi-format (ESM + CJS + .d.ts) npm package with a react / react-dom subpath split, performance primitives (memo/useMemo/key correctness/StrictMode double-invoke), and a live component-tree inspector you can SEE in the browser.

> 📌 Also fold in **`act()` + a deterministic test scheduler** here (critic-proposed): flush microtasks/effects so async-renderer behavior is testable.

**Why this phase.** Every prior phase proved a mechanism works once in a hand-written demo. This phase makes those mechanisms TRUSTWORTHY and CONSUMABLE. Three capabilities unlock here: (1) Tests turn "it looked right when I opened index.html" into a regression net, so future phases (your JSX compiler stretch goal especially) can't silently break createElement/render/reconciliation/hooks. (2) Real build outputs let the library be imported the way real React is — `import { createElement } from "my-react"` and `import { render } from "my-react/dom"` — instead of only `window.MyReact`. The IIFE was great for file:// demos but can't be `npm install`ed cleanly, has no types for consumers, and forces the whole thing into one global. (3) The DevTools inspector + StrictMode double-invoke turn your internal data structures (the vdom tree, the hooks list, the fiber/alternate links from the reconciliation phase) into something you can OBSERVE and DEBUG, which is the single biggest accelerator for the rest of the project. Together these are the difference between a toy and something you'd actually trust enough to build on.

### Concepts to learn
- jsdom vs a real browser: why DOM tests need a DOM environment and what jsdom does/doesn't emulate (no layout, no real event dispatch quirks)
- Test renderers: rendering a vdom/fiber tree to a plain JSON object instead of real DOM (real React's react-test-renderer / toJSON())
- Dual-package ESM + CJS: why a library ships both, the package.json "exports" map, conditional exports (import/require/types), and the dual-package hazard
- Subpath exports: how "my-react" and "my-react/dom" map to different entry files (mirrors react vs react-dom packages)
- Generating .d.ts declarations with tsc while bundling JS with esbuild (esbuild does not emit types)
- Semantic versioning (major.minor.patch) and what counts as a breaking change for a library API
- Referential equality as the basis of bailouts: React.memo (props identity), useMemo/useCallback (dependency identity), and why inline objects/functions defeat them
- StrictMode double-invocation: intentionally calling render/components twice in dev to surface impure renders and missing cleanup
- Reconciliation bailout: how key correctness and memoization let the renderer SKIP subtrees instead of recreating DOM

### What to build
- **vitest + jsdom test harness** — Add vitest and jsdom as devDependencies. Create vitest.config.ts with `test.environment = 'jsdom'`. Tests import from src/*.ts directly (not dist) so you test source, not the bundle. Add `"test": "vitest"` and `"test:run": "vitest run"` to package.json scripts, replacing the placeholder echo.
- **src/__tests__/createElement.test.ts** — Pin the exact vdom SHAPE this project chose: assert createElement('div',{id:'x'},'hi') returns {type, props, children:[...]} with children as a SIBLING of props (NOT props.children like real React), and that the raw string child was normalized to {type:'TEXT_ELEMENT', props:{nodeValue:'hi'}, children:[]} by createTextElement. Cover null props, number children, nested elements, and boolean children (kept in the array, filtered later by render).
- **src/__tests__/render.test.ts** — Mount into a jsdom container (document.createElement('div')) and assert container.innerHTML / textContent. Cover: TEXT_ELEMENT -> text node; element with children; null/undefined/boolean children produce no DOM. CRITICAL regression test that documents the CURRENT prop bug: assert that onClick is currently set as a DOM property by the naive `domNode[key]=value` loop and does NOT fire on click — this test is the executable spec that the props/events fix (expected from an earlier phase) must flip from 'broken' to 'working'.
- **src/__tests__/reconcile.test.ts** — Tests for the diffing layer (built in the reconciliation phase). Render once, capture a reference to a specific DOM node (e.g. container.firstChild), re-render with changed text/props, and assert the SAME node instance was reused (===) rather than replaced — proving update, not recreate. Cover keyed list reordering: render [a,b,c] with keys, reorder to [c,a,b], assert the three DOM nodes are the same instances in the new order (move, not destroy+create).
- **src/__tests__/hooks.test.ts** — Tests for useState/useEffect (from the hooks phase). Assert a counter component increments across a re-render, that the hooks list is indexed by call order (calling hooks conditionally breaks indexing — write a test that asserts this throws or misbehaves so the rule is documented), and that useEffect cleanup runs before the next effect / on unmount. Use a synchronous flush helper or microtask flush appropriate to how your scheduler works.
- **src/test-renderer.ts (new module, a THIRD renderer alongside react-dom)** — createRoot-style renderer that walks the same vdom and produces a plain JSON tree instead of DOM: {type, props, children:[...]} with text collapsed to strings. Export a `toJSON()` so tests can `expect(tree).toMatchInlineSnapshot()`. This proves the core/renderer split is real (core in react.ts is renderer-agnostic) and mirrors react-test-renderer. Keep it tiny: no events, no layout.
- **React.memo in src/react.ts** — A `memo(Component, areEqual?)` higher-order wrapper returning a marked element type the reconciler recognizes. Default areEqual does a shallow props compare; if equal, the reconciler bails out and reuses the previous output subtree. Add a brand field (e.g. a Symbol or a `$$typeof`-style tag) so react-dom/the reconciler can detect memo components.
- **useMemo + useCallback in src/react.ts (hooks module)** — Dependency-array hooks that store [value, deps] in the hook slot and recompute only when a dep changed by Object.is comparison. useCallback(fn,deps) = useMemo(()=>fn,deps). These need the same hooks-by-index infrastructure as useState; reuse the current-fiber + hookIndex cursor.
- **StrictMode in src/react.ts + double-invoke in the renderer** — A `StrictMode` wrapper component plus a dev flag. When enabled, the reconciler invokes function-component render bodies and useState/useMemo initializers TWICE and runs effect setup->cleanup->setup once extra, to surface impure renders. Gate it behind a `__DEV__` constant that esbuild can define so production builds drop it.
- **src/devtools.ts — component-tree inspector** — A renderer-side hook registry: react-dom calls `__DEVTOOLS_HOOK__.onCommit(rootFiberOrVdom)` after each commit. devtools.ts walks the committed tree and renders a collapsible <ul> overlay into a fixed-position panel showing component/host names, current props, and hook state per component. Pure plain-DOM (document.createElement), no dependency on the library it inspects. Toggle with a keypress.
- **dual build scripts + package.json exports map** — Three esbuild commands: ESM (--format=esm), CJS (--format=cjs), keep IIFE for the file:// demo. Run `tsc --emitDeclarationOnly --outDir dist/types` for .d.ts. Split entry points: src/index.ts (core: createElement/memo/hooks/StrictMode) and a separate src/dom.ts barrel (render + createRoot) so "my-react" and "my-react/dom" are distinct subpaths. Write an "exports" map with import/require/types conditions for both subpaths, plus "types", remove the legacy top-level "main" reliance, and set "files":["dist"].
- **npm publish dry-run workflow** — `npm pack` to inspect the tarball contents, `npm publish --dry-run`, set version via `npm version patch|minor|major`. Document a CHANGELOG entry convention. (Actual publish optional — the verifiable goal is a correct, installable tarball.)

### Milestones
1. Install tooling: `npm i -D vitest jsdom`. Add vitest.config.ts with environment:'jsdom'. Replace the echo `test` script with `vitest` / `test:run`: vitest run. Run `npm run test:run` and watch it find zero tests but exit cleanly.
2. Write src/__tests__/createElement.test.ts pinning the exact vdom shape (children sibling-of-props, TEXT_ELEMENT normalization). Run vitest; these pass against the CURRENT react.ts unchanged — your first green tests.
3. Write src/__tests__/render.test.ts mounting into a jsdom div and asserting textContent/innerHTML, including the documented onClick-is-broken regression test. Confirm the broken-event test currently asserts the broken behavior (it passes today, and will need flipping once events are fixed).
4. Build src/test-renderer.ts (vdom -> JSON, toJSON()). Add a snapshot test using it. This forces you to confirm react.ts has no DOM dependency — if it does, refactor until core is renderer-agnostic.
5. Write reconcile.test.ts and hooks.test.ts against the reconciliation/hooks code from earlier phases (node-reuse via ===, keyed reorder reuse, hook-by-index ordering, effect cleanup ordering). Fix any bugs these surface.
6. Add a `__DEV__` constant and wire esbuild `--define:__DEV__=...` per build. Implement StrictMode wrapper + double-invoke of render bodies and hook initializers in the renderer behind __DEV__. Add a test asserting an impure render (e.g. mutating a module-level array in render) produces visibly doubled output under StrictMode.
7. Implement React.memo in react.ts with a brand tag + shallow-props areEqual, and teach the reconciler to bail out (reuse prior subtree) when areEqual returns true. Add a test: a memoized child whose props are referentially stable does NOT re-run its render function when the parent re-renders; an inline-object prop DOES make it re-run (proving the referential-equality trap).
8. Implement useMemo + useCallback reusing the hooks cursor. Add tests: recompute only when a dep changes by Object.is; same callback identity across renders with stable deps.
9. Build src/devtools.ts inspector: expose a `__DEVTOOLS_HOOK__` global that react-dom's commit step calls; render a fixed-position collapsible tree overlay (plain DOM) showing types/props/hook state, toggled by a keypress. Wire react-dom to call it after commit, gated behind __DEV__.
10. Add an entry split: move render/createRoot exports into src/dom.ts; keep core exports (createElement/memo/hooks/StrictMode) in src/index.ts. Add esbuild ESM + CJS commands for BOTH entries, plus `tsc --emitDeclarationOnly --outDir dist/types`. Wire a single `npm run build` that produces all outputs.
11. Write the package.json `exports` map: '.' and './dom' subpaths each with types/import/require conditions; add "files":["dist"], "types", "sideEffects". Keep the IIFE output for react-user/index.html so the file:// demo still works.
12. Verify consumption three ways: (a) the existing react-user file:// demo still loads the IIFE and renders; (b) a tiny Node ESM script `import { createElement } from 'my-react'` + `import { render } from 'my-react/dom'` runs under jsdom; (c) a CJS `require('my-react')` script runs. Run `npm pack`, inspect the tarball, then `npm publish --dry-run`.
13. Bump the version with `npm version minor`, write a CHANGELOG entry, and (optionally) publish. Open react-user/index.html and toggle the DevTools overlay to SEE the component tree + hook state live.

### Acceptance criteria (verify before moving on)
- `npm run test:run` runs vitest under jsdom and reports all suites green; createElement.test.ts passes against the unmodified react.ts (proving the tests match THIS project's vdom shape, not real React's props.children).
- render.test.ts mounts into a jsdom container and assertions on container.textContent/innerHTML pass; the onClick regression test explicitly documents current behavior (handler set as a property, click does not fire) so a later fix flips it.
- test-renderer.ts produces a JSON snapshot of a nested element tree (toMatchInlineSnapshot) WITHOUT importing react-dom, demonstrating core is renderer-agnostic.
- Under StrictMode, a deliberately impure component (pushes to a shared array during render) visibly produces doubled output / state in a test; the same component outside StrictMode does not.
- A memoized component's render function runs once when its parent re-renders with referentially-equal props, and runs again when passed a fresh inline object — observable via a call-count spy in a test.
- `npm run build` produces dist/ containing: an ESM bundle, a CJS bundle, the IIFE bundle, and .d.ts files for both '.' and './dom'.
- `npm pack` lists only dist/ (and package.json/README); `npm publish --dry-run` succeeds. A local Node ESM script `import { createElement } from 'my-react'` and `import { render } from 'my-react/dom'` resolves to the right files and runs; a CJS `require` does too.
- Opening react-user/index.html via file:// still renders the demo from the IIFE build, AND a keypress toggles a DevTools overlay that shows the live component tree with each component's current props and hook state.

### Pitfalls
- Tests must import from src/*.ts (source), not dist/*.js (the bundle). Importing the IIFE in a test gives you `window.MyReact` semantics and defeats the point; vitest can import .ts directly.
- Because tsconfig uses module=nodenext + allowImportingTsExtensions + verbatimModuleSyntax, your imports already use `.js` extensions pointing at .ts files (see react.ts importing './types.js'). vitest/esbuild must resolve these; if a test breaks on extension resolution, that's the cause, not a logic bug.
- Don't write createElement tests expecting real-React shape. THIS project keeps children as a sibling of props and `type` can be a Function; props is `Record<string,any> | null`. Asserting props.children would be wrong for this codebase.
- jsdom does not do layout or real event timing. Tests that depend on offsetWidth, getBoundingClientRect, or microtask/macrotask ordering of your scheduler may be flaky — flush effects explicitly with a helper that matches your scheduler instead of relying on real timers.
- esbuild strips types and does NOT type-check or emit .d.ts — you MUST run tsc separately (--emitDeclarationOnly). Forgetting this ships a package with no types; consumers get `any`.
- The dual-package hazard: if ESM and CJS builds each carry their own module-level state (e.g. the hooks cursor / current-fiber globals), a consumer that loads both gets TWO copies and hooks break. Keep singleton state minimal and document it; this is exactly why real React warns about multiple copies.
- The `exports` map is strict: once you add it, the legacy top-level `main` no longer makes deep imports work, and a missing condition (e.g. no `types`) silently breaks editor intellisense. Order matters — `types` should come first within each condition block.
- memo/useMemo correctness hinges on referential equality. The classic trap is the reconciler passing freshly-created children/props objects every render (createElement makes new objects each call), so a naive `prevProps === nextProps` always fails — your areEqual must shallow-compare, and useMemo/useCallback must use Object.is on the deps array, length-checked.
- StrictMode double-invoke must only double PURE work (render bodies, state/memo initializers) — double-invoking commit/DOM mutations or effect setup-without-cleanup will duplicate real DOM. Scope it carefully and gate behind __DEV__ so production never pays for it.
- The DevTools inspector must not itself use the library it inspects (no infinite recursion / no contaminating the tree it reads). Build it with raw document.createElement, and have it read from a commit hook rather than re-rendering.
- Keep the IIFE build alive. react-user/index.html loads dist/my-react.js via <script> over file:// — if you delete the IIFE output when adding ESM/CJS, the no-server demo flow breaks. The IIFE should bundle the core+dom together for that one global.
- Semver: changing createElement's children-as-sibling shape, or moving render to a `my-react/dom` subpath, is a BREAKING change — that's a major bump, not minor. The subpath split specifically will break any existing `import { render } from 'my-react'`.

### How this maps to real React
"This phase mirrors how React itself is packaged and tested. The core/renderer split (react.ts vs react-dom.ts) is exactly React's `react` (the element factory + hooks dispatcher + memo/StrictMode markers) vs `react-dom` (the host-config renderer) vs `react-test-renderer` (JSON renderer) — all consuming the same reconciler. Your test-renderer.ts is react-test-renderer's `toJSON()`. React.memo here corresponds to the real `React.memo`, whose element carries a `$$typeof: REACT_MEMO_TYPE` tag the reconciler checks to apply a shallow-equal bailout (`shallowEqual` over props); your brand field is the toy `$$typeof`. useMemo/useCallback map directly to the real hooks, which store memoized value + deps in the fiber's memoizedState linked list and compare deps with `Object.is` (`areHookInputsEqual`) — your hooks-by-index cursor is the toy version of React's fiber.memoizedState hook list. StrictMode maps to React's `<StrictMode>`, which in dev double-invokes function component bodies and useState/useMemo/useReducer initializers (and double-fires effect mount/unmount) to surface impurity — gated by React's `__DEV__` flag, which is exactly your esbuild `--define:__DEV__` pattern. The package.json `exports` map with import/require/types conditions and subpath exports is precisely how modern `react`/`react-dom` ship dual ESM+CJS with typed deep imports, and the dual-package-state hazard is the real reason React warns 'You might have more than one copy of React'. The DevTools inspector reading from a post-commit hook (`__DEVTOOLS_HOOK__`) is a faithful miniature of React DevTools' `__REACT_DEVTOOLS_GLOBAL_HOOK__`, which the renderer notifies on commit so the extension can walk the fiber tree and display props/hooks state."
<parameter name="whatToBuild">[]

<details><summary>Depends on</summary>

- Reconciliation / diffing phase (render must update and remove nodes, not only create them — reconcile.test.ts and React.memo bailout depend on this)
- Hooks phase (useState/useEffect with a hooks-by-index cursor and an effect scheduler — hooks.test.ts, useMemo/useCallback, and StrictMode effect double-fire all build on it)
- Function-component support in the renderer (memo and StrictMode wrap function components)
- Props/events fix phase (the render.test.ts onClick regression test is written to flip from broken->working once setAttribute/event-listener handling replaces the naive domNode[key]=value loop)

</details>

<details><summary>References</summary>

- https://nodejs.org/api/packages.html#exports — Node.js package exports / conditional & subpath exports
- https://esbuild.github.io/api/#format — esbuild output formats (iife/cjs/esm) and --define for __DEV__
- https://vitest.dev/guide/environment.html — vitest jsdom test environment
- https://react.dev/reference/react/StrictMode — what StrictMode double-invokes and why
- https://react.dev/reference/react/memo — React.memo and shallow props comparison/bailout
- https://react.dev/reference/react/useMemo — useMemo dependency comparison (Object.is)
- https://semver.org/ — semantic versioning rules for libraries
- https://github.com/facebook/react/tree/main/packages/react-test-renderer — the JSON test renderer your test-renderer.ts mirrors
- https://pomb.us/build-your-own-react/ — Didact: the build-your-own-react walkthrough whose vdom/reconciler model this project resembles

</details>

---

## Appendix: cross-cutting notes from the design review

**Shared machinery to build once, not per-phase:**
- The **commit phase** lands in Phase 4–5 (Fiber/Reconciliation). Later phases build on it; they must not re-introduce their own.
- The **throw/catch unwinding engine** lands in Phase 7. Error Boundaries (Phase 17) and Suspense (Phase 19) both reuse it.
- **Keyed reconciliation** is finished in Phase 5. Productionize (Phase 21) only adds *tests* for keys, not a re-implementation.

**De-duplications applied (vs the raw draft):**
- **Context** has a single home (Phase 10); `useContext` is not duplicated in the hook-roundup.
- **Refs** — basic `useRef` (mutable box) is in Phase 11; all DOM-ref attachment, `forwardRef`, and `useImperativeHandle` are in Phase 16.
- **Events** — minimal `addEventListener` is in Phase 1; root delegation + synthetic events is the upgrade in Phase 12.

**Constraint caveat:** the `file://` (no-server) verification flow works for everything *except* `React.lazy` / dynamic `import()` in Phase 19, which some browsers block over `file://`. Run a local static server (e.g. `python3 -m http.server`) for that one phase.

---

_Generated from a multi-agent design workflow (21 specialist designs + completeness critique), then ordered and de-duplicated per the critic's recommendations._

