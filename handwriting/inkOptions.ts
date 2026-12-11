import { Pen, PenColor, type PenColorName } from "rmscene-ts";
import type { IRenderPageOptions } from "./types.ts";

export const INVALID_INK_THICKNESS = "Ink thickness must be a positive finite number.";

export function isDrawingTool(value: string): value is NonNullable<IRenderPageOptions["tool"]> {
  return value !== "ERASER" && value !== "ERASER_AREA" && Object.hasOwn(Pen, value);
}

export function isInkColor(value: string): value is PenColorName {
  return Object.hasOwn(PenColor, value);
}

export function isInkThickness(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}
