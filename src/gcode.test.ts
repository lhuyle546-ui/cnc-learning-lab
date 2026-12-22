import { describe, expect, it } from "vitest";
import { applyBlock, parseProgram, type Position } from "./gcode";

describe("G-code learning subset", () => {
  it("tracks absolute and incremental XYZ moves", () => {
    const blocks = parseProgram("G21\nG90\nG0 X1 Y2 Z3\nG91\nG1 X2");
    const final = blocks.reduce<Position>((position, block) => applyBlock(position, block), { x: 0, y: 0, z: 0 });
    expect(final).toEqual({ x: 3, y: 2, z: 3 });
  });

  it("converts inch coordinates to millimetres", () => {
    const blocks = parseProgram("G20\nG90\nG1 X1");
    const final = blocks.reduce<Position>((position, block) => applyBlock(position, block), { x: 0, y: 0, z: 0 });
    expect(final.x).toBeCloseTo(25.4);
  });

  it("ignores unsupported circular motion instead of drawing a false straight move", () => {
    const blocks = parseProgram("G21\nG90\nG0 X5\nG2 X20 Y20");
    const final = blocks.reduce<Position>((position, block) => applyBlock(position, block), { x: 0, y: 0, z: 0 });
    expect(final).toEqual({ x: 5, y: 0, z: 0 });
    expect(blocks[3].warnings[0]).toContain("G2 chưa được hỗ trợ");
  });

  it("removes comments and blank lines", () => {
    expect(parseProgram("(header)\n\nG0 X1 ; move\n")).toHaveLength(1);
  });
});