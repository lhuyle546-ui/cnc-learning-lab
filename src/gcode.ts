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
const AXES = ["X", "Y", "Z"] as const;

/**
 * Educational subset only: G0/G1, G90/G91, G20/G21 and XYZ.
 * Unsupported G commands suppress movement for that block instead of guessing.
 */
export function parseProgram(source: string): Block[] {
  let absolute = true;
  let unit: Unit = "mm";
  let modalMotion: Motion | null = null;

  return source.split(/\r?\n/).map((raw, index): Block => {
    let clean = raw.toUpperCase();
    const warnings: string[] = [];
    let blockingError = false;

    // Remove comments while detecting malformed parenthesis comments.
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
        } else if (value === 90) {
          absolute = true;
        } else if (value === 91) {
          absolute = false;
        } else if (value === 20) {
          unit = "inch";
        } else if (value === 21) {
          unit = "mm";
        } else {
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

    return {
      line: index + 1,
      source: raw,
      motion: blockMotion,
      target,
      absolute,
      unit,
      warnings,
    };
  }).filter((block) => block.source.trim().length > 0);
}

export function applyBlock(current: Position, block: Block): Position {
  if (block.motion === null || block.warnings.some((warning) =>
    warning.includes("không hợp lệ") ||
    warning.includes("bị khai báo lặp") ||
    warning.includes("nhiều lệnh") ||
    warning.includes("Ký tự hoặc cú pháp") ||
    warning.includes("Comment trong ngoặc")
  )) return current;

  const scale = block.unit === "inch" ? 25.4 : 1;
  const next = { ...current };
  for (const axis of AXES.map((item) => item.toLowerCase()) as (keyof Position)[]) {
    const value = block.target[axis];
    if (value !== undefined) {
      next[axis] = block.absolute ? value * scale : current[axis] + value * scale;
    }
  }
  return next;
}
