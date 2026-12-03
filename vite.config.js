import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = path.resolve(ROOT_DIR, 'images');
const MODELS_DIR = path.resolve(ROOT_DIR, 'models');

function serveLocalAssetsPlugin() {
  const mountDir = (server, routePrefix, dirPath, defaultMime) => {
    server.middlewares.use(routePrefix, (req, res, next) => {
      const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
      const safeName = path.basename(cleanUrl);
      const filePath = path.join(dirPath, safeName);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        return next();
      }
      const ext = path.extname(safeName).toLowerCase();
      const mime =
        ext === '.png'
          ? 'image/png'
          : ext === '.webp'
            ? 'image/webp'
            : ext === '.glb'
              ? 'model/gltf-binary'
              : ext === '.gltf'
                ? 'model/gltf+json'
                : defaultMime;
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      fs.createReadStream(filePath).pipe(res);
    });
  };

  const copyDir = (srcDir, destDir) => {
    if (!fs.existsSync(srcDir)) return;
    fs.mkdirSync(destDir, { recursive: true });
    for (const file of fs.readdirSync(srcDir)) {
      const src = path.join(srcDir, file);
      if (fs.statSync(src).isFile()) {
        fs.copyFileSync(src, path.join(destDir, file));
      }
    }
  };

  return {
    name: 'serve-local-assets',
    configureServer(server) {
      mountDir(server, '/images', IMAGES_DIR, 'image/jpeg');
      mountDir(server, '/models', MODELS_DIR, 'application/octet-stream');
    },
    writeBundle(options) {
      const outDir = options.dir || path.resolve(ROOT_DIR, 'dist');
      copyDir(IMAGES_DIR, path.join(outDir, 'images'));
      copyDir(MODELS_DIR, path.join(outDir, 'models'));
    },
  };
}

export default defineConfig({
  plugins: [serveLocalAssetsPlugin()],
  build: {
    target: 'esnext',
  },
});
