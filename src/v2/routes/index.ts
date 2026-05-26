import { Router } from 'express';
import allRouter from './all.route';
import nameRouter from './name.route';
import alphaRouter from './alpha.route';

const router = Router();

router.use('/all', allRouter);
router.use('/name', nameRouter);
router.use('/alpha', alphaRouter);

export default router;
