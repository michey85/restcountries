import countriesRaw from '../data/countries-v2.json';
import { CountryV2 } from '../types/country';

const countries: CountryV2[] = countriesRaw as unknown as CountryV2[];

class CountryV2Service {
  getAll(): CountryV2[] {
    return countries;
  }

  getByName(name: string, fullText = false): CountryV2[] {
    const lower = name.toLowerCase();
    return countries.filter(c => {
      const n = c.name.toLowerCase();
      return fullText ? n === lower : n.includes(lower);
    });
  }

  getByCode(code: string): CountryV2[] {
    const upper = code.toUpperCase();
    return countries.filter(
      c =>
        c.alpha2Code.toUpperCase() === upper ||
        c.alpha3Code.toUpperCase() === upper
    );
  }

  getByCodes(codes: string[]): CountryV2[] {
    const results: CountryV2[] = [];
    const seen = new Set<string>();
    for (const code of codes) {
      for (const country of this.getByCode(code)) {
        if (!seen.has(country.alpha3Code)) {
          seen.add(country.alpha3Code);
          results.push(country);
        }
      }
    }
    return results;
  }

  getByCurrency(currency: string): CountryV2[] {
    const lower = currency.toLowerCase();
    return countries.filter(c => {
      if (!c.currencies) return false;
      return c.currencies.some(
        cur =>
          cur.code.toLowerCase() === lower ||
          cur.name.toLowerCase().includes(lower)
      );
    });
  }

  getByLanguage(lang: string): CountryV2[] {
    const lower = lang.toLowerCase();
    return countries.filter(c =>
      c.languages.some(
        l =>
          (l.iso639_1 ?? '').toLowerCase() === lower ||
          l.iso639_2.toLowerCase() === lower ||
          l.name.toLowerCase().includes(lower)
      )
    );
  }

  getByCapital(capital: string): CountryV2[] {
    const lower = capital.toLowerCase();
    return countries.filter(c => c.capital?.toLowerCase().includes(lower) ?? false);
  }

  getByRegion(region: string): CountryV2[] {
    const lower = region.toLowerCase();
    return countries.filter(c => c.region.toLowerCase() === lower);
  }

  getBySubregion(subregion: string): CountryV2[] {
    const lower = subregion.toLowerCase();
    return countries.filter(c => c.subregion?.toLowerCase() === lower);
  }

  getByCallingCode(callingCode: string): CountryV2[] {
    return countries.filter(c => c.callingCodes.includes(callingCode));
  }
}

export default new CountryV2Service();
