`inkscene` turns Markdown notes, Mermaid diagrams, and positioned JSON diagrams into editable reMarkable ink pages. Use it to prepare a notebook page with the same handwriting for notes, chart labels, and shapes.

# What It Does

- **Writes native ink.** Edit or erase individual pen strokes on the reMarkable.
- **Renders diagrams inline.** Use Mermaid for automatic layout and JSON when you want to place the shapes yourself.
- **Runs locally.** Render a page from local inputs and installed dependencies.

[See rendered examples](#gallery).

# How It Works

- Pass a Markdown or `.diagram.json` file and a new `.rm` output path.
- Use headings, lists, and checkboxes for notes. Embed diagrams where they belong on the page.
- The result is the ink component of a notebook page, with room above the title for a header.

# How it Really Works

- The renderer reads positioned diagram paths relative to the Markdown file. It reports invalid input on stderr and returns a nonzero exit code.
- The command publishes a complete reMarkable v6 ink file and refuses to overwrite an existing output. Successful renders exit silently.
- Diagrams work offline after installation. Mermaid image nodes are rejected, and diagram text outside the handwriting alphabet uses local font outlines.

# Installation

Install [Bun](https://bun.com/docs/installation) and Git, then install from the GitHub checkout. The checkout holds the dependency lockfile and the Mermaid chart patch. Keep it in place while the command is linked.

```sh
git clone https://github.com/alexgorbatchev/inkscene.git
cd inkscene
bun install --frozen-lockfile
bun add --global "inkscene@link:$PWD"
```

Add the directory printed by `bun pm bin -g` to your `PATH` if your shell cannot find `inkscene`.

# Quick Start

Save the content as `notes.md`. Use one paragraph or list item per source line. Long entries wrap automatically, and blank lines add space.

```markdown
# Thursday
## Morning
09:30 Design review
- Bring the revised drawings
- [ ] Confirm the delivery date
- [x] Send the agenda
```

Generate a page.

```sh
inkscene notes.md notes.rm
```

A successful run writes `notes.rm`. Black is the default pen color for text, shapes, and diagrams. If an entry exceeds the page or contains a character the handwriting alphabet cannot draw, the command reports the source line.

# Options & Flags

```sh
inkscene notes.md pencil-notes.rm --pen pencil --color black --thickness thick
```

| Flag | Short | Default | Description |
| :--- | :--- | :--- | :--- |
| `--pen <name>` | | `ballpoint` | Choose the native drawing tool for the whole page. Tools with two versions default to the newer one, or you can specify a suffix such as `pencil-1`. |
| `--color <name>` | | Source colors | Use one ink color for every stroke, including Mermaid chart series. Use `black` for a fully monochrome page. |
| `--thickness <size>` | | `medium` | Choose `thin`, `medium`, or `thick`, or supply a positive finite number for a custom base thickness. |
| `--help` | `-h` | | List supported drawing tools and ink colors. |

Pass the same options to a Markdown page or a standalone `.diagram.json` render. When you omit `--color`, the renderer keeps colors set in the source and colors it assigns to distinguish chart series.

The thickness names follow the reMarkable toolbar. In InkScene, `medium` uses the default base thickness of `1.35`. `thin` uses half that width, and `thick` uses one and a half times that width. The presets scale the generated strokes for the selected pen. The tablet's own pens have their own width and pressure behavior.

In Bun, `renderPage` returns native page bytes and `renderPageLines` returns editable stroke data. Both take the same options and use native tool and color names.

```ts
import { renderPage } from "inkscene";

const page = renderPage("# Field notes\nCheck the gauge.", {
  tool: "PENCIL_2",
  color: "BLACK",
  thickness: "thick",
});
```

# Mermaid diagrams

Place a fenced Mermaid block wherever the diagram should appear. For example, this page puts a flowchart between its heading and the next task.

````markdown
# Field visit

```mermaid
flowchart LR
  A[Pack kit] --> B[Visit site] --> C[Log notes]
  class B double-outline
```

- [ ] Bring the field notebook
````

Run the same `inkscene` command. The renderer draws the diagram in editable ballpoint strokes with loosely traced outlines. Box labels, branch labels, and chart text use the same small-cap handwriting as the surrounding notes. In open space, each branch leaves near the middle of the facing side of a decision diamond and follows its own sweep toward the next box. Labels sit close to the ink, above horizontal arrows and on the outer sides of paired vertical arrows. Bar charts use uneven diagonal hatching, and line charts mark each sample with a cross. A bar and a line can share the black pen. A second line series gets a different color so you can follow it through a crossing. You can also set a color explicitly in Mermaid, for example to mark a status. The diagram fits the writing width, and the next entry starts below it.

Edit the Mermaid source and generate a fresh page to change a diagram as a group. The renderer works offline. Words outside the handwriting alphabet use local font outlines, and image nodes produce an error.

Flowchart boxes use a single outline by default. Apply the `double-outline` class to a box or decision diamond to draw a second line just inside its border.

# Positioned diagrams

Use a `.diagram.json` file when the positions of cards, groups, and arrow routes carry meaning. The [coffee lot example](examples/coffee-lot.diagram.json) includes two groups, a decision, and a return route. Render it directly as an editable notebook page.

```sh
inkscene examples/coffee-lot.diagram.json coffee-lot.rm
```

To include the same figure in a note, put a Markdown image link on its own line. The path is relative to the note. Use angle brackets around a path containing spaces. The next paragraph starts below the figure.

```markdown
# Supply chain
![Coffee lot handoff](examples/coffee-lot.diagram.json)
Review the route.
```

A two-card diagram needs only positions, names, and a connection.

```json
{
  "nodes": [
    { "name": "Receive", "x": 12, "y": 12 },
    { "name": "Inspect", "x": 240, "y": 12, "doubleOutline": true }
  ],
  "arrows": [{ "from": "Receive", "to": "Inspect" }]
}
```

Coordinates start at the canvas's upper left. Cards default to 160 units wide, with height based on their text rows. The canvas grows to include the diagram. Set `width` and `height` to reserve space or reproduce an existing layout.

| Element | Authoring options |
| --- | --- |
| `nodes` | Set `x`, `y`, and `name`. Add an `id` for references independent of the display name, a `tag` above the name, and a `lines` array below. Use `"kind": "decision"` for a diamond, `"dashed": true` for a dashed outer outline, or `"doubleOutline": true` to add a solid inner outline. |
| `zones` | Give a group frame an `x`, `y`, `width`, `height`, and `label`. An optional `detail` sits below the frame's label. Place its cards in the same canvas coordinates. |
| `headings` | Place a free-standing `text` heading at `x`, `y`, optionally with one line of `detail`. |
| `arrows` | Set `from` and `to` to each node’s `id`, or its `name` when it has no separate ID. Supply an ordered `via` array of `[x, y]` waypoints to steer a route, or an open SVG `path` in canvas coordinates for exact ports and curves. `dashed` and `twoWay` control the shaft and heads. |
| Arrow labels | Set `label` for automatic placement, or set `labelAt` to a canvas point and `labelAlign` to `start`, `middle`, or `end`. |

For layouts generated in TypeScript, `layoutNotebookDiagram(scene, left, top, width)` accepts a typed `NotebookDiagramSource` object and returns native strokes and their drawing height. Import both from `inkscene` when using the library from Bun. The same object can be saved as JSON for use in Markdown.

# Gallery

These previews show the ink from the generated reMarkable pages. Open the source below each image to render it yourself.

### Field notes

![Handwritten tide pool survey with headings, checkboxes, and a bulleted list](examples/screenshots/field-notes.png)

[Markdown source](examples/field-notes.md)

### Site access

![A hand-drawn decision diamond sends two curved arrows to Start survey and Call ranger](examples/screenshots/access-check.png)

[Mermaid flowchart source](examples/access-check.md)

### Weekly roast output

![Hatched bars for bags packed and a line with crosses for the daily target, all in black ink](examples/screenshots/roast-output.png)

[Mermaid chart source](examples/roast-output.md)

### Coffee lot handoff

![Two grouped areas connect the lot record, sample roast, and decision to release the lot or request a fresh sample](examples/screenshots/coffee-lot.png)

[Positioned JSON source](examples/coffee-lot.diagram.json)

### Print workshop

![Two workshop lanes with decisions, a proofing loop, and a double-outlined final print step](examples/screenshots/print-workshop.png)

[Positioned JSON source](examples/print-workshop.diagram.json)

### Rain gauge network

![Three station groups connected by radio links, two-way sync, and a dashed field verification route](examples/screenshots/rain-gauge-network.png)

[Positioned JSON source](examples/rain-gauge-network.diagram.json) · [Inline Markdown example](examples/network-walkthrough.md)

![The rain gauge diagram between a handwritten field note and a follow-up checkbox](examples/screenshots/network-walkthrough.png)

# License

[MIT](LICENSE)
