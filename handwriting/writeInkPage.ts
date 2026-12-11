#!/usr/bin/env bun
import { Command, InvalidArgumentError } from "commander";
import { readFileSync } from "node:fs";
import { link, mkdtemp, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { PenColor } from "rmscene-ts";
import {
  INVALID_INK_THICKNESS,
  isDrawingTool,
  isInkColor,
  isInkThickness,
  isInkThicknessPreset,
} from "./inkOptions.ts";
import { renderPage, type IRenderPageOptions } from "./index.ts";

interface ICommandOptions {
  readonly pen?: IRenderPageOptions["tool"];
  readonly color?: IRenderPageOptions["color"];
  readonly thickness?: number;
}

function nativeName(value: string) {
  return value.trim().toUpperCase().replaceAll("-", "_");
}

async function writePage(source: string, output: string, { pen, color, thickness }: ICommandOptions) {
  const page = renderPage(await Bun.file(source).text(), {
    format: source.toLowerCase().endsWith(".diagram.json") ? "diagram" : "markdown",
    loadDiagram: (path) => readFileSync(resolve(dirname(source), path), "utf8"),
    tool: pen,
    color,
    thickness,
  });
  const staging = await mkdtemp(join(dirname(output), ".ink-page-"));
  try {
    const staged = join(staging, "page.rm");
    await Bun.write(staged, page);
    // Publish complete bytes atomically. link fails if anything already occupies the destination.
    await link(staged, output);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

const cli = new Command()
  .name("inkscene")
  .description("Render Markdown or positioned JSON as editable reMarkable ink.")
  .argument("<source>", "Markdown or .diagram.json input")
  .argument("<output>", "new .rm output path")
  .option("--pen <name>", "drawing tool (default: ballpoint), optional -1/-2 suffix", (value) => {
    const name = nativeName(value);
    const tool = name === "CALLIGRAPHY" ? "CALIGRAPHY" : name;
    if (isDrawingTool(tool)) return tool;
    const current = `${tool}_2`;
    if (isDrawingTool(current)) return current;
    throw new InvalidArgumentError("use a drawing pen listed in --help");
  })
  .option("--color <name>", "override ink across the page, including Mermaid series", (value) => {
    const color = nativeName(value);
    if (isInkColor(color)) return color;
    throw new InvalidArgumentError("use an ink color listed in --help");
  })
  .option("--thickness <size>", "thin, medium (default), thick, or a positive number", (value) => {
    const preset = value.trim().toLowerCase();
    if (isInkThicknessPreset(preset)) return preset;
    const thickness = Number(value);
    if (isInkThickness(thickness)) return thickness;
    throw new InvalidArgumentError(INVALID_INK_THICKNESS);
  })
  .addHelpText(
    "after",
    `
Drawing pens:
  ballpoint, pencil, mechanical-pencil, fineliner, marker, paintbrush,
  highlighter, calligraphy, shader

Ink colors:
  ${Object.keys(PenColor).slice(0, 8).join(", ").toLowerCase()},
  ${Object.keys(PenColor).slice(8).join(", ").toLowerCase().replaceAll("_", "-")}
`,
  )
  .action(async (source: string, output: string, options: ICommandOptions) => {
    try {
      await writePage(source, output, options);
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "EEXIST") {
        cli.error(`Output already exists: ${output}. Choose a new output path.`);
      }
      cli.error(error instanceof Error ? error.message : String(error));
    }
  });

await cli.parseAsync();
