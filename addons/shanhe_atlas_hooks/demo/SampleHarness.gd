extends SceneTree

## Headless verification script for Godot 4:
##   godot --headless -s addons/shanhe_atlas_hooks/demo/SampleHarness.gd

func _init() -> void:
	var hooks := AtlasGameplayHooks.from_json_file(
		"res://addons/shanhe_atlas_hooks/sample_data/europe_1444_sample.json"
	)
	var path := hooks.find_land_path("Paris", "Caen")
	var names: Array[String] = []
	for p in path:
		names.append(str(p.get("en", "")))
	print("BFS Paris -> Caen: ", " -> ".join(names))
	assert(names == ["Paris", "Rouen", "Caen"], "Expected 3-province land route")

	var sea_blocked := hooks.find_land_path("Paris", "London")
	assert(sea_blocked.is_empty(), "Land path must not cross sea zones")

	var before := hooks.compute_realm_summary("FRA")
	assert(hooks.transfer_province("Rouen", "FRA"), "Transfer Rouen -> FRA failed")
	var after := hooks.compute_realm_summary("FRA")
	print("FRA dev before=%d after=%d borders=%s" % [before["total_dev"], after["total_dev"], str(after["border_countries"])])
	assert(after["province_count"] == before["province_count"] + 1)
	assert(after["total_dev"] == before["total_dev"] + 11)
	print("PASS: AtlasGameplayHooks Godot 4 headless check OK")
	quit(0)
