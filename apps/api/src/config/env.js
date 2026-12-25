import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEV_DEFAULTS = new Set([
  'dev-school-cms-jwt-secret-key-2026',
  'dev-school-cms-refresh-secret-key-2026',
  'school-cms-revalidate-secret',
]);

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cambodia_school_cms',
  jwtSecret: process.env.JWT_SECRET || 'dev-school-cms-jwt-secret-key-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30m',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-school-cms-refresh-secret-key-2026',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30m',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB || 10),
  nextRevalidateUrl: process.env.NEXT_REVALIDATE_URL || 'http://localhost:3000/api/revalidate',
  revalidateSecret: process.env.REVALIDATE_SECRET || 'school-cms-revalidate-secret',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: Number(process.env.SMTP_PORT || 465),
  smtpSecure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : Number(process.env.SMTP_PORT || 465) === 465,
  smtpUser: process.env.SMTP_USER || 'bizconnectcambodia@gmail.com',
  smtpPass: process.env.SMTP_PASS || 'ompp smjl jcsw ajrg',
  mailFrom: process.env.MAIL_FROM || 'bizconnectcambodia@gmail.com',
  resendApiKey: process.env.RESEND_API_KEY || '',
};

if (env.nodeEnv === 'production') {
  const missingOrWeak = [
    ['JWT_SECRET', env.jwtSecret],
    ['JWT_REFRESH_SECRET', env.jwtRefreshSecret],
    ['REVALIDATE_SECRET', env.revalidateSecret],
  ].filter(([, val]) => !val || DEV_DEFAULTS.has(val) || val.length < 16);

  if (missingOrWeak.length > 0) {
    throw new Error(
      `Security error: Production requires strong non-default secrets for: ${missingOrWeak.map(([k]) => k).join(', ')}`
    );
  }
}
