/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  VehicleController.js — Vehicle Telemetry Controller            ║
 * ║  MVC Layer: CONTROLLER                                          ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * Bridges VehicleModel ↔ ChartView.
 * In production: opens WebSocket / polls REST API and calls model.update().
 */

export class VehicleController {
  /**
   * @param {import('../models/VehicleModel.js').VehicleModel} model
   * @param {import('../views/ChartView.js').ChartView}        view
   */
  constructor(model, view) {
    this._model = model;
    this._view  = view;
    this._simTimer = null;
    this._simState = {
      targetSpeed:    0,
      steeringPhase:  0,
      gasPhase:       0,
      brakePhase:     0,
      handbrakeTimer: 0,
    };
  }

  /* ── Init ───────────────────────────────────────────────────── */
  init() {
    this._view.init();

    // Subscribe to model changes → update view
    this._model.on('change', (state, changed) => {
      if (changed.includes('speed'))
        this._view.updateSpeed(state.speed, this._model.history.speed);
      if (changed.includes('steeringAngle'))
        this._view.updateSteering(state.steeringAngle, this._model.history.steeringAngle);
      if (changed.includes('gasPedal'))
        this._view.updateGas(state.gasPedal, this._model.history.gasPedal);
      if (changed.includes('brakePedal'))
        this._view.updateBrake(state.brakePedal, this._model.history.brakePedal);
      if (changed.includes('handbrake'))
        this._view.updateHandbrake(state.handbrake);

      this._view.updateMetrics(state);
    });

    // Start demo simulation (remove when real data is connected)
    this._startSimulation();
  }

  /* ── WebSocket / Data Source ────────────────────────────────── */
  /**
   * Connect to a real WebSocket data source.
   * Call this method to replace the demo simulation.
   * @param {string} url — e.g. 'ws://localhost:8765'
   */
  connectWebSocket(url) {
    this._stopSimulation();
    const ws = new WebSocket(url);
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this._model.update(data);
      } catch (e) {
        console.warn('[VehicleController] WebSocket parse error:', e);
      }
    };
    ws.onerror = (e) => console.error('[VehicleController] WebSocket error:', e);
    ws.onclose = () => {
      console.warn('[VehicleController] WebSocket closed. Reconnecting in 3s…');
      setTimeout(() => this.connectWebSocket(url), 3000);
    };
    this._ws = ws;
  }

  /* ── Demo Simulation ────────────────────────────────────────── */
  _startSimulation() {
    let t = 0;

    this._simTimer = setInterval(() => {
      t += 0.05;
      const s = this._simState;

      // Smooth speed oscillation 0–80 km/h
      const speed = 40 + Math.sin(t * 0.3) * 35 + Math.sin(t * 0.7) * 8;

      // Steering: slow sinusoidal
      const steeringAngle = Math.sin(t * 0.4) * 120 + Math.sin(t * 1.2) * 30;

      // Gas pedal: mostly follows speed, dips when braking
      const braking = Math.max(0, Math.sin(t * 0.6) * -1) * 80;
      const gas = Math.max(0, speed / 80 * 100 - braking * 0.5 + Math.sin(t * 2) * 5);

      // Brake pedal
      const brake = Math.max(0, Math.sin(t * 0.6) * -80 + Math.random() * 3);

      // Handbrake: activate randomly for ~1s every ~20s
      s.handbrakeTimer -= 0.05;
      const handbrake = s.handbrakeTimer > 0;
      if (Math.random() < 0.0005) s.handbrakeTimer = 20;

      // Extra metrics
      const rpm = Math.round(800 + speed * 40 + Math.random() * 100);
      const batteryVoltage = 24.1 + Math.sin(t * 0.1) * 0.5;
      const engineTemp = 75 + Math.sin(t * 0.05) * 8;
      const latitude   = 41.015 + Math.sin(t * 0.01) * 0.001;
      const longitude  = 28.979 + Math.cos(t * 0.01) * 0.001;
      const heading    = ((t * 10) % 360);

      this._model.update({
        speed:          Math.max(0, speed),
        steeringAngle:  steeringAngle,
        gasPedal:       Math.min(100, Math.max(0, gas)),
        brakePedal:     Math.min(100, Math.max(0, brake)),
        handbrake,
        rpm,
        batteryVoltage,
        engineTemp,
        latitude,
        longitude,
        heading,
      });
    }, 50); // ~20Hz simulation
  }

  _stopSimulation() {
    if (this._simTimer) {
      clearInterval(this._simTimer);
      this._simTimer = null;
    }
  }

  destroy() {
    this._stopSimulation();
    if (this._ws) this._ws.close();
  }
}
