// Shared helpers for build.ts and dev.ts.
import { copy } from "@std/fs";
import { resolve } from "@std/path";

const ENTRY_SCRIPT_RE =
  /<script\s+src="\/src\/index\.tsx"\s+type="module"\s*><\/script>/;

export async function buildAliasMap(
  clientRoot: string,
): Promise<Record<string, string>> {
  const map: Record<string, string> = {
    "styled-system": resolve(clientRoot, "styled-system"),
  };
  for await (const entry of Deno.readDir(resolve(clientRoot, "components"))) {
    if (entry.isDirectory) {
      map[`@revolt/${entry.name}`] = resolve(
        clientRoot,
        "components",
        entry.name,
      );
    }
  }
  return map;
}

export async function copyPublic(
  clientRoot: string,
  outdir: string,
): Promise<void> {
  const publicDir = resolve(clientRoot, "public");
  try {
    await copy(publicDir, outdir, { overwrite: true });
  } catch (err) {
    if (!(err instanceof Deno.errors.NotFound)) throw err;
  }
}

export async function copyHtmx(outdir: string): Promise<void> {
  const source = new URL(
    import.meta.resolve("npm:htmx.org@4.0.0-beta3/dist/htmx.min.js"),
  );
  const target = resolve(outdir, "assets", "htmx-4.0.0-beta3.min.js");
  await Deno.mkdir(resolve(outdir, "assets"), { recursive: true });
  await Deno.writeTextFile(target, await Deno.readTextFile(source));
}

export function rewriteEntryScript(html: string, scriptHref: string): string {
  return html.replace(
    ENTRY_SCRIPT_RE,
    `<script src="${scriptHref}" type="module"></script>`,
  );
}
