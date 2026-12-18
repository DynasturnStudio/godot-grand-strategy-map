# Grand Strategy Map Gameplay Hooks for Godot 4 & TypeScript

[![License: MIT](https://img.shields.io/badge/License-MIT-d4af66.svg)](LICENSE)
[![Engine: Godot 4](https://img.shields.io/badge/Godot-4.x%20(Forward%2B)-478cbf.svg)](addons/shanhe_atlas_hooks/plugin.cfg)
[![Live WebGL2 Demo](https://img.shields.io/badge/Live%20Demo-1%2C045%20Provinces-2f855a.svg)](https://atlas.dynasturn.com/demo/)
[![YouTube 32s Footage](https://img.shields.io/badge/YouTube-32s%20Engine%20Footage-c4302b.svg)](https://www.youtube.com/watch?v=Wf7H8ew99_4)

> **MIT-licensed Godot 4 addon + mirrored TypeScript province-graph hooks and era-agnostic scenario patcher** for grand strategy prototypes: BFS land pathfinding, shared-border queries, runtime ownership transfers, automatic stale-description checks, and custom era / blank-sandbox resets.
>
> Open-source companion to **[Shanhe Atlas](https://atlas.dynasturn.com/)**, an **era-agnostic 1,045-province Earth map foundation** for Godot 4 (Forward+) and Three.js WebGL2 (ships with **1444** as the default reference scenario; all political borders, polities, and dates are JSON-driven).

<p align="center">
  <a href="https://atlas.dynasturn.com/demo/">
    <img src="docs/images/world-1444-godot-showcase.png" alt="Shanhe Atlas running in Godot 4 Forward+ with 3D parchment relief shading" width="100%">
  </a>
</p>

## Live Links & Technical Reference

| Resource | Link |
| --- | --- |
| **Free Browser WebGL2 Demo (1,045 provinces, 6 map modes)** | https://atlas.dynasturn.com/demo/ |
| **Engineering Devlogs (EN / 中文开发日志)** | https://atlas.dynasturn.com/devlog/ · https://atlas.dynasturn.com/devlog/zh/ |
| **32-Second Real Engine Footage (YouTube HD)** | https://www.youtube.com/watch?v=Wf7H8ew99_4 |
| **Technical Reference, File Inventory & Known Boundaries** | https://atlas.dynasturn.com/for-agents/ · [`catalog.json`](https://atlas.dynasturn.com/catalog.json) |
| **Full Dual-Engine Kit (itch.io · $9.90 one-time)** | https://dynasturn.itch.io/shanhe-atlas |
| **中文爱发电一次买断（微信 / 支付宝 · ¥60）** | https://afdian.com/item/a85dee4efad811f18f9e52540083324c |

---

## Scope & Transparency: Free MIT Repo vs. Full Commercial Kit

Writing a province-graph query layer (`get_neighbors`, BFS `find_land_path`, `transfer_province`) or a JSON patch script is straightforward — so the entire `AtlasGameplayHooks` addon, TypeScript mirror, era-switch patcher, and devlog verification tests live here under the MIT license.

The optional commercial kit (`Shanhe-Atlas-v2.2.zip`, 109 files, 73.8 MB) is specifically for teams who want to skip weeks of cartographic shader tuning and global province authoring:
- **Era-Agnostic Physical Earth Base**: 1,045 land provinces, 134 sea zones, elevation heightmap, baked fragment relief/AO parchment shader, SDF coastlines, and pixel-exact ID picking — none of which are hardcoded to 1444. Use the bundled 1444 dataset as-is, clear ownership into a blank Earth sandbox, or load custom polities for any historical or fictional era via JSON patches.
- **Cartographic Rendering Stack**: 3D vertex elevation displacement + fragment-level relief/AO parchment wash, calm ocean shader, 30° narrow-FOV tabletop camera, and bilingual EN/ZH curved serif ink lettering atlas across 6 synced map modes (`Political`, `Terrain`, `Culture`, `Religion`, `Trade Goods`, `Development`).
- **Source Protection Note**: To prevent trivial `.pck` unpacking of commercial shaders and terrain data, the Godot 4 source edition and binary `.pak` maps are distributed only inside the commercial archive (not as a standalone compiled `.exe` demo). Evaluate the visual rendering and 6 map modes directly in the free browser WebGL2 demo and 32-second native Godot 4 footage above.

| Capability | This Repo (Free · MIT) | Full [Shanhe Atlas Kit](https://dynasturn.itch.io/shanhe-atlas) ($9.90 / ¥60) |
| --- | --- | --- |
| `AtlasGameplayHooks` (GDScript + TypeScript) | Included (MIT) | Included (identical API) |
| Era-Agnostic Scenario Patcher + Stale-Note Audit | Included (MIT, `web/scenario_patch.ts`) | Included (`tools/patch-world.mjs` synced across Godot & Web) |
| Province / Sea Graph Dataset | 10-province 1444 Western Europe sample | 1,045 land provinces + 134 sea zones (1444 default + custom eras) |
| 3D Relief Parchment Shader + SDF Coastlines + 6 Map Modes | — | Full Godot 4 (Forward+) & Three.js GLSL source |
| Bilingual EN/ZH Terrain-Anchored Serif Lettering Atlas | — | Full global curved lettering atlas + rebuild script |

<p align="center">
  <img src="docs/images/world-1444-political-overview.png" alt="1,045-province Earth map overview with 1444 reference scenario" width="100%">
</p>

---

## Reproducible Verification Tests (Zero Dependencies)

Every rule discussed in our [engineering devlogs](https://atlas.dynasturn.com/devlog/) is runnable locally with Node 22.18+ / Node 24+:

```bash
node tests/test_hooks.mjs
node tests/test_devlog_cases.mjs
```

`tests/test_devlog_cases.mjs` directly verifies:
1. **8 adjacent land movement checks** (shared borders symmetric, non-adjacent rejected, sea zones rejected, self-moves rejected, sea-barrier pathfinding returns empty).
2. **Ownership transfer + stale prose `note` audit**: transferring `Rouen` (`ENG -> FRA`) without updating its historical `note` emits an explicit `staleNoteWarnings` item; updating `note` clears the warning.
3. **Era switch & blank sandbox**: `clearOwners: true` + `addCountries` + `meta.year = 1836` cleanly assigns custom polities (`FRJ`, `BEL`) while leaving unassigned provinces blank.

---

## Quick Start — Godot 4 (GDScript)

1. Copy `addons/shanhe_atlas_hooks/` into your Godot 4 project's `res://addons/` folder (or install from Godot Asset Library once approved).
2. Enable **Shanhe Atlas Gameplay Hooks** under `Project -> Project Settings -> Plugins` (or reference `class_name AtlasGameplayHooks` directly).

```gdscript
var hooks := AtlasGameplayHooks.from_json_file(
    "res://addons/shanhe_atlas_hooks/sample_data/europe_1444_sample.json"
)

# Shortest land path (BFS), respecting sea barriers & optional military access
var route := hooks.find_land_path("Paris", "Caen")
# -> [Paris, Rouen, Caen]

var access_route := hooks.find_land_path("Paris", "Milan", ["FRA", "BUR"])
# -> [Paris, Dijon, Milan]

# Transfer province ownership at runtime & recalculate country totals
hooks.transfer_province("Rouen", "FRA")
var fra := hooks.compute_realm_summary("FRA")
```

Run the included headless Godot 4 check:

```bash
godot --headless -s addons/shanhe_atlas_hooks/demo/SampleHarness.gd
```

---

## Quick Start — TypeScript

```ts
import world from './addons/shanhe_atlas_hooks/sample_data/europe_1444_sample.json' with { type: 'json' };
import { AtlasGameplayHooks } from './web/hooks.ts';
import { applyScenarioPatch } from './web/scenario_patch.ts';

const patchResult = applyScenarioPatch(world, {
  meta: { year: 1836, date: '1836-01-01' },
  addCountries: [{ tag: 'FRJ', en: 'July Monarchy', zh: '七月王朝', color: '#2b5797' }],
  transfers: [{ province: 'Rouen', owner: 'FRJ', note: '1836 Normandy port.' }],
});
console.log(patchResult.staleNoteWarnings); // []

const hooks = new AtlasGameplayHooks(world);
console.log(hooks.findLandPath('Paris', 'Caen').map((p) => p.en));
```

---

## Mirrored API Surface (Godot 4 & TypeScript)

| Capability | Godot 4 (`GameplayHooks.gd`) | Web (`web/hooks.ts`) |
| --- | --- | --- |
| Lookup by ID / EN / ZH name | `get_province(id_or_name)` | `getProvince(idOrName)` |
| Country lookup by tag | `get_country(tag)` | `getCountry(tag)` |
| List realm provinces | `list_provinces_by_owner(tag)` | `listProvincesByOwner(tag)` |
| Shared border neighbors | `get_neighbors(id, land_only)` | `getNeighbors(id, landOnly)` |
| BFS land pathfinding + access | `find_land_path(from, to, allowed)` | `findLandPath(from, to, allowed)` |
| Runtime province transfer | `transfer_province(id, new_tag)` | `transferProvince(id, newTag)` |
| Realm totals & rival borders | `compute_realm_summary(tag)` | `computeRealmSummary(tag)` |

## License

All code, sample data, and tests in this repository are licensed under the [MIT License](LICENSE).
