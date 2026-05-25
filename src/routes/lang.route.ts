import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:lang', (req, res, next) => {
  const results = countryService.getByLanguage(req.params.lang);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
