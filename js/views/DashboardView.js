/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  DashboardView.js — Header / Clock / Status View                ║
 * ║  MVC Layer: VIEW                                                ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

export class DashboardView {
  constructor() {
    this._clockInterval = null;
  }

  init() {
    this._startClock();
  }

  /* ── Clock ──────────────────────────────────────────────────── */
  _startClock() {
    const update = () => {
      const now   = new Date();
      const time  = now.toLocaleTimeString('tr-TR', { hour12: false });
      const date  = now.toLocaleDateString('tr-TR', {
        weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      });

      const timeEl = document.getElementById('clock-time');
      const dateEl = document.getElementById('clock-date');
      if (timeEl) timeEl.textContent = time;
      if (dateEl) dateEl.textContent = date;
    };

    update();
    this._clockInterval = setInterval(update, 1000);
  }

  /* ── Status Pills ───────────────────────────────────────────── */
  setConnectionStatus(id, active, label) {
    const pill = document.getElementById(`status-${id}`);
    if (!pill) return;
    const dot = pill.querySelector('.status-pill__dot');
    const lbl = pill.querySelector('.status-pill__label');
    if (dot) dot.style.opacity = active ? '1' : '0.3';
    if (lbl) lbl.textContent = label;
  }

  destroy() {
    if (this._clockInterval) clearInterval(this._clockInterval);
  }
}
