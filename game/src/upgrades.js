// upgrades.js — The 4 ship upgrade tracks, 3 tiers each.
//
// One job only: upgrade data + buying rules. Upgrades are bought at
// Helios Station (the shop panel in main.js); each tier's effect is
// read by ship.js / scanner.js / hazards.js through level getters.

export const UPGRADE_TRACKS = [
  {
    id: "engine",
    name: "Engine",
    blurb: "Thrust +30% per tier. Get there before the fuel runs out.",
    tiers: [
      { cost: 100, label: "Mk II Thrusters" },
      { cost: 220, label: "Mk III Thrusters" },
      { cost: 380, label: "Ion Drive" },
    ],
  },
  {
    id: "tank",
    name: "Fuel Tank",
    blurb: "+40 max fuel per tier. Longer routes, fewer refuels.",
    tiers: [
      { cost: 80,  label: "Aux Tank I" },
      { cost: 180, label: "Aux Tank II" },
      { cost: 320, label: "Aux Tank III" },
    ],
  },
  {
    id: "scanner",
    name: "Scanner",
    blurb: "+90 scan range and faster scans per tier.",
    tiers: [
      { cost: 90,  label: "Long-Range Array" },
      { cost: 200, label: "Deep Scanner" },
      { cost: 340, label: "Survey Suite" },
    ],
  },
  {
    id: "shield",
    name: "Shield",
    blurb: "+25 hull per tier; tier 2 shrugs off solar flares.",
    tiers: [
      { cost: 120, label: "Deflector I" },
      { cost: 260, label: "Deflector II" },
      { cost: 420, label: "Aegis Plating" },
    ],
  },
];

export class Upgrades {
  constructor() {
    this.levels = { engine: 0, tank: 0, scanner: 0, shield: 0 };
  }

  level(trackId) {
    return this.levels[trackId] || 0;
  }

  maxed(trackId) {
    const track = UPGRADE_TRACKS.find((t) => t.id === trackId);
    return this.levels[trackId] >= track.tiers.length;
  }

  nextTier(trackId) {
    const track = UPGRADE_TRACKS.find((t) => t.id === trackId);
    if (!track) return null;
    const lvl = this.levels[trackId];
    return lvl < track.tiers.length ? track.tiers[lvl] : null;
  }

  // Buy the next tier if affordable. Returns the bought tier or null.
  buy(trackId, resources) {
    const tier = this.nextTier(trackId);
    if (!tier) return null;
    if (!resources.spendCredits(tier.cost)) return null;
    this.levels[trackId] += 1;
    return tier;
  }

  // Derived ship stats, read by ship.js / scanner.js / hazards.js.
  thrustMultiplier() {
    return 1 + 0.3 * this.levels.engine;
  }

  maxFuel() {
    return 100 + 40 * this.levels.tank;
  }

  maxHull() {
    return 100 + 25 * this.levels.shield;
  }

  scanRange() {
    return 260 + 90 * this.levels.scanner;
  }

  scanDuration() {
    return Math.max(0.9, 2.5 - 0.7 * this.levels.scanner);
  }

  flareImmune() {
    return this.levels.shield >= 2;
  }

  collisionDamage(raw) {
    return this.levels.shield >= 3 ? raw * 0.5 : raw;
  }
}
