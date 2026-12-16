"""Mark every downloaded Tripo GLB as ready in the manifest, then regenerate docs/ASSET_INVENTORY.md.
Run: python3 scripts/sync_manifest.py   (polycount and texture info are read from the GLB itself)."""
import json, pathlib, struct, subprocess, sys

root = pathlib.Path(__file__).resolve().parents[1]
public = root / "frontend/public"
manifest = public / "models/manifest.json"
tasks = json.loads((root / "scripts/tripo_tasks.json").read_text())


def gltf_json(path):
    data = path.read_bytes()
    length = struct.unpack("<I", data[12:16])[0]
    return json.loads(data[20:20 + length])


doc = json.loads(manifest.read_text())
for asset in doc["assets"]:
    glb = public / asset["path"]
    if not glb.exists():
        continue
    g = gltf_json(glb)
    tris = sum(g["accessors"][p["indices"]]["count"] for m in g["meshes"] for p in m["primitives"]) // 3
    poster = f"models/posters/{asset['id']}.webp"
    asset.update(
        status="ready",
        tripo_task_id=tasks.get(asset["id"]),
        polycount=tris,
        texture_info=f"{len(g.get('images', []))} PBR maps, 1K export",
        optimized="EXT_meshopt_compression" in g.get("extensionsUsed", []),
        source="Tripo Studio MCP (text-to-model, HD v3.1)",
        poster=poster if (public / poster).exists() else None,
    )
manifest.write_text(json.dumps(doc, indent=2) + "\n")
subprocess.run([sys.executable, str(root / "scripts/gen_assets.py")], check=True)
