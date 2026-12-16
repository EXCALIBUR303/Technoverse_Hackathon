# 3D asset pipeline (Tripo Studio MCP only)

**Rule:** all model geometry comes from Tripo Studio. No Three.js primitives, procedural meshes, stock GLBs or other generators.

## Status
20 of 22 assets generated on 2026-12-16 (Tripo HD v3.1 text-to-model, textured, GLB export with 1024 px textures).
Task ids are in `scripts/tripo_tasks.json`; `scripts/sync_manifest.py` marks downloaded GLBs `ready` in the manifest
and regenerates the inventory. Skipped on purpose: `infra-module`, `network-cable`. No rigging or animation.
The GLBs use meshopt compression and quantization, which drei's `useGLTF` decodes.

## One-time setup (you)
1. The skill is already in `.claude/skills/tripo-studio-mcp/` (from `Tripo-Developer/Tripo-Studio-MCP`, v0.1.15, markdown only).
2. Connection config is committed: `.mcp.json` (Claude Code), `.agents/mcp_config.json` (Antigravity).
3. Sign in:
   - **Antigravity App:** Customizations → Installed → MCP Servers → *Authenticate* next to `tripo` (submit the code if asked).
   - **Claude Code (local):** `/mcp` → `tripo` → follow the browser sign-in, or `claude mcp login tripo`.
   - **Claude on the web / cloud sessions:** add `https://msapi.tripo3d.ai/mcp` as a custom connector at claude.ai/customize/connectors, then start a *new* session.
4. Verify with a read-only prompt: "List up to two of my Tripo model assets and two recent tasks."

## Generate and integrate
1. Prompts for the 22 assets are in `docs/ASSET_INVENTORY.md` (generated from `scripts/assets_source.py`). Check credits first (`.claude/skills/tripo-studio-mcp/references/credit-rules.md`); generate the essentials first: `network-core`, `digital-shield`, `nova-core`, then infrastructure.
2. For each: text→model, texture, optional smart low-poly, rig+animate for `nova-core`, export **GLB**.
3. Save to `frontend/public/models/<group>/<id>.glb`.
4. In `frontend/public/models/manifest.json` set `status: "ready"`, `tripo_task_id`, `polycount`, `texture_info`, `optimized`. (`python3 scripts/gen_assets.py` preserves these fields.)
5. Open **Cyber World → 3D stage**. Ready assets load automatically; pending ones stay as cards.

Meshopt-compressed GLBs may need `gltf-transform` for Blender — see `references/delivery.md` in the skill.
