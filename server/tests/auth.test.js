import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { config } from '../src/config.js';
import { pool } from '../src/db/pool.js';
import { account, loginAs, setupDatabase } from './helpers.js';

setupDatabase();

const register = (body) => request(app).post('/api/auth/register').send(body);
const login = (body) => request(app).post('/api/auth/login').send(body);

describe('register', () => {
  it('creates the account, logs the user in and never returns the password', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/register').send(account);
    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      name: 'Asha',
      email: account.email,
      role: 'PATIENT',
    });
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly; SameSite=Lax/);
    expect((await agent.get('/api/auth/me')).body.user.email).toBe(account.email);
  });

  it('stores a bcrypt hash instead of the password', async () => {
    await register(account);
    const { rows } = await pool.query('SELECT password_hash FROM users');
    expect(rows[0].password_hash).toMatch(/^\$2b\$10\$/);
    expect(rows[0].password_hash).not.toContain(account.password);
  });

  it('rejects an email that is already used, ignoring case and spaces', async () => {
    await register(account);
    const res = await register({ ...account, email: '  ASHA@example.com ' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('An account with this email already exists.');
  });

  it('creates only one account when the same request arrives twice', async () => {
    const results = await Promise.all([register(account), register(account)]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
  });

  it('returns a message for every invalid field', async () => {
    const res = await register({ name: ' ', email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.fields).toEqual({
      name: 'Please enter your name.',
      email: 'Please enter a valid email address.',
      password: 'Password must be at least 8 characters.',
    });
  });

  it.each([
    ['a missing body', undefined],
    ['an array body', []],
    ['a password over the bcrypt limit', { ...account, password: 'é'.repeat(37) }],
    ['an unknown role', { ...account, role: 'ADMIN' }],
    ['a null byte in the name', { ...account, name: 'a\u0000b' }],
  ])('rejects %s', async (_, body) => {
    expect((await register(body)).status).toBe(400);
  });
});

describe('login', () => {
  it('logs in with the right password and an email in any case', async () => {
    await register(account);
    const res = await login({ email: 'Asha@Example.com', password: account.password });
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Asha');
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    await register(account);
    const wrongPassword = await login({ ...account, password: 'wrong-password' });
    const unknownEmail = await login({ ...account, email: 'nobody@example.com' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual({ error: 'Incorrect email or password.' });
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });
});

describe('session', () => {
  it('ends on logout', async () => {
    const agent = await loginAs();
    expect((await agent.post('/api/auth/logout')).status).toBe(204);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it.each([
    ['get', '/api/auth/me'],
    ['get', '/api/readings'],
    ['post', '/api/readings'],
    ['put', '/api/readings/1'],
    ['delete', '/api/readings/1'],
    ['get', '/api/reports/daily?date=2026-10-15'],
  ])('requires login for %s %s', async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Please log in to continue.');
  });

  it('rejects forged, expired and deleted-user tokens', async () => {
    const agent = await loginAs();
    const { id } = (await agent.get('/api/auth/me')).body.user;
    const me = (token) => request(app).get('/api/auth/me').set('Cookie', `token=${token}`);
    const subject = String(id);

    expect((await me(jwt.sign({}, 'other-secret', { subject }))).status).toBe(401);
    expect((await me(jwt.sign({}, config.jwtSecret, { subject, expiresIn: -1 }))).status).toBe(401);

    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});

it('hides internal details when the database fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(pool, 'query').mockRejectedValue(new Error('secret connection detail'));
  const res = await login(account);
  expect(res.status).toBe(500);
  expect(res.body).toEqual({ error: 'Something went wrong. Please try again.' });
});
