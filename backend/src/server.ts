import fs from 'fs';
import { createApp } from './app';
import { appConfig } from './config/app.config';
import { db } from './database/connection';
import logger from './utils/logger';

async function startServer(): Promise<void> {
  try {
    if (!fs.existsSync(appConfig.upload.uploadDir)) {
      fs.mkdirSync(appConfig.upload.uploadDir, { recursive: true });
      logger.info('Created upload directory', { dir: appConfig.upload.uploadDir });
    }

    if (!fs.existsSync('logs')) {
      fs.mkdirSync('logs', { recursive: true });
    }

    const dbHealthy = await db.healthCheck();
    if (!dbHealthy) {
      throw new Error('Database connection failed');
    }
    logger.info('Database connection established');

    const app = createApp();

    const server = app.listen(appConfig.port, () => {
      logger.info(`Server started`, {
        port: appConfig.port,
        env: appConfig.env,
        nodeVersion: process.version,
      });
    });

    const shutdown = async (): Promise<void> => {
      logger.info('Shutting down server...');

      server.close(async () => {
        logger.info('HTTP server closed');

        await db.close();
        logger.info('Database connections closed');

        process.exit(0);
      });

      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Promise Rejection', { reason, promise });
    });

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception', { error });
      shutdown();
    });
  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
}

startServer();
