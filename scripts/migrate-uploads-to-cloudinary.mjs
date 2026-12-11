import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../apps/api/src/config/env.js';
import { connectDB } from '../apps/api/src/config/db.js';
import { isCloudinaryConfigured, uploadToCloudinary } from '../apps/api/src/utils/cloudinary.js';
import { WebsiteMedia } from '../apps/api/src/models/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../apps/api/uploads');

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogg': 'video/ogg',
};

function replaceUploadUrls(value, urlMap) {
  if (typeof value === 'string') {
    let next = value;
    for (const [filename, cloudUrl] of urlMap.entries()) {
      const localPath = `/uploads/${filename}`;
      if (next.includes(localPath)) {
        next = next.replaceAll(`http://localhost:5000${localPath}`, cloudUrl);
        next = next.replaceAll(`http://127.0.0.1:5000${localPath}`, cloudUrl);
        next = next.replaceAll(localPath, cloudUrl);
      }
    }
    return { changed: next !== value, value: next };
  }
  if (Array.isArray(value)) {
    let changed = false;
    const arr = value.map((item) => {
      const res = replaceUploadUrls(item, urlMap);
      if (res.changed) changed = true;
      return res.value;
    });
    return { changed, value: arr };
  }
  if (value && typeof value === 'object' && !(value instanceof Date) && value.constructor?.name !== 'ObjectId' && !Buffer.isBuffer(value)) {
    let changed = false;
    const obj = {};
    for (const [k, v] of Object.entries(value)) {
      const res = replaceUploadUrls(v, urlMap);
      if (res.changed) changed = true;
      obj[k] = res.value;
    }
    return { changed, value: obj };
  }
  return { changed: false, value };
}

async function run() {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary credentials are not configured in apps/api/.env');
  }

  const conn = await connectDB(env.mongodbUri);
  console.log('Connected to MongoDB');

  const files = fs.existsSync(uploadsDir) ? fs.readdirSync(uploadsDir) : [];
  console.log(`Found ${files.length} local files in ${uploadsDir}`);

  const urlMap = new Map();
  let uploadedCount = 0;

  for (const filename of files) {
    const filePath = path.join(uploadsDir, filename);
    if (!fs.statSync(filePath).isFile()) continue;

    const existingMedia = await WebsiteMedia.findOne({ filename }).lean();
    if (existingMedia && /^https:\/\/res\.cloudinary\.com\//.test(existingMedia.url || '')) {
      urlMap.set(filename, existingMedia.url);
      continue;
    }

    const ext = path.extname(filename).toLowerCase();
    const mimeType = existingMedia?.mimeType || MIME_BY_EXT[ext] || 'application/octet-stream';
    const folder = existingMedia?.folder || 'general';
    const buffer = fs.readFileSync(filePath);

    try {
      const uploaded = await uploadToCloudinary(buffer, {
        mimeType,
        folder,
        originalName: existingMedia?.originalName || filename,
      });
      urlMap.set(filename, uploaded.url);
      uploadedCount += 1;

      if (existingMedia) {
        await WebsiteMedia.updateOne(
          { _id: existingMedia._id },
          {
            $set: {
              url: uploaded.url,
              cloudinaryPublicId: uploaded.publicId,
              resourceType: uploaded.resourceType,
            },
          }
        );
      }
      console.log(`[${uploadedCount}] Uploaded ${filename} -> ${uploaded.url}`);
    } catch (err) {
      console.error(`Failed uploading ${filename}:`, err.message);
    }
  }

  console.log(`Uploaded ${uploadedCount} files. Updating references across MongoDB collections...`);

  const collections = await conn.db.listCollections().toArray();
  let updatedDocs = 0;

  for (const colInfo of collections) {
    if (colInfo.name === 'storedfiles') continue;
    const col = conn.db.collection(colInfo.name);
    const docs = await col.find({}).toArray();
    for (const doc of docs) {
      const { _id, ...rest } = doc;
      const res = replaceUploadUrls(rest, urlMap);
      if (res.changed) {
        await col.replaceOne({ _id }, { _id, ...res.value });
        updatedDocs += 1;
        console.log(`Updated ${colInfo.name} doc ${_id}`);
      }
    }
  }

  console.log(`Migration complete! Uploaded: ${uploadedCount}, Updated DB documents: ${updatedDocs}`);
  await conn.close();
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
