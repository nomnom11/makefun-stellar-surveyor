// main.js — STELLAR SURVEYOR bootstrap, game loop and HUD.
//
// One job only: wire the modules together. Owns the game state object,
// the frame loop, keyboard/mouse input, the DOM HUD, demo scenes for
// screenshots, and the win/lose flow. All rules live in the modules.

import { Ship } from "./ship.js";
import { StarMap } from "./starMap.js";
import { WORLDS, SITES, SITE_COUNT, sitePosition, worldById } from "./planets.js";
import { Scanner } from "./scanner.js";
import { Resources } from "./resources.js";
import { DiscoveryLog } from "./discoveryLog.js";
import { ContractBoard, CONTRACTS } from "./contracts.js";
import { Upgrades, UPGRADE_TRACKS } from "./upgrades.js";
import { Hazards } from "./hazards.js";
import { AudioSys } from "./audio.js";
import { Renderer, CANVAS_W, CANVAS_H } from "./render.js";

const WIN_DISCOVERIES = 30;
const STRANDED_RANGE = 700;   // fuel 0 beyond this from Helios = lost
const STRANDED_TIME = 6;      // seconds of drifting before game over
const DOCK_RANGE = 150;       // refuel / repair / upgrade range at station

function $(id) {
  return document.getElementById(id);
}

function buildState() {
  return {
    mode: "flight",        // flight | map | victory | gameover
    started: false,
    demo: false,
    demoTime: 2.5,
    time: 0,
    ship: new Ship(2100, 1500),
    starMap: new StarMap(),
    resources: new Resources(),
    log: new DiscoveryLog(),
    contracts: new ContractBoard(),
    upgrades: new Upgrades(),
    hazards: new Hazards(),
    scanner: new Scanner(),
    audio: new AudioSys(),
    renderer: null,
    input: { up: false, down: false, left: false, right: false, brake: false },
    strandedT: 0,
    stranded: false,   // true only while fuel is 0 AND far from Helios;
                       // separate from strandedT so the banner never shows
                       // on a full countdown that was never armed
    gameOverReason: "",
    logVersion: 0,
    contractVersion: 0,
    toast: "",
    toastT: 0,
    upgradeOpen: false,
  };
}

const state = buildState();
state.renderer = new Renderer($("game-canvas"));

// ---------- input ----------

const KEYMAP = {
  ArrowUp: "up", KeyW: "up",
  ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  Space: "brake",
};

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") e.preventDefault();
  state.audio.ensure();
  if (!state.started) {
    startGame();
    return;
  }
  if (KEYMAP[e.code]) {
    state.input[KEYMAP[e.code]] = true;
    return;
  }
  if (e.repeat) return;
  if (e.code === "KeyE") doAction();
  if (e.code === "KeyM") toggleMap();
  if (e.code === "KeyU") toggleUpgrades();
  if (e.code === "KeyR" && (state.mode === "victory" || state.mode === "gameover")) restart();
  if (e.code === "KeyM" && state.mode === "map") { /* handled by toggleMap */ }
});

window.addEventListener("keyup", (e) => {
  if (KEYMAP[e.code]) state.input[KEYMAP[e.code]] = false;
});

$("game-canvas").addEventListener("click", (e) => {
  state.audio.ensure();
  if (!state.started) { startGame(); return; }
  const rect = e.target.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  if (state.mode === "map") {
    // Map click: nearest world to the click becomes the waypoint.
    const scale = Math.min(CANVAS_W / 4200, CANVAS_H / 3000);
    const ox = (CANVAS_W - 4200 * scale) / 2;
    const oy = (CANVAS_H - 3000 * scale) / 2;
    const wx = (sx - ox) / scale;
    const wy = (sy - oy) / scale;
    let best = null;
    let bestD = Infinity;
    for (const w of WORLDS) {
      const d = (w.x - wx) * (w.x - wx) + (w.y - wy) * (w.y - wy);
      if (d < bestD) { bestD = d; best = w; }
    }
    if (best && bestD < 200 * 200) {
      state.starMap.setWaypoint(best.id);
      showToast("Waypoint set: " + best.name);
    }
    return;
  }
  // Flight click: set waypoint to the nearest world near the click.
  const cam = state.renderer.camera;
  const zoom = state.renderer.zoom;
  const wx = cam.x - (CANVAS_W / 2) / zoom + sx / zoom;
  const wy = cam.y - (CANVAS_H / 2) / zoom + sy / zoom;
  let best = null;
  let bestD = Infinity;
  for (const w of WORLDS) {
    const d = (w.x - wx) * (w.x - wx) + (w.y - wy) * (w.y - wy);
    if (d < bestD) { bestD = d; best = w; }
  }
  if (best && bestD < 120 * 120) {
    state.starMap.setWaypoint(best.id);
    showToast("Waypoint set: " + best.name);
  }
});

