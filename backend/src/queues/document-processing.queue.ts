import Queue from 'bull';
import { redisConfig } from '../config/database.config';
import { appConfig } from '../config/app.config';
import { documentProcessorService } from '../services/document-processor.service';
import logger from '../utils/logger';

export interface DocumentProcessingJob {
  documentId: string;
}

export const documentQueue = new Queue<DocumentProcessingJob>('document-processing', {
  redis: {
    host: redisConfig.host,
    port: redisConfig.port,
    password: redisConfig.password,
  },
});

documentQueue.process(appConfig.processing.maxConcurrentJobs, async (job) => {
  const { documentId } = job.data;

  logger.info('Processing document from queue', { documentId, jobId: job.id });

  try {
    await documentProcessorService.processDocument(documentId);

    logger.info('Document processing completed', { documentId, jobId: job.id });

    return { success: true, documentId };
  } catch (error) {
    logger.error('Document processing failed in queue', { documentId, jobId: job.id, error });
    throw error;
  }
});

documentQueue.on('completed', (job, result) => {
  logger.info('Job completed', { jobId: job.id, result });
});

documentQueue.on('failed', (job, error) => {
  logger.error('Job failed', { jobId: job?.id, error });
});

documentQueue.on('error', (error) => {
  logger.error('Queue error', { error });
});

export async function addDocumentToQueue(documentId: string): Promise<void> {
  await documentQueue.add(
    { documentId },
    {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    }
  );

  logger.info('Document added to processing queue', { documentId });
}
