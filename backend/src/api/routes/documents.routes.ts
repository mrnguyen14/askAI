import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { documentsController } from '../controllers/documents.controller';
import { validate, documentIdSchema } from '../../middleware/validation.middleware';
import { appConfig } from '../../config/app.config';

const router = Router();

const storage = multer.diskStorage({
  destination: appConfig.upload.uploadDir,
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: appConfig.upload.maxFileSize,
  },
});

router.post('/upload', upload.single('file'), documentsController.uploadDocument.bind(documentsController));

router.get('/', documentsController.getDocuments.bind(documentsController));

router.get('/:id', validate(documentIdSchema, 'params'), documentsController.getDocument.bind(documentsController));

router.get('/:id/notes', validate(documentIdSchema, 'params'), documentsController.getDocumentNotes.bind(documentsController));

router.delete('/:id', validate(documentIdSchema, 'params'), documentsController.deleteDocument.bind(documentsController));

export default router;
