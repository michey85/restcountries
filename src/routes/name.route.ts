import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:name', (req, res, next) => {
  const fullText = req.query.fullText === 'true';
  const results = countryService.getByName(req.params.name, fullText);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
