import { isRedisReady, redis } from '../lib/redis.js';

const TTL_SECONDS = 5 * 60;

const versionKey = (userId) => `reports:${userId}:version`;

async function attempt(command) {
  try {
    return await command();
  } catch (error) {
    console.error('Report cache error:', error.message);
    return undefined;
  }
}

export async function cachedReport(userId, name, load) {
  if (!isRedisReady()) return load();

  const version = await attempt(() => redis.get(versionKey(userId)));
  if (version === undefined) return load();

  const key = `reports:${userId}:${version ?? 0}:${name}`;
  const cached = await attempt(() => redis.get(key));
  if (cached) return JSON.parse(cached);

  const report = await load();
  await attempt(() => redis.set(key, JSON.stringify(report), 'EX', TTL_SECONDS));
  return report;
}

export async function clearReports(userId) {
  if (isRedisReady()) await attempt(() => redis.incr(versionKey(userId)));
}
