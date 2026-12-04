// ship.js — The survey ship: thrust, drift, fuel burn, hull.
//
// One job only: the ship's physics and vitals. Input comes in as a plain
// object {up, down, left, right, brake}; rendering lives in render.js.

export class Ship {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;   // nose points up at start
    this.hull = 100;
    this.maxHull = 100;
    this.thrusting = false;
    this.trail = [];             // exhaust particles {x, y, life}
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;
    this.hull = this.maxHull;
    this.trail = [];
  }

  speed() {
    return Math.sqrt(this.vx * this.vx + this.vy * this.vy);
  }

  // dt in seconds. upgrades supplies thrustMultiplier(); resources
  // supplies burnFuel(); gravity is {ax, ay} from hazards.js.
  update(dt, input, upgrades, resources, gravity) {
    this.thrusting = false;
    const thrust = 150 * upgrades.thrustMultiplier();
    if (input.up && resources.fuel > 0) {
      this.vx += Math.cos(this.angle) * thrust * dt;
      this.vy += Math.sin(this.angle) * thrust * dt;
      resources.burnFuel(2.0 * dt);
      this.thrusting = true;
      this.spawnExhaust(dt);
    }
    if (input.down && resources.fuel > 0) {
      // Retro thrust: half power, same fuel cost.
      this.vx -= Math.cos(this.angle) * thrust * 0.5 * dt;
      this.vy -= Math.sin(this.angle) * thrust * 0.5 * dt;
      resources.burnFuel(1.2 * dt);
      this.thrusting = true;
    }
    if (input.left) this.angle -= 3.4 * dt;
    if (input.right) this.angle += 3.4 * dt;
    if (input.brake) {
      // Space brake: bleed velocity, no fuel.
      const f = Math.max(0, 1 - 2.2 * dt);
      this.vx *= f;
      this.vy *= f;
    }
    // Gravity wells pull; gentle drag keeps top speed sane.
    this.vx += gravity.ax * dt;
    this.vy += gravity.ay * dt;
    const drag = Math.max(0, 1 - 0.10 * dt);
    this.vx *= drag;
    this.vy *= drag;
    const sp = this.speed();
    const maxSpeed = 330;
    if (sp > maxSpeed) {
      this.vx = (this.vx / sp) * maxSpeed;
      this.vy = (this.vy / sp) * maxSpeed;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Soft map bounds: the survey area is 4200 x 3000.
    this.x = Math.max(40, Math.min(4160, this.x));
    this.y = Math.max(40, Math.min(2960, this.y));
    for (const p of this.trail) p.life -= dt;
    this.trail = this.trail.filter((p) => p.life > 0);
  }

  spawnExhaust(dt) {
    const bx = this.x - Math.cos(this.angle) * 16;
    const by = this.y - Math.sin(this.angle) * 16;
    this.trail.push({
      x: bx + (Math.random() - 0.5) * 6,
      y: by + (Math.random() - 0.5) * 6,
      life: 0.45,
    });
    if (this.trail.length > 60) this.trail.shift();
  }

  damage(amount) {
    this.hull = Math.max(0, this.hull - amount);
  }

  repair(amount) {
    this.hull = Math.min(this.maxHull, this.hull + amount);
  }

  destroyed() {
    return this.hull <= 0;
  }
}
