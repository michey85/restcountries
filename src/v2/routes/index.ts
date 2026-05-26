import { Router } from 'express';
import allRouter from './all.route';
import nameRouter from './name.route';
import alphaRouter from './alpha.route';
import currencyRouter from './currency.route';
import langRouter from './lang.route';
import capitalRouter from './capital.route';

const router = Router();

router.use('/all', allRouter);
router.use('/name', nameRouter);
router.use('/alpha', alphaRouter);
router.use('/currency', currencyRouter);
router.use('/lang', langRouter);
router.use('/capital', capitalRouter);

export default router;
