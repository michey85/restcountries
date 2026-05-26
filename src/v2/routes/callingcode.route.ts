import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:callingcode', (req, res, next) => {
  const results = countryService.getByCallingCode(req.params.callingcode);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
