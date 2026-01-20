/**
 * CameraRig - Camera preset management
 * Handles smooth transitions between curated camera positions
 */

import * as THREE from 'three';
import presets from '../presets/presets.json';

export class CameraRig {
  constructor(camera, controls) {
    this.camera = camera;
    this.controls = controls;

    // Load presets
    this.presets = new Map();
    presets.presets.forEach((preset) => {
      this.presets.set(preset.id, preset);
    });

    // Current preset
    this.currentPreset = null;

    // Animation state
    this.isAnimating = false;
    this.animationFrame = null;
  }

  /**
   * Get all available presets
   */
  getPresets() {
    return Array.from(this.presets.values());
  }

  /**
   * Get a specific preset by ID
   */
  getPreset(id) {
    return this.presets.get(id);
  }

  /**
   * Apply a preset with smooth animation
   */
  applyPreset(presetId, animate = true) {
    const preset = this.presets.get(presetId);
    if (!preset) {
      console.warn(`Preset "${presetId}" not found`);
      return null;
    }

    this.currentPreset = preset;

    const { position, target, fov } = preset.camera;

    if (animate) {
      this.animateTo(position, target, fov);
    } else {
      this.setImmediate(position, target, fov);
    }

    return preset;
  }

  /**
   * Set camera position immediately (no animation)
   */
  setImmediate(position, target, fov) {
    this.camera.position.set(...position);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();

    if (this.controls) {
      this.controls.target.set(...target);
      this.controls.update();
    }
  }

  /**
   * Animate camera to new position
   */
  animateTo(position, target, fov, duration = 0.6) {
    // Cancel any existing animation
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }

    const startPos = this.camera.position.clone();
    const endPos = new THREE.Vector3(...position);

    const startTarget = this.controls ? this.controls.target.clone() : new THREE.Vector3();
    const endTarget = new THREE.Vector3(...target);

    const startFov = this.camera.fov;
    const endFov = fov;

    const startTime = performance.now();
    this.isAnimating = true;

    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      const t = Math.min(elapsed / duration, 1);

      // Ease out cubic for smooth deceleration
      const eased = 1 - Math.pow(1 - t, 3);

      // Interpolate position
      this.camera.position.lerpVectors(startPos, endPos, eased);

      // Interpolate FOV
      this.camera.fov = startFov + (endFov - startFov) * eased;
      this.camera.updateProjectionMatrix();

      // Interpolate target
      if (this.controls) {
        this.controls.target.lerpVectors(startTarget, endTarget, eased);
        this.controls.update();
      }

      if (t < 1) {
        this.animationFrame = requestAnimationFrame(animate);
      } else {
        this.isAnimating = false;
        this.animationFrame = null;
      }
    };

    this.animationFrame = requestAnimationFrame(animate);
  }

  /**
   * Get current camera state
   */
  getState() {
    return {
      position: this.camera.position.toArray(),
      target: this.controls ? this.controls.target.toArray() : [0, 0, 0],
      fov: this.camera.fov
    };
  }

  /**
   * Check if a preset is currently active
   */
  isPresetActive(presetId) {
    return this.currentPreset?.id === presetId;
  }

  /**
   * Add a custom preset at runtime
   */
  addPreset(preset) {
    this.presets.set(preset.id, preset);
  }

  dispose() {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
  }
}
