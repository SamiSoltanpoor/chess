import { build } from "vite";
import { readFile, writeFile, mkdir } from "node:fs/promises";

// Bundle every dependency, including the worker, for browsers opening a local file.
const result = await build({
  build: {
    write: false,
    lib: { entry: "main.js", formats: ["iife"], name: "Rokh" },
  },
});
const files = [result].flat().flatMap((r) => r.output);
const scripts = files.filter((f) => f.type === "chunk");
const styles = files.filter((f) => f.fileName.endsWith(".css"));
if (scripts.length !== 1 || styles.length !== 1 || files.length !== 2)
  throw Error("Expected one script and one stylesheet");
const html = (await readFile("dev.html", "utf8")).replace(
  '<script type="module" src="/main.js"></script>',
  () => `<style>${styles[0].source}</style>
<script>${scripts[0].code.replace(/<\/script/gi, "<\\/script")}</script>`,
);
await mkdir("dist", { recursive: true });
for (const path of ["index.html", "dist/index.html"])
  await writeFile(path, html);
