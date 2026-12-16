import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from assets_source import ASSETS

root = pathlib.Path(__file__).resolve().parents[1]
mp = root / "frontend/public/models/manifest.json"
old = {a["id"]: a for a in json.loads(mp.read_text())["assets"]} if mp.exists() else {}
merged = []
for a in ASSETS:  # keep any status already recorded (ready/task ids) when regenerating
    o = old.get(a["id"], {})
    for k in ("status", "tripo_task_id", "polycount", "texture_info", "optimized", "source", "poster"):
        if o.get(k) not in (None, "pending"):
            a[k] = o[k]
    merged.append(a)
mp.write_text(json.dumps({"generator": "Tripo Studio MCP", "assets": merged}, indent=2) + "\n")
ready = sum(a["status"] == "ready" for a in merged)
rows = "\n".join(f"| `{a['id']}` | {a['name']} | `public/{a['path']}` | {a['status']} | {a.get('polycount') or '-'} | {a.get('texture_info') or '-'} | {a['tripo_task_id'] or '-'} | {', '.join(a['used_by'])} |" for a in merged)
prompts = "\n".join(f"### `{a['id']}`\n```\n{a['prompt']}\n```" for a in merged)
(root / "docs/ASSET_INVENTORY.md").write_text(f"""# 3D asset inventory (Tripo Studio)

> **Status: {ready}/{len(merged)} assets generated.** All model geometry comes from Tripo Studio. No Three.js primitives, stock GLBs or other generators.
> `infra-module` and `network-cable` were not generated: links are drawn as an SVG overlay and the other assets are reused.
> No model is rigged; Tripo rigging targets characters, so NOVA is animated (float and turn) in the scene instead.

Generated from `scripts/assets_source.py` by `python3 scripts/sync_manifest.py`.

| ID | Asset | File | Status | Triangles | Textures | Tripo task | Used by |
|---|---|---|---|---|---|---|---|
{rows}

## Tripo prompts
{prompts}
""")
print(len(merged), "assets,", ready, "ready")
