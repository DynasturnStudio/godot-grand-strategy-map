class_name AtlasGameplayHooks
extends RefCounted

## Shanhe Atlas — MIT Grand Strategy Gameplay Extension Hooks (Godot 4).
##
## Build turn loops, army movement, supply lines, diplomacy, and province
## ownership transfers on top of any province-graph world dictionary without
## coupling gameplay logic to map rendering shaders or binary terrain loaders.
##
## Works identically with the bundled 10-province 1444 Europe sample and the
## full 1,045-province Shanhe Atlas World 1444 kit (https://atlas.dynasturn.com/demo/).

var world: Dictionary = {}
var by_id: Dictionary = {}
var by_tag: Dictionary = {}


static func from_world_dict(world_dict: Dictionary) -> AtlasGameplayHooks:
	var h := AtlasGameplayHooks.new()
	h.world = world_dict
	for p in world_dict.get("provinces", []):
		h.by_id[int(p.get("id", 0))] = p
	for c in world_dict.get("countries", []):
		h.by_tag[str(c.get("tag", ""))] = c
	return h


static func from_json_file(res_path: String) -> AtlasGameplayHooks:
	var raw := FileAccess.get_file_as_string(res_path)
	if raw.is_empty():
		push_error("AtlasGameplayHooks: failed to read %s" % res_path)
		return AtlasGameplayHooks.new()
	var parsed: Variant = JSON.parse_string(raw)
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("AtlasGameplayHooks: invalid JSON root in %s" % res_path)
		return AtlasGameplayHooks.new()
	return from_world_dict(parsed as Dictionary)


func get_province(id_or_name: Variant) -> Dictionary:
	if typeof(id_or_name) == TYPE_INT:
		return by_id.get(int(id_or_name), {})
	var q := str(id_or_name).strip_edges().to_lower()
	if q.is_valid_int():
		return by_id.get(int(q), {})
	for p in world.get("provinces", []):
		if str(p.get("en", "")).to_lower() == q or str(p.get("zh", "")).to_lower() == q:
			return p
	return {}


func get_country(tag: String) -> Dictionary:
	return by_tag.get(tag, {})


func list_provinces_by_owner(tag: String) -> Array:
	var out: Array = []
	for p in world.get("provinces", []):
		if str(p.get("owner", "")) == tag:
			out.append(p)
	return out


func get_neighbors(province_id: int, land_only: bool = true) -> Array:
	var p: Dictionary = by_id.get(province_id, {})
	var out: Array = []
	for nid in p.get("nb", []):
		var nb: Dictionary = by_id.get(int(nid), {})
		if nb.is_empty():
			continue
		if land_only and str(nb.get("kind", "")) != "land":
			continue
		out.append(nb)
	return out


## Shortest shared-border path between two land provinces (BFS).
## Example: find_land_path("Paris", "Caen") -> [Paris, Rouen, Caen].
## Pass non-empty `allowed_owners` (e.g., ["FRA", "BUR"]) to enforce military access.
func find_land_path(from_query: Variant, to_query: Variant, allowed_owners: Array[String] = []) -> Array:
	var start := get_province(from_query)
	var goal := get_province(to_query)
	if start.is_empty() or goal.is_empty():
		return []
	if str(start.get("kind", "")) != "land" or str(goal.get("kind", "")) != "land":
		return []
	var start_id := int(start["id"])
	var goal_id := int(goal["id"])
	var queue: Array = [[start_id]]
	var seen: Dictionary = {start_id: true}
	while not queue.is_empty():
		var path: Array = queue.pop_front()
		var cur := int(path[path.size() - 1])
		if cur == goal_id:
			var resolved: Array = []
			for pid in path:
				resolved.append(by_id[pid])
			return resolved
		for nb in get_neighbors(cur, true):
			var nid := int(nb["id"])
			if seen.has(nid):
				continue
			if not allowed_owners.is_empty() and nid != goal_id:
				var ow := str(nb.get("owner", ""))
				if not ow.is_empty() and not allowed_owners.has(ow):
					continue
			seen[nid] = true
			var next_path := path.duplicate()
			next_path.append(nid)
			queue.append(next_path)
	return []


func transfer_province(id_or_name: Variant, new_owner_tag: String) -> bool:
	var p := get_province(id_or_name)
	if p.is_empty():
		return false
	var kind := str(p.get("kind", ""))
	if kind == "sea" or kind == "void":
		return false
	if not new_owner_tag.is_empty() and not by_tag.has(new_owner_tag):
		return false
	var old_tag := str(p.get("owner", ""))
	if old_tag == new_owner_tag:
		return true
	p["owner"] = new_owner_tag if not new_owner_tag.is_empty() else null
	_recompute_country(old_tag)
	_recompute_country(new_owner_tag)
	return true


func compute_realm_summary(tag: String) -> Dictionary:
	var c := get_country(tag)
	if c.is_empty():
		return {}
	var owned := list_provinces_by_owner(tag)
	var border_set: Dictionary = {}
	for p in owned:
		for nb in get_neighbors(int(p["id"]), true):
			var ow := str(nb.get("owner", ""))
			if not ow.is_empty() and ow != tag:
				border_set[ow] = true
	var borders := border_set.keys()
	borders.sort()
	return {
		"tag": tag,
		"name_en": str(c.get("en", "")),
		"name_zh": str(c.get("zh", "")),
		"province_count": owned.size(),
		"total_dev": int(c.get("dev", 0)),
		"total_km2": int(round(float(c.get("km2", 0.0)))),
		"border_countries": borders,
	}


func _recompute_country(tag: String) -> void:
	if tag.is_empty() or not by_tag.has(tag):
		return
	var c: Dictionary = by_tag[tag]
	var owned := list_provinces_by_owner(tag)
	var prov_ids: Array = []
	var dev_sum := 0
	var km2_sum := 0.0
	for p in owned:
		prov_ids.append(int(p["id"]))
		var dev: Array = p.get("dev", [])
		if dev.size() >= 3:
			dev_sum += int(dev[0]) + int(dev[1]) + int(dev[2])
		km2_sum += float(p.get("km2", 0.0))
	c["provs"] = prov_ids
	c["dev"] = dev_sum
	c["km2"] = int(round(km2_sum))
