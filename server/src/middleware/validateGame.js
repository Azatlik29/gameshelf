export function validateId(req, res, next) {
  const id = Number(req.params.id);
  if (!/^\d+$/.test(req.params.id) || !Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ message: 'ID игры должен быть целым положительным числом.' });
  }
  req.gameId = id;
  next();
}

function validText(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
}

export function validateGame(req, res, next) {
  const { title, genre, platform, year, rating } = req.body ?? {};
  if (!validText(title, 80)) {
    return res.status(400).json({ message: 'Введите название игры от 1 до 80 символов.' });
  }
  if (!validText(genre, 40)) {
    return res.status(400).json({ message: 'Укажите жанр от 1 до 40 символов.' });
  }
  if (!validText(platform, 40)) {
    return res.status(400).json({ message: 'Укажите платформу от 1 до 40 символов.' });
  }
  if (!Number.isInteger(year) || year < 1950 || year > 2100) {
    return res.status(400).json({ message: 'Год должен быть целым числом от 1950 до 2100.' });
  }
  if (!Number.isFinite(rating) || rating < 0 || rating > 10) {
    return res.status(400).json({ message: 'Рейтинг должен быть числом от 0 до 10.' });
  }
  // Only these five fields can be changed by a client.
  req.gameData = { title: title.trim(), genre: genre.trim(), platform: platform.trim(), year, rating };
  next();
}
