import { describe, it, expect } from 'vitest';
import countryService from '../../src/services/country.service';

describe('CountryService', () => {
  describe('getAll', () => {
    it('returns all countries (at least 200)', () => {
      const result = countryService.getAll();
      expect(result.length).toBeGreaterThanOrEqual(200);
    });

    it('each entry has required fields', () => {
      const result = countryService.getAll();
      for (const c of result) {
        expect(c).toHaveProperty('name');
        expect(c).toHaveProperty('cca2');
        expect(c).toHaveProperty('cca3');
        expect(c).toHaveProperty('region');
      }
    });
  });

  describe('getByName', () => {
    it('partial match is case-insensitive', () => {
      const result = countryService.getByName('germany');
      expect(result.length).toBeGreaterThan(0);
      expect(result[0].name.common).toBe('Germany');
    });

    it('partial match works on official name', () => {
      const result = countryService.getByName('federal republic of germany');
      expect(result.length).toBeGreaterThan(0);
    });

    it('full text match requires exact common or official name', () => {
      const result = countryService.getByName('Germany', true);
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c =>
        c.name.common.toLowerCase() === 'germany' ||
        c.name.official.toLowerCase() === 'germany'
      )).toBe(true);
    });

    it('returns empty array when nothing matches', () => {
      const result = countryService.getByName('zzznomatch');
      expect(result).toEqual([]);
    });
  });

  describe('getByCode', () => {
    it('matches by cca2 (case-insensitive)', () => {
      const result = countryService.getByCode('de');
      expect(result.length).toBe(1);
      expect(result[0].name.common).toBe('Germany');
    });

    it('matches by cca3 (case-insensitive)', () => {
      const result = countryService.getByCode('DEU');
      expect(result.length).toBe(1);
      expect(result[0].name.common).toBe('Germany');
    });

    it('matches by ccn3 numeric code', () => {
      const result = countryService.getByCode('276');
      expect(result.length).toBe(1);
      expect(result[0].name.common).toBe('Germany');
    });

    it('returns empty array for unknown code', () => {
      expect(countryService.getByCode('ZZZ')).toEqual([]);
    });
  });

  describe('getByCodes', () => {
    it('returns multiple countries', () => {
      const result = countryService.getByCodes(['us', 'gb']);
      expect(result.length).toBe(2);
      const names = result.map(c => c.name.common);
      expect(names).toContain('United States');
      expect(names).toContain('United Kingdom');
    });

    it('deduplicates when same country matched by multiple codes', () => {
      const result = countryService.getByCodes(['de', 'DEU']);
      expect(result.length).toBe(1);
    });
  });

  describe('getByCurrency', () => {
    it('finds Eurozone countries by currency code', () => {
      const result = countryService.getByCurrency('eur');
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c => c.currencies && 'EUR' in c.currencies)).toBe(true);
    });

    it('returns empty array for unknown currency', () => {
      expect(countryService.getByCurrency('zzz')).toEqual([]);
    });
  });

  describe('getByDemonym', () => {
    it('finds Germany by demonym "German"', () => {
      const result = countryService.getByDemonym('German');
      expect(result.length).toBeGreaterThan(0);
      const names = result.map(c => c.name.common);
      expect(names).toContain('Germany');
    });

    it('returns empty array for unknown demonym', () => {
      expect(countryService.getByDemonym('Zzznomatch')).toEqual([]);
    });
  });

  describe('getByLanguage', () => {
    it('finds German-speaking countries', () => {
      const result = countryService.getByLanguage('german');
      expect(result.length).toBeGreaterThan(0);
      const names = result.map(c => c.name.common);
      expect(names).toContain('Germany');
      expect(names).toContain('Austria');
    });

    it('returns empty array for unknown language', () => {
      expect(countryService.getByLanguage('zzznolang')).toEqual([]);
    });
  });

  describe('getByCapital', () => {
    it('finds Germany by capital Berlin', () => {
      const result = countryService.getByCapital('berlin');
      expect(result.length).toBe(1);
      expect(result[0].name.common).toBe('Germany');
    });

    it('returns empty array for unknown capital', () => {
      expect(countryService.getByCapital('zzztown')).toEqual([]);
    });
  });

  describe('getByRegion', () => {
    it('returns all European countries', () => {
      const result = countryService.getByRegion('europe');
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c => c.region.toLowerCase() === 'europe')).toBe(true);
    });

    it('returns empty array for unknown region', () => {
      expect(countryService.getByRegion('zzzregion')).toEqual([]);
    });
  });

  describe('getBySubregion', () => {
    it('finds Western European countries', () => {
      const result = countryService.getBySubregion('western europe');
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c => c.subregion?.toLowerCase() === 'western europe')).toBe(true);
    });

    it('returns empty array for unknown subregion', () => {
      expect(countryService.getBySubregion('zzzsubregion')).toEqual([]);
    });
  });

  describe('getByTranslation', () => {
    it('finds Germany via German translation "Deutschland"', () => {
      const result = countryService.getByTranslation('deutschland');
      expect(result.length).toBeGreaterThan(0);
      const names = result.map(c => c.name.common);
      expect(names).toContain('Germany');
    });

    it('returns empty array for unknown translation', () => {
      expect(countryService.getByTranslation('zzztranslation')).toEqual([]);
    });
  });

  describe('getByIndependent', () => {
    it('returns independent countries', () => {
      const result = countryService.getByIndependent(true);
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c => c.independent === true)).toBe(true);
    });

    it('returns non-independent territories', () => {
      const result = countryService.getByIndependent(false);
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c => c.independent === false)).toBe(true);
    });
  });
});
