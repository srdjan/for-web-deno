// One-shot codemod: rip Lingui out of packages/client, leaving English-only literals.
// Replaces <Trans>...</Trans> with JSX fragments, t`...` with strings/template
// literals, drops <Plural> to a ternary, removes useLingui()/imports.
import { walk } from "@std/fs/walk";

const ROOT = new URL("../packages/client/", import.meta.url).pathname;

let filesChanged = 0;
let filesScanned = 0;

for await (
  const entry of walk(ROOT, {
    exts: [".ts", ".tsx"],
    skip: [
      /\/node_modules\//,
      /\/dist\//,
      /\/styled-system\//,
      /\/components\/i18n\/catalogs\//,
      /\/components\/i18n\/locales\//,
    ],
  })
) {
  if (!entry.isFile) continue;
  filesScanned++;

  let src = await Deno.readTextFile(entry.path);
  const original = src;

  // 1. Remove any import statement from @lingui*. Single-line only (verified
  //    all matches in this codebase fit on one line). Using [^}\n] inside the
  //    braces prevents accidentally swallowing adjacent imports.
  src = src.replace(
    /^import\s+(?:type\s+)?(?:\*\s+as\s+\w+|\{[^}\n]*\}|\w+)(?:\s*,\s*(?:\{[^}\n]*\}|\w+))?\s+from\s+["']@lingui[^"']*["'];?\s*\r?\n/gm,
    "",
  );

  // 2. <Plural value={X} one="..." other="..." /> -> {X === 1 ? "..." : "..."}
  //    Substitutes # in the strings with {X}.
  src = src.replace(
    /<Plural\s+value=\{([^}]+)\}\s+one=("(?:[^"\\]|\\.)*")\s+other=("(?:[^"\\]|\\.)*")\s*\/>/g,
    (_, valueExpr: string, one: string, other: string) => {
      const subst = (s: string) =>
        s.replace(/#/g, "${" + valueExpr.trim() + "}");
      const oneTpl = "`" + subst(one.slice(1, -1)) + "`";
      const otherTpl = "`" + subst(other.slice(1, -1)) + "`";
      return `{${valueExpr.trim()} === 1 ? ${oneTpl} : ${otherTpl}}`;
    },
  );

  // 3. <Trans>...</Trans> -> <>...</>. Preserves content verbatim, works in any
  //    JSX context (children, return value, attribute). Trans had no
  //    attributes in this codebase (verified via grep).
  src = src.replace(/<Trans>/g, "<>");
  src = src.replace(/<\/Trans>/g, "</>");

  // 4. t`...` -> string/template literal.
  //    Iterate so we can decide per-match whether to keep template-literal form.
  src = src.replace(/\bt`([^`]*)`/g, (_, body: string) => {
    if (body.includes("${")) {
      // Has interpolation -> keep as template literal, just drop the t tag.
      return "`" + body + "`";
    }
    // No interpolation -> plain string. JSON.stringify handles escaping.
    return JSON.stringify(body);
  });

  // 5. Drop `const { t } = useLingui();` lines.
  src = src.replace(
    /^\s*const\s*\{\s*t\s*\}\s*=\s*useLingui\(\);?\s*\r?\n/gm,
    "",
  );

  // 6. Tidy: collapse runs of blank lines created by import removal.
  src = src.replace(/\n{3,}/g, "\n\n");

  if (src !== original) {
    await Deno.writeTextFile(entry.path, src);
    filesChanged++;
  }
}

console.log(`Scanned ${filesScanned} files, changed ${filesChanged}.`);
