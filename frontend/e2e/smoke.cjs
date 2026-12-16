// Run with the backend on :8000 and `next start` on :3000.  node e2e/smoke.cjs
// Uses the pre-installed Playwright (do not run `playwright install`).
const { chromium } = require("playwright");
const BASE = process.env.BASE_URL || "http://localhost:3000";
const results = [];
const vis = (l) => l.waitFor({ state: "visible", timeout: 10000 }).then(() => true, () => false);
const check = (name, ok, extra = "") => { results.push({ name, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${extra}`); };

(async () => {
  const browser = await chromium.launch(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } : {});
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror @ ${page.url()}: ${e.message} ${(e.stack || "").split("\n").slice(1, 4).join(" ").slice(0, 300)}`));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.text())) errors.push("console: " + m.text()); });
  page.on("response", (r) => { if (r.status() >= 500) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  const shot = (n) => page.screenshot({ path: `e2e/shots/${n}.png`, fullPage: true });
  require("fs").mkdirSync("e2e/shots", { recursive: true });

  // reset state
  await page.request.post(BASE + "/api/simulate/reset"); await page.request.post(BASE + "/api/incidents/reset");
  for (const id of ["phishing-street", "identity-vault", "network-control", "privacy-lab"]) await page.request.post(`${BASE}/api/missions/${id}/reset`);

  await page.goto(BASE + "/");
  await page.getByText("NOVA AI Insight").waitFor();
  check("overview loads with NOVA insight", true);
  const leftRail = await page.evaluate(() => [...document.querySelectorAll("body *")].some((el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.left < 4 && r.width < 320 && r.height > window.innerHeight * 0.6 && (cs.position === "fixed" || cs.position === "sticky"); }));
  check("no permanent left sidebar rail", !leftRail);
  const nav = await page.locator('nav[aria-label="Primary"]').boundingBox();
  check("primary nav is a top capsule", nav && nav.y < 80 && nav.width > 600);
  check("insight card is demo-labelled", await vis(page.getByText(/Demo mode/).first()));
  await shot("overview");

  // Insight CTA -> simulator, DEBUG proposed FALSE, score changes
  await page.locator("section[aria-labelledby=nova-insight]").getByRole("link", { name: "Run What-If Simulation" }).click();
  await page.waitForURL(/\/simulator\?device=[\w-]+&setting=\w+/);
  const sugg = new URL(page.url()).searchParams.get("setting");
  await page.locator('p.tabular[aria-live="polite"]').filter({ hasText: /\+\d/ }).waitFor();
  check(`insight CTA (${sugg}) deep-links into a simulation that improves the score`, true, await page.locator('p.tabular[aria-live="polite"]').first().textContent());

  // The spec's canonical case: DEBUG TRUE -> FALSE on the application gateway
  await page.goto(BASE + "/simulator?device=app-gateway&setting=debug");
  await page.locator('p.tabular[aria-live="polite"]').filter({ hasText: /\+\d/ }).waitFor();
  const delta = await page.locator('p.tabular[aria-live="polite"]').first().textContent();
  check("DEBUG TRUE->FALSE improves the device score", /\+23\.1/.test(delta), delta);
  check("changes list says TRUE -> FALSE", await vis(page.getByText(/DEBUG mode TRUE → FALSE/)));
  await shot("simulator");
  await page.getByRole("button", { name: /Apply to simulation/ }).click();
  await page.getByText(/Applied to the simulation/).waitFor();
  check("apply updates simulation state", true);
  const dev = await (await page.request.get(BASE + "/api/devices")).json();
  check("applied config persisted (debug=false)", dev.devices.find((d) => d.device_id === "app-gateway").config.debug === false);
  await page.getByRole("button", { name: /Restore original demo state/ }).click();
  await page.getByText(/Simulation reset/).waitFor(); check("reset restores original", true);

  // Cyber world
  await page.goto(BASE + "/world");
  await page.locator("canvas").waitFor();
  check("world opens on a WebGL 3D stage", true);
  const manifest = await (await page.request.get(BASE + "/models/manifest.json")).json();
  const ready = manifest.assets.filter((a) => a.status === "ready");
  const missing = [];
  for (const a of ready) if (!(await page.request.get(`${BASE}/${a.path}`)).ok()) missing.push(a.id);
  check("every ready Tripo GLB is served", ready.length >= 20 && missing.length === 0, `${ready.length} ready ${missing}`);
  await page.getByRole("button", { name: /Identity Gateway/ }).first().click();
  await page.getByText("Open in Risk Simulator").waitFor();
  check("world: selecting a device opens its panel", true);
  await page.getByRole("button", { name: "Inspect Device" }).click(); check("world: inspect expands config", await vis(page.getByText(/Multi-factor authentication/).first()));
  await page.getByRole("tab", { name: "Network map" }).click();
  check("network map view is available", await vis(page.getByRole("button", { name: /Web Server Rack, / })));
  await page.getByRole("tab", { name: "3D world" }).click(); await page.locator("canvas").waitFor();
  await page.waitForTimeout(800); await shot("world-3d");
  await page.getByRole("button", { name: "Zoom in" }).click(); await page.getByRole("button", { name: "Reset camera" }).click();
  await page.getByRole("button", { name: "Reset view" }).click(); check("3D reset/zoom controls respond", true);

  // Investigation
  await page.goto(BASE + "/investigation");
  await page.getByText("Event timeline").waitFor();
  await page.getByRole("button", { name: /Simulate isolating device/ }).click();
  await page.getByText(/isolated from the network \(SIMULATED\)/).waitFor();
  check("investigation: isolate action updates simulated state", true);
  await page.getByRole("button", { name: /Generate investigation report/ }).click();
  check("investigation: report generated", await vis(page.getByText(/Simulated training data/)));
  check("investigation: NOVA explains incident w/ evidence", await vis(page.getByText("3 · Evidence")));
  await shot("investigation");

  // Mission flow
  await page.goto(BASE + "/missions/phishing-street");
  await page.locator("aside figure [role=img]").nth(1).waitFor();
  check("mission scene shows its two extra models", (await page.locator("aside figure [role=img]").count()) === 2);
  for (const pick of ["Phishing", "https://hr.northwind.example/benefits", "Verify through a separate trusted channel and report it", "Likely legitimate"]) {
    await page.getByLabel(pick, { exact: true }).check(); await page.getByRole("button", { name: "Check answer" }).click();
    await page.getByRole("status").filter({ hasText: /Correct|Not quite/ }).waitFor();
    await page.getByRole("button", { name: /Next task|See results/ }).click();
  }
  await page.waitForURL(/results/); await page.getByText("Mission completed.").waitFor();
  check("mission: 4 tasks -> results with 100%", await vis(page.getByText("4 correct")));
  check("results show the shield model", await vis(page.getByRole("img", { name: /shield/i })));
  await shot("mission-results");
  await page.goto(BASE + "/learning"); check("learning reflects completion", await vis(page.getByText("1 of 4 missions completed")));

  // Tools
  await page.goto(BASE + "/scanner"); await page.getByRole("button", { name: "Start security scan" }).click();
  await page.getByText(/finding\(s\) in/).waitFor(); check("scanner finds issues in sample", true);
  const found = await page.locator("ul.grid > li").allInnerTexts();
  check("scanner results never echo the full secret (masked + fingerprinted)", found.length > 3 && !found.join(" ").includes("sk_test_FAKE0000000000000000") && !found.join(" ").includes("AKIAFAKEFAKEFAKE1234") && /sha256: [0-9a-f]{12}/.test(found.join(" ")));
  await shot("scanner");
  await page.goto(BASE + "/attack-paths"); check("attack paths render", await vis(page.getByText("Fix first:").first()));
  await page.goto(BASE + "/drift"); await page.getByRole("button", { name: /baseline/i }).click(); await page.getByText("No drift").waitFor(); check("drift baseline -> no drift", true);
  await page.goto(BASE + "/passport"); check("passport shows grade", await vis(page.getByLabel(/Grade [ABCD]/)));
  await page.goto(BASE + "/privacy"); check("privacy lists apps", await vis(page.getByText("FlashBeam Pro")));
  await page.goto(BASE + "/reports"); check("reports render markdown", await vis(page.getByText("security summary").first()));
  await page.goto(BASE + "/nova"); await page.getByRole("button", { name: "Ask NOVA" }).click(); await page.getByText("1 · What happened").waitFor(); check("NOVA page answers (demo labelled)", await vis(page.getByText(/Demo mode/).first()));

  // Mobile
  const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto(BASE + "/"); await m.getByLabel("Menu").click(); check("mobile: menu opens", await vis(m.getByRole("link", { name: "Missions" }).first()));
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  check("mobile: no horizontal overflow on overview", !overflow); await m.screenshot({ path: "e2e/shots/mobile-overview.png" });

  // sweep: every nav link has a page
  for (const p of ["/", "/world", "/missions", "/investigation", "/simulator", "/nova", "/learning", "/scanner", "/attack-paths", "/drift", "/passport", "/privacy", "/reports"]) {
    const r = await page.goto(BASE + p); if (r.status() !== 200) check("route " + p, false, String(r.status()));
  }
  check("no console/page errors or 5xx", errors.length === 0, errors.slice(0, 3).join(" | "));
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
