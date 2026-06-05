const ignoreList = ["key", "ref", "children"];

export const applyProps = (
  domNode: HTMLElement,
  props: Record<string, any>,
) => {
  for (const key in props) {
    // skip keys that are for React's internal use and children
    if (ignoreList.includes(key)) continue;

    // handle event listeners (e.g., onClick, onMouseOver)
    if (key.startsWith("on") && typeof props[key] === "function") {
      const eventName = key.slice(2).toLowerCase();
      domNode.addEventListener(eventName, props[key]);
      continue;
    }

    // handle styles
    if (key === "style" && typeof props[key] === "object") {
      Object.assign(domNode.style, props[key]);
      continue;
    }

    (domNode as any)[key] = props[key];
  }
};
