export type Motion = "G0" | "G1";
export type Unit = "mm" | "inch";
export interface Position { x: number; y: number; z: number }
export interface Block {
  line: number;
  source: string;
  motion: Motion | null;
  target: Partial<Position>;
  absolute: boolean;
  unit: Unit;
  warnings: string[];
}

const WORD = /([A-Z])\s*([-+]?(?:\d+\.?\d*|\.\d+))/gi;

/** Parses only the documented learning subset. Unknown motion codes invalidate that block. */
export function parseProgram(source: string): Block[] {
  let absolute = true;
  let unit: Unit = "mm";
  let motion: Motion | null = null;
  return source.split(/\r?\n/).map((raw, index) => {
    const clean = raw.replace(/\([^)]*\)/g, "").replace(/;.*$/, "").trim().toUpperCase();
    const words = [...clean.matchAll(WORD)].map((m) => [m[1], Number(m[2])] as const);
    const target: Partial<Position> = {};
    const warnings: string[] = [];
    for (const [letter, value] of words) {
      if (letter === "G") {
        if (value === 0) motion = "G0";
        else if (value === 1) motion = "G1";
        else if (value === 90) absolute = true;
        else if (value === 91) absolute = false;
        else if (value === 20) unit = "inch";
        else if (value === 21) unit = "mm";
        else {
          motion = null;
          warnings.push(`G${value} chưa được hỗ trợ; bỏ qua chuyển động ở dòng này`);
        }
      } else if (letter === "X" || letter === "Y" || letter === "Z") {
        target[letter.toLowerCase() as keyof Position] = value;
      } else if (letter !== "F" && letter !== "N") {
        warnings.push(`Từ ${letter} chưa được xử lý`);
      }
    }
    return { line: index + 1, source: raw, motion, target, absolute, unit, warnings };
  }).filter((block) => block.source.trim().length > 0);
}

export function applyBlock(current: Position, block: Block): Position {
  if (block.motion === null) return current;
  const scale = block.unit === "inch" ? 25.4 : 1;
  const next = { ...current };
  for (const axis of ["x", "y", "z"] as const) {
    const value = block.target[axis];
    if (value !== undefined) next[axis] = block.absolute ? value * scale : current[axis] + value * scale;
  }
  return next;
}