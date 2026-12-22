import { describe, expect, it } from "vitest";
import { applyBlock, parseProgram, type Position } from "./gcode";

const origin: Position = { x: 0, y: 0, z: 0 };

describe("G-code learning subset", () => {
  it("tracks modal G0/G1 motion across blocks", () => {
    const blocks = parseProgram("G0 X1\nX2 Y3\nG1 Z-1\nX4");
    expect(blocks.map((block) => block.motion)).toEqual(["G0", "G0", "G1", "G1"]);
  });

  it("tracks absolute and incremental XYZ moves", () => {
    const blocks = parseProgram("G90 G1 X10\nG91 X2");
    expect(blocks.reduce(applyBlock, origin)).toEqual({ x: 12, y: 0, z: 0 });
  });

  it("converts inch coordinates to millimetres", () => {
    const blocks = parseProgram("G20 G1 X1\nG21 X30");
    expect(blocks.reduce(applyBlock, origin).x).toBe(30);
    expect(blocks[0].unit).toBe("inch");
  });

  it("ignores unsupported circular motion without corrupting modal motion", () => {
    const blocks = parseProgram("G1 X5\nG2 X99\nX7");
    expect(blocks[1].motion).toBeNull();
    expect(blocks[2].motion).toBe("G1");
    expect(blocks.reduce(applyBlock, origin).x).toBe(7);
    expect(blocks[1].warnings[0]).toContain("G2 chưa được hỗ trợ");
  });

  it("rejects duplicate axes and malformed words", () => {
    const blocks = parseProgram("G1 X2 X8\nG1 X?");
    expect(blocks[0].warnings.length).toBeGreaterThan(0);
    expect(blocks[1].warnings.length).toBeGreaterThan(0);
    expect(applyBlock(origin, blocks[0])).toEqual(origin);
    expect(applyBlock(origin, blocks[1])).toEqual(origin);
  });

  it("strips parenthesis and semicolon comments", () => {
    const blocks = parseProgram("G1 X4 (cut) ; note");
    expect(blocks[0].warnings).toEqual([]);
    expect(applyBlock(origin, blocks[0]).x).toBe(4);
  });

  it("preserves source line numbers after blank lines", () => {
    const blocks = parseProgram("\nG1 X3\n\nG1 Y2");
    expect(blocks.map((block) => block.line)).toEqual([2, 4]);
  });

  it("rejects unclosed comments rather than simulating the line", () => {
    const block = parseProgram("G1 X10 (unfinished")[0];
    expect(block.motion).toBeNull();
    expect(applyBlock(origin, block)).toEqual(origin);
  });
});
