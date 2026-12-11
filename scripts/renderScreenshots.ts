import { Resvg } from "@resvg/resvg-js";
import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { readTree, renderSvg } from "rmscene-ts";
import { renderPage } from "../handwriting/index.ts";

const EXAMPLES = [
  "field-notes.md",
  "access-check.md",
  "roast-output.md",
  "coffee-lot.diagram.json",
  "print-workshop.diagram.json",
  "rain-gauge-network.diagram.json",
  "network-walkthrough.md",
];
const EXAMPLES_DIR = resolve(import.meta.dir, "../examples");
const OUTPUT_DIR = resolve(EXAMPLES_DIR, "screenshots");
const PADDING = 24;

const screenshots = await Promise.all(
  EXAMPLES.map(async (example) => {
    const sourcePath = resolve(EXAMPLES_DIR, example);
    const page = renderPage(await Bun.file(sourcePath).text(), {
      format: example.endsWith(".diagram.json") ? "diagram" : "markdown",
      loadDiagram: (path) => readFileSync(resolve(dirname(sourcePath), path), "utf8"),
    });
    const { svg } = renderSvg(readTree(page), { background: "transparent", paperSize: [1404, 1872] });
    const renderer = new Resvg(svg, { background: "white", font: { loadSystemFonts: false } });
    const bounds = renderer.getBBox();
    if (!bounds) throw new Error(`No visible ink in ${example}`);
    bounds.x -= PADDING;
    bounds.y -= PADDING;
    bounds.width += 2 * PADDING;
    bounds.height += 2 * PADDING;
    renderer.cropByBBox(bounds);
    return { filename: example.replace(/(?:\.md|\.diagram\.json)$/, ".png"), png: renderer.render().asPng() };
  }),
);

await mkdir(OUTPUT_DIR, { recursive: true });
await Promise.all(screenshots.map(({ filename, png }) => Bun.write(resolve(OUTPUT_DIR, filename), png)));