$("game-canvas").addEventListener("wheel", (e) => {
  e.preventDefault();
  if (state.mode !== "flight") return;
  state.renderer.setZoom(state.renderer.zoom * (e.deltaY > 0 ? 0.9 : 1.11));
}, { passive: false });

function startGame() {
  if (state.started) return;
  state.started = true;
  $("start-overlay").classList.add("hidden");
  state.log.record(state.time, "Surveyor SS-14 launched from Helios Station.", "info");
  state.logVersion += 1;
}

// ---------- actions ----------

function doAction() {
  if (state.mode !== "flight" || !state.started) return;
  const ship = state.ship;
  const action = state.scanner.actionAt(ship.x, ship.y, state.upgrades, state.starMap);
  if (action.kind === "scan") {
    state.scanner.startScan(action.world.id, state.upgrades);
    state.audio.scanBlip();
  } else if (action.kind === "survey") {
    surveySite(action.site);
  }
}

function surveySite(site) {
  const world = worldById(site.world);
  state.starMap.markSurveyed(site.id);
  state.resources.grant(site.resource, site.amount);
  state.resources.grant("Credits", 15);
  state.log.recordDiscovery(state.time, site.name, world.name, site.resource, site.amount);
  state.logVersion += 1;
  state.audio.discoveryChime();
  showToast("DISCOVERY: " + site.name + "  (+" + site.amount + " " + site.resource + ", +15 CR)");
  const done = state.contracts.checkCompletions(state.starMap.surveyedSites, state.starMap.discoveryCount());
  for (const c of done) {
    state.resources.grant("Credits", c.reward);
    state.log.record(state.time, "Contract complete: " + c.name + " (+" + c.reward + " CR)", "contract");
    state.logVersion += 1;
    state.contractVersion += 1;
    state.audio.contractFanfare();
    showToast("CONTRACT COMPLETE: " + c.name + "  (+" + c.reward + " CR)");
  }
  if (state.starMap.discoveryCount() >= WIN_DISCOVERIES) winGame();
}

function winGame() {
  state.mode = "victory";
  $("victory-overlay").classList.remove("hidden");
  $("victory-stats").textContent =
    "30/30 discoveries · " + state.contracts.doneCount() + "/12 contracts · " +
    DiscoveryLog.formatTime(state.time) + " mission time · " + state.resources.credits + " credits banked";
  state.log.record(state.time, "GRAND SURVEY COMPLETE — 30/30 discoveries!", "contract");
  state.logVersion += 1;
  state.audio.contractFanfare();
}

function loseGame(reason) {
  if (state.mode === "gameover") return;
  state.mode = "gameover";
  state.gameOverReason = reason;
  $("gameover-reason").textContent = reason;
  $("gameover-overlay").classList.remove("hidden");
  state.audio.warnAlarm();
}

function restart() {
  // Silence the old audio rig first: its 42 Hz thrust oscillator runs
  // forever once started, and a fresh AudioSys would otherwise hum
  // underneath the new one.
  state.audio.dispose();
  const fresh = buildState();
  fresh.renderer = state.renderer;
  fresh.started = true;
  Object.assign(state, fresh);
  state.renderer = fresh.renderer;
  $("victory-overlay").classList.add("hidden");
  $("gameover-overlay").classList.add("hidden");
  $("start-overlay").classList.add("hidden");
  state.log.record(0, "Surveyor SS-14 launched from Helios Station.", "info");
  state.logVersion += 1;
}

