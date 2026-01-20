/**
 * DeviceLoader - Loads device GLB models and handles mesh tagging
 * Provides mesh tagging system for reflection probe overrides
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Mesh tag constants
export const MeshTags = {
  LENS_GLASS: 'LENS_GLASS',
  SCREEN_GLASS: 'SCREEN_GLASS',
  SCREEN_CONTENT: 'SCREEN_CONTENT',
  BODY: 'BODY'
};

export class DeviceLoader {
  constructor(scene) {
    this.scene = scene;
    this.loader = new GLTFLoader();
    this.device = null;
    this.taggedMeshes = new Map(); // tag -> [meshes]

    // Tag patterns - order matters, more specific first
    // Using exact match prefix to avoid conflicts
    this.tagPatterns = {
      [MeshTags.LENS_GLASS]: ['glass_lens', 'glass_camera', 'glass_flash', 'lens_01', 'lens_02'],
      [MeshTags.SCREEN_GLASS]: ['glass_screen'],
      [MeshTags.SCREEN_CONTENT]: [], // Will use exact match
      [MeshTags.BODY]: ['base', 'cover', 'camera_module', 'button', 'iron', 'copper', 'plastic', 'charger']
    };

    // Exact match names for screen content
    this.exactMatches = {
      'screen': MeshTags.SCREEN_CONTENT
    };
  }

  /**
   * Load a GLB/GLTF model and auto-tag meshes
   */
  async load(url) {
    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => {
          this.device = gltf.scene;
          this.device.name = 'device';

          // Enable shadows on all meshes
          this.device.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });

          // Auto-scale and center the model
          this.normalizeModel();

          // Auto-tag meshes based on names
          this.autoTagMeshes();

          // Add to scene
          this.scene.add(this.device);

          resolve(this.device);
        },
        undefined,
        reject
      );
    });
  }

  /**
   * Normalize model size and position
   * Scales to fit target height and centers at origin
   */
  normalizeModel() {
    if (!this.device) return;

    const box = new THREE.Box3().setFromObject(this.device);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // Target height for the device (iPhone-like scale)
    const targetHeight = 1.5;
    const scale = targetHeight / size.y;

    this.device.scale.setScalar(scale);

    // Re-calculate after scaling
    box.setFromObject(this.device);
    box.getCenter(center);

    // Center horizontally and position so bottom is at y=0
    this.device.position.x = -center.x;
    this.device.position.z = -center.z;
    this.device.position.y = -box.min.y;

    console.log(`Model normalized: scale=${scale.toFixed(3)}, size=${size.y.toFixed(3)} -> ${targetHeight}`);
  }

  /**
   * Create a placeholder device when no GLB is available
   * Structured to match expected mesh tags for testing
   */
  createPlaceholder() {
    this.device = new THREE.Group();
    this.device.name = 'device';

    // iPhone-like proportions (roughly 6.7" display)
    const width = 0.7;
    const height = 1.5;
    const depth = 0.08;
    const cornerRadius = 0.08;

    // Body - rounded box approximation
    const bodyGeometry = this.createRoundedBoxGeometry(width, height, depth, cornerRadius, 4);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      metalness: 0.9,
      roughness: 0.3
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.name = 'body';
    body.castShadow = true;
    body.receiveShadow = true;
    this.device.add(body);

    // Screen glass (overlay)
    const screenGlassGeometry = new THREE.PlaneGeometry(width - 0.02, height - 0.02);
    const screenGlassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x000000,
      metalness: 0,
      roughness: 0,
      transmission: 0.1,
      thickness: 0.001,
      transparent: true,
      opacity: 0.3
    });
    const screenGlass = new THREE.Mesh(screenGlassGeometry, screenGlassMaterial);
    screenGlass.name = 'screen_glass';
    screenGlass.position.z = depth / 2 + 0.002;
    this.device.add(screenGlass);

    // Screen content plane (where user image goes)
    const screenGeometry = new THREE.PlaneGeometry(width - 0.04, height - 0.04);
    const screenMaterial = new THREE.MeshBasicMaterial({
      color: 0x111111
    });
    const screen = new THREE.Mesh(screenGeometry, screenMaterial);
    screen.name = 'screen_content';
    screen.position.z = depth / 2 + 0.001;
    this.device.add(screen);

    // Camera module (back of phone, positioned at top)
    const cameraModuleSize = 0.28;
    const cameraModuleGeometry = this.createRoundedBoxGeometry(
      cameraModuleSize, cameraModuleSize, 0.03, 0.04, 2
    );
    const cameraModuleMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      metalness: 0.8,
      roughness: 0.4
    });
    const cameraModule = new THREE.Mesh(cameraModuleGeometry, cameraModuleMaterial);
    cameraModule.name = 'camera_housing';
    cameraModule.position.set(-width / 2 + cameraModuleSize / 2 + 0.05, height / 2 - cameraModuleSize / 2 - 0.05, -depth / 2 - 0.015);
    cameraModule.castShadow = true;
    this.device.add(cameraModule);

    // Camera lenses
    const lensPositions = [
      [-0.05, 0.05],
      [0.05, 0.05],
      [-0.05, -0.05]
    ];

    lensPositions.forEach((pos, i) => {
      // Lens ring
      const ringGeometry = new THREE.TorusGeometry(0.035, 0.008, 16, 32);
      const ringMaterial = new THREE.MeshStandardMaterial({
        color: 0x333333,
        metalness: 0.95,
        roughness: 0.2
      });
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.name = `lens_ring_${i}`;
      ring.position.set(
        cameraModule.position.x + pos[0],
        cameraModule.position.y + pos[1],
        cameraModule.position.z - 0.02
      );
      ring.rotation.x = Math.PI / 2;
      ring.castShadow = true;
      this.device.add(ring);

      // Lens glass
      const lensGeometry = new THREE.CircleGeometry(0.03, 32);
      const lensMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x111122,
        metalness: 0.1,
        roughness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0,
        reflectivity: 1
      });
      const lens = new THREE.Mesh(lensGeometry, lensMaterial);
      lens.name = `lens_glass_${i}`;
      lens.position.set(
        cameraModule.position.x + pos[0],
        cameraModule.position.y + pos[1],
        cameraModule.position.z - 0.025
      );
      this.device.add(lens);
    });

    // Dynamic Island (front notch area)
    const islandGeometry = this.createRoundedBoxGeometry(0.12, 0.035, 0.002, 0.015, 2);
    const islandMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const island = new THREE.Mesh(islandGeometry, islandMaterial);
    island.name = 'dynamic_island';
    island.position.set(0, height / 2 - 0.08, depth / 2 + 0.003);
    this.device.add(island);

    // Auto-tag meshes
    this.autoTagMeshes();

    // Add to scene
    this.scene.add(this.device);

    return this.device;
  }

  /**
   * Create rounded box geometry
   */
  createRoundedBoxGeometry(width, height, depth, radius, segments) {
    const shape = new THREE.Shape();
    const eps = 0.00001;
    const r = radius - eps;

    shape.moveTo(-width / 2, -height / 2 + r);
    shape.lineTo(-width / 2, height / 2 - r);
    shape.quadraticCurveTo(-width / 2, height / 2, -width / 2 + r, height / 2);
    shape.lineTo(width / 2 - r, height / 2);
    shape.quadraticCurveTo(width / 2, height / 2, width / 2, height / 2 - r);
    shape.lineTo(width / 2, -height / 2 + r);
    shape.quadraticCurveTo(width / 2, -height / 2, width / 2 - r, -height / 2);
    shape.lineTo(-width / 2 + r, -height / 2);
    shape.quadraticCurveTo(-width / 2, -height / 2, -width / 2, -height / 2 + r);

    const extrudeSettings = {
      depth: depth,
      bevelEnabled: true,
      bevelSize: radius * 0.5,
      bevelThickness: radius * 0.5,
      bevelSegments: segments
    };

    const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geometry.center();

    return geometry;
  }

  /**
   * Auto-tag meshes based on their names
   */
  autoTagMeshes() {
    this.taggedMeshes.clear();
    if (!this.device) return;

    // Log all meshes first for debugging
    const allMeshes = [];
    this.device.traverse((child) => {
      if (child.isMesh) {
        allMeshes.push(child.name);
      }
    });
    console.log('All meshes in model:', allMeshes);

    this.device.traverse((child) => {
      if (!child.isMesh) return;
      if (child.userData.tag) return;

      const name = child.name.toLowerCase();

      // Check exact matches first (for "screen")
      if (this.exactMatches && this.exactMatches[name]) {
        const tag = this.exactMatches[name];
        this.addMeshToTag(tag, child);
        child.userData.tag = tag;
        console.log(`Tagged "${child.name}" as ${tag} (exact match)`);
        return;
      }

      // Check pattern matches
      for (const [tag, patterns] of Object.entries(this.tagPatterns)) {
        for (const pattern of patterns) {
          if (name.includes(pattern.toLowerCase())) {
            this.addMeshToTag(tag, child);
            child.userData.tag = tag;
            console.log(`Tagged "${child.name}" as ${tag} (pattern: ${pattern})`);
            return;
          }
        }
      }
    });

    console.log('Tagged meshes summary:', Object.fromEntries(
      [...this.taggedMeshes.entries()].map(([k, v]) => [k, v.map(m => m.name)])
    ));
  }

  /**
   * Manually tag a mesh
   */
  tagMesh(mesh, tag) {
    this.addMeshToTag(tag, mesh);
    mesh.userData.tag = tag;
  }

  addMeshToTag(tag, mesh) {
    if (!this.taggedMeshes.has(tag)) {
      this.taggedMeshes.set(tag, []);
    }
    const meshes = this.taggedMeshes.get(tag);
    if (!meshes.includes(mesh)) {
      meshes.push(mesh);
    }
  }

  /**
   * Get all meshes with a specific tag
   */
  getMeshesByTag(tag) {
    return this.taggedMeshes.get(tag) || [];
  }

  /**
   * Get the screen content mesh for texture mapping
   */
  getScreenMesh() {
    const screenMeshes = this.getMeshesByTag(MeshTags.SCREEN_CONTENT);
    return screenMeshes[0] || null;
  }

  /**
   * Set custom tag patterns (useful when loading specific models)
   */
  setTagPatterns(patterns) {
    this.tagPatterns = { ...this.tagPatterns, ...patterns };
    this.autoTagMeshes();
  }

  dispose() {
    if (this.device) {
      this.device.traverse((child) => {
        if (child.isMesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
      this.scene.remove(this.device);
    }
  }
}
