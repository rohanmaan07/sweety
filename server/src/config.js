import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

const isTest = process.env.NODE_ENV === 'test';

export const config = {
  port: Number(process.env.PORT) || 4000,
  databaseUrl: required(isTest ? 'TEST_DATABASE_URL' : 'DATABASE_URL'),
  redisUrl: process.env[isTest ? 'TEST_REDIS_URL' : 'REDIS_URL'] || null,
  jwtSecret: required('JWT_SECRET'),
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
};
