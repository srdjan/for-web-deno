// Public entry for hsx server-side rendering.
//
// Use `render(<App />)` to get an HTML string. Use `raw(html)` to embed a
// pre-rendered string verbatim (e.g. markdown output). Components are typed
// via `Component<Props>` from "./core.ts".

export { escape, Fragment, jsx, jsxs, raw, render } from "./core.ts";
export type { Component, Props, VChild, VNode } from "./core.ts";

import type { VChild } from "./core.ts";

// Minimal JSX namespace so TS accepts intrinsic elements with arbitrary
// attributes (we serialize anything that has a value). Attribute typing per
// element is intentionally loose; semantic guarantees live in components.
// deno-lint-ignore no-namespace
export namespace JSX {
  export type IntrinsicElements = Record<
    string,
    Record<string, unknown> & { children?: VChild }
  >;
  export type Element = import("./core.ts").VNode;
  export interface ElementChildrenAttribute {
    children: object;
  }
}
