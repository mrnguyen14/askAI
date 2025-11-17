import { Request, Response, NextFunction } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { DocumentModel } from '../../models/document.model';
import { NoteModel } from '../../models/note.model';
import { addDocumentToQueue } from '../../queues/document-processing.queue';
import { hashFile } from '../../utils/file-hasher';
import { NotFoundError, AppError } from '../../middleware/error.middleware';
import { appConfig } from '../../config/app.config';
import logger from '../../utils/logger';

export class DocumentsController {
  async uploadDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError('No file uploaded', 400, 'MISSING_FILE');
      }

      const file = req.file;
      const fileExtension = path.extname(file.originalname).toLowerCase();

      if (!appConfig.upload.allowedExtensions.includes(fileExtension)) {
        await fs.unlink(file.path);
        throw new AppError(
          `Invalid file type. Allowed: ${appConfig.upload.allowedExtensions.join(', ')}`,
          400,
          'INVALID_FILE_TYPE'
        );
      }

      const fileHash = await hashFile(file.path);

      const existingDoc = await DocumentModel.findByHash(fileHash);
      if (existingDoc) {
        await fs.unlink(file.path);
        res.status(200).json({
          success: true,
          data: {
            documentId: existingDoc.id,
            filename: existingDoc.filename,
            status: existingDoc.status,
            message: 'Document already exists',
          },
        });
        return;
      }

      const document = await DocumentModel.create({
        filename: file.originalname,
        filepath: file.path,
        fileHash,
        metadata: req.body.metadata ? JSON.parse(req.body.metadata) : null,
      });

      await addDocumentToQueue(document.id);

      logger.info('Document uploaded', { documentId: document.id, filename: file.originalname });

      res.status(201).json({
        success: true,
        data: {
          documentId: document.id,
          filename: document.filename,
          status: document.status,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getDocuments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;

      const documents = await DocumentModel.findAll(limit, offset);
      const total = await DocumentModel.count();

      res.json({
        success: true,
        data: {
          documents,
          total,
          limit,
          offset,
        },
        metadata: {
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const document = await DocumentModel.findById(id);

      if (!document) {
        throw new NotFoundError('Document', id);
      }

      res.json({
        success: true,
        data: document,
      });
    } catch (error) {
      next(error);
    }
  }

  async getDocumentNotes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const document = await DocumentModel.findById(id);

      if (!document) {
        throw new NotFoundError('Document', id);
      }

      const notes = await NoteModel.findByDocumentId(id);

      res.json({
        success: true,
        data: {
          document,
          notes,
          total: notes.length,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const document = await DocumentModel.findById(id);

      if (!document) {
        throw new NotFoundError('Document', id);
      }

      try {
        await fs.unlink(document.filepath);
      } catch (error) {
        logger.warn('Failed to delete file', { filepath: document.filepath, error });
      }

      await DocumentModel.delete(id);

      logger.info('Document deleted', { documentId: id });

      res.json({
        success: true,
        data: {
          message: 'Document deleted successfully',
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const documentsController = new DocumentsController();
