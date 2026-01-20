/**
 * SceneManager - Core Three.js scene setup and render loop
 * Handles renderer, scene, camera, tone mapping, and color management
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.container = canvas.parentElement;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xffffff);

    // Camera
    this.camera = new THREE.PerspectiveCamera(35, this.getAspect(), 0.1, 100);
    this.camera.position.set(0, 0, 3);

    // Renderer - WebGL2 baseline
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      preserveDrawingBuffer: true, // Required for export
      powerPreference: 'high-performance'
    });

    // Color management (Three.js r152+)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Tone mapping - ACES for filmic look
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    // Shadows
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Pixel ratio - cap at 2 for performance
    const dpr = Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(dpr);

    // Initial size
    this.resize();

    // Controls for development (can be disabled in production)
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.enablePan = false;
    this.controls.minDistance = 1;
    this.controls.maxDistance = 10;
    this.controls.enabled = false; // Disabled by default, presets control camera

    // Resize observer
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);

    // Render callbacks
    this.onRenderCallbacks = [];

    // Animation loop
    this.isRunning = false;
  }

  getAspect() {
    const rect = this.container.getBoundingClientRect();
    return rect.width / rect.height;
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  setBackground(color) {
    this.scene.background = new THREE.Color(color);
  }

  setExposure(value) {
    this.renderer.toneMappingExposure = value;
  }

  setCameraPosition(position, target, fov) {
    this.camera.position.set(...position);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.controls.target.set(...target);
    this.controls.update();
  }

  enableOrbitControls(enabled) {
    this.controls.enabled = enabled;
  }

  onRender(callback) {
    this.onRenderCallbacks.push(callback);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.animate();
  }

  stop() {
    this.isRunning = false;
  }

  animate = () => {
    if (!this.isRunning) return;

    requestAnimationFrame(this.animate);

    // Run callbacks
    for (const cb of this.onRenderCallbacks) {
      cb();
    }

    // Update controls
    this.controls.update();

    // Render
    this.renderer.render(this.scene, this.camera);
  };

  /**
   * Render at specific resolution for export
   */
  renderAtResolution(width, height) {
    // Store original size
    const originalSize = new THREE.Vector2();
    this.renderer.getSize(originalSize);
    const originalPixelRatio = this.renderer.getPixelRatio();

    // Set export size
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    // Render warmup frames to settle any temporal effects
    for (let i = 0; i < 3; i++) {
      this.renderer.render(this.scene, this.camera);
    }

    // Final render
    this.renderer.render(this.scene, this.camera);

    // Capture
    const dataUrl = this.canvas.toDataURL();

    // Restore original size
    this.renderer.setPixelRatio(originalPixelRatio);
    this.renderer.setSize(originalSize.x, originalSize.y);
    this.camera.aspect = originalSize.x / originalSize.y;
    this.camera.updateProjectionMatrix();

    return dataUrl;
  }

  dispose() {
    this.stop();
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
  }
}
