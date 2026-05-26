import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

// GET /alpha?codes=US;CA;DE  (v2 uses semicolons)
router.get('/', (req, res, next) => {
  const raw = req.query.codes;
  if (!raw || typeof raw !== 'string') return next({ status: 400, message: 'Bad Request' });
  const codes = raw.split(';').map(c => c.trim()).filter(Boolean);
  const results = countryService.getByCodes(codes);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

// GET /alpha/:code — v2 returns a single object (not an array)
router.get('/:code', (req, res, next) => {
  const results = countryService.getByCode(req.params.code);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results[0]);
});

export default router;
