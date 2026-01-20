/**
 * ShadowCatcher - Simple shadow plane
 * Creates a ground plane that receives shadows
 */

import * as THREE from 'three';

export class ShadowCatcher {
  constructor(scene) {
    this.scene = scene;
    this.groundMesh = null;
  }

  /**
   * Create the shadow catcher plane
   */
  init() {
    // Simple shadow-catching plane
    const geometry = new THREE.PlaneGeometry(10, 10);
    const material = new THREE.ShadowMaterial({
      opacity: 0.2,
      transparent: true
    });

    this.groundMesh = new THREE.Mesh(geometry, material);
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.position.y = 0;
    this.groundMesh.receiveShadow = true;
    this.groundMesh.name = 'shadow_catcher';

    this.scene.add(this.groundMesh);
  }

  /**
   * Update background color - no-op for simple shadow catcher
   */
  setBackgroundColor(color) {
    // Scene background handles this now
  }

  /**
   * Set shadow opacity
   */
  setShadowOpacity(opacity) {
    if (this.groundMesh?.material) {
      this.groundMesh.material.opacity = opacity;
    }
  }

  /**
   * Set ground position
   */
  setGroundLevel(y) {
    if (this.groundMesh) {
      this.groundMesh.position.y = y;
    }
  }

  dispose() {
    if (this.groundMesh) {
      this.groundMesh.geometry.dispose();
      this.groundMesh.material.dispose();
      this.scene.remove(this.groundMesh);
    }
  }
}
