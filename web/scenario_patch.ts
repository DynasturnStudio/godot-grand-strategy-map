/**
 * Shanhe Atlas — MIT Era-Agnostic Scenario Patcher & Stale-Note Auditor (TypeScript).
 *
 * Demonstrates how the same province graph supports:
 * 1. Historical edits (transfers, country colors/rulers, province notes)
 * 2. Automatic `staleNoteWarnings` when a province changes owner without updating its prose `note`
 * 3. Full era switches (`meta.year`, `clearOwners`, `addCountries`) or blank-Earth sandboxes
 */
import type { Country, Province, World } from './types.ts';

export interface ScenarioPatch {
  meta?: Partial<World['meta']>;
  clearOwners?: boolean;
  addCountries?: Array<Partial<Country> & { tag: string }>;
  countries?: Record<string, Partial<Country>>;
  provinces?: Record<string, Partial<Province>>;
  transfers?: Array<{ province: number | string; owner: string | null; note?: string }>;
}

export interface StaleNoteWarning {
  provinceId: number;
  province: string;
  previousOwner: string;
  newOwner: string | null;
  existingNote: string;
  hint: string;
}

export interface PatchResult {
  applied: number;
  changes: string[];
  staleNoteWarnings: StaleNoteWarning[];
}

function findProvince(world: World, idOrName: number | string): Province | null {
  if (typeof idOrName === 'number') return world.provinces.find((p) => p.id === idOrName) ?? null;
  const q = idOrName.trim().toLowerCase();
  if (/^\d+$/.test(q)) return world.provinces.find((p) => p.id === Number(q)) ?? null;
  return world.provinces.find((p) => p.en.toLowerCase() === q || p.zh.toLowerCase() === q) ?? null;
}

export function applyScenarioPatch(world: World, patch: ScenarioPatch): PatchResult {
  const byTag = new Map(world.countries.map((c) => [c.tag, c]));
  const changes: string[] = [];
  const staleNoteWarnings: StaleNoteWarning[] = [];

  if (patch.meta) {
    Object.assign(world.meta, patch.meta);
    changes.push(`meta:${world.meta.year ?? ''}`);
  }

  if (patch.clearOwners) {
    for (const p of world.provinces) {
      if (p.kind === 'land' || p.kind === 'native') p.owner = null;
    }
    changes.push('clearOwners:all');
  }

  for (const entry of patch.addCountries || []) {
    const existing = byTag.get(entry.tag);
    if (existing) {
      Object.assign(existing, entry);
      changes.push(`country:update:${entry.tag}`);
    } else {
      const created: Country = {
        tag: entry.tag,
        en: entry.en || entry.tag,
        zh: entry.zh || entry.en || entry.tag,
        color: entry.color || '#6c7a89',
        gov: entry.gov || 'Custom Realm',
        ruler: entry.ruler || '',
        capital: entry.capital || '',
        overlord: entry.overlord ?? null,
        relation: entry.relation ?? null,
        blurb: entry.blurb || '',
        provs: [],
        dev: 0,
        km2: 0,
      };
      world.countries.push(created);
      byTag.set(created.tag, created);
      changes.push(`country:add:${created.tag}`);
    }
  }

  for (const [tag, fields] of Object.entries(patch.countries || {})) {
    const c = byTag.get(tag);
    if (!c) throw new Error(`Unknown country tag: ${tag}`);
    Object.assign(c, fields);
    changes.push(`country:${tag}`);
  }

  const noteUpdatedIds = new Set<number>();
  for (const [key, fields] of Object.entries(patch.provinces || {})) {
    const p = findProvince(world, key);
    if (!p) throw new Error(`Unknown province: ${key}`);
    Object.assign(p, fields);
    if ('note' in fields) noteUpdatedIds.add(p.id);
    changes.push(`province:${p.id}:${p.en}`);
  }

  for (const tr of patch.transfers || []) {
    const p = findProvince(world, tr.province);
    if (!p) throw new Error(`Unknown transfer province: ${tr.province}`);
    if (p.kind === 'sea' || p.kind === 'void') throw new Error(`Cannot transfer non-land province: ${p.en}`);
    if (tr.owner !== null && !byTag.has(tr.owner)) throw new Error(`Unknown owner tag: ${tr.owner}`);
    const prev = p.owner;
    p.owner = tr.owner;
    if ('note' in tr) {
      p.note = tr.note;
      noteUpdatedIds.add(p.id);
    } else if (prev && prev !== tr.owner && p.note && !noteUpdatedIds.has(p.id)) {
      staleNoteWarnings.push({
        provinceId: p.id,
        province: p.en,
        previousOwner: prev,
        newOwner: tr.owner,
        existingNote: p.note,
        hint: `Province ${p.en} changed owner (${prev} -> ${tr.owner}) while its prose note was not updated.`,
      });
    }
    changes.push(`transfer:${p.en}(${prev}->${tr.owner})`);
  }

  for (const c of world.countries) {
    c.provs = [];
    c.dev = 0;
    c.km2 = 0;
  }
  for (const p of world.provinces) {
    if (!p.owner) continue;
    const c = byTag.get(p.owner);
    if (!c) continue;
    c.provs.push(p.id);
    if (p.dev) c.dev += p.dev[0] + p.dev[1] + p.dev[2];
    c.km2 += p.km2 || 0;
  }
  for (const c of world.countries) c.km2 = Math.round(c.km2);

  return { applied: changes.length, changes, staleNoteWarnings };
}
