import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../../src/v2/app';

describe('GET /v2/all', () => {
  it('returns 200 and a non-empty array', async () => {
    const res = await request(app).get('/v2/all');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(200);
  });

  it('v2 country has flat name string (not an object)', async () => {
    const res = await request(app).get('/v2/all');
    expect(typeof res.body[0].name).toBe('string');
  });

  it('?fields= filters response keys', async () => {
    const res = await request(app).get('/v2/all?fields=name,capital');
    expect(res.status).toBe(200);
    const first = res.body[0];
    expect(Object.keys(first).some(k => k !== 'name' && k !== 'capital')).toBe(false);
  });
});

describe('v2 does not serve v3.1 routes', () => {
  it('returns 404 for /v3.1/all on the v2 app', async () => {
    const res = await request(app).get('/v3.1/all');
    expect(res.status).toBe(404);
  });
});
