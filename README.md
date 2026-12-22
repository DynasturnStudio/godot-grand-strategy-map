# Shanhe Atlas — Godot Grand Strategy Map (MIT Companion)

[![License: MIT](https://img.shields.io/badge/License-MIT-d4af66.svg)](LICENSE)
[![Godot 4.8](https://img.shields.io/badge/Godot-4.8%20Forward%2B-478cbf?logo=godot-engine&logoColor=white)](https://godotengine.org/)
[![Runtime Hooks](https://img.shields.io/badge/Runtime%20Hooks-131-2ea44f)](https://docs.dynasturn.com/en/quickstart/)
[![CLI Flags](https://img.shields.io/badge/CLI%20Flags-66-2ea44f)](https://docs.dynasturn.com/en/quickstart/)
[![YouTube 4K Stress Test](https://img.shields.io/badge/YouTube-4K%20120%2B%20FPS-c4302b?logo=youtube&logoColor=white)](https://youtu.be/5W-twg-MXz0)

> **MIT-licensed companion library for teaching and prototyping.** This repository contains a lightweight Godot 4 GDScript + TypeScript toolkit for province-graph queries, BFS pathfinding, territory transfers, and a 10-province sample dataset. It is **not** the full commercial engine.

The full commercial edition, **[Shanhe Atlas](https://atlas.dynasturn.com/)**, is a **Godot 4.8 Vulkan Forward+** grand-strategy map and living-world simulation built with **100% pure GDScript and shaders** — shipping an 8K map foundation, 18 decoupled living-world simulation modules, 131 runtime hooks, 66 CLI flags, and 100% complete source code.

## Live Links

| Resource | Link |
| --- | --- |
| **Product Home** | https://atlas.dynasturn.com/ |
| **Agent & Developer API Docs (131 Hooks / 66 CLI / Schema)** | https://docs.dynasturn.com/en/quickstart/ |
| **Engineering Dev Diaries (EN / 中文)** | https://devlog.dynasturn.com/en/ · https://devlog.dynasturn.com/zh/ |
| **4K 5x Speed 120+ FPS Stress Test (YouTube)** | https://youtu.be/5W-twg-MXz0 |
| **Editions & Pre-Launch Pricing** | https://dynasturn.com/pricing |

<p align="center">
  <a href="https://atlas.dynasturn.com/">
    <img src="docs/images/world-1444-godot-showcase.png" alt="Shanhe Atlas — 8K world map running in Godot 4.8" width="100%">
  </a>
</p>

---

## Scope & Transparency: Free MIT Companion vs. Commercial Edition

| Area | This Repository (MIT Companion) | Full Commercial Edition — [Shanhe Atlas](https://atlas.dynasturn.com/) |
| --- | --- | --- |
| **License** | MIT | Commercial EULA · 100% full source delivery |
| **Engine** | Godot 4 GDScript + TypeScript helpers | Godot 4.8 Vulkan Forward+ · 100% pure GDScript & shaders |
| **Map Foundation** | 10-province sample dataset | 8K map foundation + era-agnostic JSON world data |
| **Living-World Simulation** | Province graph, BFS pathfinding, territory transfers | 18 decoupled modules: war, siege, supply, conserved economy, directed trade DAG, diplomacy, court, tech tree, fog of war, seasonal snowlines, canals |
| **Agent & Tooling API** | Sample `AtlasGameplayHooks` + scenario patcher | 131 runtime hooks, 66 CLI flags, `world.json` schema ([docs](https://docs.dynasturn.com/en/quickstart/)) |
| **Editions & Pricing** | Free (MIT) | Pre-launch editions at https://dynasturn.com/pricing |

<p align="center">
  <a href="https://atlas.dynasturn.com/">
    <img src="docs/images/world-1444-political-overview.png" alt="Shanhe Atlas — 1444 political overview" width="100%">
  </a>
</p>

---

## Reproducible Verification Tests (Zero Dependencies)

Every rule discussed in our [engineering devlogs](https://devlog.dynasturn.com/en/) is runnable locally with Node 22.18+ / Node 24+:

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
