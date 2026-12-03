import { v4 as uuidv4 } from "uuid";
import { redisClient } from "../config/redis";

// Types 
export interface SlidingWindowOptions {
  key: string;
  limit: number;
  windowMs: number;
}

export interface SlidingWindowResult {
  allowed: boolean;
  count: number;
  remaining: number;
  resetMs: number;
}

// sliding window check
export async function checkSlidingWindow({
  key,
  limit,
  windowMs,
}: SlidingWindowOptions): Promise<SlidingWindowResult> {
  const client = redisClient;

  const now = Date.now();
  const windowStart = now - windowMs;
  const requestId = `${now}-${uuidv4()}`;

  const pipeline = client.multi();
  pipeline.zRemRangeByScore(key, "-inf", windowStart);
  pipeline.zCard(key);
  pipeline.zAdd(key, { score: now, value: requestId });
  pipeline.expire(key, Math.ceil(windowMs / 1000) + 1);

  const results = await pipeline.exec();
  // results = [removeResult, countBeforeAdd, addResult, expireResult]
  const countBeforeAdd = Number(results[1] as unknown) || 0;

  const count = countBeforeAdd + 1;
  const allowed = countBeforeAdd < limit;
  const remaining = Math.max(0, limit - count);

  const oldest = await client.zRangeWithScores(key, 0, 0);
  const resetMs =
    oldest.length > 0 ? Number(oldest[0].score) + windowMs : now + windowMs;

  if (!allowed) {
    await client.zRem(key, requestId);
  }

  return {
    allowed,
    count: allowed ? count : countBeforeAdd,
    remaining,
    resetMs,
  };
}
