export interface MyElement {
  type: string | Function;
  props: Record<string, any> | null;
  children: MyChild[];
}

export type MyChild = MyElement | string | number | boolean | null | undefined;
