import { Request, Response, NextFunction } from 'express';
import { searchService } from '../../services/search.service';
import { SearchQuery } from '../../../../shared/types/search.types';
import logger from '../../utils/logger';

export class SearchController {
  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    const startTime = Date.now();

    try {
      const query: SearchQuery = {
        query: req.body.query,
        limit: req.body.limit,
        offset: req.body.offset,
        scoreThreshold: req.body.scoreThreshold,
        documentIds: req.body.documentIds,
      };

      logger.info('Search request received', { query: query.query });

      const results = await searchService.search(query);
      const processingTime = Date.now() - startTime;

      res.json({
        success: true,
        data: {
          results,
          total: results.length,
          query: query.query,
          processingTime,
        },
        metadata: {
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const searchController = new SearchController();
