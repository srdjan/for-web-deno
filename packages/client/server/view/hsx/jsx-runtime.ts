// JSX runtime entry resolved by TypeScript under `jsx: "react-jsx"`.
// Re-exports the factory and the JSX namespace so the transform and the
// type-checker share one source of truth.

export { Fragment, jsx, jsxs } from "./core.ts";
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
