import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AtlasGameplayHooks } from '../web/hooks.ts';
import { applyScenarioPatch } from '../web/scenario_patch.ts';

const baseWorld = JSON.parse(
  readFileSync(new URL('../addons/shanhe_atlas_hooks/sample_data/europe_1444_sample.json', import.meta.url), 'utf8')
);

// ------------------------------------------------------------------
// 1. Reproduces Devlog 01: 8-case adjacent land movement rules
// ------------------------------------------------------------------
{
  const hooks = new AtlasGameplayHooks(structuredClone(baseWorld));
  const canStep = (fromName, toName) => {
    const a = hooks.getProvince(fromName);
    const b = hooks.getProvince(toName);
    if (!a || !b || a.id === b.id || a.kind !== 'land' || b.kind !== 'land') return false;
    const aSeesB = hooks.getNeighbors(a.id, true).some((n) => n.id === b.id);
    const bSeesA = hooks.getNeighbors(b.id, true).some((n) => n.id === a.id);
    return aSeesB && bSeesA;
  };

  assert.equal(canStep('Paris', 'Rouen'), true, '1. Paris -> Rouen shared land border');
  assert.equal(canStep('Rouen', 'Paris'), true, '2. Rouen -> Paris symmetric land border');
  assert.equal(canStep('Rouen', 'Caen'), true, '3. Rouen -> Caen shared land border');
  assert.equal(canStep('Caen', 'Rouen'), true, '4. Caen -> Rouen symmetric land border');
  assert.equal(canStep('Paris', 'Caen'), false, '5. Paris -> Caen must reject (no shared border)');
  assert.equal(canStep('Rouen', 'English Channel'), false, '6. Rouen -> Sea must reject');
  assert.equal(canStep('Paris', 'Paris'), false, '7. Paris -> Paris self-move must reject');
  assert.equal(hooks.findLandPath('Paris', 'London').length, 0, '8. Paris -> London sea barrier must reject');
}

// ------------------------------------------------------------------
// 2. Reproduces Devlog 02: Rouen ownership transfer + stale note audit
// ------------------------------------------------------------------
{
  const w1 = structuredClone(baseWorld);
  const resWarn = applyScenarioPatch(w1, {
    transfers: [{ province: 'Rouen', owner: 'FRA' }],
  });
  assert.equal(resWarn.staleNoteWarnings.length, 1);
  assert.equal(resWarn.staleNoteWarnings[0].province, 'Rouen');
  assert.match(resWarn.staleNoteWarnings[0].existingNote, /English rule/i);

  const w2 = structuredClone(baseWorld);
  const resClean = applyScenarioPatch(w2, {
    transfers: [{ province: 'Rouen', owner: 'FRA', note: 'Alternate start: Rouen held by France.' }],
  });
  assert.equal(resClean.staleNoteWarnings.length, 0);
  const hooks2 = new AtlasGameplayHooks(w2);
  assert.equal(hooks2.getProvince('Rouen')?.owner, 'FRA');
  assert.equal(hooks2.getProvince('Caen')?.owner, 'ENG');
  assert.equal(hooks2.computeRealmSummary('FRA')?.provinceCount, 4);
  assert.equal(hooks2.computeRealmSummary('ENG')?.provinceCount, 3);
}

// ------------------------------------------------------------------
// 3. Era-Agnostic Test: Blank Earth Sandbox + Custom 1836 Polities
// ------------------------------------------------------------------
{
  const w3 = structuredClone(baseWorld);
  const resEra = applyScenarioPatch(w3, {
    meta: { year: 1836, date: '1836-01-01', dataset: 'Custom 1836 Sandbox' },
    clearOwners: true,
    addCountries: [
      { tag: 'FRJ', en: 'July Monarchy', zh: '七月王朝', color: '#2b5797', capital: 'Paris' },
      { tag: 'BEL', en: 'Kingdom of Belgium', zh: '比利时王国', color: '#c9a227', capital: 'Bruges' },
    ],
    transfers: [
      { province: 'Paris', owner: 'FRJ', note: 'Capital of the July Monarchy.' },
      { province: 'Rouen', owner: 'FRJ', note: 'Industrial port of Normandy.' },
      { province: 'Bruges', owner: 'BEL', note: 'Flemish commercial center.' },
    ],
  });
  assert.equal(resEra.staleNoteWarnings.length, 0);
  assert.equal(w3.meta.year, 1836);
  const hooks3 = new AtlasGameplayHooks(w3);
  assert.equal(hooks3.computeRealmSummary('FRJ')?.provinceCount, 2);
  assert.equal(hooks3.computeRealmSummary('BEL')?.provinceCount, 1);
  assert.equal(hooks3.getProvince('Milan')?.owner, null, 'Unassigned provinces remain blank sandbox');
}

console.log('PASS: Devlog 01 (8 movement rules), Devlog 02 (Rouen stale-note audit), and Era-Agnostic 1836/Blank Sandbox verified.');
