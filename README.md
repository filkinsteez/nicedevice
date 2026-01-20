# Nice Device

Browser-based Apple-quality device packshot renderer. Photoreal still images, minimal UI.

## Quick Start

```bash
cd nice-device
npm install
npm run dev
```

Open http://localhost:3000

## Features

- **5 curated camera presets** - Front, 3/4 Left, 3/4 Right, Close-up, Camera Module
- **View-specific lighting** - Each preset has its own subtle lighting profile
- **Per-material reflection probes** - Lens glass gets high-contrast reflections, body gets studio
- **Screen image mapping** - Upload PNG/JPG, auto-masked with rounded corners + Dynamic Island
- **Background color picker** - Default white, any solid color
- **Export to PNG/JPG** - 1x, 2x, or 3x resolution

## Using a Real iPhone Model

### Replacing the Placeholder

1. Export your iPhone model as GLB format
2. Place it at `public/models/iphone.glb`
3. The app will auto-load it on startup

### Mesh Tagging

The reflection probe system uses mesh names to apply different environment maps. Name your meshes to include these keywords:

| Tag | Keywords | Purpose |
|-----|----------|---------|
| `LENS_GLASS` | lens, camera_lens, lens_glass, camera_glass | High-contrast env for camera lenses |
| `SCREEN_GLASS` | screen_glass, display_glass, glass | Subtle env for screen glass overlay |
| `SCREEN_CONTENT` | screen, display, screen_content | Where user images are mapped |
| `BODY` | body, frame, housing, chassis | Uses default studio environment |

Example mesh names:
- `lens_glass_main` → Tagged as LENS_GLASS
- `screen_content` → Tagged as SCREEN_CONTENT
- `body_titanium` → Tagged as BODY

### Custom Tag Patterns

Modify `src/presets/presets.json` under `meshTags` to add custom patterns:

```json
{
  "meshTags": {
    "LENS_GLASS": ["lens", "camera_lens", "my_custom_lens_name"],
    ...
  }
}
```

## Presets

Each preset in `src/presets/presets.json` contains:

```json
{
  "id": "front",
  "name": "Front",
  "description": "Straight-on hero",
  "camera": {
    "position": [0, 0, 2.8],
    "target": [0, 0, 0],
    "fov": 35
  },
  "render": {
    "exposure": 1.0,
    "envIntensity": 1.0
  },
  "lighting": {
    "keyLight": { "position": [2, 3, 2], "intensity": 1.2, "color": "#ffffff" },
    "fillLight": { "position": [-2, 1, 2], "intensity": 0.4, "color": "#e8f0ff" },
    "rimLight": { "position": [0, 2, -2], "intensity": 0.6, "color": "#ffffff" }
  },
  "reflectionOverrides": {
    "lensEnvIntensity": 1.2,
    "screenEnvIntensity": 0.8
  }
}
```

## Architecture

```
src/
├── main.js              # Entry point, orchestrates all systems
├── style.css            # Apple-aesthetic UI styles
├── scene/
│   ├── SceneManager.js  # Three.js renderer, camera, tone mapping
│   ├── DeviceLoader.js  # GLB loading + mesh tagging system
│   ├── ReflectionProbes.js  # Per-material envMap overrides
│   ├── ScreenMapper.js  # User image → screen with masking shader
│   ├── LightingSystem.js # Key/fill/rim lights, per-preset profiles
│   ├── CameraRig.js     # Preset-driven camera with smooth transitions
│   └── ShadowCatcher.js # Contact shadow + cyc backdrop
├── ui/
│   └── UIController.js  # Minimal UI bindings
├── export/
│   └── ImageExporter.js # PNG/JPG export at 1x/2x/3x
└── presets/
    └── presets.json     # 5 curated camera + lighting presets
```

## Technical Notes

- **Three.js r182+** with WebGL2 baseline
- **ACES tone mapping** for filmic look
- **PMREM** for HDR environment maps (procedurally generated)
- **sRGB color management** for correct output
- **PCF soft shadows** for contact shadow
- **Custom screen shader** handles rounded corners + Dynamic Island cutout

## Export Tips

- Ensure image is loaded before export
- 2x is good for retina displays
- 3x for print or high-res marketing assets
- PNG preserves quality, JPG for smaller files

## Roadmap (Out of Scope for v1)

- ~~Video/animation~~ (still images only)
- ~~Multiple devices~~
- ~~Custom lighting controls~~
- ~~Material editor~~
- HDR environment uploads (stub: "Environments - Coming Soon")
