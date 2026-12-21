import express from 'express';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import mongoose from 'mongoose';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { swaggerSpec } from './config/swagger.js';
import { apiLimiter } from './middlewares/rateLimit.js';
import { uploadRoot } from './middlewares/upload.js';
import { StoredFile } from './models/index.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';
import v1Routes from './routes/v1/index.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(compression());
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((s) => s.trim().replace(/\/+$/, '')),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: false, limit: '2mb' }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.use('/api', apiLimiter);
  app.use(
    '/uploads',
    express.static(uploadRoot, {
      maxAge: '7d',
      etag: true,
      dotfiles: 'ignore',
      setHeaders: (res, filePath) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        const ext = path.extname(filePath).toLowerCase();
        if (ext === '.pdf') {
          res.setHeader('Content-Disposition', 'inline');
        }
      },
    })
  );
  app.get('/uploads/:filename', async (req, res, next) => {
    try {
      const file = await StoredFile.findOne({ filename: req.params.filename }).lean();
      if (!file || !file.data) return next();

      const buf = Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data.buffer || file.data);
      const total = buf.length;

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
      if (path.extname(file.filename).toLowerCase() === '.pdf') {
        res.removeHeader('X-Frame-Options');
        res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors *");
        const disposition = req.query.download === '1' ? 'attachment' : 'inline';
        const safeName = path.basename(String(file.filename || 'file.pdf')).replace(/["\r\n]/g, '_');
        res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
      }

      const range = req.headers.range;
      if (range) {
        const match = range.match(/bytes=(\d*)-(\d*)/);
        if (match) {
          const start = match[1] ? parseInt(match[1], 10) : 0;
          const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
          if (start >= total || start > end) {
            return res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
          }
          const chunk = buf.subarray(start, end + 1);
          res.status(206);
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
          res.setHeader('Content-Length', chunk.length);
          return res.send(chunk);
        }
      }

      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Length', total);
      return res.send(buf);
    } catch (err) {
      return next(err);
    }
  });
  // Root health probe alias for cloud platforms (mirrors /api/v1/health)
  app.get('/health', (_req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    return res.status(dbConnected ? 200 : 503).json({
      success: dbConnected,
      dbConnected,
      message: dbConnected ? 'API healthy' : 'Database disconnected',
      timestamp: new Date().toISOString(),
    });
  });

  if (env.nodeEnv !== 'production' || process.env.ENABLE_SWAGGER === 'true') {
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
    app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));
  }

  app.use('/api/v1', v1Routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
