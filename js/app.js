/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  app.js — Application Bootstrap                                 ║
 * ║  MVC Layer: ENTRY POINT                                         ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * Wires Models → Views → Controllers and bootstraps the app.
 */

import { VehicleModel }       from './models/VehicleModel.js';
import { SensorModel }        from './models/SensorModel.js';
import { ChartView }          from './views/ChartView.js';
import { CameraView }         from './views/CameraView.js';
import { DashboardView }      from './views/DashboardView.js';
import { VehicleController }  from './controllers/VehicleController.js';
import { SensorController }   from './controllers/SensorController.js';

/* ─── App Class ──────────────────────────────────────────────── */
class RoboTaxiApp {
  constructor() {
    // ── Models ────────────────────────────────────────────────
    this.vehicleModel = new VehicleModel();
    this.sensorModel  = new SensorModel();

    // ── Views ─────────────────────────────────────────────────
    this.dashboardView = new DashboardView();
    this.chartView     = new ChartView();
    this.cameraView    = new CameraView();

    // ── Controllers ───────────────────────────────────────────
    this.vehicleController = new VehicleController(this.vehicleModel, this.chartView);
    this.sensorController  = new SensorController(this.sensorModel,  this.cameraView);
  }

  /* ── Boot ─────────────────────────────────────────────────── */
  start() {
    this.dashboardView.init();
    this.vehicleController.init();
    this.sensorController.init();

    console.log('%c🚗 RoboTaxi Dashboard Ready', 'color:#06b6d4;font-size:14px;font-weight:bold;');
    console.log('%cMVC Architecture Active', 'color:#94a3b8;font-size:12px;');

    // ── Production Integration Points ─────────────────────────
    // To connect real data, uncomment and adjust:
    //
    // this.vehicleController.connectWebSocket('ws://localhost:8765');
    // this.sensorController.connectMJPEG('camera', 'http://localhost:5000/stream/camera');
    // this.sensorController.connectMJPEG('lidar',  'http://localhost:5000/stream/lidar');
    // this.sensorController.connectMJPEG('unet',   'http://localhost:5000/stream/unet');
    // this.sensorController.connectMJPEG('yolo',   'http://localhost:5000/stream/yolo');
  }

  destroy() {
    this.dashboardView.destroy();
    this.vehicleController.destroy();
    this.sensorController.destroy();
  }
}

/* ─── Bootstrap ──────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  window.app = new RoboTaxiApp();
  window.app.start();
});
