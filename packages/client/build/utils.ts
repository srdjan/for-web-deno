// Shared helpers for build.ts and dev.ts. Islands-only build pipeline.
import { walk } from "@std/fs/walk";
import { dirname, relative, resolve } from "@std/path";

export async function copyPublic(
  clientRoot: string,
  outdir: string,
): Promise<void> {
  const publicDir = resolve(clientRoot, "public");
  let exists = true;
  try {
    await Deno.stat(publicDir);
  } catch (err) {
    if (err instanceof Deno.errors.NotFound) exists = false;
    else throw err;
  }
  if (!exists) return;

  // Walk follows symlinks so we copy the resolved files into the output
  // tree, merging with whatever esbuild already produced (e.g. dist/assets).
  for await (
    const entry of walk(publicDir, {
      includeFiles: true,
      includeDirs: false,
      followSymlinks: true,
    })
  ) {
    const relPath = relative(publicDir, entry.path);
    const dest = resolve(outdir, relPath);
    await Deno.mkdir(dirname(dest), { recursive: true });
    const data = await Deno.readFile(entry.path);
    await Deno.writeFile(dest, data);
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

// SSE extension for HTMX 4 is shipped as a separate file. Mirror it into
// dist/assets so the channel views can <script src="...">.
export async function copyHtmxSseExtension(outdir: string): Promise<void> {
  try {
    const source = new URL(
      import.meta.resolve("npm:htmx-ext-sse@2.2.2/sse.js"),
    );
    const target = resolve(outdir, "assets", "htmx-ext-sse.js");
    await Deno.writeTextFile(target, await Deno.readTextFile(source));
  } catch {
    // Extension is optional: HTMX 4 may include SSE inline depending on
    // version. If the npm package isn't resolvable, the channel view's
    // sse-connect attribute fails open with a warning in the console.
  }
}
