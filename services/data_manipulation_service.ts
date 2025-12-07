import { Conversation } from "../types";

export function filterLowestPercentage(
  conversations: Conversation[],
  percentage: number
): Conversation[] {

  if (percentage <= 0 || percentage > 1) {
    throw new Error("percentage must be a number between 0 and 1.");
  }

  // Filtra apenas as conversas que têm rubric_score válido
  const withScores = conversations.filter(
    c => typeof c.rubric_score === "number"
  );

  if (withScores.length === 0) return [];

  // Ordena por rubric_score ASC (menor → maior)
  const sorted = [...withScores].sort(
    (a, b) => (a.rubric_score! - b.rubric_score!)
  );

  // Quantidade a pegar
  const amount = Math.max(1, Math.floor(sorted.length * percentage));

  return sorted.slice(0, amount);
}


function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffleWithSeed<T>(array: T[], seed: number): T[] {
  const rng = mulberry32(seed);
  const arr = [...array];

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr;
}

/**
 * Split determinístico com seed fixa
 */
export function splitRandomSeeded<T>(
  data: T[],
  percentageA: number,
  seed: number = 12345 // seed default
): { subsetA: T[]; subsetB: T[] } {
  if (percentageA < 0 || percentageA > 1) {
    throw new Error("percentageA must be between 0 and 1");
  }

  const shuffled = shuffleWithSeed(data, seed);
  const countA = Math.floor(shuffled.length * percentageA);

  return {
    subsetA: shuffled.slice(0, countA),
    subsetB: shuffled.slice(countA),
  };
}


function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function stddev(values: number[]): number {
  if (values.length === 0) return NaN;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) /
    values.length;
  return Math.sqrt(variance);
}

function extractScores(conversations: Conversation[]): number[] {
  return conversations
    .map(c => c.rubric_score)
    .filter((x): x is number => typeof x === "number");
}



export function calculateStats(convs: Conversation[]) {
  const scores = extractScores(convs);

  return {
    count: scores.length,
    median: median(scores),
    stddev: stddev(scores)
  };
}