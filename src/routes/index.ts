import { Router } from 'express';
import allRouter from './all.route';
import nameRouter from './name.route';
import alphaRouter from './alpha.route';
import currencyRouter from './currency.route';
import demonymRouter from './demonym.route';
import langRouter from './lang.route';
import capitalRouter from './capital.route';
import regionRouter from './region.route';
import subregionRouter from './subregion.route';
import translationRouter from './translation.route';
import independentRouter from './independent.route';

const router = Router();

router.use('/all', allRouter);
router.use('/name', nameRouter);
router.use('/alpha', alphaRouter);
router.use('/currency', currencyRouter);
router.use('/demonym', demonymRouter);
router.use('/lang', langRouter);
router.use('/capital', capitalRouter);
router.use('/region', regionRouter);
router.use('/subregion', subregionRouter);
router.use('/translation', translationRouter);
router.use('/independent', independentRouter);

export default router;
