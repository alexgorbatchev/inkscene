# InkScene contributor guidance

- Run `just setup` to install the locked Bun dependencies. Run `just check` for formatting, lint, type checking, unused exports, and tests with coverage.
- Run `just run notes.md notes.rm` to render [Markdown or positioned JSON](README.md#quick-start). Use a fresh output path. Keep the Markdown, Mermaid, and JSON entry points working without a planner checkout.
- Run `just screenshots` after changing the renderer or a gallery example. Commit the updated previews with their source changes.
- Retain the chart baseline patch while the pinned Mermaid version needs it. Test installation from a GitHub checkout with its frozen lockfile. Distribute the source through GitHub without publishing to npm.
- For behavior changes, keep at least 90% function and line coverage. For appearance changes, inspect actual rendered output and obtain an independent visual review.

- Draw handwritten pages in black. Reserve other ink colors for an explicit choice or a visual distinction the reader needs, such as a highlight or a chart legend.
- Draw Mermaid and positioned diagram boxes without corner shadows. Reserve double outlines for boxes that need emphasis.
- Render Mermaid diagrams as freehand notebook sketches with the same ballpoint stroke weight as the surrounding notes. When a decision branches into open space, start each arrow near the middle of the sloping side facing its destination and sweep it toward the next box. Draw each open branch in one continuous turn. Vary the bow between siblings. When two arrows join the same boxes in open space, give one a shallow sweep and the other a fuller sweep. Keep labels close to their arrows with a visible gap. Place horizontal labels above the shaft and paired vertical labels on the outside of each arrow. Use the same handwriting as the notes for all diagram labels. Use irregular pen outlines and uneven chart hatching. Keep arrowheads connected and chart marks aligned with their data.
