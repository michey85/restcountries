import countriesRaw from '../data/countries.json';
import { Country } from '../types/country';

const countries: Country[] = countriesRaw as unknown as Country[];

class CountryService {
  getAll(): Country[] {
    return countries;
  }

  getByName(name: string, fullText = false): Country[] {
    const lower = name.toLowerCase();
    return countries.filter(c => {
      const common = c.name.common.toLowerCase();
      const official = c.name.official.toLowerCase();
      if (fullText) {
        return common === lower || official === lower;
      }
      return common.includes(lower) || official.includes(lower);
    });
  }

  getByCode(code: string): Country[] {
    const upper = code.toUpperCase();
    return countries.filter(c =>
      c.cca2.toUpperCase() === upper ||
      c.cca3.toUpperCase() === upper ||
      (c.ccn3 !== undefined && c.ccn3 === code) ||
      (c.cioc !== undefined && c.cioc.toUpperCase() === upper)
    );
  }

  getByCodes(codes: string[]): Country[] {
    const results: Country[] = [];
    const seen = new Set<string>();
    for (const code of codes) {
      for (const country of this.getByCode(code)) {
        if (!seen.has(country.cca3)) {
          seen.add(country.cca3);
          results.push(country);
        }
      }
    }
    return results;
  }

  getByCurrency(currency: string): Country[] {
    const lower = currency.toLowerCase();
    return countries.filter(c => {
      if (!c.currencies) return false;
      return Object.entries(c.currencies).some(
        ([key, val]) =>
          key.toLowerCase().includes(lower) ||
          val.name.toLowerCase().includes(lower)
      );
    });
  }

  getByDemonym(demonym: string): Country[] {
    const lower = demonym.toLowerCase();
    return countries.filter(c => {
      if (!c.demonyms) return false;
      return Object.values(c.demonyms).some(
        d => d.f.toLowerCase().includes(lower) || d.m.toLowerCase().includes(lower)
      );
    });
  }

  getByLanguage(lang: string): Country[] {
    const lower = lang.toLowerCase();
    return countries.filter(c => {
      if (!c.languages) return false;
      return Object.entries(c.languages).some(
        ([key, val]) =>
          key.toLowerCase().includes(lower) ||
          val.toLowerCase().includes(lower)
      );
    });
  }

  getByCapital(capital: string): Country[] {
    const lower = capital.toLowerCase();
    return countries.filter(c => {
      if (!c.capital) return false;
      return c.capital.some(cap => cap.toLowerCase().includes(lower));
    });
  }

  getByRegion(region: string): Country[] {
    const lower = region.toLowerCase();
    return countries.filter(c => c.region.toLowerCase() === lower);
  }

  getBySubregion(subregion: string): Country[] {
    const lower = subregion.toLowerCase();
    return countries.filter(c => c.subregion?.toLowerCase() === lower);
  }

  getByTranslation(translation: string): Country[] {
    const lower = translation.toLowerCase();
    return countries.filter(c => {
      if (
        c.name.common.toLowerCase().includes(lower) ||
        c.name.official.toLowerCase().includes(lower)
      ) return true;
      return Object.values(c.translations).some(
        t =>
          t.common.toLowerCase().includes(lower) ||
          t.official.toLowerCase().includes(lower)
      );
    });
  }

  getByIndependent(status: boolean): Country[] {
    return countries.filter(c => c.independent === status);
  }
}

export default new CountryService();
