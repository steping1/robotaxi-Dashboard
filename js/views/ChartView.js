/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  ChartView.js — Telemetry Charts & Gauge View                   ║
 * ║  MVC Layer: VIEW                                                ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

export class ChartView {
  constructor() {
    this._charts = {};
    this._gaugeCtx = null;
    this._gaugeAnim = { current: 0 };
  }

  /* ── Initialization ─────────────────────────────────────────── */
  init() {
    this._initSpeedGauge();
    this._initLineChart('chart-speed',    '#06b6d4', 'rgba(6,182,212,0.15)');
    this._initLineChart('chart-steering', '#3b82f6', 'rgba(59,130,246,0.15)');
    this._initLineChart('chart-gas',      '#10b981', 'rgba(16,185,129,0.15)');
    this._initLineChart('chart-brake',    '#ef4444', 'rgba(239,68,68,0.15)');
  }

  /* ── Speed Gauge (Canvas Arc) ───────────────────────────────── */
  _initSpeedGauge() {
    const canvas = document.getElementById('gauge-canvas');
    if (!canvas) return;
    this._gaugeCtx = canvas.getContext('2d');
    this._drawGauge(0);
  }

  _drawGauge(speedKph) {
    const ctx  = this._gaugeCtx;
    if (!ctx) return;
    const w = 200, h = 200, cx = 100, cy = 100, r = 80;
    ctx.clearRect(0, 0, w, h);

    const startAngle = Math.PI * 0.75;
    const endAngle   = Math.PI * 2.25;
    const maxSpeed   = 120;
    const fraction   = Math.min(speedKph / maxSpeed, 1);
    const valueAngle = startAngle + fraction * (endAngle - startAngle);

    // Background arc
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth   = 12;
    ctx.lineCap     = 'round';
    ctx.stroke();

    // Colored arc
    if (fraction > 0) {
      const gradient = ctx.createLinearGradient(0, 0, w, h);
      gradient.addColorStop(0,   '#06b6d4');
      gradient.addColorStop(0.6, '#3b82f6');
      gradient.addColorStop(1,   '#8b5cf6');

      ctx.beginPath();
      ctx.arc(cx, cy, r, startAngle, valueAngle);
      ctx.strokeStyle = gradient;
      ctx.lineWidth   = 12;
      ctx.lineCap     = 'round';
      ctx.stroke();
    }

    // Tick marks
    for (let i = 0; i <= 12; i++) {
      const angle  = startAngle + (i / 12) * (endAngle - startAngle);
      const isMajor = i % 3 === 0;
      const inner  = r - (isMajor ? 18 : 10);
      const outer  = r - 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
      ctx.strokeStyle = isMajor ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)';
      ctx.lineWidth   = isMajor ? 2 : 1;
      ctx.stroke();
    }

    // Needle
    const needleAngle = startAngle + fraction * (endAngle - startAngle);
    const needleLen   = r - 16;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(needleAngle) * needleLen,
      cy + Math.sin(needleAngle) * needleLen
    );
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth   = 2;
    ctx.lineCap     = 'round';
    ctx.stroke();

    // Center dot
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#06b6d4';
    ctx.fill();
  }

  /* ── Line Charts ────────────────────────────────────────────── */
  _initLineChart(canvasId, lineColor, fillColor) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: new Array(60).fill(''),
        datasets: [{
          data:            new Array(60).fill(0),
          borderColor:     lineColor,
          borderWidth:     1.5,
          backgroundColor: fillColor,
          fill:            true,
          tension:         0.4,
          pointRadius:     0,
          pointHoverRadius:0,
        }],
      },
      options: {
        responsive:          true,
        maintainAspectRatio: false,
        animation:           { duration: 0 },
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          x: { display: false },
          y: {
            display:  false,
            min: 0,
          },
        },
        elements: { line: { borderCapStyle: 'round' } },
      },
    });

    this._charts[canvasId] = chart;
  }

  /* ── Public Update API ──────────────────────────────────────── */
  updateSpeed(speed, history) {
    this._updateChart('chart-speed', history, 0, 120);
    this._drawGauge(speed);
    const el = document.getElementById('speed-value');
    if (el) el.textContent = Math.round(speed);
  }

  updateSteering(angle, history) {
    this._updateChart('chart-steering', history, -540, 540);
    const valEl = document.getElementById('steering-value');
    const dirEl = document.getElementById('steering-dir');
    const wheel = document.getElementById('steering-wheel-svg');
    if (valEl) valEl.textContent = `${Math.round(angle)}°`;
    if (wheel) wheel.style.transform = `rotate(${angle}deg)`;
    if (dirEl) {
      if (Math.abs(angle) < 5) {
        dirEl.textContent = 'DÜZ';
        dirEl.className = 'steering-angle-dir';
      } else if (angle < 0) {
        dirEl.textContent = 'SOL';
        dirEl.className = 'steering-angle-dir left';
      } else {
        dirEl.textContent = 'SAĞ';
        dirEl.className = 'steering-angle-dir right';
      }
    }
  }

  updateGas(pct, history) {
    this._updateChart('chart-gas', history, 0, 100);
    const fill = document.getElementById('gas-bar-fill');
    const val  = document.getElementById('gas-value');
    if (fill) fill.style.width = `${pct}%`;
    if (val)  val.textContent  = `${Math.round(pct)}%`;
  }

  updateBrake(pct, history) {
    this._updateChart('chart-brake', history, 0, 100);
    const fill = document.getElementById('brake-bar-fill');
    const val  = document.getElementById('brake-value');
    if (fill) fill.style.width = `${pct}%`;
    if (val)  val.textContent  = `${Math.round(pct)}%`;
  }

  updateHandbrake(active) {
    const icon   = document.getElementById('handbrake-icon');
    const status = document.getElementById('handbrake-status');
    const hint   = document.getElementById('handbrake-hint');
    if (icon)   icon.classList.toggle('active', active);
    if (status) { status.textContent = active ? 'AKTİF' : 'SERBEST'; status.classList.toggle('active', active); }
    if (hint)   hint.textContent = active ? 'El freni devrede!' : 'El freni aktif değil';
  }

  updateMetrics(state) {
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('val-rpm',     state.rpm ? `${state.rpm.toLocaleString()} RPM` : '—');
    set('val-battery', state.batteryVoltage ? `${state.batteryVoltage.toFixed(1)} V` : '—');
    set('val-temp',    state.engineTemp ? `${state.engineTemp.toFixed(1)} °C` : '—');
    set('val-lat',     state.latitude  ? state.latitude.toFixed(6)  : '—');
    set('val-lon',     state.longitude ? state.longitude.toFixed(6) : '—');
    set('val-heading', state.heading !== null ? `${Math.round(state.heading)} °` : '—');
  }

  /* ── Internal ───────────────────────────────────────────────── */
  _updateChart(id, dataArray, min, max) {
    const chart = this._charts[id];
    if (!chart) return;
    chart.data.datasets[0].data = [...dataArray];
    chart.options.scales.y.min  = min;
    chart.options.scales.y.max  = max;
    chart.update('none');
  }
}
