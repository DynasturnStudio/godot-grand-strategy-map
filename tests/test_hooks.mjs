import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AtlasGameplayHooks } from '../web/hooks.ts';

const world = JSON.parse(
  readFileSync(new URL('../addons/shanhe_atlas_hooks/sample_data/europe_1444_sample.json', import.meta.url), 'utf8')
);
const hooks = new AtlasGameplayHooks(world);

// 1. Bilingual province & country lookup
const paris = hooks.getProvince('Paris');
assert.ok(paris && paris.id === 101);
assert.equal(hooks.getProvince('巴黎')?.id, 101);
assert.equal(hooks.getProvince(101)?.en, 'Paris');
assert.equal(hooks.getCountry('FRA')?.capital, 'Paris');

// 2. Shared neighbors (land-only vs sea-inclusive)
const rouenLandNbs = hooks.getNeighbors(102, true).map((p) => p.en).sort();
assert.deepEqual(rouenLandNbs, ['Caen', 'Calais', 'Paris']);
const rouenAllNbs = hooks.getNeighbors(102, false).map((p) => p.en).sort();
assert.ok(rouenAllNbs.includes('English Channel'));

// 3. BFS land pathfinding + military access filter + sea barrier
const route = hooks.findLandPath('Paris', 'Caen').map((p) => p.en);
assert.deepEqual(route, ['Paris', 'Rouen', 'Caen']);
assert.deepEqual(hooks.findLandPath('Paris', 'London'), []);
const fraBurOnly = hooks.findLandPath('Paris', 'Milan', new Set(['FRA', 'BUR'])).map((p) => p.en);
assert.deepEqual(fraBurOnly, ['Paris', 'Dijon', 'Milan']);
const fraOnlyBlocked = hooks.findLandPath('Paris', 'Milan', new Set(['FRA']));
assert.deepEqual(fraOnlyBlocked, []);

// 4. Runtime province transfer & realm recalculation
const beforeFra = hooks.computeRealmSummary('FRA');
const beforeEng = hooks.computeRealmSummary('ENG');
assert.equal(beforeFra?.provinceCount, 3);
assert.equal(beforeFra?.totalDev, 37);
assert.deepEqual(beforeFra?.borderCountries, ['BUR', 'ENG']);

assert.equal(hooks.transferProvince('English Channel', 'FRA'), false);
assert.equal(hooks.transferProvince('Rouen', 'FRA'), true);

const afterFra = hooks.computeRealmSummary('FRA');
const afterEng = hooks.computeRealmSummary('ENG');
assert.equal(afterFra?.provinceCount, 4);
assert.equal(afterFra?.totalDev, 48);
assert.equal(afterEng?.provinceCount, beforeEng.provinceCount - 1);
assert.equal(afterEng?.totalDev, beforeEng.totalDev - 11);

// 5. Selection event subscription
let picked = null;
const unsub = hooks.onProvinceSelected((p) => { picked = p?.en ?? null; });
hooks.emitProvinceSelected(paris);
assert.equal(picked, 'Paris');
unsub();
hooks.emitProvinceSelected(null);
assert.equal(picked, 'Paris');

console.log('PASS: All 7 AtlasGameplayHooks contracts verified on 1444 Europe sample.');
