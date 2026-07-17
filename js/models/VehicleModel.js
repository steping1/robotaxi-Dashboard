/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  VehicleModel.js — Vehicle Telemetry Data Model                 ║
 * ║  MVC Layer: MODEL                                               ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * Holds all vehicle state and notifies observers on change.
 * In production, this would receive real CAN-bus data via WebSocket.
 */

export class VehicleModel {
  constructor() {
    this._state = {
      speed:         0,      // km/h
      steeringAngle: 0,      // degrees (-540 to +540)
      gasPedal:      0,      // 0-100%
      brakePedal:    0,      // 0-100%
      handbrake:     false,  // boolean
      rpm:           0,
      batteryVoltage: 0,
      engineTemp:    0,
      latitude:      null,
      longitude:     null,
      heading:       null,   // IMU heading degrees
    };

    // History buffers for time-series charts
    this._history = {
      speed:         new Array(60).fill(0),
      steeringAngle: new Array(60).fill(0),
      gasPedal:      new Array(60).fill(0),
      brakePedal:    new Array(60).fill(0),
    };

    this._listeners = new Map();
  }

  /* ── State Getters ──────────────────────────────────────────── */
  get state()   { return { ...this._state }; }
  get history() { return this._history; }

  /* ── State Update ───────────────────────────────────────────── */
  /**
   * Update one or more vehicle fields and notify listeners.
   * @param {Partial<typeof this._state>} updates
   */
  update(updates) {
    const changed = [];

    for (const [key, value] of Object.entries(updates)) {
      if (key in this._state && this._state[key] !== value) {
        this._state[key] = value;
        changed.push(key);

        // Push to history buffer for chart fields
        if (key in this._history) {
          this._history[key].push(value);
          if (this._history[key].length > 60) {
            this._history[key].shift();
          }
        }
      }
    }

    if (changed.length > 0) {
      this._emit('change', this.state, changed);
    }
  }

  /* ── Observer Pattern ───────────────────────────────────────── */
  on(event, callback) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(callback);
    return () => this._listeners.get(event).delete(callback);
  }

  _emit(event, ...args) {
    if (this._listeners.has(event)) {
      for (const cb of this._listeners.get(event)) {
        cb(...args);
      }
    }
  }
}
