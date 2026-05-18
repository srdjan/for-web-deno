// Port of the Vite codegen plugin to esbuild.
// Scans .tsx files for `// @codegen directives` comments and expands them into
// Solid directive forwarding (use:scrollable={props["use:scrollable"]} ...).
import type { Plugin } from "esbuild";
import { resolve } from "@std/path";

const codegenRegex = /\/\/ @codegen (.*)/g;

export function codegenPlugin(): Plugin {
  return {
    name: "codegen",
    setup(build) {
      const __dirname = new URL("..", import.meta.url).pathname;
      const directivesDir = resolve(__dirname, "components/ui/directives");

      let directives: string[] = [];
      let directiveRegex: RegExp;

      build.onStart(async () => {
        directives = [];
        for await (const entry of Deno.readDir(directivesDir)) {
          if (entry.isFile && entry.name !== "index.ts") {
            directives.push(entry.name.replace(/\.tsx?$/, ""));
          }
        }
        directiveRegex = new RegExp("use:(" + directives.join("|") + ")");
      });

      build.onLoad({ filter: /\.tsx$/ }, async (args) => {
        let src = await Deno.readTextFile(args.path);

        src = src.replace(codegenRegex, (substring, group1) => {
          const [type, ...rawArgs] = (group1 as string).split(" ");
          if (type !== "directives") return substring;

          const opts: Record<string, string> = {};
          for (const arg of rawArgs) {
            const [key, value] = arg.split("=");
            opts[key] = value;
          }
          const source = opts.props ?? "props";
          const permitted = opts.include?.split(",") ?? directives;
          return directives
            .filter((d) => permitted.includes(d))
            .map((d) => `use:${d}={${source}["use:${d}"]}`)
            .join("\n");
        });

        if (
          directiveRegex.test(src) &&
          !args.path.endsWith("components/ui/index.tsx")
        ) {
          src =
            `import { ${
              directives.join(", ")
            } } from "@revolt/ui/directives";\n` +
            src;
        }

        return { contents: src, loader: "tsx" };
      });
    },
  };
}
