// @howincodes/expo-dynamic-app-icon writes the pink Android icon only as an adaptive icon (mipmap-anydpi-v26).
// minSdk is 24, so Android 7 devices need an ordinary bitmap of the same name: without one the launcher can't draw
// the icon there, and the release lint check rejects a resource with no default. This adds those bitmaps.
// It must stay listed after "@howincodes/expo-dynamic-app-icon" in app.json.
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');
const { generateImageAsync } = require('@expo/image-utils');

const SIZES = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };

module.exports = function withPinkIconFallback(config, { name = 'pink', image = './assets/images/icon-pink.png' } = {}) {
  return withDangerousMod(config, [
    'android',
    async cfg => {
      const res = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
      for (const [density, size] of Object.entries(SIZES)) {
        const { source } = await generateImageAsync(
          { projectRoot: cfg.modRequest.projectRoot, cacheType: `pink-icon-fallback-${size}` },
          { src: image, width: size, height: size, resizeMode: 'cover', borderRadius: Math.round(size * 0.2) },
        );
        const dir = path.join(res, `mipmap-${density}`);
        await fs.promises.mkdir(dir, { recursive: true });
        await fs.promises.writeFile(path.join(dir, `ic_launcher_adaptive_${name}.png`), source);
      }
      return cfg;
    },
  ]);
};
