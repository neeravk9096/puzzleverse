export function getUnlockedLevel(gameId: string): number {
  try {
    const v = parseInt(localStorage.getItem(`pv-level-${gameId}`) ?? '1', 10);
    return Number.isFinite(v) && v > 0 ? v : 1;
  } catch {
    return 1;
  }
}

export function setUnlockedLevel(gameId: string, level: number) {
  try {
    if (level > getUnlockedLevel(gameId)) {
      localStorage.setItem(`pv-level-${gameId}`, String(level));
    }
  } catch {
    /* storage unavailable — progress just won't persist */
  }
}
