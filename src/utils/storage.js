import { supabase, BUCKET } from './supabase';

/** Downscale big photos in the browser so uploads are fast and pages load quickly. */
export async function resizeImage(file, maxDim = 1800, quality = 0.86) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
  return blob && (scale < 1 || blob.size < file.size) ? blob : file;
}

export function extFor(fileOrBlob) {
  const t = fileOrBlob.type || '';
  if (t === 'image/jpeg') return 'jpg';
  if (t === 'video/quicktime') return 'mov';
  const sub = t.split('/')[1];
  return (sub || 'bin').replace(/[^a-z0-9]/gi, '').toLowerCase();
}

export async function uploadFile(path, file) {
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '31536000',
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export function pathFromUrl(url) {
  const marker = `/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  return i < 0 ? null : decodeURIComponent(url.slice(i + marker.length).split('?')[0]);
}

export async function removeByUrls(urls) {
  const paths = urls.filter(Boolean).map(pathFromUrl).filter(Boolean);
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
}

/** Run fn over items with limited concurrency, preserving order. */
export async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}