function toggleMap() {
  if (!state.started) return;
  if (state.mode === "flight") state.mode = "map";
  else if (state.mode === "map") state.mode = "flight";
}

function toggleUpgrades() {
  if (!state.started || state.mode !== "flight") return;
  const home = worldById("helios");
  const dx = state.ship.x - home.x;
  const dy = state.ship.y - home.y;
  if (dx * dx + dy * dy > DOCK_RANGE * DOCK_RANGE) {
    showToast("Upgrades are sold at Helios Station — dock within range first.");
    return;
  }
  state.upgradeOpen = !state.upgradeOpen;
  $("upgrade-panel").classList.toggle("hidden", !state.upgradeOpen);
  if (state.upgradeOpen) renderUpgradePanel();
}

function showToast(text) {
  state.toast = text;
  state.toastT = 4;
  const el = $("toast");
  el.textContent = text;
  el.classList.remove("hidden");
}

// ---------- upgrade shop ----------

function renderUpgradePanel() {
  const panel = $("upgrade-list");
  panel.innerHTML = "";
  for (const track of UPGRADE_TRACKS) {
    const lvl = state.upgrades.level(track.id);
    const next = state.upgrades.nextTier(track.id);
    const row = document.createElement("div");
    row.className = "upg-row";
    const name = document.createElement("div");
    name.className = "upg-name";
    name.textContent = track.name + "  " + "●".repeat(lvl) + "○".repeat(3 - lvl);
    const blurb = document.createElement("div");
    blurb.className = "upg-blurb";
    blurb.textContent = track.blurb;
    const btn = document.createElement("button");
    btn.className = "upg-buy";
    if (!next) {
      btn.textContent = "MAXED";
      btn.disabled = true;
    } else {
      btn.textContent = "BUY " + next.label + " — " + next.cost + " CR";
      btn.disabled = !state.resources.canAfford(next.cost);
      btn.addEventListener("click", () => {
        const bought = state.upgrades.buy(track.id, state.resources);
        if (bought) {
          if (track.id === "tank") state.resources.maxFuel = state.upgrades.maxFuel();
          if (track.id === "shield") {
            state.ship.maxHull = state.upgrades.maxHull();
            state.ship.hull = Math.min(state.ship.hull + 25, state.ship.maxHull);
          }
          state.log.record(state.time, "Installed " + bought.label + " (" + track.name + ").", "info");
          state.logVersion += 1;
          state.audio.discoveryChime();
          renderUpgradePanel();
        }
      });
    }
    row.appendChild(name);
    row.appendChild(blurb);
    row.appendChild(btn);
    panel.appendChild(row);
  }
}

// ---------- HUD ----------

