export function normalizeText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function isFuzzyMatch(guessRaw: string, targetName: string, aliases: string[] = []): boolean {
  const guess = normalizeText(guessRaw);
  if (guess.length < 3) return false;

  const candidates = [targetName, ...aliases];
  const targetParts = normalizeText(targetName).split(' ');
  if (targetParts.length > 1) {
    const surname = targetParts[targetParts.length - 1];
    if (surname.length >= 4) candidates.push(surname);
  }

  for (const candidateRaw of candidates) {
    const candidate = normalizeText(candidateRaw);
    if (!candidate) continue;
    if (guess === candidate) return true;

    const maxDist = candidate.length >= 8 ? 2 : candidate.length >= 5 ? 1 : 0;
    if (maxDist > 0 && levenshtein(guess, candidate) <= maxDist) {
      return true;
    }
  }
  return false;
}
