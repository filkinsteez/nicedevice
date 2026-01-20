/**
 * LightingSystem - View-specific lighting profiles
 * Manages key, fill, and rim lights that change subtly per preset
 */

import * as THREE from 'three';

export class LightingSystem {
  constructor(scene) {
    this.scene = scene;
    this.lights = {};

    // Light configuration
    this.config = {
      keyLight: {
        color: 0xffffff,
        intensity: 1.2,
        position: [2, 3, 2],
        castShadow: true,
        shadowMapSize: 2048
      },
      fillLight: {
        color: 0xe8f0ff,
        intensity: 0.4,
        position: [-2, 1, 2],
        castShadow: false
      },
      rimLight: {
        color: 0xffffff,
        intensity: 0.6,
        position: [0, 2, -2],
        castShadow: false
      }
    };

    this.init();
  }

  init() {
    // Ambient light - very subtle base
    this.lights.ambient = new THREE.AmbientLight(0xffffff, 0.1);
    this.scene.add(this.lights.ambient);

    // Key light - main directional
    this.lights.key = new THREE.DirectionalLight(
      this.config.keyLight.color,
      this.config.keyLight.intensity
    );
    this.lights.key.position.set(...this.config.keyLight.position);
    this.lights.key.castShadow = true;
    this.lights.key.shadow.mapSize.width = this.config.keyLight.shadowMapSize;
    this.lights.key.shadow.mapSize.height = this.config.keyLight.shadowMapSize;
    this.lights.key.shadow.camera.near = 0.1;
    this.lights.key.shadow.camera.far = 20;
    this.lights.key.shadow.camera.left = -3;
    this.lights.key.shadow.camera.right = 3;
    this.lights.key.shadow.camera.top = 3;
    this.lights.key.shadow.camera.bottom = -3;
    this.lights.key.shadow.bias = -0.0001;
    this.lights.key.shadow.normalBias = 0.02;
    this.scene.add(this.lights.key);

    // Fill light - softer, from opposite side
    this.lights.fill = new THREE.DirectionalLight(
      this.config.fillLight.color,
      this.config.fillLight.intensity
    );
    this.lights.fill.position.set(...this.config.fillLight.position);
    this.scene.add(this.lights.fill);

    // Rim light - edge definition
    this.lights.rim = new THREE.DirectionalLight(
      this.config.rimLight.color,
      this.config.rimLight.intensity
    );
    this.lights.rim.position.set(...this.config.rimLight.position);
    this.scene.add(this.lights.rim);

    // Optional: subtle point light for specular highlights
    this.lights.specular = new THREE.PointLight(0xffffff, 0.3, 10, 2);
    this.lights.specular.position.set(0.5, 1, 3);
    this.scene.add(this.lights.specular);
  }

  /**
   * Apply lighting profile from preset
   * Smoothly transitions between profiles
   */
  applyProfile(profile, animate = true) {
    const duration = animate ? 0.3 : 0; // seconds

    // Key light
    if (profile.keyLight) {
      this.setLightProperties(this.lights.key, profile.keyLight, duration);
    }

    // Fill light
    if (profile.fillLight) {
      this.setLightProperties(this.lights.fill, profile.fillLight, duration);
    }

    // Rim light
    if (profile.rimLight) {
      this.setLightProperties(this.lights.rim, profile.rimLight, duration);
    }
  }

  /**
   * Set light properties with optional animation
   */
  setLightProperties(light, props, duration = 0) {
    if (props.position) {
      if (duration > 0) {
        this.animatePosition(light.position, props.position, duration);
      } else {
        light.position.set(...props.position);
      }
    }

    if (props.intensity !== undefined) {
      if (duration > 0) {
        this.animateValue(light, 'intensity', props.intensity, duration);
      } else {
        light.intensity = props.intensity;
      }
    }

    if (props.color) {
      const targetColor = new THREE.Color(props.color);
      if (duration > 0) {
        this.animateColor(light.color, targetColor, duration);
      } else {
        light.color.copy(targetColor);
      }
    }
  }

  /**
   * Simple animation helpers (no external dependencies)
   */
  animatePosition(position, target, duration) {
    const start = position.clone();
    const end = new THREE.Vector3(...target);
    const startTime = performance.now();

    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      const t = Math.min(elapsed / duration, 1);
      const eased = this.easeOutCubic(t);

      position.lerpVectors(start, end, eased);

      if (t < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }

  animateValue(obj, prop, target, duration) {
    const start = obj[prop];
    const startTime = performance.now();

    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      const t = Math.min(elapsed / duration, 1);
      const eased = this.easeOutCubic(t);

      obj[prop] = start + (target - start) * eased;

      if (t < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }

  animateColor(color, target, duration) {
    const start = color.clone();
    const startTime = performance.now();

    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      const t = Math.min(elapsed / duration, 1);
      const eased = this.easeOutCubic(t);

      color.lerpColors(start, target, eased);

      if (t < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }

  easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  /**
   * Set ambient intensity
   */
  setAmbient(intensity) {
    this.lights.ambient.intensity = intensity;
  }

  /**
   * Toggle shadow casting (performance)
   */
  setShadowsEnabled(enabled) {
    this.lights.key.castShadow = enabled;
  }

  /**
   * Get light for external manipulation
   */
  getLight(name) {
    return this.lights[name];
  }

  dispose() {
    Object.values(this.lights).forEach((light) => {
      this.scene.remove(light);
      if (light.dispose) light.dispose();
    });
  }
}
