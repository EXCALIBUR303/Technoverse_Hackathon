import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from assets_source import ASSETS

root = pathlib.Path(__file__).resolve().parents[1]
mp = root / "frontend/public/models/manifest.json"
old = {a["id"]: a for a in json.loads(mp.read_text())["assets"]} if mp.exists() else {}
merged = []
for a in ASSETS:  # keep any status already recorded (ready/task ids) when regenerating
    o = old.get(a["id"], {})
    for k in ("status", "tripo_task_id", "polycount", "texture_info", "optimized", "source"):
        if o.get(k) not in (None, "pending"):
            a[k] = o[k]
    merged.append(a)
mp.write_text(json.dumps({"generator": "Tripo Studio MCP (manual/Antigravity step)", "assets": merged}, indent=2) + "\n")
rows = "\n".join(f"| `{a['id']}` | {a['name']} | `public/{a['path']}` | {a['status']} | {a['target_budget']}{' · rig+animate' if a['rig_animate'] else ''} | {', '.join(a['used_by'])} |" for a in merged)
prompts = "\n".join(f"### `{a['id']}`\n```\n{a['prompt']}\n```" for a in merged)
ready = sum(a["status"] == "ready" for a in merged)
(root / "docs/ASSET_INVENTORY.md").write_text(f"""# 3D asset inventory (Tripo Studio)

> **Status: {ready}/{len(merged)} assets generated.** All model geometry must come from Tripo Studio. No Three.js primitives, stock GLBs or other generators.
> The cloud build session had no Tripo MCP connected, so every asset is `pending`. See `docs/3D_ASSET_PIPELINE.md` to generate them.

Generated from `scripts/assets_source.py` by `python3 scripts/gen_assets.py`.

| ID | Asset | File | Status | Budget | Used by |
|---|---|---|---|---|---|
{rows}

## Tripo prompts
{prompts}
""")
print(len(merged), "assets,", ready, "ready")
