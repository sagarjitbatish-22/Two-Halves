// Pure game rules: no React, no three.js, no network.
export type Role = "A" | "B";

export type Puzzle = {
  id: number;
  title: string;
  question: string;
  clues: Record<Role, string>;
  answer: string;
  /** marker position on each half, in that half's local plane coords (plane is 2 x 2.5) */
  markers: Record<Role, [number, number]>;
};

export const PUZZLES: Puzzle[] = [
  {
    id: 0,
    title: "The Lighthouse Door",
    question: "What is the 4-digit code on the lighthouse door?",
    clues: {
      A: "Carved by the lighthouse: “The code begins with 4 and 7.”",
      B: "Scratched on a harbour bench: “…and it ends with 1 and 2.”",
    },
    answer: "4712",
    markers: { A: [-0.5, 0.8], B: [0.5, -0.8] },
  },
  {
    id: 1,
    title: "The Nameless Bridge",
    question: "What is the bridge called? (one word)",
    clues: {
      A: "A faded sign: “The bridge's name starts with MOON…”",
      B: "A ferryman's note: “…and finishes with GATE.”",
    },
    answer: "MOONGATE",
    markers: { A: [0.4, -0.6], B: [-0.4, 0.7] },
  },
  {
    id: 2,
    title: "The Meeting Point",
    question: "Steps north, then steps east — type both digits (e.g. 52).",
    clues: {
      A: "From the old well, walk 7 steps north.",
      B: "From the old oak, walk 3 steps east.",
    },
    answer: "73",
    markers: { A: [-0.3, -0.2], B: [0.3, 0.3] },
  },
];

export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;

export function generateRoomCode(random: () => number = Math.random): string {
  let s = "";
  for (let i = 0; i < CODE_LENGTH; i++) s += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return s;
}

export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidCodeFormat(code: string): boolean {
  return code.length === CODE_LENGTH && [...code].every((c) => CODE_ALPHABET.includes(c));
}

export function normalizeAnswer(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function checkAnswer(puzzleId: number, raw: string): boolean {
  const p = PUZZLES[puzzleId];
  return !!p && normalizeAnswer(raw) === p.answer;
}

export function allSolved(solved: number[]): boolean {
  return PUZZLES.every((p) => solved.includes(p.id));
}

export type JoinResult = { ok: true; role: Role } | { ok: false; reason: "invalid" | "full" };

/** Decide what a joiner gets, given the roles of players already in the room. */
export function roleForJoiner(present: Role[]): JoinResult {
  if (present.length === 0) return { ok: false, reason: "invalid" };
  if (present.length >= 2) return { ok: false, reason: "full" };
  return { ok: true, role: present[0] === "A" ? "B" : "A" };
}
