const games = [
  { id: 1, title: 'Firewatch', genre: 'Приключения', platform: 'PC', year: 2016, rating: 9.4 },
  { id: 2, title: 'Elden Ring', genre: 'RPG', platform: 'PlayStation', year: 2022, rating: 9.6 },
  { id: 3, title: 'DOOM Eternal', genre: 'Шутер', platform: 'Xbox', year: 2020, rating: 8.7 },
  { id: 4, title: 'Civilization VI', genre: 'Стратегия', platform: 'PC', year: 2016, rating: 8.9 },
  { id: 5, title: 'Forza Horizon 5', genre: 'Гонки', platform: 'PC', year: 2021, rating: 9.8 },
  { id: 6, title: 'Stardew Valley', genre: 'Симулятор', platform: 'PC', year: 2016, rating: 8.6 },
  { id: 7, title: 'Hades', genre: 'Экшен', platform: 'Switch', year: 2020, rating: 9.1 },
  { id: 8, title: 'Celeste', genre: 'Платформер', platform: 'Xbox', year: 2018, rating: 8.5 }
];

let nextId = Math.max(0, ...games.map(game => game.id)) + 1;

function list(search) {
  const term = search.trim().toLowerCase();
  return games.filter(game => game.title.toLowerCase().includes(term));
}

function find(id) {
  return games.find(game => game.id === id);
}

function create(data) {
  const game = { ...data, id: nextId++ };
  games.push(game);
  return game;
}

function replace(id, data) {
  const index = games.findIndex(game => game.id === id);
  if (index < 0) return null;
  games[index] = { ...data, id };
  return games[index];
}

function remove(id) {
  const index = games.findIndex(game => game.id === id);
  if (index < 0) return false;
  games.splice(index, 1);
  return true;
}

export default { list, find, create, replace, remove };
