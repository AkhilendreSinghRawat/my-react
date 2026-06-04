// The library is loaded by the <script> tag in index.html and exposed
// as the global `MyReact` (the --global-name from the build).
const { createElement, render } = MyReact;

const app = createElement(
  "div",
  { id: "box" },
  createElement("h1", null, "Hello from my-react!"),
  createElement("p", null, "Rendered with my own React 🎉"),
);

render(app, document.getElementById("root"));
