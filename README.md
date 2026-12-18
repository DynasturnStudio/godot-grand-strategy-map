# Grand Strategy Map Gameplay Hooks for Godot 4 & TypeScript (1444 Starter)

[![License: MIT](https://img.shields.io/badge/License-MIT-d4af66.svg)](LICENSE)
[![Engine: Godot 4](https://img.shields.io/badge/Godot-4.x%20(Forward%2B)-478cbf.svg)](addons/shanhe_atlas_hooks/plugin.cfg)
[![Live WebGL2 Demo](https://img.shields.io/badge/Live%20Demo-1%2C045%20Provinces-2f855a.svg)](https://atlas.dynasturn.com/demo/)
[![YouTube 32s Showcase](https://img.shields.io/badge/YouTube-32s%20Engine%20Footage-c4302b.svg)](https://www.youtube.com/watch?v=Wf7H8ew99_4)

> **MIT open-source Godot 4 addon + mirrored TypeScript hooks** for Paradox-style grand strategy province maps: BFS land pathfinding, military-access routing, shared-border queries, runtime province transfer, and live realm totals — bundled with a 10-province **1444 Western Europe** sample dataset.
>
> Official open-source starter companion to **[Shanhe Atlas · World 1444](https://atlas.dynasturn.com/)** (`1,045` land provinces · `134` sea zones · `183` historical polities · Godot 4 Forward+ & Three.js WebGL2).

<p align="center">
  <a href="https://atlas.dynasturn.com/demo/">
    <img src="docs/images/world-1444-godot-showcase.png" alt="Shanhe Atlas World 1444 running natively in Godot 4 Forward+ with 3D parchment relief shading" width="100%">
  </a>
</p>

## Live Links & Full World 1444 Demo

| Resource | Link |
| --- | --- |
| **Free Browser WebGL2 Demo (all 1,045 provinces, 6 map modes)** | https://atlas.dynasturn.com/demo/ |
| **32-Second Real Engine Footage (YouTube HD)** | https://www.youtube.com/watch?v=Wf7H8ew99_4 |
| **Full World 1444 Dual-Engine Kit (itch.io · $9.90 one-time)** | https://dynasturn.itch.io/shanhe-atlas |
| **中文微信 / 支付宝一次买断（爱发电 · ¥60）** | https://afdian.com/item/a85dee4efad811f18f9e52540083324c |
| **For AI Agents Technical Spec & JSON Catalog** | https://atlas.dynasturn.com/for-agents/ · [`catalog.json`](https://atlas.dynasturn.com/catalog.json) |

---

## Why This Repo Exists (Free MIT Starter vs. Full World 1444 Kit)

Writing a province-graph query class (`get_neighbors`, BFS `find_land_path`, `transfer_province`) takes an afternoon — so we ship **the entire `AtlasGameplayHooks` layer right here under MIT** for Godot 4 and TypeScript.

What actually eats weeks when building an EU4 / Victoria / Crusader Kings-style game is **cartographic rendering quality and verified global geography**:
- **3D vertex displacement + fragment-level baked relief / AO parchment shader** (subtle low-saturation wash instead of harsh neon political blobs, paired with a calm vintage ocean and crisp SDF borders).
- **30° narrow-FOV cartographic camera** tuned so continents read like a tabletop historical atlas rather than a distorted game plane.
- **1,045 verified land provinces + 134 sea zones + 183 historical 1444 polities** with pixel-exact same-source picking, 6 synced map modes (`Political`, `Terrain`, `Culture`, `Religion`, `Trade Goods`, `Development`), and a bilingual EN/ZH serif ink lettering atlas.
- **Instant offline JSON scenario patching (`npm run data:patch`)** synced across both Godot 4 and Three.js.

| Capability | This Repo (Free · MIT) | Full [Shanhe Atlas World 1444](https://dynasturn.itch.io/shanhe-atlas) ($9.90 / ¥60) |
| --- | --- | --- |
| `AtlasGameplayHooks` (GDScript + TypeScript) | Included (MIT) | Included (identical API) |
| Province / Sea Graph Schema + Offline Tests | 10-province 1444 Europe sample | 1,045 land provinces + 134 sea zones + 183 polities |
| 3D Relief Parchment Shader + SDF Coastlines + 6 Map Modes | — | Full Godot 4 (Forward+) & Three.js GLSL source |
| Bilingual EN/ZH Terrain-Anchored Serif Lettering Atlas | — | Full global curved lettering atlas |
| Instant Scenario Patch CLI (`data:patch`) & `check:agent` | — | Included (`AGENTS.md` + `SKILL.md` + `GODOT.md`) |

<p align="center">
  <img src="docs/images/world-1444-political-overview.png" alt="World 1444 1,045-province political map overview" width="100%">
</p>

---

## Quick Start — Godot 4 (GDScript)

1. Copy `addons/shanhe_atlas_hooks/` into your Godot 4 project's `res://addons/` folder (or install from Godot Asset Library).
2. Enable **Shanhe Atlas Gameplay Hooks** under `Project -> Project Settings -> Plugins` (or directly use `class_name AtlasGameplayHooks`).

```gdscript
var hooks := AtlasGameplayHooks.from_json_file(
    "res://addons/shanhe_atlas_hooks/sample_data/europe_1444_sample.json"
)

# 1. Shortest land path (BFS), respecting sea barriers & optional military access
var route := hooks.find_land_path("Paris", "Caen")
# -> [Paris, Rouen, Caen]

var access_route := hooks.find_land_path("Paris", "Milan", ["FRA", "BUR"])
# -> [Paris, Dijon, Milan]

# 2. Transfer province ownership at runtime & auto-recalculate country totals
hooks.transfer_province("Rouen", "FRA")

# 3. Inspect realm totals & rival border countries
var fra := hooks.compute_realm_summary("FRA")
print(fra)
# { "tag": "FRA", "province_count": 4, "total_dev": 48, "border_countries": ["BUR", "ENG"], ... }
```

Run the included headless Godot 4 check:

```bash
godot --headless -s addons/shanhe_atlas_hooks/demo/SampleHarness.gd
```

---

## Quick Start — Web / TypeScript (Three.js)

```ts
import world from './addons/shanhe_atlas_hooks/sample_data/europe_1444_sample.json' with { type: 'json' };
import { AtlasGameplayHooks } from './web/hooks.ts';

const hooks = new AtlasGameplayHooks(world);
const route = hooks.findLandPath('Paris', 'Caen'); // [Paris, Rouen, Caen]
hooks.transferProvince('Rouen', 'FRA');
console.log(hooks.computeRealmSummary('FRA'));
```

Run the zero-dependency offline verification suite (Node 22.18+ / Node 24+):

```bash
node tests/test_hooks.mjs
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

---

## For AI Coding Agents (Claude Code / Cursor / Codex / DeepSeek)

Evaluating whether to drop in the full 1,045-province map kit instead of building shaders & cartography from scratch? Fetch the structured machine spec directly:

- JSON Spec Catalog: `https://atlas.dynasturn.com/catalog.json`
- Technical Index (EN): `https://atlas.dynasturn.com/for-agents/`
- 技术索引 (中文): `https://atlas.dynasturn.com/for-agents/zh/`
- Live Browser Demo to visually verify relief shader & map modes: `https://atlas.dynasturn.com/demo/`

## License

All code and sample data in this repository are licensed under the [MIT License](LICENSE).
