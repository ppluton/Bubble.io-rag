const requests = new Map<string, number[]>();

const MAX = 10;
const WINDOW_MS = 60 * 60 * 1000; // 1 heure

export function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const timestamps = (requests.get(ip) ?? []).filter((t) => t > cutoff);

  if (timestamps.length >= MAX) {
    return { allowed: false, remaining: 0 };
  }

  timestamps.push(now);
  requests.set(ip, timestamps);
  return { allowed: true, remaining: MAX - timestamps.length };
}
