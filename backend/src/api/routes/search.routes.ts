import { Router } from 'express';
import { searchController } from '../controllers/search.controller';
import { validate, searchQuerySchema } from '../../middleware/validation.middleware';

const router = Router();

router.post('/', validate(searchQuerySchema), searchController.search.bind(searchController));

export default router;
