import { Redis } from 'ioredis';
import { config } from '../config.js';

export const redis = config.redisUrl
  ? new Redis(config.redisUrl, {
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      commandTimeout: 500,
    })
  : null;

let reportedDown = false;

redis?.on('error', (error) => {
  if (!reportedDown) console.error('Redis is unavailable, reports are not cached:', error.message);
  reportedDown = true;
});

redis?.on('ready', () => {
  reportedDown = false;
});

export const isRedisReady = () => redis?.status === 'ready';
