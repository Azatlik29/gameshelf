export function notFound(req, res) {
  return res.status(404).json({ message: 'Маршрут не найден.' });
}

export function handleError(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.status === 400) {
    const message = err.type === 'entity.parse.failed' ? 'Некорректный JSON.' : 'Некорректный запрос.';
    return res.status(400).json({ message });
  }
  if (err.status === 413) return res.status(413).json({ message: 'Слишком большой запрос.' });
  if (err.status === 415) return res.status(415).json({ message: 'Неподдерживаемая кодировка.' });
  console.error(err);
  return res.status(500).json({ message: 'Внутренняя ошибка сервера.' });
}
