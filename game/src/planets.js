// planets.js — World and survey-site definitions for STELLAR SURVEYOR.
//
// One job only: the static data of the 14 worlds and the 30 named survey
// sites, plus the small lookups the rest of the game uses. No game logic
// lives here; no state is mutated here.

export const WORLD_COUNT = 14;
export const SITE_COUNT = 30;

// World catalogue. x/y live in world units (the map is 4200 x 3000).
// kind drives the procedural look in render.js; gravity marks the two
// gas giants whose wells pull the ship (hazards.js).
export const WORLDS = [
  { id: "helios",   name: "Helios Station", kind: "station",  x: 2100, y: 1500, r: 46,  color: "#ffd166", gravity: 0,   blurb: "Home base. Refuel, repair and upgrade here." },
  { id: "veyra",    name: "Veyra Prime",    kind: "rocky",    x: 1500, y: 1050, r: 64,  color: "#c97b4a", gravity: 0,   blurb: "Rust-red ruins world." },
  { id: "keth",     name: "Keth-2",         kind: "desert",   x: 2650, y:  950, r: 58,  color: "#e0b25a", gravity: 0,   blurb: "Dune sea under twin suns." },
  { id: "thalassa", name: "Thalassa Deep",  kind: "ocean",    x: 2900, y: 1950, r: 70,  color: "#3fa7c9", gravity: 0,   blurb: "A whole world of black ocean." },
  { id: "mordun",   name: "Mordun",         kind: "gas",      x: 1100, y: 1900, r: 110, color: "#b98a5a", gravity: 1,   blurb: "Gas giant. Its well tugs at passing ships." },
  { id: "ixal",     name: "Ixal",           kind: "storm",    x: 3300, y: 1300, r: 52,  color: "#8f7fd4", gravity: 0,   blurb: "Permanent lightning storms." },
  { id: "nereid",   name: "Nereid-9",       kind: "ice",      x:  800, y:  900, r: 46,  color: "#bfe6f2", gravity: 0,   blurb: "Frozen lakes, ice caves." },
  { id: "zhar",     name: "Zhar",           kind: "crystal",  x: 3600, y: 2100, r: 60,  color: "#7ee0c2", gravity: 0,   blurb: "Crystal spires sing in the wind." },
  { id: "caldera",  name: "Caldera-4",      kind: "volcanic", x: 1750, y: 2350, r: 56,  color: "#e05a3a", gravity: 0,   blurb: "Magma flows, ash plains." },
  { id: "ostrum",   name: "Ostrum",         kind: "ringed",   x: 3900, y:  700, r: 96,  color: "#d4a24e", gravity: 1,   blurb: "Ringed giant. Shepherd moon inside the rings." },
  { id: "pyre",     name: "Pyre-1",         kind: "ember",    x:  600, y: 2400, r: 50,  color: "#ff7a45", gravity: 0,   blurb: "Ember world with a dead beacon." },
  { id: "lumen",    name: "Lumen Reef",     kind: "reef",     x: 2500, y: 2600, r: 54,  color: "#5fe08a", gravity: 0,   blurb: "Bioluminescent reef in orbit." },
  { id: "veil",     name: "Veil Nebula",    kind: "nebula",   x: 3400, y:  300, r: 80,  color: "#c77dff", gravity: 0,   blurb: "A violet cloud that hides a signal." },
  { id: "echo",     name: "Echo Relay",     kind: "derelict", x:  450, y: 1500, r: 40,  color: "#9aa7b8", gravity: 0,   blurb: "A derelict relay, silent for decades." },
];

