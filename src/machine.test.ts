import { describe, expect, it } from "vitest";
import { MACHINE_PROFILES, cloneProfile, validateMachineProfile } from "./machine";

describe("machine profiles", () => {
  it("ships with valid educational 3-axis presets", () => {
    for (const profile of MACHINE_PROFILES) expect(validateMachineProfile(profile)).toEqual([]);
  });
  it("deep clones editable profile vectors", () => {
    const copy = cloneProfile(MACHINE_PROFILES[0]);
    copy.travel.max.x = 999;
    expect(MACHINE_PROFILES[0].travel.max.x).toBe(300);
  });
  it("detects stock that exceeds machine travel", () => {
    const profile = cloneProfile(MACHINE_PROFILES[0]);
    profile.stock.x = 999;
    expect(validateMachineProfile(profile)).toContain("Phôi vượt hành trình trục X");
  });
  it("detects a work origin outside the travel envelope", () => {
    const profile = cloneProfile(MACHINE_PROFILES[0]);
    profile.workZero.z = 100;
    expect(validateMachineProfile(profile).some((message) => message.includes("Gốc phôi"))).toBe(true);
  });
});
