# 3D asset inventory (Tripo Studio)

> **Status: 20/22 assets generated.** All model geometry comes from Tripo Studio. No Three.js primitives, stock GLBs or other generators.
> `infra-module` and `network-cable` were not generated: links are drawn as an SVG overlay and the other assets are reused.
> No model is rigged; Tripo rigging targets characters, so NOVA is animated (float and turn) in the scene instead.

Generated from `scripts/assets_source.py` by `python3 scripts/sync_manifest.py`.

| ID | Asset | File | Status | Triangles | Textures | Tripo task | Used by |
|---|---|---|---|---|---|---|---|
| `network-core` | Central network core | `public/models/core/network-core.glb` | ready | 24670 | 3 PBR maps, 1K export | 01a27dc7-fe2e-75b0-b5f9-7a049ebaee16 | world, overview |
| `server-rack` | Enterprise server rack | `public/models/infrastructure/server-rack.glb` | ready | 18552 | 3 PBR maps, 1K export | 01a27dc9-0252-75e5-8086-6eda178eeaf2 | world, network-control |
| `gateway-router` | Network gateway / router | `public/models/infrastructure/gateway-router.glb` | ready | 17016 | 3 PBR maps, 1K export | 01a27dc9-0676-7bd1-8ed2-9e7d29dac3cc | world, simulator |
| `firewall` | Firewall appliance | `public/models/infrastructure/firewall.glb` | ready | 17092 | 3 PBR maps, 1K export | 01a27dc9-0aec-77bb-a626-8ac334d9f1f8 | world, network-control |
| `workstation` | Workstation terminal | `public/models/infrastructure/workstation.glb` | ready | 17200 | 3 PBR maps, 1K export | 01a27dc9-0ea2-750a-9ddd-6ad9805036c9 | world, identity-vault |
| `cloud-infra` | Cloud infrastructure | `public/models/infrastructure/cloud-infra.glb` | ready | 18300 | 3 PBR maps, 1K export | 01a27dc9-1287-74d5-a1f1-b048c6a2fdfc | world |
| `data-vault` | Data-storage vault | `public/models/infrastructure/data-vault.glb` | ready | 18482 | 3 PBR maps, 1K export | 01a27dca-8857-78bb-9fe8-c846bf417b28 | world, privacy-lab |
| `security-checkpoint` | Security checkpoint | `public/models/infrastructure/security-checkpoint.glb` | ready | 12584 | 3 PBR maps, 1K export | 01a27dcd-2b9f-74c9-86ae-17597c579341 | world, network-control |
| `infra-module` | Connected infrastructure module | `public/models/infrastructure/infra-module.glb` | pending | - | - | - | world |
| `digital-shield` | Digital shield | `public/models/security/digital-shield.glb` | ready | 14702 | 3 PBR maps, 1K export | 01a27dca-9189-743c-a06a-0c0e051e7ebe | overview, insight-card, world |
| `security-lock` | Security lock | `public/models/security/security-lock.glb` | ready | 14208 | 3 PBR maps, 1K export | 01a27dcb-5336-7276-a93a-91c64d1bc1f7 | identity-vault, simulator |
| `auth-gateway` | Authentication gateway | `public/models/security/auth-gateway.glb` | ready | 17730 | 3 PBR maps, 1K export | 01a27dca-8d5b-79ed-9aaa-33b25e9f3102 | identity-vault, world |
| `identity-vault` | Identity vault | `public/models/security/identity-vault.glb` | ready | 17972 | 3 PBR maps, 1K export | 01a27dcb-5733-7422-a9d7-11b879533c32 | identity-vault |
| `data-protection` | Data protection infrastructure | `public/models/security/data-protection.glb` | ready | 14606 | 3 PBR maps, 1K export | 01a27dcd-2f9d-7854-99c2-0163e2648e1c | privacy-lab |
| `inspection-device` | Network inspection device | `public/models/security/inspection-device.glb` | ready | 13698 | 3 PBR maps, 1K export | 01a27dcd-3397-7554-8623-6af851e5dd64 | network-control, investigation |
| `access-terminal` | Access-control terminal | `public/models/security/access-terminal.glb` | ready | 11022 | 3 PBR maps, 1K export | 01a27dcd-3784-7725-89d1-62980ad25904 | identity-vault, phishing-street |
| `nova-core` | NOVA visual identity | `public/models/nova/nova-core.glb` | ready | 24388 | 3 PBR maps, 1K export | 01a27dca-96e1-7467-9606-f1086dd252da | nova, insight-card, overview |
| `phishing-mailbox` | Phishing Street: mailbox | `public/models/missions/phishing-mailbox.glb` | ready | 11222 | 3 PBR maps, 1K export | 01a27dcd-2051-797f-af37-6eb4dc3c9561 | phishing-street |
| `phishing-billboard` | Phishing Street: billboard | `public/models/missions/phishing-billboard.glb` | ready | 9940 | 3 PBR maps, 1K export | 01a27dcd-3b3e-7037-8a74-c782956f72df | phishing-street |
| `privacy-scanner` | Privacy Lab: permission scanner | `public/models/missions/privacy-scanner.glb` | ready | 13414 | 3 PBR maps, 1K export | 01a27dcd-245c-7056-9beb-b8b8c518dc0c | privacy-lab |
| `incident-beacon` | Network Control: alert beacon | `public/models/missions/incident-beacon.glb` | ready | 7628 | 3 PBR maps, 1K export | 01a27dcd-2800-7af5-925e-9c0ba310aa5a | network-control, world |
| `network-cable` | Network cable run | `public/models/infrastructure/network-cable.glb` | pending | - | - | - | world |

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
