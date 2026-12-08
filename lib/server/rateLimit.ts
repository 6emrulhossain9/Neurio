export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSeconds: number;
  backend: 'upstash' | 'memory';
}

export interface RateLimiterOptions {
  limit: number;
  windowMs: number;
  maxBuckets?: number;
}

interface Bucket {
  timestamps: number[];
}

export function createInMemoryRateLimiter(options: RateLimiterOptions) {
  const { limit, windowMs, maxBuckets = 2_000 } = options;
  const buckets = new Map<string, Bucket>();

  const pruneOld = (now: number) => {
    if (buckets.size <= maxBuckets) return;
    const cutoff = now - windowMs;
    for (const [key, bucket] of buckets) {
      const fresh = bucket.timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) {
        buckets.delete(key);
      } else {
        bucket.timestamps = fresh;
      }
      if (buckets.size <= maxBuckets) break;
    }
    while (buckets.size > maxBuckets) {
      const firstKey = buckets.keys().next().value;
      if (firstKey === undefined) break;
      buckets.delete(firstKey);
    }
  };

  return {
    check(key: string, now = Date.now()): RateLimitResult {
      const cutoff = now - windowMs;
      const existing = buckets.get(key);
      const timestamps = existing ? existing.timestamps.filter((t) => t > cutoff) : [];

      if (timestamps.length >= limit) {
        const oldest = timestamps[0] ?? now;
        const resetAtMs = oldest + windowMs;
        const retryAfterSeconds = Math.max(1, Math.ceil((resetAtMs - now) / 1000));
        buckets.set(key, { timestamps });
        return {
          allowed: false,
          limit,
          remaining: 0,
          resetAtMs,
          retryAfterSeconds,
          backend: 'memory',
        };
      }

      timestamps.push(now);
      buckets.set(key, { timestamps });
      pruneOld(now);

      const oldest = timestamps[0] ?? now;
      const resetAtMs = oldest + windowMs;
      return {
        allowed: true,
        limit,
        remaining: Math.max(0, limit - timestamps.length),
        resetAtMs,
        retryAfterSeconds: 0,
        backend: 'memory',
      };
    },
  };
}

const TUTOR_RATE_LIMIT = 20;
const TUTOR_WINDOW_MS = 60_000;
const fallbackLimiter = createInMemoryRateLimiter({
  limit: TUTOR_RATE_LIMIT,
  windowMs: TUTOR_WINDOW_MS,
});

export function extractClientIdentifier(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp && firstIp.length <= 64) {
      return `ip:${firstIp}`;
    }
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp && realIp.length <= 64) {
    return `ip:${realIp}`;
  }
  return 'ip:local';
}

async function checkUpstashRateLimit(key: string): Promise<RateLimitResult | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  const windowSec = Math.ceil(TUTOR_WINDOW_MS / 1000);
  const windowBucket = Math.floor(Date.now() / TUTOR_WINDOW_MS);
  const redisKey = `neurio:rl:tutor:${key}:${windowBucket}`;

  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['EXPIRE', redisKey, windowSec, 'NX'],
      ]),
      signal: AbortSignal.timeout(1_500),
    });

    if (!res.ok) return null;
    const payload = (await res.json()) as Array<{ result?: number }>;
    const count = Number(payload?.[0]?.result ?? 1);
    const resetAtMs = (windowBucket + 1) * TUTOR_WINDOW_MS;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAtMs - Date.now()) / 1000));

    return {
      allowed: count <= TUTOR_RATE_LIMIT,
      limit: TUTOR_RATE_LIMIT,
      remaining: Math.max(0, TUTOR_RATE_LIMIT - count),
      resetAtMs,
      retryAfterSeconds: count > TUTOR_RATE_LIMIT ? retryAfterSeconds : 0,
      backend: 'upstash',
    };
  } catch {
    return null;
  }
}

export async function checkTutorRateLimit(headers: Headers): Promise<RateLimitResult> {
  const clientKey = extractClientIdentifier(headers);
  const distributed = await checkUpstashRateLimit(clientKey);
  if (distributed) return distributed;
  return fallbackLimiter.check(clientKey);
}

export function buildRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(Math.ceil(result.resetAtMs / 1000)),
  };
  if (!result.allowed && result.retryAfterSeconds > 0) {
    headers['Retry-After'] = String(result.retryAfterSeconds);
  }
  return headers;
}
