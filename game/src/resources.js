// resources.js — The six resources of STELLAR SURVEYOR.
//
// Fuel is the ship's tank (shared with the fuel gauge). Data, Alloy,
// Bio-sample and Relic come from surveying sites; Credits come from
// contracts and are spent on upgrades. One job only: hold the numbers
// and the spend/grant rules.

export const RESOURCE_NAMES = ["Fuel", "Data", "Alloy", "Bio", "Relic", "Credits"];

export class Resources {
  constructor() {
    this.fuel = 100;      // ship tank, also the Fuel resource
    this.maxFuel = 100;
    this.data = 0;
    this.alloy = 12;      // a small starter stock for early repairs
    this.bio = 0;
    this.relic = 0;
    this.credits = 120;   // starter pay from the Survey Guild
  }

  // Grant a surveyed site's yield. Fuel grants refill the tank.
  grant(resource, amount) {
    if (resource === "Fuel") {
      this.fuel = Math.min(this.maxFuel, this.fuel + amount);
    } else if (resource === "Data") {
      this.data += amount;
    } else if (resource === "Alloy") {
      this.alloy += amount;
    } else if (resource === "Bio") {
      this.bio += amount;
    } else if (resource === "Relic") {
      this.relic += amount;
    } else if (resource === "Credits") {
      this.credits += amount;
    }
  }

  spendCredits(amount) {
    if (this.credits < amount) return false;
    this.credits -= amount;
    return true;
  }

  canAfford(amount) {
    return this.credits >= amount;
  }

  burnFuel(amount) {
    this.fuel = Math.max(0, this.fuel - amount);
  }

  refuel() {
    this.fuel = this.maxFuel;
  }

  // Snapshot for the HUD: plain numbers, no formatting logic here.
  snapshot() {
    return {
      fuel: Math.floor(this.fuel),
      maxFuel: this.maxFuel,
      data: this.data,
      alloy: this.alloy,
      bio: this.bio,
      relic: this.relic,
      credits: this.credits,
    };
  }
}
