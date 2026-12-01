import { describe, expect, it } from "vitest";
import { allSolved, checkAnswer, generateRoomCode, isValidCodeFormat, normalizeCode, roleForJoiner } from "@/lib/game/rules";

describe("room codes", () => {
  it("are 6 valid characters", () => {
    const c = generateRoomCode();
    expect(c).toHaveLength(6);
    expect(isValidCodeFormat(c)).toBe(true);
  });
  it("reject wrong length", () => expect(isValidCodeFormat("ABC")).toBe(false));
  it("normalize typed input", () => expect(normalizeCode(" ab-c2d3 ")).toBe("ABC2D3"));
});

describe("joining", () => {
  it("empty room is an invalid code", () => expect(roleForJoiner([])).toEqual({ ok: false, reason: "invalid" }));
  it("room with two players is full", () => expect(roleForJoiner(["A", "B"])).toEqual({ ok: false, reason: "full" }));
  it("joiner takes the missing half", () => {
    expect(roleForJoiner(["A"])).toEqual({ ok: true, role: "B" });
    expect(roleForJoiner(["B"])).toEqual({ ok: true, role: "A" });
  });
});

describe("puzzles", () => {
  it("accept answers regardless of case and spacing", () => {
    expect(checkAnswer(1, " moon gate ")).toBe(true);
    expect(checkAnswer(0, "4712")).toBe(true);
    expect(checkAnswer(2, "37")).toBe(false);
  });
  it("finish only when all three are solved", () => {
    expect(allSolved([0, 1])).toBe(false);
    expect(allSolved([2, 0, 1])).toBe(true);
  });
});

import { secondsLeft, isUrgent, formatClock, mergeStart, ROUND_SECONDS } from "@/lib/game/rules";
describe("timer", () => {
  it("is full before the round starts", () => expect(secondsLeft(null, 999)).toBe(ROUND_SECONDS));
  it("counts down and stops at zero", () => {
    expect(secondsLeft(0, 10_000)).toBe(ROUND_SECONDS - 10);
    expect(secondsLeft(0, 10_000_000)).toBe(0);
  });
  it("pulses only in the last 30 seconds", () => {
    expect(isUrgent(31)).toBe(false);
    expect(isUrgent(30)).toBe(true);
    expect(isUrgent(0)).toBe(false);
  });
  it("formats as m:ss", () => expect(formatClock(65)).toBe("1:05"));
  it("earliest start wins", () => expect(mergeStart(500, 300)).toBe(300));
});
