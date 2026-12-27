import { Router } from 'express';
import { listGames, getGame } from '../controllers/readGames.js';
import { createGame, replaceGame, deleteGame } from '../controllers/writeGames.js';
import { validateId, validateGame } from '../middleware/validateGame.js';

const router = Router();

router.get('/', listGames);
router.get('/:id', validateId, getGame);
router.post('/', validateGame, createGame);
router.put('/:id', validateId, validateGame, replaceGame);
router.delete('/:id', validateId, deleteGame);

export default router;
