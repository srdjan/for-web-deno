// Handles `import Foo from "./icon.svg?component-solid"` by emitting a Solid
// functional component that renders the SVG inline.
// Mirrors vite-plugin-solid-svg's `?component-solid` query behavior.
import type { Plugin } from "esbuild";

const SUFFIX = "?component-solid";

export function solidSvgPlugin(): Plugin {
  return {
    name: "solid-svg",
    setup(build) {
      build.onResolve({ filter: /\.svg\?component-solid$/ }, (args) => {
        const cleanPath = args.path.slice(0, -SUFFIX.length);
        return {
          path: cleanPath,
          namespace: "solid-svg",
          pluginData: { resolveDir: args.resolveDir },
        };
      });

      build.onLoad(
        { filter: /.*/, namespace: "solid-svg" },
        async (args) => {
          // Resolve the SVG path relative to the importer.
          const fullPath = await build.resolve(args.path, {
            resolveDir: args.pluginData.resolveDir,
            kind: "import-statement",
          });
          if (fullPath.errors.length) {
            return { errors: fullPath.errors };
          }

          const svg = await Deno.readTextFile(fullPath.path);
          const inner = svg
            .replace(/<\?xml[^>]*\?>/g, "")
            .replace(/<!DOCTYPE[^>]*>/g, "")
            .trim();

          // Convert kebab-case attribute names to camelCase for JSX, drop xmlns
          // (Solid sets it automatically on <svg>).
          const jsxBody = inner
            .replace(/xmlns(:xlink)?="[^"]*"/g, "")
            .replace(/([a-z]+)-([a-z])/g, (_, a, b) => a + b.toUpperCase());

          const contents = `
import type { JSX } from "solid-js";
export default function SvgComponent(props: JSX.SvgSVGAttributes<SVGSVGElement>) {
  return (${injectPropsIntoSvg(jsxBody)});
}
`;
          return {
            contents,
            loader: "tsx",
            resolveDir: args.pluginData.resolveDir,
          };
        },
      );
    },
  };
}

function injectPropsIntoSvg(svg: string): string {
  // Splice `{...props}` into the root <svg ...> tag so callers can pass size,
  // fill, class, etc. through.
  return svg.replace(/^<svg([^>]*)>/, (_, attrs) => `<svg${attrs} {...props}>`);
}
