# python3 pack.py events.json ../../game/packs/rig3d.petyr_daelish.json
import json, sys
from rig import ANCHORS

clips = {}
for name, c in json.load(open(sys.argv[1]))["animations"].items():
    events = []
    for e in c["events"]:
        item = {"id": e["name"], "kind": "marker", "time": round(e["time"], 4)}
        if "socket" in e:
            item["anchor"] = e["socket"]
        events.append(item)
    clips[name] = {"duration": c["duration"], "loop": c["loop"], **({"next": c["next"]} if c["next"] else {}), "events": events}

def sun(color, intensity, azimuth, elevation):
    return {"color": color, "intensity": intensity, "azimuth": azimuth, "elevation": elevation}

rig = {
    "model": "assets/models/petyr_daelish.glb", "pixelsPerMeter": 37, "yaw": 0, "ground": 0,
    "camera": {"azimuth": -52, "elevation": 6}, "view": {"width": 6.4, "height": 5.4, "below": 0.6},
    "lights": {"ambient": {"sky": "#dde1ff", "ground": "#6a6270", "intensity": 1.6},
               "sun": [sun("#ffedd1", 2.4, -92, 35), sun("#b8ccff", 1.2, -10, 10), sun("#c9a0ff", 1.4, 98, 35)]},
    "emissive": {}, "crossfade": 0.15, "rootNode": "root", "states": {"idle": "idle", "move": "walk"},
    "patrolSpeed": 24.5, "anchors": {n: n for n in ["root", *ANCHORS]}, "clips": clips,
}
pack = {
    "schemaVersion": 1, "id": "rig3d.petyr_daelish", "type": "pack",
    "rig3d": {"petyr_daelish": rig},
    "types": {"model.petyr_daelish": {"name": "Petyr Daelish", "role": "npc", "rig3d": "petyr_daelish", "silent": True,
                                      "speed": 0, "hp": 1, "w": 46, "h": 108, "color": "#2b2633"}},
    "maps": {"rig3d.petyr_daelish": {"name": "Petyr Daelish test sahnesi", "width": 1400, "solid": [[0, 460, 1400, 90]],
                                     "slopes": [], "oneWay": [], "spawns": {"start": [300, 460]},
                                     "entities": [["model.petyr_daelish", 440, 460]],
                                     "doors": [{"x": 60, "y": 460, "target": "village", "spawn": "start"}],
                                     "grapples": [], "triggers": []}},
}
with open(sys.argv[2], "w") as out:
    json.dump(pack, out, indent=1)
    out.write("\n")