function updateHUD() {
  const r = state.resources.snapshot();
  $("res-fuel").textContent = r.fuel + "/" + r.maxFuel;
  $("res-data").textContent = String(r.data);
  $("res-alloy").textContent = String(r.alloy);
  $("res-bio").textContent = String(r.bio);
  $("res-relic").textContent = String(r.relic);
  $("res-credits").textContent = String(r.credits);
  $("disc-count").textContent = state.starMap.discoveryCount() + "/30";
  $("contract-count").textContent = state.contracts.doneCount() + "/12";
  $("clock").textContent = DiscoveryLog.formatTime(state.time);
  $("fuel-bar").style.width = Math.max(0, (r.fuel / r.maxFuel) * 100) + "%";
  $("fuel-bar").className = "bar-fill" + (r.fuel < 25 ? " low" : "");
  $("hull-bar").style.width = Math.max(0, (state.ship.hull / state.ship.maxHull) * 100) + "%";
  $("hull-bar").className = "bar-fill" + (state.ship.hull < 35 ? " low" : "");
  $("hull-num").textContent = Math.floor(state.ship.hull) + "%";
  $("speed-num").textContent = Math.floor(state.ship.speed()) + " u/s";
  // Context prompt: what E does here.
  const prompt = $("prompt");
  if (state.mode !== "flight" || !state.started) {
    prompt.textContent = state.mode === "map" ? "STAR MAP — click a world to set waypoint · [M] close" : "";
  } else {
    const action = state.scanner.actionAt(state.ship.x, state.ship.y, state.upgrades, state.starMap);
    if (action.kind === "scan") prompt.textContent = "[E] SCAN " + action.world.name.toUpperCase() + "  ·  range " + state.upgrades.scanRange();
    else if (action.kind === "survey") prompt.textContent = "[E] SURVEY " + action.site.name.toUpperCase() + "  (+" + action.site.amount + " " + action.site.resource + ")";
    else if (action.kind === "scanning") prompt.textContent = "SCANNING " + action.world.name.toUpperCase() + "…";
    else if (state.resources.fuel === 0) prompt.textContent = "OUT OF FUEL — drift to Helios Station or be lost";
    else prompt.textContent = "Fly to a world · [E] scan · [M] star map · [U] upgrades at station";
  }
  // Stranded countdown: show ONLY while truly stranded — fuel at 0 AND
  // farther than STRANDED_RANGE from Helios Station, in flight mode.
  // The loop arms strandedT once, on the transition into the stranded
  // condition, and holds it at 0 otherwise — but the banner still checks
  // the real condition itself, so it never shows on a stale timer.
  const home = worldById("helios");
  const dhHome = Math.hypot(state.ship.x - home.x, state.ship.y - home.y);
  const stranded = state.mode === "flight" && state.started && state.resources.fuel <= 0 && dhHome > STRANDED_RANGE && state.strandedT > 0;
  if (stranded) {
    $("stranded").textContent = "!! STRANDED IN " + Math.ceil(state.strandedT) + " — OUT OF FUEL !!";
    $("stranded").classList.remove("hidden");
  } else {
    $("stranded").classList.add("hidden");
  }
  // Toast expiry.
  if (state.toastT > 0) {
    state.toastT -= 1 / 60;
    if (state.toastT <= 0) $("toast").classList.add("hidden");
  }
  // Log + contracts rebuild only when changed.
  if (state._logRendered !== state.logVersion) {
    state.log.render($("log-list"));
    state._logRendered = state.logVersion;
  }
  if (state._contractRendered !== state.contractVersion) {
    renderContracts();
    state._contractRendered = state.contractVersion;
  }
}

function renderContracts() {
  const list = $("contract-list");
  list.innerHTML = "";
  for (const c of CONTRACTS) {
    const done = state.contracts.status(c.id) === "done";
    const li = document.createElement("li");
    li.className = done ? "contract-done" : "contract-active";
    let progress = "";
    if (c.sites) {
      const have = c.sites.filter((s) => state.starMap.isSurveyed(s)).length;
      progress = " " + have + "/" + c.sites.length;
    }
    li.textContent = (done ? "✓ " : "○ ") + c.name + progress + "  +" + c.reward + " CR";
    list.appendChild(li);
  }
}

// ---------- frame loop ----------

let lastT = 0;

