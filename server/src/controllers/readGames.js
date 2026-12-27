import games from '../models/games.js';

export function listGames(req, res) {
  const { search = '' } = req.query;
  if (typeof search !== 'string') {
    return res.status(400).json({ message: 'Укажите одну строку поиска.' });
  }
  return res.json(games.list(search));
}

export function getGame(req, res) {
  const game = games.find(req.gameId);
  if (!game) return res.status(404).json({ message: 'Игра не найдена.' });
  return res.json(game);
}
