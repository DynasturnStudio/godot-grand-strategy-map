/**
 * Shanhe Atlas — MIT Grand Strategy Gameplay Extension Hooks (TypeScript / Three.js).
 *
 * Mirrored 1:1 with `addons/shanhe_atlas_hooks/GameplayHooks.gd` for Godot 4.
 * Works with the bundled 1444 Europe sample and the full 1,045-province
 * Shanhe Atlas World 1444 dual-engine kit (https://atlas.dynasturn.com/demo/).
 */
import type { Country, Province, World } from './types.ts';

export interface RealmSummary {
  tag: string;
  nameEn: string;
  nameZh: string;
  provinceCount: number;
  totalDev: number;
  totalKm2: number;
  borderCountries: string[];
}

export class AtlasGameplayHooks {
  readonly world: World;
  private readonly byId: Map<number, Province>;
  private readonly byTag: Map<string, Country>;
  private readonly selectionListeners: Array<(p: Province | null) => void> = [];

  constructor(world: World) {
    this.world = world;
    this.byId = new Map(world.provinces.map((p) => [p.id, p]));
    this.byTag = new Map(world.countries.map((c) => [c.tag, c]));
  }

  getProvince(idOrName: number | string): Province | null {
    if (typeof idOrName === 'number') return this.byId.get(idOrName) ?? null;
    const q = idOrName.trim().toLowerCase();
    if (/^\d+$/.test(q)) return this.byId.get(Number(q)) ?? null;
    for (const p of this.world.provinces) {
      if (p.en.toLowerCase() === q || p.zh.toLowerCase() === q) return p;
    }
    return null;
  }

  getCountry(tag: string): Country | null {
    return this.byTag.get(tag) ?? null;
  }

  listProvincesByOwner(tag: string): Province[] {
    return this.world.provinces.filter((p) => p.owner === tag);
  }

  getNeighbors(provinceId: number, landOnly = true): Province[] {
    const p = this.byId.get(provinceId);
    if (!p) return [];
    const out: Province[] = [];
    for (const nid of p.nb || []) {
      const nb = this.byId.get(nid);
      if (!nb) continue;
      if (landOnly && nb.kind !== 'land') continue;
      out.push(nb);
    }
    return out;
  }

  /**
   * Shortest shared-border path between two land provinces (BFS).
   * Example: findLandPath('Paris', 'Caen') -> [Paris, Rouen, Caen].
   */
  findLandPath(from: number | string, to: number | string, allowedOwners?: Set<string>): Province[] {
    const start = this.getProvince(from);
    const goal = this.getProvince(to);
    if (!start || !goal || start.kind !== 'land' || goal.kind !== 'land') return [];
    const queue: number[][] = [[start.id]];
    const seen = new Set<number>([start.id]);
    while (queue.length > 0) {
      const path = queue.shift()!;
      const cur = path[path.length - 1];
      if (cur === goal.id) return path.map((id) => this.byId.get(id)!);
      for (const nb of this.getNeighbors(cur, true)) {
        if (seen.has(nb.id)) continue;
        if (allowedOwners && nb.owner && !allowedOwners.has(nb.owner) && nb.id !== goal.id) continue;
        seen.add(nb.id);
        queue.push([...path, nb.id]);
      }
    }
    return [];
  }

  /** Transfer a land province to a new polity tag and recalculate country totals in place. */
  transferProvince(idOrName: number | string, newOwnerTag: string | null): boolean {
    const p = this.getProvince(idOrName);
    if (!p || p.kind === 'sea' || p.kind === 'void') return false;
    if (newOwnerTag !== null && !this.byTag.has(newOwnerTag)) return false;
    const oldTag = p.owner;
    if (oldTag === newOwnerTag) return true;
    p.owner = newOwnerTag;
    this.recomputeCountry(oldTag);
    this.recomputeCountry(newOwnerTag);
    return true;
  }

  computeRealmSummary(tag: string): RealmSummary | null {
    const c = this.byTag.get(tag);
    if (!c) return null;
    const provs = this.listProvincesByOwner(tag);
    const borders = new Set<string>();
    for (const p of provs) {
      for (const nb of this.getNeighbors(p.id, true)) {
        if (nb.owner && nb.owner !== tag) borders.add(nb.owner);
      }
    }
    return {
      tag: c.tag,
      nameEn: c.en,
      nameZh: c.zh,
      provinceCount: provs.length,
      totalDev: c.dev,
      totalKm2: Math.round(c.km2),
      borderCountries: [...borders].sort(),
    };
  }

  onProvinceSelected(listener: (p: Province | null) => void): () => void {
    this.selectionListeners.push(listener);
    return () => {
      const idx = this.selectionListeners.indexOf(listener);
      if (idx >= 0) this.selectionListeners.splice(idx, 1);
    };
  }

  emitProvinceSelected(p: Province | null): void {
    for (const fn of this.selectionListeners) fn(p);
  }

  private recomputeCountry(tag: string | null): void {
    if (!tag) return;
    const c = this.byTag.get(tag);
    if (!c) return;
    const owned = this.listProvincesByOwner(tag);
    c.provs = owned.map((x) => x.id);
    c.dev = owned.reduce((acc, x) => acc + (x.dev ? x.dev[0] + x.dev[1] + x.dev[2] : 0), 0);
    c.km2 = Math.round(owned.reduce((acc, x) => acc + (x.km2 || 0), 0));
  }
}
