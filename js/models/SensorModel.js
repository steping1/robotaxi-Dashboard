/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  SensorModel.js — Sensor Feed Data Model                        ║
 * ║  MVC Layer: MODEL                                               ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * Manages state for camera, LiDAR, UNet, and YOLO sensor streams.
 * In production, frames would arrive via WebSocket from ROS2 or Flask.
 */

export class SensorModel {
  constructor() {
    this._streams = {
      camera: {
        active:      true,
        fps:         30,
        currentFps:  0,
        frameCount:  0,
        lastFrame:   null,   // ImageBitmap | null
        label:       'Ön Kamera',
      },
      lidar: {
        active:      true,
        fps:         10,
        currentFps:  0,
        frameCount:  0,
        pointCloud:  null,   // Float32Array of [x,y,z,...] or null
        label:       'Nokta Bulutu',
      },
      unet: {
        active:      true,
        fps:         15,
        currentFps:  0,
        frameCount:  0,
        lastFrame:   null,
        classes:     [],
        label:       'Segmentasyon',
      },
      yolo: {
        active:      true,
        fps:         25,
        currentFps:  0,
        frameCount:  0,
        lastFrame:   null,
        detections:  [],   // [{label, conf, bbox:[x,y,w,h]}]
        label:       'Nesne Tespiti',
      },
    };

    this._listeners = new Map();
  }

  /* ── Getters ────────────────────────────────────────────────── */
  getStream(id) { return this._streams[id]; }
  getAllStreams() { return { ...this._streams }; }

  /* ── Updates ────────────────────────────────────────────────── */
  updateStream(id, updates) {
    if (!this._streams[id]) return;
    Object.assign(this._streams[id], updates);
    this._emit('streamUpdate', id, this._streams[id]);
  }

  setDetections(yoloDetections) {
    this._streams.yolo.detections = yoloDetections;
    this._emit('detections', yoloDetections);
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
      for (const cb of this._listeners.get(event)) cb(...args);
    }
  }
}
