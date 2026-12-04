// starMap.js — Star map state: which worlds are scanned, which sites are
// surveyed, and where the ship's waypoint points.
//
// One job only: exploration bookkeeping + route math. Rendering lives in
// render.js; the map overlay toggle lives in main.js.

import { WORLDS, SITES, sitePosition } from "./planets.js";

export const MAP_WIDTH = 4200;
export const MAP_HEIGHT = 3000;

export class StarMap {
  constructor() {
    this.scannedWorlds = new Set();   // world ids revealed by the scanner
    this.surveyedSites = new Set();   // site ids fully surveyed (discoveries)
    this.waypointWorldId = "veil";    // first contract target
  }

  markScanned(worldId) {
    this.scannedWorlds.add(worldId);
  }

  isScanned(worldId) {
    return this.scannedWorlds.has(worldId);
  }

  markSurveyed(siteId) {
    this.surveyedSites.add(siteId);
  }

  isSurveyed(siteId) {
    return this.surveyedSites.has(siteId);
  }

  discoveryCount() {
    return this.surveyedSites.size;
  }

  surveyedOnWorld(worldId) {
    return SITES.filter((s) => s.world === worldId && this.surveyedSites.has(s.id)).length;
  }

  totalSitesOnWorld(worldId) {
    return SITES.filter((s) => s.world === worldId).length;
  }

  // Worlds whose sites are all surveyed.
  fullySurveyedWorlds() {
    return WORLDS.filter((w) => this.surveyedOnWorld(w.id) === this.totalSitesOnWorld(w.id));
  }

  setWaypoint(worldId) {
    if (WORLDS.some((w) => w.id === worldId)) this.waypointWorldId = worldId;
  }

  waypointWorld() {
    return WORLDS.find((w) => w.id === this.waypointWorldId) || null;
  }

  // Nearest unsurveyed site to a point — the "next objective" hint.
  nearestUnsurveyedSite(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const s of SITES) {
      if (this.surveyedSites.has(s.id)) continue;
      const p = sitePosition(s);
      const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  // Straight-line distance between two worlds (route planning).
  static worldDistance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