function frame(t) {
  requestAnimationFrame(frame);
  const dt = state.demo ? 0 : Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  const now = state.demo ? state.demoTime : t / 1000;
  if (state.started && state.mode === "flight" && !state.demo) {
    state.time += dt;
    const ship = state.ship;
    const gravity = state.hazards.gravityAccel(ship.x, ship.y);
    ship.update(dt, state.input, state.upgrades, state.resources, gravity);
    state.audio.setThrust(ship.thrusting);
    // Lose: hull destroyed. Checked BEFORE docking repair, so a ship
    // that breaks apart at the station is not resurrected by it.
    if (ship.destroyed()) {
      loseGame("HULL DESTROYED — the Surveyor broke apart in the dark.");
    }
    // Docking at Helios Station: refuel + repair (living ships only).
    const home = worldById("helios");
    const dh = Math.hypot(ship.x - home.x, ship.y - home.y);
    if (dh < DOCK_RANGE && ship.hull > 0) {
      state.resources.fuel = Math.min(state.resources.maxFuel, state.resources.fuel + 20 * dt);
      ship.repair(5 * dt);
    }
    // Scanner progress.
    const scannedWorld = state.scanner.update(dt);
    if (scannedWorld) {
      const w = worldById(scannedWorld);
      state.starMap.markScanned(scannedWorld);
      const sites = SITES.filter((s) => s.world === scannedWorld);
      state.scanner.setMessage("Scan complete: " + w.name + " — " + sites.length + " sites found", 5);
      state.log.record(state.time, "Scanned " + w.name + ": " + sites.map((s) => s.name).join(", ") + ".", "info");
      state.logVersion += 1;
      state.audio.scanBlip();
    }
    // Solar flare clock.
    const flareEvent = state.hazards.updateFlare(dt);
    if (flareEvent === "warn") {
      state.log.record(state.time, "WARNING: solar flare inbound — shelter near a world!", "hazard");
      state.logVersion += 1;
      state.audio.warnAlarm();
    }
    if (state.hazards.flareActive() && !state.upgrades.flareImmune()) {
      if (!state.hazards.sheltered(ship.x, ship.y)) {
        ship.damage(3 * dt);
      }
    }
    // Asteroid collisions.
    const hit = state.hazards.rockHit(ship.x, ship.y, state.time);
    if (hit) {
      const dmg = state.upgrades.collisionDamage(8);
      ship.damage(dmg);
      ship.vx = -ship.vx * 0.5;
      ship.vy = -ship.vy * 0.5;
      state.log.record(state.time, "Hull hit in " + hit.field.name + "! -" + Math.round(dmg) + " hull.", "hazard");
      state.logVersion += 1;
      state.audio.thud();
    }
    // Lose: hull destroyed.
    if (ship.destroyed()) {
      loseGame("HULL DESTROYED — the Surveyor broke apart in the dark.");
    }
    // Lose: stranded out of fuel, far from home. The countdown is armed
    // ONCE, on the transition into the stranded condition: the banner
    // flag (state.stranded) and the countdown (state.strandedT) are
    // separate, so the banner only shows while truly stranded and the
    // countdown always starts from a full STRANDED_TIME. Drifting back
    // within range (or refuelling) disarms it and resets the countdown.
    const isStranded = state.resources.fuel <= 0 && dh > STRANDED_RANGE;
    if (isStranded) {
      if (!state.stranded) {
        state.stranded = true;
        state.strandedT = STRANDED_TIME;
      }
      state.strandedT -= dt;
      if (state.strandedT <= 0 && state.mode === "flight") {
        loseGame("STRANDED — out of fuel in deep space, " + Math.floor(dh) + " units from home.");
      }
    } else {
      state.stranded = false;
      state.strandedT = 0;
    }
  }
  state.renderer.draw(state, now);
  updateHUD();
}

// ---------- demo scenes (deterministic states for screenshots) ----------

