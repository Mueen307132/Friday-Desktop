import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { app } from 'electron';

const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'gif'] as const;
const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

function getProductImagesDir(): string {
  const assetsDir = app.isPackaged
    ? path.join(process.resourcesPath, 'assets')
    : path.join(__dirname.split('src')[0].replace(/[\\\/]+$/, ''), 'assets');
  return path.join(assetsDir, 'productImages');
}

function buildRemoteUrl(imgURL: string): string {
  if (!imgURL) return '';
  const base = 'https://assets.preprod.fridaypos.com/api/app/asset/get';
  try {
    const obj = JSON.parse(imgURL);
    const fileName = obj.original || '';
    if (!fileName) return '';
    const tenantName = fileName.split('-')[0] || '';
    return `${base}?FileName=${encodeURIComponent(fileName)}&TenantName=${encodeURIComponent(tenantName)}`;
  } catch {
    return '';
  }
}

function findProductImageFile(
  dir: string,
  productId: number,
): { filePath: string; mime: string } | null {
  for (const ext of IMAGE_EXTS) {
    const filePath = path.join(dir, `${productId}.${ext}`);
    if (fs.existsSync(filePath)) return { filePath, mime: MIME[ext] };
  }
  return null;
}

function downloadImage(url: string, dir: string, productId: number): Promise<void> {
  return new Promise((resolve) => {
    const protocol = url.startsWith('https') ? https : http;
    protocol
      .get(url, (response) => {
        if (response.statusCode !== 200) {
          response.resume();
          resolve();
          return;
        }
        const ct = (response.headers['content-type'] || 'image/jpeg').toLowerCase();
        const ext = ct.includes('png')
          ? 'png'
          : ct.includes('webp')
          ? 'webp'
          : ct.includes('gif')
          ? 'gif'
          : 'jpg';
        const filePath = path.join(dir, `${productId}.${ext}`);
        const file = fs.createWriteStream(filePath);
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
        file.on('error', () => resolve());
      })
      .on('error', () => resolve());
  });
}

export async function downloadProductImages(
  products: Array<{ id: number; imageUrl?: string; imgURL?: string }>,
): Promise<void> {
  const dir = getProductImagesDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  for (const product of products) {
    const rawUrl = product.imageUrl || product.imgURL || '';
    if (!rawUrl) continue;
    const remoteUrl = buildRemoteUrl(rawUrl);
    if (!remoteUrl) continue;
    await downloadImage(remoteUrl, dir, product.id);
  }
}

export function getProductImageLocalUrls(
  productIds: number[],
): Record<number, string> {
  const dir = getProductImagesDir();
  const result: Record<number, string> = {};
  if (!fs.existsSync(dir)) return result;

  for (const id of productIds) {
    const found = findProductImageFile(dir, id);
    if (!found) continue;
    // file:// URL for Electron renderer
    const normalized = found.filePath.replace(/\\/g, '/');
    result[id] = `file:///${normalized.replace(/^\/+/, '')}`;
  }
  return result;
}
