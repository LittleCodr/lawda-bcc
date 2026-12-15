const MIN_RECENT_PURCHASES = 99;
const MAX_RECENT_PURCHASES = 402;

function isUncommonOddNumber(n: number): boolean {
  if (n < MIN_RECENT_PURCHASES || n > MAX_RECENT_PURCHASES) return false;
  // Strictly odd and never a multiple of 5
  if (n % 2 === 0 || n % 5 === 0) return false;

  const str = String(n);
  // Exclude repeated adjacent digits (e.g. 99, 113, 199, 233, 337)
  for (let i = 0; i < str.length - 1; i++) {
    if (str[i] === str[i + 1]) return false;
  }
  // Exclude palindromes (e.g. 101, 131, 151, 303, 373) and round-adjacent 01 endings (201, 301, 401)
  if (str[0] === str[str.length - 1]) return false;
  if (str.endsWith("01")) return false;

  return true;
}

const UNCOMMON_ODD_POOL: readonly number[] = Array.from(
  { length: MAX_RECENT_PURCHASES - MIN_RECENT_PURCHASES + 1 },
  (_, idx) => MIN_RECENT_PURCHASES + idx
).filter(isUncommonOddNumber);

/**
 * Deterministic initial uncommon odd count in [99, 402] so SSR HTML
 * and initial client hydration match without layout shift.
 */
export function getSeededRecentPurchaseCount(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return UNCOMMON_ODD_POOL[(hash >>> 0) % UNCOMMON_ODD_POOL.length];
}

/**
 * Random uncommon odd count in [99, 402] for client page visits.
 */
export function getRandomRecentPurchaseCount(): number {
  return UNCOMMON_ODD_POOL[Math.floor(Math.random() * UNCOMMON_ODD_POOL.length)];
}