function setupDemo(scene) {
  state.demo = true;
  state.started = true;
  state.demoTime = 2.5;
  $("start-overlay").classList.add("hidden");
  const R = state.resources;
  const SM = state.starMap;
  const L = state.log;
  if (scene === "cover") {
    // Mid-flight between Veyra / Keth / Helios, zoomed out so three
    // named worlds share one frame; log full, waypoint set.
    state.renderer.setZoom(0.62);
    state.ship.x = 2075; state.ship.y = 1200;
    state.ship.vx = 120; state.ship.vy = 40;
    state.ship.angle = -0.5;
    state.ship.thrusting = true;
    SM.markScanned("veyra"); SM.markScanned("keth"); SM.markScanned("thalassa");
    for (const id of ["veyra-ruins", "veyra-cryo", "keth-dunes", "thal-trench", "thal-kelp"]) SM.markSurveyed(id);
    R.fuel = 82; R.data = 14; R.alloy = 32; R.bio = 7; R.relic = 2; R.credits = 340;
    state.time = 434;
    // Record oldest first: the log shows newest on top.
    L.record(122, "Found Veyra Ruins on Veyra Prime (+2 Relic)", "discovery");
    L.record(187, "Found Cryo Vent on Veyra Prime (+3 Bio)", "discovery");
    L.record(241, "Found Dune Sea on Keth-2 (+4 Data)", "discovery");
    L.record(298, "Scanned Thalassa Deep: Abyssal Trench, Kelp Forest, Tidal Vault.", "info");
    L.record(352, "Contract complete: Sample Thalassa's Ocean (+130 CR)", "contract");
    L.record(401, "Found Abyssal Trench on Thalassa Deep (+4 Bio)", "discovery");
    L.record(434, "Found Kelp Forest on Thalassa Deep (+3 Bio)", "discovery");
    state.contracts.states.set("c-ocean", "done");
    state.contracts.states.set("c-ruins", "done");
    state.contractVersion = 1;
    state.starMap.setWaypoint("veil");
    state.logVersion += 1;
  } else if (scene === "map") {
    state.mode = "map";
    state.ship.x = 2400; state.ship.y = 1400;
    for (const id of ["veyra", "keth", "thalassa", "mordun", "ixal", "nereid"]) SM.markScanned(id);
    for (const id of ["veyra-ruins", "veyra-cryo", "veyra-flats", "keth-dunes", "thal-trench", "mordun-eye"]) SM.markSurveyed(id);
    R.fuel = 64; R.data = 22; R.alloy = 41; R.bio = 7; R.relic = 4; R.credits = 485;
    state.time = 812;
    L.record(760, "Scanned Mordun: Storm Eye, Cloud Cities.", "info");
    L.record(812, "Found Storm Eye on Mordun (+5 Data)", "discovery");
    state.logVersion += 1;
  } else if (scene === "scan") {
    // Parked at Veyra Prime mid-scan, panel answering.
    state.ship.x = 1580; state.ship.y = 990;
    state.ship.vx = 0; state.ship.vy = 0;
    state.ship.angle = -2.2;
    SM.markScanned("keth");
    for (const id of ["keth-dunes", "keth-crater"]) SM.markSurveyed(id);
    state.scanner.scanning = { worldId: "veyra", progress: 0.55, duration: 2.5 };
    R.fuel = 71; R.data = 9; R.alloy = 23; R.bio = 0; R.relic = 0; R.credits = 210;
    state.time = 265;
    L.record(98, "Scanned Keth-2: Dune Sea, Glass Crater.", "info");
    L.record(164, "Found Dune Sea on Keth-2 (+4 Data)", "discovery");
    L.record(203, "Found Glass Crater on Keth-2 (+5 Alloy)", "discovery");
    L.record(265, "Scanning Veyra Prime…", "info");
    state.logVersion += 1;
  } else if (scene === "victory") {
    for (const s of SITES) SM.markSurveyed(s.id);
    for (const w of WORLDS) SM.markScanned(w.id);
    R.fuel = 58; R.data = 61; R.alloy = 74; R.bio = 38; R.relic = 21; R.credits = 2140;
    state.time = 2847;
    state.ship.x = 2100; state.ship.y = 1500;
    L.record(2655, "Found Ghost Signal on Veil Nebula (+3 Relic)", "discovery");
    L.record(2712, "Contract complete: Trace the Echo Relay (+140 CR)", "contract");
    L.record(2790, "Found Black Box K-7 on Echo Relay (+5 Data)", "discovery");
    L.record(2831, "Found Derelict Bridge on Echo Relay (+2 Relic)", "discovery");
    state.logVersion += 1;
    // Mark all 12 contracts done (all their sites are surveyed).
    state.contracts.checkCompletions(state.starMap.surveyedSites, state.starMap.discoveryCount());
    state.contractVersion = 1;
    winGame();
  }
  state._logRendered = -1;
  state._contractRendered = -1;
}

// ---------- debug hooks (driven by the QA harness, same code paths) ----------

window.SURVEYOR = {
  state,
  start: startGame,
  doAction,
  surveySite,
  toggleMap,
  teleport(x, y) {
    state.ship.x = x;
    state.ship.y = y;
    state.ship.vx = 0;
    state.ship.vy = 0;
  },
  setFuel(n) { state.resources.fuel = n; },
  setHull(n) { state.ship.hull = n; },
  scanWorld(id) {
    state.starMap.markScanned(id);
  },
};

// ---------- boot ----------

const params = new URLSearchParams(window.location.search);
const scene = params.get("scene");
if (scene) {
  setupDemo(scene);
} else {
  state.log.render($("log-list"));
  renderContracts();
  state._logRendered = 0;
  state._contractRendered = 0;
}
requestAnimationFrame(frame);
