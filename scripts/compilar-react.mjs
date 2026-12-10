import { build } from "esbuild";
import { mkdir, readFile, writeFile, cp, rm } from "node:fs/promises";
import { resolve } from "node:path";
const dist = resolve("dist");
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp("assets", resolve(dist, "assets"), { recursive: true });
const result = await build({
  entryPoints: ["src/main.jsx"],
  outdir: resolve(dist, "assets/app"),
  bundle: true,
  splitting: true,
  format: "esm",
  jsx: "automatic",
  minify: true,
  target: "es2022",
  metafile: true,
  entryNames: "[name]-[hash]",
  chunkNames: "vista-[hash]",
  define: { "process.env.NODE_ENV": '"production"' },
});
const css = Object.entries(result.metafile.outputs)
  .find(([, o]) => o.entryPoint === "src/main.jsx")[1]
  .cssBundle?.split(/[\\/]/)
  .pop();
const entry = Object.entries(result.metafile.outputs)
  .find(([, o]) => o.entryPoint === "src/main.jsx")[0]
  .replaceAll("\\", "/")
  .split("/")
  .pop();
for (const page of ["index", "admin", "pedidos"]) {
  const source = await readFile(page + ".html", "utf8");
  const estilo = css
    ? '<link rel="stylesheet" href="assets/app/' + css + '">'
    : "";
  const inicio =
    '<script type="module" src="assets/app/' + entry + '"></script>';
  await writeFile(
    resolve(dist, page + ".html"),
    source
      .replace("</head>", estilo + "</head>")
      .replace("</body>", inicio + "</body>"),
  );
}
for (const page of ["privacidad", "condiciones"])
  await writeFile(
    resolve(dist, page + ".html"),
    (await readFile(page + ".html", "utf8")).replace(
      /<script\b[^>]*>[\s\S]*?<\/script>/gi,
      "",
    ),
  );
