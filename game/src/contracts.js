// contracts.js — The 12 named Survey Guild contracts.
//
// One job only: contract data + completion checks. A contract completes
// when its required sites are surveyed (or the grand survey hits 30/30);
// completing one pays credits at once and writes to the discovery log.

export const CONTRACT_COUNT = 12;

export const CONTRACTS = [
  { id: "c-veil",    name: "Chart the Veil Nebula",    sites: ["veil-heart", "veil-ghost"],        reward: 150, blurb: "Map the violet cloud end to end." },
  { id: "c-blackbox", name: "Recover Black Box K-7",   sites: ["echo-blackbox"],                   reward: 120, blurb: "The relay's last 40 seconds." },
  { id: "c-belt",    name: "Map the Shattered Belt",   sites: ["ostrum-ring", "keth-crater"],      reward: 100, blurb: "Debris fields, two of them." },
  { id: "c-ocean",   name: "Sample Thalassa's Ocean",  sites: ["thal-trench", "thal-kelp"],        reward: 130, blurb: "Life from the black ocean." },
  { id: "c-ruins",   name: "Survey Veyra's Ruins",    sites: ["veyra-ruins", "veyra-cryo"],       reward: 110, blurb: "Arches older than the colonies." },
  { id: "c-storms",  name: "Catalog Ixal's Storms",    sites: ["ixal-fields", "ixal-spires"],      reward: 100, blurb: "A storm that never stops talking." },
  { id: "c-relay",   name: "Trace the Echo Relay",     sites: ["echo-blackbox", "echo-bridge"],    reward: 140, blurb: "What silenced the relay?" },
  { id: "c-crystal", name: "Harvest Zhar's Crystals",  sites: ["zhar-spires", "zhar-prism"],       reward: 110, blurb: "Resonant crystal, hull-grade." },
  { id: "c-core",    name: "Probe Caldera's Core",     sites: ["caldera-flow", "caldera-ash"],     reward: 100, blurb: "Magma and ash, read like rings." },
  { id: "c-rings",   name: "Chart Ostrum's Rings",     sites: ["ostrum-ring", "ostrum-moon"],      reward: 120, blurb: "Ring ice and a shepherd moon." },
  { id: "c-beacon",  name: "Wake Pyre's Beacon",       sites: ["pyre-beacon", "pyre-shrine"],      reward: 130, blurb: "A beacon blinking once a minute." },
  { id: "c-grand",   name: "Complete the Grand Survey", sites: null,                                reward: 400, blurb: "Survey all 30 sites. The Guild's top prize." },
];

export class ContractBoard {
  constructor() {
    // status: "active" | "done"
    this.states = new Map(CONTRACTS.map((c) => [c.id, "active"]));
  }

  status(id) {
    return this.states.get(id) || "active";
  }

  doneCount() {
    let n = 0;
    for (const s of this.states.values()) if (s === "done") n += 1;
    return n;
  }

  // Check every active contract against the surveyed set; returns the
  // list of contracts that just completed (caller pays + logs them).
  checkCompletions(surveyedSites, discoveryCount) {
    const completed = [];
    for (const c of CONTRACTS) {
      if (this.states.get(c.id) === "done") continue;
      let done = false;
      if (c.sites === null) {
        done = discoveryCount >= 30;
      } else {
        done = c.sites.every((s) => surveyedSites.has(s));
      }
      if (done) {
        this.states.set(c.id, "done");
        completed.push(c);
      }
    }
    return completed;
  }

  // First active contract, for the "next objective" hint.
  nextActive() {
    return CONTRACTS.find((c) => this.states.get(c.id) === "active") || null;
  }
}
