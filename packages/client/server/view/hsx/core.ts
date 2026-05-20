// Tiny tree-based JSX-to-string SSR runtime.
//
// Components are functions returning VNode. Variable interpolations in JSX
// are escaped automatically by render(); only `raw()` strings bypass escaping.
//
// HTMX-friendly attribute handling:
//   - camelCase props become dash-case attributes (className -> class).
//   - Props already containing "-" pass through as-is (hx-post, sse-swap).
//   - boolean true emits a bare attribute; false / null / undefined are omitted.

export type VNode =
  | {
    readonly kind: "element";
    readonly tag: string;
    readonly props: Props;
    readonly children: readonly VChild[];
  }
  | { readonly kind: "fragment"; readonly children: readonly VChild[] }
  | { readonly kind: "raw"; readonly html: string };

export type VChild =
  | VNode
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly VChild[];

// deno-lint-ignore no-explicit-any
export type Props = Record<string, any>;

export type Component<P extends Props = Props> = (
  props: P & { children?: VChild },
) => VNode;

const VOID_ELEMENTS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);

const ENTITY_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escape(value: unknown): string {
  if (
    value === null || value === undefined || value === false || value === true
  ) return "";
  return String(value).replace(/[&<>"']/g, (c) => ENTITY_MAP[c]);
}

export function raw(html: string): VNode {
  return { kind: "raw", html };
}

function renderAttrName(name: string): string {
  if (name === "className") return "class";
  if (name === "htmlFor") return "for";
  if (name.includes("-") || name === name.toLowerCase() || name.includes(":")) {
    return name;
  }
  return name.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function renderAttrs(props: Props): string {
  let out = "";
  for (const key of Object.keys(props)) {
    if (key === "children") continue;
    const value = props[key];
    if (value === false || value === null || value === undefined) continue;
    const name = renderAttrName(key);
    if (value === true) {
      out += ` ${name}`;
      continue;
    }
    out += ` ${name}="${escape(value)}"`;
  }
  return out;
}

export function render(node: VChild): string {
  if (node === null || node === undefined || node === false || node === true) {
    return "";
  }
  if (typeof node === "string") return escape(node);
  if (typeof node === "number") return escape(node);
  if (Array.isArray(node)) {
    let out = "";
    for (const child of node) out += render(child);
    return out;
  }
  const vnode = node as VNode;
  switch (vnode.kind) {
    case "raw":
      return vnode.html;
    case "fragment": {
      let out = "";
      for (const child of vnode.children) out += render(child);
      return out;
    }
    case "element": {
      const attrs = renderAttrs(vnode.props);
      if (VOID_ELEMENTS.has(vnode.tag)) {
        return `<${vnode.tag}${attrs} />`;
      }
      let body = "";
      for (const child of vnode.children) body += render(child);
      return `<${vnode.tag}${attrs}>${body}</${vnode.tag}>`;
    }
  }
}

function normalizeChildren(value: unknown): readonly VChild[] {
  if (value === undefined) return [];
  if (Array.isArray(value)) return value as readonly VChild[];
  return [value as VChild];
}

export function jsx(
  type: string | Component | typeof Fragment,
  props: Props & { children?: VChild },
  _key?: unknown,
): VNode {
  if (type === Fragment) {
    return { kind: "fragment", children: normalizeChildren(props.children) };
  }
  if (typeof type === "function") {
    return type(props);
  }
  const { children, ...rest } = props;
  return {
    kind: "element",
    tag: type,
    props: rest,
    children: normalizeChildren(children),
  };
}

export const jsxs = jsx;
export const jsxDEV = jsx;

export const Fragment = Symbol.for("hsx.fragment") as unknown as Component;
