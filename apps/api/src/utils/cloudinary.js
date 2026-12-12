import crypto from 'node:crypto';
import { env } from '../config/env.js';

export function isCloudinaryConfigured() {
  return Boolean(env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret);
}

function signParams(params, apiSecret) {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${toSign}${apiSecret}`).digest('hex');
}

export async function uploadToCloudinary(buffer, { mimeType, folder = 'general', originalName = 'file' } = {}) {
  const timestamp = Math.floor(Date.now() / 1000);
  const cloudFolder = `cambodia-school-cms/${String(folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const signature = signParams({ folder: cloudFolder, timestamp }, env.cloudinaryApiSecret);

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType || 'application/octet-stream' }), originalName);
  form.append('api_key', env.cloudinaryApiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', cloudFolder);
  form.append('signature', signature);

  const resourceEndpoint = mimeType === 'application/pdf' ? 'raw' : 'auto';
  const res = await fetch(`https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/${resourceEndpoint}/upload`, {
    method: 'POST',
    body: form,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) {
    const err = new Error(data?.error?.message || `Cloudinary upload failed (${res.status})`);
    err.statusCode = res.status >= 400 && res.status < 500 ? 400 : 502;
    throw err;
  }

  return {
    url: data.secure_url,
    publicId: data.public_id || '',
    resourceType: data.resource_type || 'image',
  };
}

export async function deleteFromCloudinary(publicId, resourceType = 'image') {
  if (!publicId || !isCloudinaryConfigured()) return;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signParams({ public_id: publicId, timestamp }, env.cloudinaryApiSecret);

  const body = new URLSearchParams({
    public_id: publicId,
    api_key: env.cloudinaryApiKey,
    timestamp: String(timestamp),
    signature,
  });

  await fetch(`https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/${resourceType || 'image'}/destroy`, {
    method: 'POST',
    body,
  }).catch(() => {});
}
