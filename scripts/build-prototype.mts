import { readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

const source = new URL("../mockups/preface-prototype.ts", import.meta.url);
const destination = new URL("../mockups/preface-prototype.html", import.meta.url);
const html = readFileSync(destination, "utf8");
const marker = /(<script data-source="preface-prototype\.ts">)[\s\S]*?(<\/script>)/;
if (!marker.test(html)) throw new Error("Missing Preface prototype script element");
const { outputText } = ts.transpileModule(readFileSync(source, "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
});
const compiled = html.replace(marker, (_, open: string, close: string) => open + "\n" + outputText + close);
if (process.argv.includes("--check")) {
  if (compiled !== html) throw new Error("Regenerate the standalone mockup with bun run build:prototype");
} else {
  writeFileSync(destination, compiled);
}
