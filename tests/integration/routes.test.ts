import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/app';

describe('GET /v3.1/all', () => {
  it('returns 200 and a non-empty array', async () => {
    const res = await request(app).get('/v3.1/all');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(200);
  });

  it('?fields= filters response keys', async () => {
    const res = await request(app).get('/v3.1/all?fields=name,capital');
    expect(res.status).toBe(200);
    const first = res.body[0];
    expect(Object.keys(first)).toEqual(expect.arrayContaining(['name', 'capital']));
    expect(Object.keys(first).some(k => k !== 'name' && k !== 'capital')).toBe(false);
  });
});

describe('GET /v3.1/name/:name', () => {
  it('finds Germany by partial name', async () => {
    const res = await request(app).get('/v3.1/name/germany');
    expect(res.status).toBe(200);
    expect(res.body[0].name.common).toBe('Germany');
  });

  it('returns 404 for unknown name', async () => {
    const res = await request(app).get('/v3.1/name/zzznomatch');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ status: 404, message: 'Not Found' });
  });

  it('?fullText=true does exact match', async () => {
    const res = await request(app).get('/v3.1/name/Germany?fullText=true');
    expect(res.status).toBe(200);
    expect(res.body[0].name.common).toBe('Germany');
  });
});

describe('GET /v3.1/alpha/:code', () => {
  it('finds Germany by cca2 "de"', async () => {
    const res = await request(app).get('/v3.1/alpha/de');
    expect(res.status).toBe(200);
    expect(res.body[0].name.common).toBe('Germany');
  });

  it('finds Germany by cca3 "DEU"', async () => {
    const res = await request(app).get('/v3.1/alpha/DEU');
    expect(res.status).toBe(200);
    expect(res.body[0].name.common).toBe('Germany');
  });

  it('returns 404 for unknown code', async () => {
    const res = await request(app).get('/v3.1/alpha/ZZZ');
    expect(res.status).toBe(404);
  });
});

describe('GET /v3.1/alpha?codes=', () => {
  it('returns multiple countries', async () => {
    const res = await request(app).get('/v3.1/alpha?codes=us,gb');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    const names = res.body.map((c: { name: { common: string } }) => c.name.common);
    expect(names).toContain('United States');
    expect(names).toContain('United Kingdom');
  });

  it('returns 400 when codes param is missing', async () => {
    const res = await request(app).get('/v3.1/alpha');
    expect(res.status).toBe(400);
  });
});

describe('GET /v3.1/currency/:currency', () => {
  it('finds Eurozone countries by EUR', async () => {
    const res = await request(app).get('/v3.1/currency/eur');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('returns 404 for unknown currency', async () => {
    const res = await request(app).get('/v3.1/currency/zzz');
    expect(res.status).toBe(404);
  });
});

describe('GET /v3.1/demonym/:demonym', () => {
  it('finds countries by demonym "German"', async () => {
    const res = await request(app).get('/v3.1/demonym/German');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('GET /v3.1/lang/:lang', () => {
  it('finds German-speaking countries', async () => {
    const res = await request(app).get('/v3.1/lang/german');
    expect(res.status).toBe(200);
    const names = res.body.map((c: { name: { common: string } }) => c.name.common);
    expect(names).toContain('Germany');
  });
});

describe('GET /v3.1/capital/:capital', () => {
  it('finds Germany by capital Berlin', async () => {
    const res = await request(app).get('/v3.1/capital/berlin');
    expect(res.status).toBe(200);
    expect(res.body[0].name.common).toBe('Germany');
  });
});

describe('GET /v3.1/region/:region', () => {
  it('returns European countries', async () => {
    const res = await request(app).get('/v3.1/region/europe');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('GET /v3.1/subregion/:subregion', () => {
  it('returns Western European countries', async () => {
    const res = await request(app).get('/v3.1/subregion/western%20europe');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('GET /v3.1/translation/:translation', () => {
  it('finds Germany via "deutschland"', async () => {
    const res = await request(app).get('/v3.1/translation/deutschland');
    expect(res.status).toBe(200);
    const names = res.body.map((c: { name: { common: string } }) => c.name.common);
    expect(names).toContain('Germany');
  });
});

describe('GET /v3.1/independent', () => {
  it('returns independent countries when status=true', async () => {
    const res = await request(app).get('/v3.1/independent?status=true');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('returns 400 when status param is missing', async () => {
    const res = await request(app).get('/v3.1/independent');
    expect(res.status).toBe(400);
  });
});

describe('Unknown routes', () => {
  it('returns 404 for unmatched path', async () => {
    const res = await request(app).get('/v3.1/unknown');
    expect(res.status).toBe(404);
  });
});
