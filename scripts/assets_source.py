"""Source of truth for the Tripo asset inventory. Run: python3 scripts/gen_assets.py
Generates frontend/public/models/manifest.json and docs/ASSET_INVENTORY.md."""
STYLE = "clean stylized-realistic cybersecurity product design, soft white and graphite body, electric blue accent lights, PBR materials, single object, centered, neutral pose"
A = lambda id, name, group, prompt, used, size="~25k tris, 1k textures", rig=False, pos=(0, 0, 0), scale=1.0: dict(
    id=id, name=name, group=group, prompt=f"{prompt}, {STYLE}", used_by=used, target_budget=size, rig_animate=rig, position=list(pos), scale=scale,
    path=f"models/{group}/{id}.glb", status="pending", tripo_task_id=None, polycount=None, texture_info=None, optimized=False, source="Tripo Studio (pending)")
ASSETS = [
    A("network-core", "Central network core", "core", "a glowing central network core hub, hexagonal crystalline processor sphere on a pedestal with data ring", ["world", "overview"], pos=(0, 0, 0), scale=1.2),
    A("server-rack", "Enterprise server rack", "infrastructure", "an enterprise server rack with blinking drive bays and cable management", ["world", "network-control"], pos=(-2, 0, -1.5)),
    A("gateway-router", "Network gateway / router", "infrastructure", "a modern enterprise network gateway router with antenna and port array", ["world", "simulator"], pos=(-1.5, 0, 1.5)),
    A("firewall", "Firewall appliance", "infrastructure", "a rack-mount firewall appliance with a shield emblem and status LEDs", ["world", "network-control"], pos=(-3, 0, 0)),
    A("workstation", "Workstation terminal", "infrastructure", "an analyst workstation with a monitor, keyboard and compact tower", ["world", "identity-vault"], pos=(3, 0, 0)),
    A("cloud-infra", "Cloud infrastructure", "infrastructure", "a stylized cloud infrastructure node: floating cloud-shaped server cluster on a base", ["world"], pos=(0, 0, 3)),
    A("data-vault", "Data-storage vault", "infrastructure", "a secure data storage vault with a heavy round door and digital lock", ["world", "privacy-lab"], pos=(2, 0, -1.5)),
    A("security-checkpoint", "Security checkpoint", "infrastructure", "a security checkpoint gate with scanner arch and barrier arm", ["world", "network-control"], pos=(-3.5, 0, 2.5)),
    A("infra-module", "Connected infrastructure module", "infrastructure", "a small modular connector block with cable ports used to link infrastructure", ["world"], "~8k tris, 512 textures", pos=(1.5, 0, 2.5), scale=0.6),
    A("digital-shield", "Digital shield", "security", "a floating digital security shield with a hexagon pattern and soft blue glow", ["overview", "insight-card", "world"], pos=(0, 1.8, 0)),
    A("security-lock", "Security lock", "security", "a large polished padlock with circuit-pattern engraving", ["identity-vault", "simulator"], pos=(2.5, 0, 2)),
    A("auth-gateway", "Authentication gateway", "security", "an authentication gateway turnstile with fingerprint panel and glowing gate", ["identity-vault", "world"], pos=(3.5, 0, -2)),
    A("identity-vault", "Identity vault", "security", "an identity vault safe containing floating ID cards and a keyhole", ["identity-vault"], pos=(1, 0, -3)),
    A("data-protection", "Data protection infrastructure", "security", "a data protection unit: storage cylinder wrapped by a shield ring and encryption key", ["privacy-lab"], pos=(-2, 0, 3)),
    A("inspection-device", "Network inspection device", "security", "a handheld-sized network inspection appliance with a screen and probe ports on a stand", ["network-control", "investigation"], pos=(-1, 0, -3)),
    A("access-terminal", "Access-control terminal", "security", "a wall-style access control terminal with keypad, card reader and small screen", ["identity-vault", "phishing-street"], pos=(2, 0, 3.5)),
    A("nova-core", "NOVA visual identity", "nova", "NOVA, a sophisticated futuristic AI analyst entity: floating faceted violet-white crystalline core with orbiting rings, NOT a cartoon robot", ["nova", "insight-card", "overview"], "~30k tris, 1k textures, rigged for idle float + ring spin", rig=True, pos=(0, 1.2, 0)),
    A("phishing-mailbox", "Phishing Street: mailbox", "missions", "a street-side mailbox with a hook and fish-lure silhouette, stylized city props", ["phishing-street"], "~12k tris, 512 textures", pos=(-1, 0, 0)),
    A("phishing-billboard", "Phishing Street: billboard", "missions", "a street billboard showing a fake login page, stylized", ["phishing-street"], "~12k tris, 512 textures", pos=(1, 0, 0)),
    A("privacy-scanner", "Privacy Lab: permission scanner", "missions", "a lab permission scanner pedestal with hologram frame displaying an app icon", ["privacy-lab"], "~15k tris, 512 textures", pos=(0, 0, 0)),
    A("incident-beacon", "Network Control: alert beacon", "missions", "an industrial alert beacon light on a control desk, red and amber lens", ["network-control", "world"], "~8k tris, 512 textures", pos=(-2, 0, 1)),
    A("network-cable", "Network cable run", "infrastructure", "a coiled ethernet cable with connectors, reusable for linking devices", ["world"], "~5k tris, 512 textures", pos=(1, 0, 1), scale=0.5),
]
