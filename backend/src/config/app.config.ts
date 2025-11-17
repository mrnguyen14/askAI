import dotenv from 'dotenv';

dotenv.config();

export const appConfig = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB
    uploadDir: process.env.UPLOAD_DIR || './uploads',
    allowedExtensions: (process.env.ALLOWED_EXTENSIONS || '.md').split(','),
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },

  processing: {
    batchSize: parseInt(process.env.BATCH_SIZE || '20', 10),
    maxConcurrentJobs: parseInt(process.env.MAX_CONCURRENT_JOBS || '10', 10),
    maxNoteLength: parseInt(process.env.MAX_NOTE_LENGTH || '500', 10),
    minNoteLength: parseInt(process.env.MIN_NOTE_LENGTH || '50', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
} as const;
