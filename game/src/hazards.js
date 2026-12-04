// hazards.js — The 3 hazard families of STELLAR SURVEYOR.
//
// Asteroid fields (collision damage), solar flares (timed hull damage
// unless sheltered or shielded) and gravity wells (the two gas giants
// pull the ship). One job only: hazard data + per-frame hazard effects.

import { WORLDS } from "./planets.js";

// Deterministic rock layouts: seeded positions, no Math.random at runtime.
function seededRocks(seed, count, cx, cy, radius) {
  const rocks = [];
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i += 1) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * radius;
    rocks.push({
      x: cx + Math.cos(a) * d,
      y: cy + Math.sin(a) * d,
      r: 8 + rand() * 14,
      spin: rand() * 0.6 - 0.3,
    });
  }
  return rocks;
}

export const ASTEROID_FIELDS = [
  { id: "shattered-belt", name: "The Shattered Belt", x: 2300, y: 1700, radius: 280, rocks: seededRocks(11, 26, 2300, 1700, 280) },
  { id: "pyre-debris",    name: "Pyre Debris",        x: 1300, y: 2600, radius: 220, rocks: seededRocks(77, 20, 1300, 2600, 220) },
];

export const FLARE_CYCLE = 45;   // seconds between flares
export const FLARE_WARN = 5;     // warning before the flare hits
export const FLARE_HIT = 4;      // flare duration (hull damage while active)

export class Hazards {
  constructor() {
    this.flareTimer = FLARE_CYCLE;  // counts down to the next flare
    this.flarePhase = "calm";      // "calm" | "warn" | "hit"
    this.flarePhaseT = 0;
    this.lastRockHit = 0;          // mission time of last collision (debounce)
  }

  gravityWells() {
    return WORLDS.filter((w) => w.gravity > 0);
  }

  // Advance the flare clock. Returns "warn" on the frame the warning
  // starts, "hit" on the frame the flare starts, else null.
  updateFlare(dt) {
    this.flareTimer -= dt;
    if (this.flarePhase === "calm" && this.flareTimer <= FLARE_WARN) {
      this.flarePhase = "warn";
      this.flarePhaseT = FLARE_WARN;
      return "warn";
    }
    if (this.flarePhase === "warn") {
      this.flarePhaseT -= dt;
      if (this.flarePhaseT <= 0) {
        this.flarePhase = "hit";
        this.flarePhaseT = FLARE_HIT;
        return "hit";
      }
    } else if (this.flarePhase === "hit") {
      this.flarePhaseT -= dt;
      if (this.flarePhaseT <= 0) {
        this.flarePhase = "calm";
        this.flareTimer = FLARE_CYCLE;
      }
    }
    return null;
  }

  flareActive() {
    return this.flarePhase === "hit";
  }

  flareWarning() {
    return this.flarePhase === "warn";
  }

  // Gravity pull on the ship from the gas giants (accel vector).
  gravityAccel(x, y) {
    let ax = 0;
    let ay = 0;
    for (const w of this.gravityWells()) {
      const dx = w.x - x;
      const dy = w.y - y;
      const d2 = dx * dx + dy * dy;
      const d = Math.sqrt(d2);
      if (d > 60 && d < 520) {
        const pull = 26000 / Math.max(d2, 9000);
        ax += (dx / d) * pull;
        ay += (dy / d) * pull;
      }
    }
    return { ax, ay };
  }

  // Rock collision check. Returns the rock hit (or null). Debounced by
  // the caller through lastRockHit so one rock cannot shred the hull.
  rockHit(x, y, now) {
    if (now - this.lastRockHit < 1.0) return null;
    for (const f of ASTEROID_FIELDS) {
      for (const r of f.rocks) {
        const dx = x - r.x;
        const dy = y - r.y;
        if (dx * dx + dy * dy < (r.r + 12) * (r.r + 12)) {
          this.lastRockHit = now;
          return { field: f, rock: r };
        }
      }
    }
    return null;
  }

  // Is the ship sheltered from a flare (close to any world)?
  sheltered(x, y) {
    for (const w of WORLDS) {
      const dx = x - w.x;
      const dy = y - w.y;
      if (dx * dx + dy * dy < (w.r + 160) * (w.r + 160)) return w;
    }
    return null;
  }
}
