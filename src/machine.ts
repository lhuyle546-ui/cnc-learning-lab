import type { Position, TravelLimits } from "./gcode";

export interface MachineProfile {
  id: string;
  name: string;
  description: string;
  travel: TravelLimits;
  stock: Position;
  /** Machine-coordinate location of the stock's top/front/left work origin. */
  workZero: Position;
}

export const MACHINE_PROFILES: MachineProfile[] = [
  {
    id: "mini-3018",
    name: "Mini CNC 3018",
    description: "Máy học tập cỡ nhỏ",
    travel: { min: { x: 0, y: 0, z: -45 }, max: { x: 300, y: 180, z: 10 } },
    stock: { x: 160, y: 100, z: 15 },
    workZero: { x: 20, y: 20, z: 0 },
  },
  {
    id: "training-6040",
    name: "CNC 6040",
    description: "Máy phay bàn trung bình",
    travel: { min: { x: 0, y: 0, z: -100 }, max: { x: 400, y: 600, z: 30 } },
    stock: { x: 250, y: 300, z: 30 },
    workZero: { x: 30, y: 30, z: 0 },
  },
  {
    id: "generic-3axis",
    name: "Máy phay 3 trục tổng quát",
    description: "Hồ sơ minh họa có thể tùy chỉnh",
    travel: { min: { x: 0, y: 0, z: -150 }, max: { x: 300, y: 200, z: 50 } },
    stock: { x: 150, y: 100, z: 25 },
    workZero: { x: 20, y: 20, z: 0 },
  },
];

export function cloneProfile(profile: MachineProfile): MachineProfile {
  return {
    ...profile,
    travel: { min: { ...profile.travel.min }, max: { ...profile.travel.max } },
    stock: { ...profile.stock },
    workZero: { ...profile.workZero },
  };
}

export function validateMachineProfile(profile: MachineProfile): string[] {
  const errors: string[] = [];
  for (const axis of ["x", "y", "z"] as const) {
    if (!Number.isFinite(profile.travel.min[axis]) || !Number.isFinite(profile.travel.max[axis]) ||
        profile.travel.min[axis] >= profile.travel.max[axis]) {
      errors.push(`Hành trình trục ${axis.toUpperCase()} không hợp lệ`);
    }
    if (!Number.isFinite(profile.workZero[axis]) ||
        profile.workZero[axis] < profile.travel.min[axis] ||
        profile.workZero[axis] > profile.travel.max[axis]) {
      errors.push(`Gốc phôi nằm ngoài hành trình trục ${axis.toUpperCase()}`);
    }
    if (!Number.isFinite(profile.stock[axis]) || profile.stock[axis] <= 0) {
      errors.push(`Kích thước phôi trục ${axis.toUpperCase()} phải lớn hơn 0`);
    }
  }
  if (profile.workZero.x + profile.stock.x > profile.travel.max.x) errors.push("Phôi vượt hành trình trục X");
  if (profile.workZero.y + profile.stock.y > profile.travel.max.y) errors.push("Phôi vượt hành trình trục Y");
  if (profile.workZero.z - profile.stock.z < profile.travel.min.z) errors.push("Chiều dày phôi vượt hành trình âm của trục Z");
  return errors;
}
