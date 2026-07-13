import { mkdir, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const filesToCopy = [
  'index.html',
  'TheaterManager.html',
  'styles.css',
  'app.js',
  'manifest.json',
  'service-worker.js',
  'Logo.png'
];

async function buildWeb() {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });

  for (const fileName of filesToCopy) {
    const source = path.join(rootDir, fileName);
    const target = path.join(distDir, fileName);
    await copyFile(source, target);
  }

  // Keep compatibility with both logo filename variants used in the app.
  await copyFile(path.join(rootDir, 'Logo.png'), path.join(distDir, 'logo.png'));

  console.log('Web build completed in dist/.');
}

buildWeb().catch((error) => {
  console.error(error);
  process.exit(1);
});
