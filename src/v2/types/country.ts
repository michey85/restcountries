export interface CountryV2Currency {
  code: string;
  name: string;
  symbol: string;
}

export interface CountryV2Language {
  iso639_1?: string;
  iso639_2: string;
  name: string;
  nativeName?: string;
}

export interface CountryV2RegionalBloc {
  acronym: string;
  name: string;
  otherAcronyms?: string[];
  otherNames?: string[];
}

export interface CountryV2 {
  name: string;
  topLevelDomain: string[];
  alpha2Code: string;
  alpha3Code: string;
  callingCodes: string[];
  capital?: string;
  altSpellings: string[];
  region: string;
  subregion?: string;
  population: number;
  latlng?: number[];
  demonym: string;
  area?: number;
  gini?: number | null;
  timezones: string[];
  borders?: string[];
  nativeName?: string;
  numericCode?: string | number;
  currencies?: CountryV2Currency[];
  languages: CountryV2Language[];
  translations: Record<string, string>;
  flag: string;
  regionalBlocs?: CountryV2RegionalBloc[];
  cioc?: string;
  independent?: boolean;
  flags?: { svg?: string; png?: string };
  maps?: { gmaps?: string; openstreetmap?: string };
}
