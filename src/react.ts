import type { MyChild, MyElement } from "./types.js";

const createTextElement = (
  text: string | number | boolean | undefined,
): MyChild => {
  return {
    type: "TEXT_ELEMENT",
    props: {
      nodeValue: text,
    },
    children: [],
  };
};

export const createElement = (
  type: MyElement["type"],
  props: MyElement["props"],
  ...children: MyChild[]
): MyElement => {
  return {
    type,
    props,
    children: children.map((child) =>
      typeof child === "object" ? child : createTextElement(child),
    ),
  };
};
