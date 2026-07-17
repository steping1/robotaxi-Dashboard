/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  CameraView.js — Sensor Feed Renderer View                      ║
 * ║  MVC Layer: VIEW                                                ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * Renders demo animations on feed canvases.
 * Replace drawXxx methods with real frame rendering in production.
 */

export class CameraView {
  constructor() {
    this._canvases = {};
    this._ctxs     = {};
    this._animFrame = null;
    this._t = 0;

    // LiDAR state
    this._lidarPoints = [];
    this._lidarAngle  = 0;
  }

  /* ── Init ───────────────────────────────────────────────────── */
  init() {
    const feeds = ['camera', 'lidar', 'unet', 'yolo'];
    for (const id of feeds) {
      const canvas = document.getElementById(`canvas-${id}`);
      if (!canvas) continue;
      const parent = canvas.parentElement;
      canvas.width  = parent.clientWidth  || 350;
      canvas.height = parent.clientHeight || 240;
      this._canvases[id] = canvas;
      this._ctxs[id]     = canvas.getContext('2d');
    }

    this._generateLidarPoints();
    this._startLoop();
  }

  /* ── Render Loop ────────────────────────────────────────────── */
  _startLoop() {
    const tick = () => {
      this._t += 0.02;
      this._drawCamera(this._t);
      this._drawLidar(this._t);
      this._drawUNet(this._t);
      this._drawYolo(this._t);
      this._animFrame = requestAnimationFrame(tick);
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  /* ── Camera: Road scene simulation ─────────────────────────── */
  _drawCamera(t) {
    const ctx = this._ctxs.camera;
    const cvs = this._canvases.camera;
    if (!ctx) return;
    const W = cvs.width, H = cvs.height;

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.5);
    sky.addColorStop(0, '#0a0f1e');
    sky.addColorStop(1, '#1a2035');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.55);

    // Ground
    const gnd = ctx.createLinearGradient(0, H * 0.55, 0, H);
    gnd.addColorStop(0, '#0f1420');
    gnd.addColorStop(1, '#080b10');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, H * 0.55, W, H);

    // Horizon glow
    ctx.save();
    const hg = ctx.createRadialGradient(W/2, H*0.55, 0, W/2, H*0.55, W*0.6);
    hg.addColorStop(0, 'rgba(6,182,212,0.08)');
    hg.addColorStop(1, 'transparent');
    ctx.fillStyle = hg;
    ctx.fillRect(0, H*0.3, W, H*0.4);
    ctx.restore();

    // Perspective road lanes
    const vp = { x: W / 2, y: H * 0.52 };
    this._drawRoad(ctx, W, H, vp, t);

    // Moving dashed center line
    this._drawCenterLine(ctx, W, H, vp, t);

