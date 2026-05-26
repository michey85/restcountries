import { describe, it, expect } from 'vitest';
import service from '../../../src/v2/services/country.service';

describe('CountryV2Service.getAll', () => {
  it('returns a non-empty array', () => {
    const result = service.getAll();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(200);
  });
});

describe('CountryV2Service.getByName', () => {
  it('finds Germany by partial lowercase name', () => {
    const result = service.getByName('germany');
    expect(result.some(c => c.name === 'Germany')).toBe(true);
  });

  it('returns empty array for unknown name', () => {
    expect(service.getByName('zzznomatch')).toHaveLength(0);
  });

  it('fullText=true requires exact match', () => {
    const result = service.getByName('Germany', true);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Germany');
  });

  it('partial match without fullText', () => {
    const result = service.getByName('Germ');
    expect(result.some(c => c.name === 'Germany')).toBe(true);
  });
});

describe('CountryV2Service.getByCode', () => {
  it('finds Germany by alpha2Code "DE"', () => {
    expect(service.getByCode('DE')[0].name).toBe('Germany');
  });

  it('finds Germany by alpha3Code "DEU"', () => {
    expect(service.getByCode('DEU')[0].name).toBe('Germany');
  });

  it('is case-insensitive', () => {
    expect(service.getByCode('de')[0].name).toBe('Germany');
  });

  it('returns empty array for unknown code', () => {
    expect(service.getByCode('ZZZ')).toHaveLength(0);
  });
});

describe('CountryV2Service.getByCodes', () => {
  it('returns multiple countries', () => {
    const result = service.getByCodes(['US', 'GB']);
    const names = result.map(c => c.name);
    expect(names).toContain('United States of America');
    expect(names).toContain('United Kingdom of Great Britain and Northern Ireland');
  });

  it('deduplicates when the same code appears twice', () => {
    const result = service.getByCodes(['DE', 'DE']);
    expect(result.filter(c => c.name === 'Germany')).toHaveLength(1);
  });
});

describe('CountryV2Service.getByCurrency', () => {
  it('finds Eurozone countries by code EUR', () => {
    const result = service.getByCurrency('EUR');
    expect(result.some(c => c.name === 'Germany')).toBe(true);
  });

  it('finds countries by partial currency name "euro"', () => {
    const result = service.getByCurrency('euro');
    expect(result.some(c => c.name === 'Germany')).toBe(true);
  });

  it('returns empty array for unknown currency', () => {
    expect(service.getByCurrency('ZZZNOTREAL')).toHaveLength(0);
  });
});

describe('CountryV2Service.getByLanguage', () => {
  it('finds Germany by iso639_2 "deu"', () => {
    expect(service.getByLanguage('deu').some(c => c.name === 'Germany')).toBe(true);
  });

  it('finds Germany by iso639_1 "de"', () => {
    expect(service.getByLanguage('de').some(c => c.name === 'Germany')).toBe(true);
  });

  it('finds Germany by language name "German"', () => {
    expect(service.getByLanguage('German').some(c => c.name === 'Germany')).toBe(true);
  });
});

describe('CountryV2Service.getByCapital', () => {
  it('finds Germany by exact capital "Berlin"', () => {
    expect(service.getByCapital('Berlin')[0].name).toBe('Germany');
  });

  it('partial match on capital', () => {
    expect(service.getByCapital('berl').some(c => c.name === 'Germany')).toBe(true);
  });
});

describe('CountryV2Service.getByRegion', () => {
  it('returns European countries', () => {
    expect(service.getByRegion('Europe').some(c => c.name === 'Germany')).toBe(true);
  });
});

describe('CountryV2Service.getBySubregion', () => {
  it('returns Central European countries', () => {
    expect(service.getBySubregion('Central Europe').some(c => c.name === 'Germany')).toBe(true);
  });
});

describe('CountryV2Service.getByCallingCode', () => {
  it('finds Germany by calling code "49"', () => {
    expect(service.getByCallingCode('49').some(c => c.name === 'Germany')).toBe(true);
  });

  it('returns empty array for unknown calling code', () => {
    expect(service.getByCallingCode('9999')).toHaveLength(0);
  });
});
