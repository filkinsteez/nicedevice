/**
 * UIController - Minimal UI for Nice Device
 * Handles user interactions and bridges to scene components
 */

export class UIController {
  constructor(options) {
    this.cameraRig = options.cameraRig;
    this.lightingSystem = options.lightingSystem;
    this.screenMapper = options.screenMapper;
    this.reflectionProbes = options.reflectionProbes;
    this.deviceLoader = options.deviceLoader;
    this.shadowCatcher = options.shadowCatcher;
    this.sceneManager = options.sceneManager;
    this.exporter = options.exporter;

    // UI elements
    this.elements = {};

    // Callbacks
    this.onPresetChange = options.onPresetChange || (() => {});

    this.init();
  }

  init() {
    this.cacheElements();
    this.setupPresetButtons();
    this.bindEvents();
  }

  cacheElements() {
    this.elements = {
      uploadBtn: document.getElementById('upload-btn'),
      imageInput: document.getElementById('image-input'),
      imagePreview: document.getElementById('image-preview'),
      presetSelector: document.getElementById('preset-selector'),
      bgColor: document.getElementById('bg-color'),
      bgColorValue: document.getElementById('bg-color-value'),
      exportFormat: document.getElementById('export-format'),
      exportScale: document.getElementById('export-scale'),
      exportBtn: document.getElementById('export-btn'),
      loadingOverlay: document.getElementById('loading-overlay')
    };
  }

  setupPresetButtons() {
    const presets = this.cameraRig.getPresets();
    const container = this.elements.presetSelector;

    container.innerHTML = '';

    presets.forEach((preset, index) => {
      const btn = document.createElement('button');
      btn.className = 'preset-btn' + (index === 0 ? ' active' : '');
      btn.dataset.presetId = preset.id;
      btn.innerHTML = `
        ${preset.name}
        <span>${preset.description}</span>
      `;
      container.appendChild(btn);
    });
  }

  bindEvents() {
    // Image upload
    this.elements.uploadBtn.addEventListener('click', () => {
      this.elements.imageInput.click();
    });

    this.elements.imageInput.addEventListener('change', (e) => {
      this.handleImageUpload(e);
    });

    // Preset selection
    this.elements.presetSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-btn');
      if (btn) {
        this.handlePresetClick(btn);
      }
    });

    // Background color
    this.elements.bgColor.addEventListener('input', (e) => {
      this.handleBackgroundChange(e.target.value);
    });

    // Export
    this.elements.exportFormat.addEventListener('change', (e) => {
      this.exporter.setFormat(e.target.value);
    });

    this.elements.exportScale.addEventListener('change', (e) => {
      this.exporter.setScale(e.target.value);
    });

    this.elements.exportBtn.addEventListener('click', () => {
      this.handleExport();
    });

    // Drag and drop for images
    const canvasContainer = document.getElementById('canvas-container');
    canvasContainer.addEventListener('dragover', (e) => {
      e.preventDefault();
      canvasContainer.classList.add('drag-over');
    });

    canvasContainer.addEventListener('dragleave', () => {
      canvasContainer.classList.remove('drag-over');
    });

    canvasContainer.addEventListener('drop', (e) => {
      e.preventDefault();
      canvasContainer.classList.remove('drag-over');

      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        this.loadImage(file);
      }
    });
  }

  async handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    await this.loadImage(file);
  }

  async loadImage(file) {
    try {
      // Show preview
      const reader = new FileReader();
      reader.onload = (e) => {
        this.elements.imagePreview.innerHTML = `<img src="${e.target.result}" alt="Screen image">`;
        this.elements.imagePreview.classList.remove('hidden');
      };
      reader.readAsDataURL(file);

      // Load to screen
      await this.screenMapper.loadImage(file);

      // Update upload button text
      this.elements.uploadBtn.innerHTML = '<span>Change Image</span>';

    } catch (error) {
      console.error('Failed to load image:', error);
      alert('Failed to load image. Please try another file.');
    }
  }

  handlePresetClick(btn) {
    const presetId = btn.dataset.presetId;

    // Update active state
    this.elements.presetSelector.querySelectorAll('.preset-btn').forEach((b) => {
      b.classList.remove('active');
    });
    btn.classList.add('active');

    // Apply preset
    const preset = this.cameraRig.applyPreset(presetId);

    if (preset) {
      // Apply lighting profile
      if (preset.lighting) {
        this.lightingSystem.applyProfile(preset.lighting);
      }

      // Apply render settings
      if (preset.render) {
        if (preset.render.exposure !== undefined) {
          this.sceneManager.setExposure(preset.render.exposure);
        }
      }

      // Apply reflection overrides
      if (preset.reflectionOverrides) {
        this.reflectionProbes.setIntensityOverrides(
          preset.reflectionOverrides,
          this.deviceLoader
        );
      }

      // Callback
      this.onPresetChange(preset);
    }
  }

  handleBackgroundChange(color) {
    this.sceneManager.setBackground(color);
    this.shadowCatcher.setBackgroundColor(color);
    this.elements.bgColorValue.textContent = color;
  }

  async handleExport() {
    const btn = this.elements.exportBtn;
    const originalText = btn.textContent;

    try {
      btn.textContent = 'Exporting...';
      btn.disabled = true;

      // Small delay to let UI update
      await new Promise((r) => setTimeout(r, 50));

      const result = await this.exporter.export();
      console.log(`Exported: ${result.width}x${result.height} ${result.format}`);

    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  }

  showLoading() {
    this.elements.loadingOverlay.classList.remove('hidden');
  }

  hideLoading() {
    this.elements.loadingOverlay.classList.add('hidden');
  }

  /**
   * Apply initial preset
   */
  applyInitialPreset() {
    const firstPreset = this.cameraRig.getPresets()[0];
    if (firstPreset) {
      const btn = this.elements.presetSelector.querySelector('.preset-btn');
      if (btn) {
        this.handlePresetClick(btn);
      }
    }
  }
}
