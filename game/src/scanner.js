// scanner.js — The survey scanner: scan a world, then survey its sites.
//
// One job only: the scan/survey interaction. Fly within range of a world
// and press E: a scan takes a few seconds and reveals the world's sites.
// Fly to a revealed site marker and press E again: the site is surveyed,
// a discovery is recorded, and its resource is granted.

import { WORLDS, SITES, sitePosition, worldById } from "./planets.js";

export const SURVEY_RANGE = 95;   // how close to a site marker to survey

export class Scanner {
  constructor() {
    this.scanning = null;   // { worldId, progress, duration } while scanning
    this.message = "";      // last scan result line, shown in the HUD
    this.messageT = 0;
  }

  // Nearest unscanned world within range, or null.
  scanTarget(x, y, upgrades, scannedWorlds) {
    const range = upgrades.scanRange();
    let best = null;
    let bestD = Infinity;
    for (const w of WORLDS) {
      if (scannedWorlds.has(w.id)) continue;
      const dx = x - w.x;
      const dy = y - w.y;
      const d = Math.sqrt(dx * dx + dy * dy) - w.r;
      if (d < range && d < bestD) { bestD = d; best = w; }
    }
    return best;
  }

  // Nearest revealed, unsurveyed site within survey range, or null.
  surveyTarget(x, y, starMap) {
    let best = null;
    let bestD = Infinity;
    for (const s of SITES) {
      if (!starMap.isScanned(s.world)) continue;
      if (starMap.isSurveyed(s.id)) continue;
      const p = sitePosition(s);
      const dx = x - p.x;
      const dy = y - p.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < SURVEY_RANGE && d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  // What the E key should do right now: "scan" a world, "survey" a site,
  // or nothing. The HUD prompt reads this.
  actionAt(x, y, upgrades, starMap) {
    if (this.scanning) return { kind: "scanning", world: worldById(this.scanning.worldId) };
    const site = this.surveyTarget(x, y, starMap);
    if (site) return { kind: "survey", site, world: worldById(site.world) };
    const world = this.scanTarget(x, y, upgrades, starMap.scannedWorlds);
    if (world) return { kind: "scan", world };
    return { kind: "none" };
  }

  startScan(worldId, upgrades) {
    if (this.scanning) return false;
    this.scanning = { worldId, progress: 0, duration: upgrades.scanDuration() };
    return true;
  }

  // Advance an in-progress scan. Returns the finished world id, or null.
  update(dt) {
    if (this.messageT > 0) this.messageT -= dt;
    if (!this.scanning) return null;
    this.scanning.progress += dt / this.scanning.duration;
    if (this.scanning.progress >= 1) {
      const done = this.scanning.worldId;
      this.scanning = null;
      return done;
    }
    return null;
  }

  setMessage(text, seconds) {
    this.message = text;
    this.messageT = seconds || 4;
  }
}
