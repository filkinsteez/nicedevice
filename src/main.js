/**
 * Nice Device - Main Entry Point
 * Browser-based Apple-quality device packshot renderer
 */

import { SceneManager } from './scene/SceneManager.js';
import { DeviceLoader } from './scene/DeviceLoader.js';
import { ReflectionProbes } from './scene/ReflectionProbes.js';
import { ScreenMapper } from './scene/ScreenMapper.js';
import { LightingSystem } from './scene/LightingSystem.js';
import { CameraRig } from './scene/CameraRig.js';
import { ShadowCatcher } from './scene/ShadowCatcher.js';
import { ImageExporter } from './export/ImageExporter.js';
import { UIController } from './ui/UIController.js';

class NiceDevice {
  constructor() {
    this.canvas = document.getElementById('render-canvas');
    this.loadingOverlay = document.getElementById('loading-overlay');

    // Core systems (will be initialized)
    this.sceneManager = null;
    this.deviceLoader = null;
    this.reflectionProbes = null;
    this.screenMapper = null;
    this.lightingSystem = null;
    this.cameraRig = null;
    this.shadowCatcher = null;
    this.exporter = null;
    this.ui = null;
  }

  async init() {
    console.log('Nice Device initializing...');

    try {
      // 1. Initialize scene manager (renderer, scene, camera)
      this.sceneManager = new SceneManager(this.canvas);

      // 2. Initialize lighting system
      this.lightingSystem = new LightingSystem(this.sceneManager.scene);

      // 3. Initialize reflection probes
      this.reflectionProbes = new ReflectionProbes(
        this.sceneManager.renderer,
        this.sceneManager.scene
      );
      this.reflectionProbes.init();

      // 4. Initialize shadow catcher and cyc
      this.shadowCatcher = new ShadowCatcher(this.sceneManager.scene);
      this.shadowCatcher.init();

      // 5. Load device model
      this.deviceLoader = new DeviceLoader(this.sceneManager.scene);

      // Try to load GLTF model, fall back to placeholder
      try {
        await this.deviceLoader.load('/models/apple_iphone_17_pro_max_cosmic_orange.gltf');
        console.log('Loaded device model');
      } catch (e) {
        console.log('No model found, using placeholder device:', e);
        this.deviceLoader.createPlaceholder();
      }

      // 6. Apply reflection probe overrides to tagged meshes
      this.reflectionProbes.applyOverrides(this.deviceLoader);

      // 7. Initialize screen mapper
      this.screenMapper = new ScreenMapper();
      const screenMesh = this.deviceLoader.getScreenMesh();
      if (screenMesh) {
        this.screenMapper.init(screenMesh);
      }

      // 8. Initialize camera rig
      this.cameraRig = new CameraRig(
        this.sceneManager.camera,
        this.sceneManager.controls
      );

      // 9. Initialize exporter
      this.exporter = new ImageExporter(this.sceneManager);

      // 10. Initialize UI
      this.ui = new UIController({
        cameraRig: this.cameraRig,
        lightingSystem: this.lightingSystem,
        screenMapper: this.screenMapper,
        reflectionProbes: this.reflectionProbes,
        deviceLoader: this.deviceLoader,
        shadowCatcher: this.shadowCatcher,
        sceneManager: this.sceneManager,
        exporter: this.exporter,
        onPresetChange: (preset) => {
          console.log('Preset changed:', preset.name);
        }
      });

      // 11. Apply initial preset
      this.ui.applyInitialPreset();

      // 12. Start render loop
      this.sceneManager.start();

      // Hide loading
      this.loadingOverlay.classList.add('hidden');

      console.log('Nice Device ready');

    } catch (error) {
      console.error('Initialization failed:', error);
      this.loadingOverlay.innerHTML = `
        <div style="color: red; text-align: center;">
          <p>Failed to initialize</p>
          <p style="font-size: 12px; opacity: 0.7;">${error.message}</p>
        </div>
      `;
    }
  }
}

// Boot
const app = new NiceDevice();
app.init();

// Expose for debugging
window.niceDevice = app;
