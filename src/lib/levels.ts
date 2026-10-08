/** Level L starts at 50·L·(L−1) XP — the same curve the API awards against, for labels only. */
export const xpForLevel = (level: number) => 50 * level * (level - 1);

/** The level that much XP buys, and how far into it you are. Mirrors `levelFor` on the API. */
export function levelFor(xp: number) {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const floor = xpForLevel(level);
  return { level, xpInto: xp - floor, xpForNext: xpForLevel(level + 1) - floor };
}
