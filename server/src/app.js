import express from 'express';
import { fileURLToPath } from 'node:url';
import gamesRouter from './routes/games.js';
import { logger } from './middleware/logger.js';
import { notFound, handleError } from './middleware/errors.js';

const app = express();
const clientPath = fileURLToPath(new URL('../../client/', import.meta.url));

app.use(logger);
app.use(express.json());
app.use('/api/games', gamesRouter);
app.use(express.static(clientPath));
app.use(notFound);
app.use(handleError);

export default app;