// The 30 survey sites. dx/dy are offsets from the parent world's centre,
// so every site sits on or just off its world and is reachable by flying
// there and pressing E. Each survey grants the named resource.
export const SITES = [
  { id: "veyra-ruins",   world: "veyra",    name: "Veyra Ruins",    dx: -30, dy: -18, resource: "Relic",  amount: 2, flavor: "Carved arches older than any colony record." },
  { id: "veyra-cryo",    world: "veyra",    name: "Cryo Vent",      dx:  34, dy:  22, resource: "Bio",    amount: 3, flavor: "Microbes asleep in the vent ice." },
  { id: "veyra-flats",   world: "veyra",    name: "Iron Flats",     dx:  10, dy:  40, resource: "Alloy",  amount: 6, flavor: "Meteoric iron, easy to cut." },
  { id: "keth-dunes",    world: "keth",     name: "Dune Sea",       dx: -26, dy:  10, resource: "Data",   amount: 4, flavor: "Wind patterns hide old landing grids." },
  { id: "keth-crater",   world: "keth",     name: "Glass Crater",   dx:  28, dy: -20, resource: "Alloy",  amount: 5, flavor: "Impact glass, pure silica." },
  { id: "thal-trench",   world: "thalassa", name: "Abyssal Trench", dx: -34, dy:  14, resource: "Bio",    amount: 4, flavor: "Bioluminescent fish at 9 km down." },
  { id: "thal-kelp",     world: "thalassa", name: "Kelp Forest",    dx:  30, dy: -26, resource: "Bio",    amount: 3, flavor: "Kelp the size of towers." },
  { id: "thal-vault",    world: "thalassa", name: "Tidal Vault",    dx:   4, dy:  38, resource: "Relic",  amount: 2, flavor: "A sealed door under the tide." },
  { id: "mordun-eye",    world: "mordun",   name: "Storm Eye",      dx: -52, dy: -30, resource: "Data",   amount: 5, flavor: "The eye has held for three centuries." },
  { id: "mordun-cities", world: "mordun",   name: "Cloud Cities",   dx:  58, dy:  40, resource: "Relic",  amount: 2, flavor: "Abandoned habitats riding the clouds." },
  { id: "ixal-fields",   world: "ixal",     name: "Lightning Fields", dx: -24, dy: -16, resource: "Data", amount: 4, flavor: "A storm that never stops talking." },
  { id: "ixal-spires",   world: "ixal",     name: "Ion Spires",     dx:  26, dy:  18, resource: "Alloy",  amount: 5, flavor: "Spires charged to a million volts." },
  { id: "nereid-lake",   world: "nereid",   name: "Frozen Lake",    dx: -20, dy:  12, resource: "Bio",    amount: 3, flavor: "Life frozen mid-swim." },
  { id: "nereid-caves",  world: "nereid",   name: "Ice Caves",      dx:  22, dy: -14, resource: "Relic",  amount: 2, flavor: "Carvings under the ice." },
  { id: "zhar-spires",   world: "zhar",     name: "Crystal Spires", dx: -28, dy: -12, resource: "Alloy",  amount: 6, flavor: "Resonant crystal, hull-grade." },
  { id: "zhar-prism",    world: "zhar",     name: "Prism Caves",    dx:  30, dy:  16, resource: "Data",   amount: 4, flavor: "Light bends here in straight lines." },
  { id: "caldera-flow",  world: "caldera",  name: "Magma Flow",     dx: -26, dy:  18, resource: "Alloy",  amount: 5, flavor: "Fresh basalt, still warm." },
  { id: "caldera-ash",   world: "caldera",  name: "Ash Plains",     dx:  28, dy: -20, resource: "Data",   amount: 4, flavor: "Ash layers read like tree rings." },
  { id: "ostrum-ring",   world: "ostrum",   name: "Ring Debris",    dx: -60, dy: -34, resource: "Alloy",  amount: 6, flavor: "Ring ice laced with old hull metal." },
  { id: "ostrum-moon",   world: "ostrum",   name: "Shepherd Moon",  dx:  62, dy:  30, resource: "Relic",  amount: 2, flavor: "A moon that herds the rings." },
  { id: "pyre-beacon",   world: "pyre",     name: "Ember Beacon",   dx: -22, dy: -12, resource: "Data",   amount: 4, flavor: "The beacon still blinks, once a minute." },
  { id: "pyre-shrine",   world: "pyre",     name: "Ashen Shrine",   dx:  24, dy:  16, resource: "Relic",  amount: 2, flavor: "Offerings to a star that died." },
  { id: "lumen-kelp",    world: "lumen",    name: "Glow Kelp",      dx: -24, dy:  10, resource: "Bio",    amount: 4, flavor: "Kelp that lights the water green." },
  { id: "lumen-spores",  world: "lumen",    name: "Spore Clouds",   dx:  26, dy: -14, resource: "Bio",    amount: 3, flavor: "Spores drift for kilometres." },
  { id: "veil-heart",    world: "veil",     name: "Veil Heart",     dx: -36, dy: -10, resource: "Data",   amount: 5, flavor: "The cloud's core hums a low note." },
  { id: "veil-ghost",    world: "veil",     name: "Ghost Signal",   dx:  38, dy:  14, resource: "Relic",  amount: 3, flavor: "A signal with no sender." },
  { id: "echo-blackbox", world: "echo",     name: "Black Box K-7",  dx: -18, dy: -10, resource: "Data",   amount: 5, flavor: "The relay's last 40 seconds." },
  { id: "echo-bridge",   world: "echo",     name: "Derelict Bridge", dx:  20, dy:  12, resource: "Relic", amount: 2, flavor: "Coffee still in the cups. Cold." },
  { id: "helios-arch",   world: "helios",   name: "Station Archives", dx: -22, dy: -14, resource: "Data", amount: 3, flavor: "The first survey charts, 2147." },
  { id: "helios-dock",   world: "helios",   name: "Docking Ring",   dx:  24, dy:  12, resource: "Alloy",  amount: 4, flavor: "Spare plating, station surplus." },
];

export function worldById(id) {
  return WORLDS.find((w) => w.id === id) || null;
}

export function siteById(id) {
  return SITES.find((s) => s.id === id) || null;
}

export function sitesForWorld(worldId) {
  return SITES.filter((s) => s.world === worldId);
}

// Absolute position of a site in world units.
export function sitePosition(site) {
  const w = worldById(site.world);
  return { x: w.x + site.dx, y: w.y + site.dy };
}

// Worlds the ship has not scanned yet (scan reveals a world's sites).
export function unscannedWorlds(scannedIds) {
  return WORLDS.filter((w) => !scannedIds.has(w.id));
}
