import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:subregion', (req, res, next) => {
  const results = countryService.getBySubregion(req.params.subregion);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
