import games from '../models/games.js';

export function createGame(req, res) {
  const game = games.create(req.gameData);
  return res.status(201).location('/api/games/' + game.id).json(game);
}

export function replaceGame(req, res) {
  const game = games.replace(req.gameId, req.gameData);
  if (!game) return res.status(404).json({ message: 'Игра не найдена.' });
  return res.json(game);
}

export function deleteGame(req, res) {
  if (!games.remove(req.gameId)) {
    return res.status(404).json({ message: 'Игра не найдена.' });
  }
  return res.status(204).end();
}
