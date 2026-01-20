/**
 * ReflectionProbes - Per-material environment map overrides
 * Uses PMREMGenerator to process HDR environment maps
 */

import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshTags } from './DeviceLoader.js';

export class ReflectionProbes {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;

    // PMREM generator for processing env maps
    this.pmremGenerator = new THREE.PMREMGenerator(renderer);
    this.pmremGenerator.compileEquirectangularShader();

    // Environment maps storage
    this.envMaps = {
      default: null,  // Neutral studio for body
      lens: null,     // High-contrast for lens glass
      screen: null    // Subtle for screen glass
    };

    // Current intensity overrides per tag
    this.intensityOverrides = {
      [MeshTags.LENS_GLASS]: 1.0,
      [MeshTags.SCREEN_GLASS]: 1.0
    };

    // Track modified materials for cleanup
    this.modifiedMaterials = new Set();
  }

  /**
   * Generate procedural studio environment
   * Creates a neutral, controlled lighting environment
   */
  generateStudioEnv() {
    // Create a simple studio environment using a render target
    const size = 256;
    const data = new Float32Array(size * size * 4);

    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        const idx = (i * size + j) * 4;

        // Vertical gradient (top brighter)
        const vGradient = 0.3 + (i / size) * 0.4;

        // Subtle horizontal variation
        const hVariation = 0.95 + Math.sin(j / size * Math.PI) * 0.05;

        const value = vGradient * hVariation;

        data[idx] = value;     // R
        data[idx + 1] = value; // G
        data[idx + 2] = value; // B
        data[idx + 3] = 1;     // A
      }
    }

    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.FloatType);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.needsUpdate = true;

    return this.pmremGenerator.fromEquirectangular(texture).texture;
  }

  /**
   * Generate high-contrast environment for lens reflections
   */
  generateLensEnv() {
    const size = 256;
    const data = new Float32Array(size * size * 4);

    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        const idx = (i * size + j) * 4;

        // Create distinct light sources
        const u = j / size;
        const v = i / size;

        // Base ambient
        let value = 0.15;

        // Main key light (top right)
        const keyDist = Math.sqrt(Math.pow(u - 0.7, 2) + Math.pow(v - 0.2, 2));
        if (keyDist < 0.15) {
          value += (1 - keyDist / 0.15) * 2.0;
        }

        // Fill light (left)
        const fillDist = Math.sqrt(Math.pow(u - 0.15, 2) + Math.pow(v - 0.5, 2));
        if (fillDist < 0.2) {
          value += (1 - fillDist / 0.2) * 0.8;
        }

        // Rim light (bottom)
        const rimDist = Math.sqrt(Math.pow(u - 0.5, 2) + Math.pow(v - 0.9, 2));
        if (rimDist < 0.25) {
          value += (1 - rimDist / 0.25) * 0.5;
        }

        data[idx] = value;
        data[idx + 1] = value * 0.98; // Slight warm tint
        data[idx + 2] = value * 0.96;
        data[idx + 3] = 1;
      }
    }

    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.FloatType);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.needsUpdate = true;

    return this.pmremGenerator.fromEquirectangular(texture).texture;
  }

  /**
   * Generate subtle environment for screen glass
   */
  generateScreenEnv() {
    const size = 256;
    const data = new Float32Array(size * size * 4);

    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        const idx = (i * size + j) * 4;

        // Very subtle, even lighting for screen
        const v = i / size;
        const value = 0.2 + v * 0.3;

        // Cool tint for screen
        data[idx] = value * 0.95;
        data[idx + 1] = value;
        data[idx + 2] = value * 1.05;
        data[idx + 3] = 1;
      }
    }

    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.FloatType);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.needsUpdate = true;

    return this.pmremGenerator.fromEquirectangular(texture).texture;
  }

  /**
   * Load an HDR environment map
   */
  async loadHDR(url, target = 'default') {
    const loader = new RGBELoader();

    return new Promise((resolve, reject) => {
      loader.load(
        url,
        (texture) => {
          texture.mapping = THREE.EquirectangularReflectionMapping;
          const envMap = this.pmremGenerator.fromEquirectangular(texture).texture;
          texture.dispose();

          this.envMaps[target] = envMap;
          resolve(envMap);
        },
        undefined,
        reject
      );
    });
  }

  /**
   * Initialize with procedural environments
   */
  init() {
    this.envMaps.default = this.generateStudioEnv();
    this.envMaps.lens = this.generateLensEnv();
    this.envMaps.screen = this.generateScreenEnv();

    // Set scene environment
    this.scene.environment = this.envMaps.default;

    console.log('Reflection probes initialized');
  }

  /**
   * Apply environment map overrides to tagged meshes
   */
  applyOverrides(deviceLoader) {
    // Apply lens environment to lens glass
    const lensMeshes = deviceLoader.getMeshesByTag(MeshTags.LENS_GLASS);
    lensMeshes.forEach((mesh) => {
      if (mesh.material) {
        this.applyEnvMapToMaterial(mesh.material, 'lens', this.intensityOverrides[MeshTags.LENS_GLASS]);
      }
    });

    // Apply screen environment to screen glass
    const screenGlassMeshes = deviceLoader.getMeshesByTag(MeshTags.SCREEN_GLASS);
    screenGlassMeshes.forEach((mesh) => {
      if (mesh.material) {
        this.applyEnvMapToMaterial(mesh.material, 'screen', this.intensityOverrides[MeshTags.SCREEN_GLASS]);
      }
    });
  }

  /**
   * Apply environment map to a material
   */
  applyEnvMapToMaterial(material, envKey, intensity = 1.0) {
    const envMap = this.envMaps[envKey];
    if (!envMap) return;

    // Handle material arrays
    if (Array.isArray(material)) {
      material.forEach(m => this.applyEnvMapToMaterial(m, envKey, intensity));
      return;
    }

    // Store original values for reset
    if (!material.userData.originalEnvMap) {
      material.userData.originalEnvMap = material.envMap;
      material.userData.originalEnvMapIntensity = material.envMapIntensity;
    }

    material.envMap = envMap;
    material.envMapIntensity = intensity;
    material.needsUpdate = true;

    this.modifiedMaterials.add(material);
  }

  /**
   * Update intensity overrides (called when switching presets)
   */
  setIntensityOverrides(overrides, deviceLoader) {
    if (overrides.lensEnvIntensity !== undefined) {
      this.intensityOverrides[MeshTags.LENS_GLASS] = overrides.lensEnvIntensity;
    }
    if (overrides.screenEnvIntensity !== undefined) {
      this.intensityOverrides[MeshTags.SCREEN_GLASS] = overrides.screenEnvIntensity;
    }

    // Re-apply with new intensities
    if (deviceLoader) {
      this.applyOverrides(deviceLoader);
    }
  }

  /**
   * Reset all materials to default environment
   */
  resetToDefault() {
    this.modifiedMaterials.forEach((material) => {
      if (material.userData.originalEnvMap !== undefined) {
        material.envMap = material.userData.originalEnvMap;
        material.envMapIntensity = material.userData.originalEnvMapIntensity || 1.0;
        material.needsUpdate = true;
      }
    });
    this.modifiedMaterials.clear();
  }

  dispose() {
    this.resetToDefault();
    this.pmremGenerator.dispose();

    Object.values(this.envMaps).forEach((envMap) => {
      if (envMap) envMap.dispose();
    });
  }
}
