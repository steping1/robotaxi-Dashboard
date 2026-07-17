/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  SensorController.js — Sensor Feed Controller                   ║
 * ║  MVC Layer: CONTROLLER                                          ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * Bridges SensorModel ↔ CameraView.
 * In production: receives MJPEG streams or WebSocket frame data.
 */

export class SensorController {
  /**
   * @param {import('../models/SensorModel.js').SensorModel}   model
   * @param {import('../views/CameraView.js').CameraView}       view
   */
  constructor(model, view) {
    this._model = model;
    this._view  = view;
    this._fpsTimers = {};
  }

  /* ── Init ───────────────────────────────────────────────────── */
  init() {
    this._view.init();
    this._startFpsCounters();

    // Subscribe to stream updates → propagate to view
    this._model.on('streamUpdate', (id, stream) => {
      this._view.updateFPS(id, stream.currentFps);
    });
  }

  /* ── FPS Counters ───────────────────────────────────────────── */
  _startFpsCounters() {
    const streams = this._model.getAllStreams();
    for (const [id, stream] of Object.entries(streams)) {
      // Simulate FPS fluctuation for demo
      this._fpsTimers[id] = setInterval(() => {
        const fps = Math.round(stream.fps * (0.85 + Math.random() * 0.2));
        this._model.updateStream(id, { currentFps: fps });
      }, 2000 + Math.random() * 1000);
    }
  }

  /* ── Production: Connect MJPEG Stream ──────────────────────── */
  /**
   * Connect an <img> MJPEG stream to a canvas feed.
   * @param {string} streamId   — 'camera' | 'lidar' | 'unet' | 'yolo'
   * @param {string} mjpegUrl   — e.g. 'http://localhost:5000/video/camera'
   */
  connectMJPEG(streamId, mjpegUrl) {
    const img = new Image();
    img.src = mjpegUrl;
    img.onload = () => {
      const canvas = document.getElementById(`canvas-${streamId}`);
      const ctx = canvas?.getContext('2d');
      if (!ctx) return;

      const drawFrame = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        requestAnimationFrame(drawFrame);
      };
      drawFrame();
    };
  }

  /* ── Production: Connect WebSocket Frame Stream ─────────────── */
  /**
   * Connect a WebSocket that sends JPEG frames as base64 strings.
   * @param {string} streamId
   * @param {string} wsUrl
   */
  connectFrameSocket(streamId, wsUrl) {
    const ws = new WebSocket(wsUrl);
    const canvas = document.getElementById(`canvas-${streamId}`);
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    ws.onmessage = (event) => {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = 'data:image/jpeg;base64,' + event.data;
      this._model.updateStream(streamId, {
        frameCount: (this._model.getStream(streamId).frameCount || 0) + 1,
      });
    };
    ws.onerror = (e) => console.error(`[SensorController] ${streamId} WS error:`, e);
  }

  destroy() {
    for (const timer of Object.values(this._fpsTimers)) {
      clearInterval(timer);
    }
    this._view.destroy();
  }
}
