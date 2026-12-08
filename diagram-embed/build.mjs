// Bundles src/grade-diagram.js (and the site's modules it draws with, in ../js) into dist/grade-diagram.js: one ES
// module with D3 inside it, so nothing is fetched from the network (a Chrome extension may not load remote code).
// The site loads D3 from a CDN; here that import is pointed at the copy in node_modules (the same version, 7.9.0).
// Also copies the stylesheet, and writes the example course (example/course.json) from the site's example data.

import { build } from "esbuild";
import { copyFile, mkdir, writeFile } from "node:fs/promises";

const D3_URL = /^https:\/\/cdn\.jsdelivr\.net\/npm\/d3@7\.9\.0\/\+esm$/;

const localD3 = {
  name: "local-d3",
  setup(b) {
    b.onResolve({ filter: D3_URL }, () => b.resolve("d3", { kind: "import-statement", resolveDir: import.meta.dirname }));
    // Anything else from the network can't be bundled: say so rather than build something that would fetch it.
    b.onResolve({ filter: /^https?:\/\// }, (args) => ({ errors: [{ text: `Remote import not bundled: ${args.path}` }] }));
  },
};

await mkdir("dist", { recursive: true });
await build({
  entryPoints: ["src/grade-diagram.js"],
  bundle: true,
  format: "esm",
  target: "chrome110",
  outfile: "dist/grade-diagram.js",
  plugins: [localD3],
  legalComments: "eof",
  banner: { js: "// Grade diagram (Data Hub), bundled with D3 7.9.0 (ISC licence). Built from diagram-embed/src: don't edit here." },
});
await copyFile("src/grade-diagram.css", "dist/grade-diagram.css");

// The example: Simulate a Class's mid-semester preset.
const { plainPresets } = await import("../js/data.js");
const example = plainPresets.find((p) => p.id === "part-way") ?? plainPresets[0];
await writeFile("example/course.json", `${JSON.stringify(example.course, null, 2)}\n`);
console.log("Built dist/grade-diagram.js, dist/grade-diagram.css and example/course.json");
