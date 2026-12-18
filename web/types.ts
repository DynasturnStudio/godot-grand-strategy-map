export type ProvKind = 'land' | 'native' | 'waste' | 'void' | 'sea';

export interface Province {
  id: number;
  zh: string;
  en: string;
  kind: ProvKind;
  owner: string | null;
  area?: string;
  culture?: string;
  religion?: string;
  goods?: string;
  dev?: [number, number, number];
  terrain?: string;
  note?: string;
  km2: number;
  cx: number;
  cy: number;
  bb: [number, number, number, number];
  nb: number[];
  cap?: number;
}

export interface Country {
  tag: string;
  zh: string;
  en: string;
  color: string;
  gov: string;
  ruler: string;
  capital: string;
  overlord: string | null;
  relation: string | null;
  blurb: string;
  provs: number[];
  dev: number;
  km2: number;
  capId?: number;
}

export interface World {
  meta: {
    date: string;
    year: number;
    dataset?: string;
    wKm: number;
    hKm: number;
    hi: [number, number];
    lo: [number, number];
    nLand: number;
    nProv: number;
  };
  provinces: Province[];
  countries: Country[];
  labels?: unknown[];
  goods?: Record<string, string>;
  cultures?: Record<string, { group: string; color: string }>;
  religions?: Record<string, string>;
}
