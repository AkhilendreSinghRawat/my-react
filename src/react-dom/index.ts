import type { MyChild } from "../types.js";
import { applyProps } from "./apply-props.js";

export const render = (element: MyChild, container: HTMLElement | null) => {
  if (container == null || element == null || typeof element === "boolean") {
    return;
  }

  if (typeof element === "string" || typeof element === "number") {
    container.appendChild(document.createTextNode(String(element)));
    return;
  }

  if (element.type === "TEXT_ELEMENT") {
    const textNode = document.createTextNode(
      String(element.props?.nodeValue ?? ""),
    );
    container.appendChild(textNode);
    return;
  }

  const domNode = document.createElement(element.type as string);

  applyProps(domNode, element.props ?? {});

  element.children.forEach((child) => render(child, domNode));

  container.appendChild(domNode);
};
