# 3D asset inventory (Tripo Studio)

> **Status: 0/22 assets generated.** All model geometry must come from Tripo Studio. No Three.js primitives, stock GLBs or other generators.
> The cloud build session had no Tripo MCP connected, so every asset is `pending`. See `docs/3D_ASSET_PIPELINE.md` to generate them.

Generated from `scripts/assets_source.py` by `python3 scripts/gen_assets.py`.

| ID | Asset | File | Status | Budget | Used by |
|---|---|---|---|---|---|
| `network-core` | Central network core | `public/models/core/network-core.glb` | pending | ~25k tris, 1k textures | world, overview |
| `server-rack` | Enterprise server rack | `public/models/infrastructure/server-rack.glb` | pending | ~25k tris, 1k textures | world, network-control |
| `gateway-router` | Network gateway / router | `public/models/infrastructure/gateway-router.glb` | pending | ~25k tris, 1k textures | world, simulator |
| `firewall` | Firewall appliance | `public/models/infrastructure/firewall.glb` | pending | ~25k tris, 1k textures | world, network-control |
| `workstation` | Workstation terminal | `public/models/infrastructure/workstation.glb` | pending | ~25k tris, 1k textures | world, identity-vault |
| `cloud-infra` | Cloud infrastructure | `public/models/infrastructure/cloud-infra.glb` | pending | ~25k tris, 1k textures | world |
| `data-vault` | Data-storage vault | `public/models/infrastructure/data-vault.glb` | pending | ~25k tris, 1k textures | world, privacy-lab |
| `security-checkpoint` | Security checkpoint | `public/models/infrastructure/security-checkpoint.glb` | pending | ~25k tris, 1k textures | world, network-control |
| `infra-module` | Connected infrastructure module | `public/models/infrastructure/infra-module.glb` | pending | ~8k tris, 512 textures | world |
| `digital-shield` | Digital shield | `public/models/security/digital-shield.glb` | pending | ~25k tris, 1k textures | overview, insight-card, world |
| `security-lock` | Security lock | `public/models/security/security-lock.glb` | pending | ~25k tris, 1k textures | identity-vault, simulator |
| `auth-gateway` | Authentication gateway | `public/models/security/auth-gateway.glb` | pending | ~25k tris, 1k textures | identity-vault, world |
| `identity-vault` | Identity vault | `public/models/security/identity-vault.glb` | pending | ~25k tris, 1k textures | identity-vault |
| `data-protection` | Data protection infrastructure | `public/models/security/data-protection.glb` | pending | ~25k tris, 1k textures | privacy-lab |
| `inspection-device` | Network inspection device | `public/models/security/inspection-device.glb` | pending | ~25k tris, 1k textures | network-control, investigation |
| `access-terminal` | Access-control terminal | `public/models/security/access-terminal.glb` | pending | ~25k tris, 1k textures | identity-vault, phishing-street |
| `nova-core` | NOVA visual identity | `public/models/nova/nova-core.glb` | pending | ~30k tris, 1k textures, rigged for idle float + ring spin · rig+animate | nova, insight-card, overview |
| `phishing-mailbox` | Phishing Street: mailbox | `public/models/missions/phishing-mailbox.glb` | pending | ~12k tris, 512 textures | phishing-street |
| `phishing-billboard` | Phishing Street: billboard | `public/models/missions/phishing-billboard.glb` | pending | ~12k tris, 512 textures | phishing-street |
| `privacy-scanner` | Privacy Lab: permission scanner | `public/models/missions/privacy-scanner.glb` | pending | ~15k tris, 512 textures | privacy-lab |
| `incident-beacon` | Network Control: alert beacon | `public/models/missions/incident-beacon.glb` | pending | ~8k tris, 512 textures | network-control, world |
| `network-cable` | Network cable run | `public/models/infrastructure/network-cable.glb` | pending | ~5k tris, 512 textures | world |

## Tripo prompts
### `network-core`
```
a glowing central network core hub, hexagonal crystalline processor sphere on a pedestal with data ring, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `server-rack`
```
an enterprise server rack with blinking drive bays and cable management, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `gateway-router`
```
a modern enterprise network gateway router with antenna and port array, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `firewall`
```
a rack-mount firewall appliance with a shield emblem and status LEDs, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `workstation`
```
an analyst workstation with a monitor, keyboard and compact tower, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `cloud-infra`
```
a stylized cloud infrastructure node: floating cloud-shaped server cluster on a base, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `data-vault`
```
a secure data storage vault with a heavy round door and digital lock, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `security-checkpoint`
```
a security checkpoint gate with scanner arch and barrier arm, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `infra-module`
```
a small modular connector block with cable ports used to link infrastructure, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `digital-shield`
```
a floating digital security shield with a hexagon pattern and soft blue glow, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `security-lock`
```
a large polished padlock with circuit-pattern engraving, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `auth-gateway`
```
an authentication gateway turnstile with fingerprint panel and glowing gate, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `identity-vault`
```
an identity vault safe containing floating ID cards and a keyhole, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `data-protection`
```
a data protection unit: storage cylinder wrapped by a shield ring and encryption key, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `inspection-device`
```
a handheld-sized network inspection appliance with a screen and probe ports on a stand, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `access-terminal`
```
a wall-style access control terminal with keypad, card reader and small screen, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `nova-core`
```
NOVA, a sophisticated futuristic AI analyst entity: floating faceted violet-white crystalline core with orbiting rings, NOT a cartoon robot, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `phishing-mailbox`
```
a street-side mailbox with a hook and fish-lure silhouette, stylized city props, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `phishing-billboard`
```
a street billboard showing a fake login page, stylized, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `privacy-scanner`
```
a lab permission scanner pedestal with hologram frame displaying an app icon, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `incident-beacon`
```
an industrial alert beacon light on a control desk, red and amber lens, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
### `network-cable`
```
a coiled ethernet cable with connectors, reusable for linking devices, clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose
```
