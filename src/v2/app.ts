import express from 'express';
import { fieldFilter } from '../middleware/fieldFilter';
import { notFound, errorHandler } from '../middleware/errorHandler';
import routes from './routes/index';

const app = express();

app.use(express.json());
app.use(fieldFilter);
app.use('/v2', routes);
app.use(notFound);
app.use(errorHandler);

export default app;
