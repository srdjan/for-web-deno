export { Fragment, jsxDEV } from "./core.ts";
export type { Component, Props, VChild, VNode } from "./core.ts";

import type { VChild, VNode } from "./core.ts";

// deno-lint-ignore no-namespace
export namespace JSX {
  export type IntrinsicElements = Record<
    string,
    Record<string, unknown> & { children?: VChild }
  >;
  export type Element = VNode;
  export interface ElementChildrenAttribute {
    children: object;
  }
}
