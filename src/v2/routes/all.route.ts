import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/', (_req, res) => {
  res.json(countryService.getAll());
});

export default router;
