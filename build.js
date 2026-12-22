import { build } from "esbuild";
import fs from "node:fs";
import http from "node:http";
const result = await build({
  entryPoints: ["game.js"],
  bundle: true,
  loader: { ".glb": "binary" },
  minify: true,
  write: false,
  legalComments: "inline",
});
const html = fs
  .readFileSync("index.html", "utf8")
  .replace(
    "<!--bundle-->",
    () =>
      "<!--" +
      fs.readFileSync("node_modules/three/LICENSE", "utf8") +
      "--><script>" +
      result.outputFiles[0].text +
      "</script>",
  );
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync("dist/index.html", html);
if (process.argv.includes("--serve"))
  http
    .createServer((req, res) => {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(html);
    })
    .listen(8080, "127.0.0.1", () => console.log("http://127.0.0.1:8080"));