    // Subtle noise / grain
    ctx.save();
    ctx.globalAlpha = 0.03;
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = `hsl(${Math.random()*360},50%,70%)`;
      ctx.fillRect(Math.random()*W, Math.random()*H, 1, 1);
    }
    ctx.restore();
  }

  _drawRoad(ctx, W, H, vp, t) {
    // Road surface
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(W * 0.15, H);
    ctx.lineTo(vp.x - 5, vp.y);
    ctx.lineTo(vp.x + 5, vp.y);
    ctx.lineTo(W * 0.85, H);
    ctx.closePath();
    const rg = ctx.createLinearGradient(0, vp.y, 0, H);
    rg.addColorStop(0, 'rgba(20,30,50,0.9)');
    rg.addColorStop(1, 'rgba(10,15,25,0.95)');
    ctx.fillStyle = rg;
    ctx.fill();

    // Lane markers (sides)
    const drawEdge = (xFar, xNear) => {
      ctx.beginPath();
      ctx.moveTo(xFar, vp.y);
      ctx.lineTo(xNear, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    drawEdge(vp.x - 4, W * 0.15);
    drawEdge(vp.x + 4, W * 0.85);
    ctx.restore();
  }

  _drawCenterLine(ctx, W, H, vp, t) {
    ctx.save();
    const numDashes = 10;
    for (let i = 0; i < numDashes; i++) {
      const progress = ((i / numDashes) + t * 0.15) % 1;
      const y = vp.y + progress * (H - vp.y);
      const alpha = progress;
      const width = progress * 3;
      const xOff = (W/2 - vp.x) * progress;

      ctx.beginPath();
      ctx.rect(vp.x + xOff - width/2, y, width, (H - vp.y) * 0.08);
      ctx.fillStyle = `rgba(255,220,60,${alpha * 0.7})`;
      ctx.fill();
    }
    ctx.restore();
  }

  /* ── LiDAR: Top-down point cloud ────────────────────────────── */
  _generateLidarPoints() {
    this._lidarPoints = [];
    // Simulate walls / obstacles
    for (let angle = 0; angle < 360; angle += 0.5) {
      const rad = (angle * Math.PI) / 180;
      let dist = 120 + Math.sin(rad * 3) * 40 + Math.cos(rad * 7) * 20 + (Math.random() - 0.5) * 15;
      if (angle > 30 && angle < 80)   dist = 60 + Math.random() * 10;  // obstacle
      if (angle > 200 && angle < 220) dist = 80 + Math.random() * 5;   // wall
      this._lidarPoints.push({ angle: rad, dist });
    }
  }

  _drawLidar(t) {
    const ctx = this._ctxs.lidar;
    const cvs = this._canvases.lidar;
    if (!ctx) return;
    const W = cvs.width, H = cvs.height;
    const cx = W / 2, cy = H / 2;
    const scale = Math.min(W, H) / 300;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#03050d';
    ctx.fillRect(0, 0, W, H);

    // Grid rings
    ctx.save();
    for (let r = 40; r <= 150; r += 40) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(6,182,212,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Cross-hairs
    ctx.strokeStyle = 'rgba(6,182,212,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, 10); ctx.lineTo(cx, H - 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, cy); ctx.lineTo(W - 10, cy); ctx.stroke();
    ctx.restore();

    // Rotating sweep
    this._lidarAngle = (this._lidarAngle + 0.05) % (Math.PI * 2);
    ctx.save();
    const sweepGrad = ctx.createConicalGradient
      ? null  // not standard; use arc approximation
      : null;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 150 * scale, this._lidarAngle - 0.5, this._lidarAngle);
    ctx.closePath();
    ctx.fillStyle = 'rgba(6,182,212,0.12)';
    ctx.fill();
    ctx.restore();

    // Sweep line
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(this._lidarAngle) * 150 * scale,
      cy + Math.sin(this._lidarAngle) * 150 * scale
    );
    ctx.strokeStyle = 'rgba(6,182,212,0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Points (within sweep range)
    ctx.save();
    for (const pt of this._lidarPoints) {
      // Dynamic flicker for recently swept angles
      const angleDiff = ((pt.angle - this._lidarAngle + Math.PI * 4) % (Math.PI * 2));
      const alpha = angleDiff < Math.PI * 0.3 ? 0.9 : Math.max(0, 0.7 - angleDiff / (Math.PI * 2));
      if (alpha < 0.05) continue;

      const x = cx + Math.cos(pt.angle) * pt.dist * scale * 0.9;
      const y = cy + Math.sin(pt.angle) * pt.dist * scale * 0.9;

      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      // Color by distance
      const hue = 180 - (pt.dist / 150) * 60;
      ctx.fillStyle = `hsla(${hue},80%,60%,${alpha})`;
      ctx.fill();
    }
    ctx.restore();

    // Vehicle icon center
    ctx.save();
    ctx.fillStyle = 'rgba(6,182,212,0.9)';
    ctx.beginPath();
    ctx.roundRect(cx - 5, cy - 8, 10, 16, 3);
    ctx.fill();
    ctx.restore();
  }

  /* ── UNet: Semantic segmentation mock ──────────────────────── */
  _drawUNet(t) {
    const ctx = this._ctxs.unet;
    const cvs = this._canvases.unet;
    if (!ctx) return;
    const W = cvs.width, H = cvs.height;

    // Sky
    ctx.fillStyle = 'rgba(15,25,50,0.95)';
    ctx.fillRect(0, 0, W, H * 0.5);

    // Road mask
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(W * 0.15, H);
    ctx.lineTo(W * 0.4, H * 0.5);
    ctx.lineTo(W * 0.6, H * 0.5);
    ctx.lineTo(W * 0.85, H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(59,130,246,0.55)';  // blue = road
    ctx.fill();
    ctx.restore();

    // Sidewalk
    ctx.save();
    ctx.fillStyle = 'rgba(245,158,11,0.4)';
    ctx.fillRect(0, H * 0.5, W * 0.14, H * 0.5);
    ctx.fillRect(W * 0.86, H * 0.5, W * 0.14, H * 0.5);
    ctx.restore();

    // Vegetation (trees)
    const drawTree = (x, y, w, h) => {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(16,185,129,0.5)';
      ctx.fill();
      ctx.restore();
    };
    drawTree(W * 0.08, H * 0.38, 22, 28);
    drawTree(W * 0.92, H * 0.36, 20, 26);
    drawTree(W * 0.05, H * 0.44, 16, 20);

    // Pedestrian / car blob (animating)
    const bx = W * 0.6 + Math.sin(t * 0.5) * 15;
    const by = H * 0.62;
    ctx.save();
    ctx.fillStyle = 'rgba(239,68,68,0.7)';
    ctx.beginPath();
    ctx.roundRect(bx - 10, by - 18, 20, 36, 4);
    ctx.fill();
    ctx.restore();

    // Legend overlay
    const labels = [
      { color: 'rgba(59,130,246,0.8)',  text: 'Yol' },
      { color: 'rgba(16,185,129,0.8)', text: 'Bitki' },
      { color: 'rgba(245,158,11,0.8)', text: 'Kaldırım' },
      { color: 'rgba(239,68,68,0.8)',  text: 'Araç' },
    ];
    ctx.save();
    labels.forEach((l, i) => {
      const lx = 8, ly = 8 + i * 16;
      ctx.fillStyle = l.color;
      ctx.fillRect(lx, ly, 10, 10);
      ctx.font = '10px Outfit,sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText(l.text, lx + 14, ly + 9);
    });
    ctx.restore();
  }

  /* ── YOLO: Object detection mock ────────────────────────────── */
  _drawYolo(t) {
    const ctx = this._ctxs.yolo;
    const cvs = this._canvases.yolo;
    if (!ctx) return;
    const W = cvs.width, H = cvs.height;

    // Base camera-like background
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#050810';
    ctx.fillRect(0, 0, W, H);

    // Road perspective
    const vp = { x: W/2, y: H*0.5 };
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(W*0.1, H); ctx.lineTo(vp.x-3, vp.y);
    ctx.lineTo(vp.x+3, vp.y); ctx.lineTo(W*0.9, H);
    ctx.fillStyle = 'rgba(15,20,40,0.8)';
    ctx.fill();
    ctx.restore();

    // Sky dim
    ctx.fillStyle = 'rgba(8,12,25,0.9)';
    ctx.fillRect(0, 0, W, H*0.5);

    // Detection boxes
    const detections = [
      {
        label: 'Araç', conf: 0.94,
        x: W*0.52 + Math.sin(t*0.3)*8,
        y: H*0.52,
        w: 70, h: 45,
        color: '#ef4444',
      },
      {
        label: 'Kişi', conf: 0.87,
        x: W*0.2, y: H*0.53 + Math.sin(t*0.4)*3,
        w: 28, h: 52,
        color: '#f59e0b',
      },
      {
        label: 'Tabelá', conf: 0.81,
        x: W*0.78, y: H*0.42,
        w: 32, h: 38,
        color: '#06b6d4',
      },
      {
        label: 'Araç', conf: 0.76,
        x: W*0.3 + Math.sin(t*0.2)*5,
        y: H*0.54,
        w: 58, h: 36,
        color: '#ef4444',
      },
    ];

    for (const det of detections) {
      this._drawBBox(ctx, det);
    }

    // Confidence bar overlay top-right
    ctx.save();
    ctx.font = 'bold 9px JetBrains Mono, monospace';
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(W - 90, 4, 86, detections.length * 14 + 8);
    detections.forEach((d, i) => {
      ctx.fillStyle = d.color;
      ctx.fillText(`${d.label} ${(d.conf * 100).toFixed(0)}%`, W - 86, 16 + i * 14);
    });
    ctx.restore();
  }

  _drawBBox(ctx, { label, conf, x, y, w, h, color }) {
    ctx.save();
    const lx = x - w/2, ly = y - h/2;

    // Box
    ctx.strokeStyle = color;
    ctx.lineWidth   = 1.5;
    ctx.strokeRect(lx, ly, w, h);

    // Glow
    ctx.shadowColor = color;
    ctx.shadowBlur  = 8;
    ctx.strokeRect(lx, ly, w, h);
    ctx.shadowBlur  = 0;

    // Corner brackets
    const cs = 8;
    ctx.lineWidth = 2;
    [[lx, ly, 1, 1],[lx+w, ly, -1, 1],[lx, ly+h, 1, -1],[lx+w, ly+h, -1, -1]]
      .forEach(([cx2, cy2, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx2 + dx*cs, cy2); ctx.lineTo(cx2, cy2); ctx.lineTo(cx2, cy2 + dy*cs);
        ctx.stroke();
      });

    // Label background
    const labelW = ctx.measureText(`${label} ${(conf*100).toFixed(0)}%`).width + 8;
    ctx.fillStyle = color;
    ctx.fillRect(lx - 1, ly - 16, labelW, 16);

    // Label text
    ctx.font      = 'bold 9px Outfit, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${label} ${(conf*100).toFixed(0)}%`, lx + 3, ly - 4);

    ctx.restore();
  }

  /* ── Public: Update FPS display ─────────────────────────────── */
  updateFPS(id, fps) {
    const el = document.getElementById(`fps-${id}`);
    if (el) el.textContent = `${fps} FPS`;
  }

  /* ── Cleanup ────────────────────────────────────────────────── */
  destroy() {
    if (this._animFrame) cancelAnimationFrame(this._animFrame);
  }
}
