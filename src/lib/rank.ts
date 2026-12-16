/**
 * ラウンド結果の評価（ランク）と次の目標。
 *
 * 正解率をそのまま数字で見せるだけでなく、S / A / B / C のランクと
 * 「次のランクまであと何問」に置き換える。目標を目の前に吊るし、
 * 結果を褒めるための小さな仕組み。
 */

export type Rank = "S" | "A" | "B" | "C";

/** ランク昇順の閾値（この正解率以上でそのランク）。 */
export const RANK_THRESHOLDS: readonly { rank: Rank; threshold: number }[] = [
  { rank: "S", threshold: 0.9 },
  { rank: "A", threshold: 0.75 },
  { rank: "B", threshold: 0.5 },
  { rank: "C", threshold: 0 },
];

/** 正解率からランクを求める。 */
export function rankForAccuracy(accuracy: number): Rank {
  for (const { rank, threshold } of RANK_THRESHOLDS) {
    if (accuracy >= threshold) {
      return rank;
    }
  }
  return "C";
}

/** 次の上位ランクまでの目標。最高ランクなら null。 */
export type RankGoal = {
  next: Rank;
  /** あと何問正解すればよいか（1 以上）。 */
  needed: number;
};

export function nextRankGoal(accuracy: number, total: number, correct: number): RankGoal | null {
  if (total <= 0) {
    return null;
  }
  const current = rankForAccuracy(accuracy);
  const currentIndex = RANK_THRESHOLDS.findIndex((entry) => entry.rank === current);
  if (currentIndex <= 0) {
    return null;
  }
  const nextEntry = RANK_THRESHOLDS[currentIndex - 1];
  if (nextEntry === undefined) {
    return null;
  }
  const required = Math.ceil(nextEntry.threshold * total - 1e-9);
  const needed = Math.max(1, required - correct);
  return { next: nextEntry.rank, needed };
}
