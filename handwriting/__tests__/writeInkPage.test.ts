import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "bun:test";
import { readBlocks } from "rmscene-ts";
import { renderPage } from "../index.ts";

const CLI = new URL("../writeInkPage.ts", import.meta.url).pathname;

async function nativeStrokes(file: string) {
  return readBlocks(await Bun.file(file).bytes()).filter((block) => block.kind === "sceneLineItem");
}

test("the inkscene command creates native ink and preserves an existing output", async () => {
  const directory = await mkdtemp(join(tmpdir(), "ink-page-"));
  try {
    const source = join(directory, "daily notes.md");
    const output = join(directory, "daily notes.rm");
    const command = [CLI, source, output];
    await Bun.write(source, "# Today\n- Review notes");
    const first = Bun.spawnSync(command);
    expect(first.stderr.toString()).toBe("");
    expect(first.exitCode).toBe(0);
    const original = await Bun.file(output).bytes();
    expect(readBlocks(original).some((block) => block.kind === "sceneLineItem")).toBe(true);

    await Bun.write(source, "A different page");
    expect(Bun.spawnSync(command).exitCode).toBe(1);
    expect(await Bun.file(output).bytes()).toEqual(original);
    expect(new Set(await readdir(directory))).toEqual(new Set(["daily notes.md", "daily notes.rm"]));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("inkscene renders a diagram standalone or from Markdown next to the asset", async () => {
  const directory = await mkdtemp(join(tmpdir(), "ink-page-"));
  try {
    const diagram = join(directory, "data flow.diagram.json");
    const source = join(directory, "notes.md");
    const standalone = join(directory, "diagram.rm");
    const embedded = join(directory, "notes.rm");
    await Bun.write(
      diagram,
      JSON.stringify({
        width: 200,
        height: 100,
        nodes: [{ id: "a", name: "Read", x: 20, y: 20, width: 120, height: 60 }],
      }),
    );
    await Bun.write(source, "![Flow](data%20flow.diagram.json)");
    for (const [input, output] of [
      [diagram, standalone],
      [source, embedded],
    ] as const) {
      const result = Bun.spawnSync([CLI, input, output]);
      expect(result.stderr.toString()).toBe("");
      expect(result.exitCode).toBe(0);
    }
    const strokes = await nativeStrokes(standalone);
    expect(strokes.length).toBeGreaterThan(1);
    expect(await nativeStrokes(embedded)).toEqual(strokes);
    const failed = join(directory, "missing.rm");
    await Bun.write(source, "Intro\n![Flow](missing.diagram.json)");
    const result = Bun.spawnSync([CLI, source, failed]);
    expect(result.exitCode).toBe(1);
    expect(result.stderr.toString()).toMatch(/Line 2.*missing\.diagram\.json/);
    expect(await Bun.file(failed).exists()).toBe(false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("CLI ink options reach the native strokes of a standalone JSON diagram", async () => {
  const directory = await mkdtemp(join(tmpdir(), "ink-page-style-"));
  try {
    const input = new URL("../../examples/coffee-lot.diagram.json", import.meta.url).pathname;
    const output = join(directory, "styled.rm");
    const result = Bun.spawnSync([
      CLI,
      "--pen",
      "mechanical-pencil",
      input,
      output,
      "--color=blue",
      "--thickness",
      "2.7",
    ]);
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    const lines = (await nativeStrokes(output)).flatMap(({ item }) => (item.value ? [item.value] : []));
    expect(lines.length).toBeGreaterThan(0);
    expect(new Set(lines.map(({ tool }) => tool.name))).toEqual(new Set(["MECHANICAL_PENCIL_2"]));
    expect(new Set(lines.map(({ color }) => color.name))).toEqual(new Set(["BLUE"]));
    expect(lines[0]!.thicknessScale).toBeGreaterThan(2);
    expect(lines[0]!.points[0]!.width).toBeGreaterThan(10);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("CLI thickness names select the same weights as the page API", async () => {
  const directory = await mkdtemp(join(tmpdir(), "ink-page-thickness-"));
  try {
    const input = join(directory, "notes.md");
    const source = "Write the notes.";
    await Bun.write(input, source);
    for (const thickness of ["thin", "medium", "thick"] as const) {
      const output = join(directory, `${thickness}.rm`);
      const result = Bun.spawnSync([CLI, input, output, "--thickness", thickness]);
      expect(result.stderr.toString()).toBe("");
      expect(result.exitCode).toBe(0);
      const expected = readBlocks(renderPage(source, { thickness })).filter((block) => block.kind === "sceneLineItem");
      expect(await nativeStrokes(output)).toEqual(expected);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test.each([
  ["--pen", "name", "eraser", "use a drawing pen listed in --help"],
  ["--color", "name", "octarine", "use an ink color listed in --help"],
  ["--thickness", "size", "0", "Ink thickness must be thin, medium, thick, or a positive finite number."],
  ["--thickness", "size", "wide", "Ink thickness must be thin, medium, thick, or a positive finite number."],
])("rejects an invalid %s before creating output", async (flag, argument, value, message) => {
  const directory = await mkdtemp(join(tmpdir(), "ink-page-style-"));
  try {
    const input = new URL("../../examples/field-notes.md", import.meta.url).pathname;
    const output = join(directory, "styled.rm");
    const result = Bun.spawnSync([CLI, input, output, flag, value]);
    expect(result.exitCode).toBe(1);
    expect(result.stderr.toString()).toBe(
      `error: option '${flag} <${argument}>' argument '${value}' is invalid. ${message}\n`,
    );
    expect(await readdir(directory)).toEqual([]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
