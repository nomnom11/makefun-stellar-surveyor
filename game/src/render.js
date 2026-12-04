// render.js — Canvas drawing for STELLAR SURVEYOR.
//
// One job only: draw the world. Starfield, nebula clouds, planets with
// procedural textures, the ship, site markers, hazards, the waypoint and
// the full star map overlay. No game logic, no input, no state mutation
// beyond the camera it is handed.

import { WORLDS, SITES, sitePosition, worldById } from "./planets.js";
import { ASTEROID_FIELDS } from "./hazards.js";

export const CANVAS_W = 880;
export const CANVAS_H = 600;

// Small deterministic RNG (mulberry32) so textures are stable frame to frame.
export function seededRand(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.camera = { x: 2100, y: 1500 };
    this.zoom = 1;   // camera zoom (1 = 1:1); cover scene zooms out to 0.72
    this.stars = this.buildStars();
    this.nebulae = [
      { x: 3400, y: 300, r: 520, color: "199,125,255" },
      { x: 700, y: 2600, r: 420, color: "255,122,69" },
      { x: 2500, y: 2600, r: 380, color: "95,224,138" },
      { x: 1500, y: 600, r: 460, color: "63,167,201" },
    ];
  }

  buildStars() {
    const rand = seededRand(20261204);
    const stars = [];
    for (let i = 0; i < 520; i += 1) {
      stars.push({
        x: rand() * 4200,
        y: rand() * 3000,
        r: 0.5 + rand() * 1.4,
        bright: 0.35 + rand() * 0.65,
        tint: rand() < 0.2 ? "#cfe4ff" : rand() < 0.5 ? "#ffffff" : "#ffe9c4",
      });
    }
    return stars;
  }

  setZoom(z) {
    this.zoom = Math.max(0.6, Math.min(1.3, z));
  }

  // Camera follows the ship, clamped to the map.
  follow(x, y) {
    const halfW = CANVAS_W / 2 / this.zoom;
    const halfH = CANVAS_H / 2 / this.zoom;
    this.camera.x = Math.max(halfW, Math.min(4200 - halfW, x));
    this.camera.y = Math.max(halfH, Math.min(3000 - halfH, y));
  }

  toScreen(wx, wy) {
    return {
      x: (wx - this.camera.x) * this.zoom + CANVAS_W / 2,
      y: (wy - this.camera.y) * this.zoom + CANVAS_H / 2,
    };
  }

  inView(sx, sy, margin) {
    const m = margin || 120;
    return sx > -m && sx < CANVAS_W + m && sy > -m && sy < CANVAS_H + m;
  }

  draw(state, time) {
    const ctx = this.ctx;
    if (state.mode === "map") {
      this.drawStarMap(state, time);
      return;
    }
    this.follow(state.ship.x, state.ship.y);
    ctx.fillStyle = "#050914";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    this.drawNebulae(ctx);
    this.drawStars(ctx);
    this.drawAsteroidFields(ctx);
    this.drawWaypoint(ctx, state, time);
    for (const w of WORLDS) this.drawWorld(ctx, w, state, time);
    this.drawSiteMarkers(ctx, state, time);
    this.drawShip(ctx, state, time);
    this.drawScanRing(ctx, state);
    this.drawFlare(ctx, state, time);
  }

  drawNebulae(ctx) {
    for (const n of this.nebulae) {
      const p = this.toScreen(n.x, n.y);
      const r = n.r * this.zoom;
      if (!this.inView(p.x, p.y, r)) continue;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, "rgba(" + n.color + ",0.14)");
      g.addColorStop(1, "rgba(" + n.color + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawStars(ctx) {
    for (const s of this.stars) {
      const p = this.toScreen(s.x, s.y);
      if (!this.inView(p.x, p.y, 4)) continue;
      ctx.globalAlpha = s.bright;
      ctx.fillStyle = s.tint;
      ctx.fillRect(p.x, p.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;
  }

  drawAsteroidFields(ctx) {
    for (const f of ASTEROID_FIELDS) {
      const p = this.toScreen(f.x, f.y);
      const fr = f.radius * this.zoom;
      if (!this.inView(p.x, p.y, fr + 40)) continue;
      ctx.strokeStyle = "rgba(160,140,110,0.25)";
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, fr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#8a7a5e";
      for (const r of f.rocks) {
        const rp = this.toScreen(r.x, r.y);
        if (!this.inView(rp.x, rp.y, 30)) continue;
        const rr = r.r * this.zoom;
        ctx.save();
        ctx.translate(rp.x, rp.y);
        ctx.rotate(r.spin * 20);
        ctx.beginPath();
        ctx.moveTo(-rr, -rr * 0.4);
        ctx.lineTo(0, -rr);
        ctx.lineTo(rr, -rr * 0.3);
        ctx.lineTo(rr * 0.7, rr);
        ctx.lineTo(-rr * 0.6, rr * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "rgba(200,180,140,0.7)";
      ctx.font = "10px monospace";
      ctx.fillText(f.name.toUpperCase(), p.x - 52, p.y - fr - 8);
    }
  }

  drawWorld(ctx, w, state, time) {
    const p = this.toScreen(w.x, w.y);
    const r = w.r * this.zoom;
    if (!this.inView(p.x, p.y, r + 90)) return;
    const rand = seededRand(hashString(w.id));
    const scanned = state.starMap.isScanned(w.id);
    const surveyed = state.starMap.surveyedOnWorld(w.id);
    const total = state.starMap.totalSitesOnWorld(w.id);

    if (w.kind === "nebula") {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.2);
      g.addColorStop(0, "rgba(199,125,255,0.55)");
      g.addColorStop(0.6, "rgba(199,125,255,0.18)");
      g.addColorStop(1, "rgba(199,125,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (w.kind === "station") {
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2 + time * 0.05;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * r * 0.55, p.y + Math.sin(a) * r * 0.55);
        ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = (Math.floor(time * 2) % 2 === 0) ? "#ff5a5a" : "#ffd166";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Planet disc with procedural texture per kind.
      const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
      g.addColorStop(0, w.color);
      g.addColorStop(1, "#0a0d18");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.clip();
      if (w.kind === "gas" || w.kind === "ringed") {
        for (let i = 0; i < 7; i += 1) {
          ctx.fillStyle = "rgba(255,255,255," + (0.05 + rand() * 0.10) + ")";
          const by = p.y - r + (i / 7) * r * 2 + rand() * 6;
          ctx.fillRect(p.x - r, by, r * 2, 4 + rand() * 9);
        }
      } else if (w.kind === "storm") {
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 2;
        for (let i = 0; i < 5; i += 1) {
          ctx.beginPath();
          ctx.arc(p.x + (rand() - 0.5) * r, p.y + (rand() - 0.5) * r, 8 + rand() * 18, rand() * 6, rand() * 3 + 2);
          ctx.stroke();
        }
      } else {
        // Rocky / desert / ocean / ice / crystal / volcanic / ember / reef:
        // patches and craters.
        for (let i = 0; i < 9; i += 1) {
          ctx.fillStyle = "rgba(0,0,0," + (0.08 + rand() * 0.16) + ")";
          ctx.beginPath();
          ctx.arc(p.x + (rand() - 0.5) * r * 1.5, p.y + (rand() - 0.5) * r * 1.5, 4 + rand() * r * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
        if (w.kind === "crystal" || w.kind === "reef") {
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          for (let i = 0; i < 6; i += 1) {
            ctx.beginPath();
            ctx.arc(p.x + (rand() - 0.5) * r * 1.4, p.y + (rand() - 0.5) * r * 1.4, 1.5 + rand() * 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      // Rim light (sun from top-left).
      ctx.strokeStyle = "rgba(255,255,255,0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r - 1, Math.PI * 0.9, Math.PI * 1.7);
      ctx.stroke();
      ctx.restore();
      if (w.kind === "ringed") {
        ctx.strokeStyle = "rgba(212,162,78,0.75)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(212,162,78,0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 1.95, r * 0.5, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Label: name + survey progress, brighter once scanned.
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = scanned ? "#e8f4ff" : "rgba(200,215,235,0.75)";
    ctx.fillText(w.name.toUpperCase(), p.x, p.y - r - 14);
    ctx.font = "10px monospace";
    ctx.fillStyle = surveyed === total ? "#5fe08a" : "#9fb4cc";
    ctx.fillText(surveyed + "/" + total + " SITES" + (scanned ? "" : "  ·  UNSCANNED"), p.x, p.y - r - 2);
    ctx.textAlign = "left";
  }

  drawSiteMarkers(ctx, state, time) {
    for (const s of SITES) {
      if (!state.starMap.isScanned(s.world)) continue;
      if (state.starMap.isSurveyed(s.id)) continue;
      const pos = sitePosition(s);
      const p = this.toScreen(pos.x, pos.y);
      if (!this.inView(p.x, p.y, 30)) continue;
      const pulse = 1 + 0.25 * Math.sin(time * 4);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = "#5fe0ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(-6 * pulse, -6 * pulse, 12 * pulse, 12 * pulse);
      ctx.restore();
      ctx.font = "10px monospace";
      ctx.fillStyle = "#5fe0ff";
      // Keep the label inside the canvas: a site near the right edge
      // (e.g. Glass Crater in the cover shot) would otherwise clip.
      // Dark halo first, so the cyan stays readable where the label
      // overlaps a bright planet disc.
      const labelW = ctx.measureText(s.name).width;
      const lx = Math.max(4, Math.min(p.x + 12, CANVAS_W - labelW - 4));
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(4,7,15,0.9)";
      ctx.strokeText(s.name, lx, p.y + 4);
      ctx.fillText(s.name, lx, p.y + 4);
    }
  }

  drawShip(ctx, state, time) {
    const ship = state.ship;
    const p = this.toScreen(ship.x, ship.y);
    // Exhaust trail.
    for (const pt of ship.trail) {
      const tp = this.toScreen(pt.x, pt.y);
      ctx.globalAlpha = Math.max(0, pt.life * 1.6);
      ctx.fillStyle = "#ffb347";
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, 3 + pt.life * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (ship.thrusting) {
      const fl = 14 + Math.sin(time * 30) * 5;
      ctx.fillStyle = "#ff9a3c";
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.lineTo(0, 10 + fl);
      ctx.lineTo(6, 10);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a sharp surveyor dart, cyan-white.
    ctx.fillStyle = "#dfe9ff";
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(11, 12);
    ctx.lineTo(4, 8);
    ctx.lineTo(-4, 8);
    ctx.lineTo(-11, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#37b6ff";
    ctx.beginPath();
    ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Hull warning ring when damaged.
    if (ship.hull < 35) {
      ctx.strokeStyle = "rgba(255,90,90," + (0.4 + 0.3 * Math.sin(time * 6)) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawWaypoint(ctx, state, time) {
    const wp = state.starMap.waypointWorld();
    if (!wp) return;
    const ship = state.ship;
    const a = this.toScreen(ship.x, ship.y);
    const b = this.toScreen(wp.x, wp.y);
    ctx.strokeStyle = "rgba(95,224,255,0.45)";
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -time * 24;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 1 + 0.2 * Math.sin(time * 3);
    ctx.strokeStyle = "#5fe0ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 16 * pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawScanRing(ctx, state) {
    const sc = state.scanner;
    if (!sc.scanning) return;
    const p = this.toScreen(state.ship.x, state.ship.y);
    ctx.strokeStyle = "rgba(95,224,255,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 34, -Math.PI / 2, -Math.PI / 2 + sc.scanning.progress * Math.PI * 2);
    ctx.stroke();
    ctx.font = "bold 11px monospace";
    ctx.fillStyle = "#5fe0ff";
    ctx.textAlign = "center";
    ctx.fillText("SCANNING " + Math.floor(sc.scanning.progress * 100) + "%", p.x, p.y - 44);
    ctx.textAlign = "left";
  }

  drawFlare(ctx, state, time) {
    if (state.hazards.flareWarning()) {
      const a = 0.10 + 0.06 * Math.sin(time * 8);
      ctx.fillStyle = "rgba(255,120,40," + a + ")";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.font = "bold 14px monospace";
      ctx.fillStyle = "#ffb347";
      ctx.textAlign = "center";
      ctx.fillText("!! SOLAR FLARE INCOMING — SHELTER NEAR A WORLD !!", CANVAS_W / 2, 28);
      ctx.textAlign = "left";
    } else if (state.hazards.flareActive()) {
      ctx.fillStyle = "rgba(255,80,20,0.16)";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }

  // Full-screen star map overlay (M key). Scaled to fit the canvas.
  drawStarMap(state, time) {
    const ctx = this.ctx;
    const scale = Math.min(CANVAS_W / 4200, CANVAS_H / 3000);
    const ox = (CANVAS_W - 4200 * scale) / 2;
    const oy = (CANVAS_H - 3000 * scale) / 2;
    ctx.fillStyle = "#04070f";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const px = (x) => ox + x * scale;
    const py = (y) => oy + y * scale;
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    for (const s of this.stars) {
      ctx.fillRect(px(s.x), py(s.y), 1, 1);
    }
    // Routes from Helios Station to every world.
    const home = worldById("helios");
    ctx.strokeStyle = "rgba(95,224,255,0.18)";
    ctx.lineWidth = 1;
    for (const w of WORLDS) {
      if (w.id === "helios") continue;
      ctx.beginPath();
      ctx.moveTo(px(home.x), py(home.y));
      ctx.lineTo(px(w.x), py(w.y));
      ctx.stroke();
    }
    for (const w of WORLDS) {
      const scanned = state.starMap.isScanned(w.id);
      const surveyed = state.starMap.surveyedOnWorld(w.id);
      const total = state.starMap.totalSitesOnWorld(w.id);
      ctx.fillStyle = scanned ? w.color : "rgba(140,155,180,0.55)";
      ctx.beginPath();
      ctx.arc(px(w.x), py(w.y), scanned ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      if (surveyed === total) {
        ctx.strokeStyle = "#5fe08a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px(w.x), py(w.y), 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = "11px monospace";
      ctx.fillStyle = scanned ? "#e8f4ff" : "rgba(180,195,215,0.8)";
      ctx.fillText(w.name + "  " + surveyed + "/" + total, px(w.x) + 10, py(w.y) + 4);
    }
    // Ship position.
    const sp = { x: px(state.ship.x), y: py(state.ship.y) };
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y - 7);
    ctx.lineTo(sp.x + 5, sp.y + 5);
    ctx.lineTo(sp.x - 5, sp.y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.font = "bold 13px monospace";
    ctx.fillStyle = "#5fe0ff";
    ctx.fillText("YOU", sp.x + 9, sp.y - 6);
    // Title + legend.
    ctx.font = "bold 16px monospace";
    ctx.fillStyle = "#e8f4ff";
    ctx.fillText("STAR MAP — 14 WORLDS · 30 SITES", 16, 28);
    ctx.font = "11px monospace";
    ctx.fillStyle = "#9fb4cc";
    ctx.fillText("CYAN RING = FULLY SURVEYED · DIM = UNSCANNED · CLICK A WORLD TO SET WAYPOINT · [M] CLOSE", 16, CANVAS_H - 14);
    void time;
  }
}
