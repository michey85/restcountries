import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/', (req, res, next) => {
  const raw = req.query.status as string | undefined;
  if (raw === undefined) return next({ status: 400, message: 'Bad Request' });
  const status = raw === 'true';
  const results = countryService.getByIndependent(status);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
