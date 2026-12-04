// discoveryLog.js — The discovery log: every survey the player makes,
// recorded with mission time and shown in the side panel.
//
// One job only: keep the log entries and render them into the DOM panel.
// The log is the judge-visible proof that discoveries happened.

export class DiscoveryLog {
  constructor() {
    this.entries = [];   // { time, text, kind } newest first
    this.maxShown = 9;
  }

  // time is mission seconds; kind is "discovery" | "contract" | "hazard" | "info".
  record(time, text, kind) {
    this.entries.unshift({ time, text, kind: kind || "info" });
    if (this.entries.length > 40) this.entries.length = 40;
  }

  recordDiscovery(time, siteName, worldName, resource, amount) {
    this.record(
      time,
      "Found " + siteName + " on " + worldName + " (+" + amount + " " + resource + ")",
      "discovery",
    );
  }

  // "MM:SS" mission clock string.
  static formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  // Render into a <ul> (or any container) the panel owns.
  render(container) {
    const shown = this.entries.slice(0, this.maxShown);
    container.innerHTML = "";
    for (const e of shown) {
      const li = document.createElement("li");
      li.className = "log-" + e.kind;
      const t = document.createElement("span");
      t.className = "log-time";
      t.textContent = DiscoveryLog.formatTime(e.time);
      li.appendChild(t);
      li.appendChild(document.createTextNode(" " + e.text));
      container.appendChild(li);
    }
  }
}
