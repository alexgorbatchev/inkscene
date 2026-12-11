import { Pen, PenColor, type PenColorName } from "rmscene-ts";
import { DEFAULT_HAND_STYLE } from "./constants.ts";
import type { InkThicknessPreset, IRenderPageOptions } from "./types.ts";

const INK_THICKNESS_RATIOS = { thin: 0.5, medium: 1, thick: 1.5 } satisfies Record<InkThicknessPreset, number>;

export const INVALID_INK_THICKNESS = "Ink thickness must be thin, medium, thick, or a positive finite number.";

export function isDrawingTool(value: string): value is NonNullable<IRenderPageOptions["tool"]> {
  return value !== "ERASER" && value !== "ERASER_AREA" && Object.hasOwn(Pen, value);
}

export function isInkColor(value: string): value is PenColorName {
  return Object.hasOwn(PenColor, value);
}

export function isInkThickness(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

export function isInkThicknessPreset(value: string): value is InkThicknessPreset {
  return Object.hasOwn(INK_THICKNESS_RATIOS, value);
}

export function resolveInkThicknessRatio(value: IRenderPageOptions["thickness"] = "medium"): number {
  if (typeof value === "string" && isInkThicknessPreset(value)) return INK_THICKNESS_RATIOS[value];
  if (typeof value === "number" && isInkThickness(value)) return value / DEFAULT_HAND_STYLE.thickness;
  throw new Error(INVALID_INK_THICKNESS);
}
