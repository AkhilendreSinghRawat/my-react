// The library is loaded by the <script> tag in index.html and exposed
// as the global `MyReact` (the --global-name from the build).
const { createElement, render } = MyReact;

const app = createElement(
  "div",
  {
    id: "box",
    style: {
      border: "1px solid black",
      padding: "10px",
      backgroundColor: "lightgray",
    },
  },
  createElement("h1", null, "Hello from my-react!"),
  createElement("p", null, "Rendered with my own React 🎉"),
);

render(app, document.getElementById("root"));
