export type Motion = "G0" | "G1";
export type Unit = "mm" | "inch";
export interface Position { x: number; y: number; z: number }
export interface TravelLimits { min: Position; max: Position }
export interface Block {
  line: number;
  source: string;
  motion: Motion | null;
  target: Partial<Position>;
  absolute: boolean;
  unit: Unit;
  warnings: string[];
}
export interface SimulationStep {
  block: Block;
  from: Position;
  to: Position;
  accepted: boolean;
  warnings: string[];
}

const WORD = /([A-Z])\s*([-+]?(?:\d+\.?\d*|\.\d+))/gi;
const AXES = ["X", "Y", "Z"] as const;
export const DEFAULT_LIMITS: TravelLimits = { min: { x: 0, y: 0, z: -150 }, max: { x: 300, y: 200, z: 150 } };

/** Educational subset only. Unsupported G commands suppress movement, never guess. */
export function parseProgram(source: string): Block[] {
  let absolute = true;
  let unit: Unit = "mm";
  let modalMotion: Motion | null = null;

  return source.split(/\r?\n/).map((raw, index): Block => {
    let clean = raw.toUpperCase();
    const warnings: string[] = [];
    let blockingError = false;
    clean = clean.replace(/\([^)]*\)/g, " ");
    if (/[()]/.test(clean)) {
      warnings.push("Comment trong ngoặc không hợp lệ hoặc chưa đóng");
      blockingError = true;
      clean = clean.replace(/[()]/g, " ");
    }
    clean = clean.replace(/;.*$/, "").trim();

    const matches = [...clean.matchAll(WORD)];
    const residue = clean.replace(WORD, " ").replace(/[%/\s]/g, "");
    if (residue.length > 0) {
      warnings.push(`Ký tự hoặc cú pháp không nhận diện: ${residue}`);
      blockingError = true;
    }

    const target: Partial<Position> = {};
    const seenAxes = new Set<string>();
    let blockMotion: Motion | null = modalMotion;
    let motionWords = 0;
    let unsupportedG = false;

    for (const match of matches) {
      const letter = match[1].toUpperCase();
      const value = Number(match[2]);
      if (!Number.isFinite(value)) {
        warnings.push(`Giá trị ${letter} không hợp lệ`);
        blockingError = true;
        continue;
      }
      if (letter === "G") {
        if (value === 0 || value === 1) {
          motionWords += 1;
          blockMotion = value === 0 ? "G0" : "G1";
        } else if (value === 90) absolute = true;
        else if (value === 91) absolute = false;
        else if (value === 20) unit = "inch";
        else if (value === 21) unit = "mm";
        else {
          warnings.push(`G${value} chưa được hỗ trợ; bỏ qua chuyển động ở dòng này`);
          unsupportedG = true;
        }
      } else if (AXES.includes(letter as typeof AXES[number])) {
        const axis = letter.toLowerCase() as keyof Position;
        if (seenAxes.has(letter)) {
          warnings.push(`Trục ${letter} bị khai báo lặp; bỏ qua dòng này`);
          blockingError = true;
        }
        seenAxes.add(letter);
        target[axis] = value;
      } else if (letter !== "F" && letter !== "N") {
        warnings.push(`Từ ${letter} chưa được xử lý`);
      }
    }

    if (motionWords > 1) {
      warnings.push("Một dòng có nhiều lệnh chuyển động; bỏ qua để tránh diễn giải sai");
      blockingError = true;
    }
    if (unsupportedG) blockingError = true;
    if (!blockingError && blockMotion !== null) modalMotion = blockMotion;
    else if (blockingError) blockMotion = null;

    return { line: index + 1, source: raw, motion: blockMotion, target, absolute, unit, warnings };
  }).filter((block) => block.source.trim().length > 0);
}

export function applyBlock(current: Position, block: Block): Position {
  if (block.motion === null || block.warnings.some((warning) =>
    warning.includes("không hợp lệ") || warning.includes("bị khai báo lặp") ||
    warning.includes("nhiều lệnh") || warning.includes("Ký tự hoặc cú pháp") ||
    warning.includes("Comment trong ngoặc")
  )) return current;

  const scale = block.unit === "inch" ? 25.4 : 1;
  const next = { ...current };
  for (const axis of ["x", "y", "z"] as const) {
    const value = block.target[axis];
    if (value !== undefined) next[axis] = block.absolute ? value * scale : current[axis] + value * scale;
  }
  return next;
}

/** Simulates blocks in order and rejects moves outside the signed travel envelope. */
export function simulateProgram(
  blocks: Block[],
  limits: TravelLimits = DEFAULT_LIMITS,
  initial: Position = { x: 0, y: 0, z: 0 },
  workOffset: Position = { x: 0, y: 0, z: 0 },
): SimulationStep[] {
  let position = { ...initial };
  return blocks.map((block): SimulationStep => {
    const from = { ...position };
    const candidate = applyBlock(position, block);
    if (block.absolute) {
      for (const axis of ["x", "y", "z"] as const) {
        if (block.target[axis] !== undefined) candidate[axis] += workOffset[axis];
      }
    }
    const warnings = [...block.warnings];
    let accepted = block.motion !== null;

    for (const axis of ["x", "y", "z"] as const) {
      if (candidate[axis] < limits.min[axis] || candidate[axis] > limits.max[axis]) {
        warnings.push(`Vượt hành trình trục ${axis.toUpperCase()}: ${candidate[axis].toFixed(3)} mm (giới hạn ${limits.min[axis]} đến ${limits.max[axis]} mm)`);
        accepted = false;
      }
    }
    if (block.motion === null) accepted = false;
    if (accepted) position = candidate;

    return { block, from, to: accepted ? candidate : { ...from }, accepted, warnings };
  });
}
