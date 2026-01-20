/**
 * ImageExporter - Export rendered images at various resolutions
 * Supports PNG and JPG formats with 1x/2x/3x scaling
 */

export class ImageExporter {
  constructor(sceneManager) {
    this.sceneManager = sceneManager;

    // Base resolution (matches typical product shot dimensions)
    this.baseWidth = 1200;
    this.baseHeight = 1600;

    // Export settings
    this.settings = {
      format: 'png', // 'png' or 'jpeg'
      scale: 1,      // 1, 2, or 3
      quality: 0.95  // JPEG quality (0-1)
    };
  }

  /**
   * Set export format
   */
  setFormat(format) {
    this.settings.format = format.toLowerCase();
  }

  /**
   * Set export scale
   */
  setScale(scale) {
    this.settings.scale = parseInt(scale, 10);
  }

  /**
   * Set JPEG quality
   */
  setQuality(quality) {
    this.settings.quality = quality;
  }

  /**
   * Calculate export dimensions based on current canvas aspect ratio
   */
  getExportDimensions() {
    const canvas = this.sceneManager.canvas;
    const aspect = canvas.width / canvas.height;

    // Use base height and calculate width from aspect
    let width, height;

    if (aspect > 1) {
      // Landscape
      width = this.baseWidth;
      height = Math.round(this.baseWidth / aspect);
    } else {
      // Portrait or square
      height = this.baseHeight;
      width = Math.round(this.baseHeight * aspect);
    }

    return {
      width: width * this.settings.scale,
      height: height * this.settings.scale
    };
  }

  /**
   * Export the current view
   */
  async export() {
    const { width, height } = this.getExportDimensions();

    // Render at export resolution
    const dataUrl = this.sceneManager.renderAtResolution(width, height);

    // Convert format if needed
    let finalDataUrl = dataUrl;

    if (this.settings.format === 'jpeg') {
      finalDataUrl = await this.convertToJpeg(dataUrl);
    }

    // Trigger download
    this.downloadImage(finalDataUrl);

    return { width, height, format: this.settings.format };
  }

  /**
   * Convert PNG data URL to JPEG
   */
  convertToJpeg(pngDataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;

        const ctx = canvas.getContext('2d');

        // Fill with white background (JPEG doesn't support transparency)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw image
        ctx.drawImage(img, 0, 0);

        resolve(canvas.toDataURL('image/jpeg', this.settings.quality));
      };
      img.src = pngDataUrl;
    });
  }

  /**
   * Trigger file download
   */
  downloadImage(dataUrl) {
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
    const extension = this.settings.format === 'jpeg' ? 'jpg' : 'png';
    const filename = `nice-device-${timestamp}-${this.settings.scale}x.${extension}`;

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Get data URL without downloading (for preview)
   */
  async getDataUrl() {
    const { width, height } = this.getExportDimensions();
    const dataUrl = this.sceneManager.renderAtResolution(width, height);

    if (this.settings.format === 'jpeg') {
      return this.convertToJpeg(dataUrl);
    }

    return dataUrl;
  }
}
