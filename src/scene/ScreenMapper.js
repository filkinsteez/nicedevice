/**
 * ScreenMapper - Maps user-uploaded images onto the device screen
 * Simple approach: applies texture to screen mesh preserving original UVs
 */

import * as THREE from 'three';

export class ScreenMapper {
  constructor() {
    this.screenMesh = null;
    this.userTexture = null;
    this.originalMaterial = null;
    this.material = null;
  }

  /**
   * Initialize with a screen mesh from the device
   */
  init(screenMesh) {
    this.screenMesh = screenMesh;

    if (!screenMesh) {
      console.warn('No screen mesh provided');
      return;
    }

    // Store original material for reference
    this.originalMaterial = screenMesh.material;

    // Create emissive material for screen (screens emit light, don't reflect)
    this.material = new THREE.MeshBasicMaterial({
      color: 0x000000,
      side: THREE.FrontSide
    });

    // Apply to screen mesh
    screenMesh.material = this.material;

    console.log('ScreenMapper initialized on mesh:', screenMesh.name);
  }

  /**
   * Load and apply a user image to the screen
   */
  async loadImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          // Dispose old texture
          if (this.userTexture) {
            this.userTexture.dispose();
          }

          // Create new texture
          this.userTexture = new THREE.Texture(img);
          this.userTexture.colorSpace = THREE.SRGBColorSpace;
          // glTF models typically have flipY=false for their UVs
          this.userTexture.flipY = false;
          this.userTexture.needsUpdate = true;

          // Apply texture to material
          if (this.material) {
            this.material.map = this.userTexture;
            this.material.color.set(0xffffff);
            this.material.needsUpdate = true;
          }

          console.log('Screen image loaded:', img.width, 'x', img.height);
          resolve({ width: img.width, height: img.height });
        };

        img.onerror = reject;
        img.src = e.target.result;
      };

      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /**
   * Load image from URL
   */
  async loadImageFromUrl(url) {
    return new Promise((resolve, reject) => {
      const loader = new THREE.TextureLoader();
      loader.load(
        url,
        (texture) => {
          if (this.userTexture) {
            this.userTexture.dispose();
          }

          this.userTexture = texture;
          this.userTexture.colorSpace = THREE.SRGBColorSpace;
          this.userTexture.flipY = false;

          if (this.material) {
            this.material.map = this.userTexture;
            this.material.color.set(0xffffff);
            this.material.needsUpdate = true;
          }

          resolve(texture);
        },
        undefined,
        reject
      );
    });
  }

  /**
   * Clear the screen image
   */
  clearImage() {
    if (this.userTexture) {
      this.userTexture.dispose();
      this.userTexture = null;
    }

    if (this.material) {
      this.material.map = null;
      this.material.color.set(0x000000);
      this.material.needsUpdate = true;
    }
  }

  dispose() {
    if (this.userTexture) {
      this.userTexture.dispose();
    }
    if (this.material) {
      this.material.dispose();
    }
  }
}
