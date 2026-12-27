const $ = selector => document.querySelector(selector);
const api = '/api/games';
const art = new Map([
  ['Приключения', 'pine'], ['RPG', 'moon'], ['Шутер', 'dust'], ['Стратегия', 'tides'],
  ['Гонки', 'rush'], ['Симулятор', 'sky'], ['Экшен', 'ember'], ['Платформер', 'polar']
]);
const releases = new Map([
  ['firewatch', { art: 'pine', steam: 383870 }],
  ['elden ring', { art: 'moon', steam: 1245620 }],
  ['doom eternal', { art: 'dust', steam: 782330 }],
  ['civilization vi', { art: 'tides', steam: 289070 }],
  ['forza horizon 5', { art: 'rush', steam: 1551360 }],
  ['stardew valley', { art: 'sky', steam: 413150 }],
  ['hades', { art: 'ember', steam: 1145360 }],
  ['celeste', { art: 'polar', steam: 504230 }]
]);
const platforms = ['PC', 'PlayStation', 'Xbox', 'Switch', 'Mobile'];
const form = $('#form');
const fields = form.elements;
const search = $('#search');
let catalog = [];
let results = [];
let featured = [];
let slide = 0;
let favoritesOnly = false;
let currentId = null;
let sequence = 0;
let searchTimer, toastTimer;

const favorites = new Set();
try {
  for (const id of JSON.parse(localStorage.getItem('gameshelf:likes') || '[]')) favorites.add(id);
} catch {
  // Favorites still work in memory when storage is unavailable.
}

function release(game) {
  return releases.get(game.title.trim().toLowerCase());
}

function cover(game) {
  return 'art/' + (release(game)?.art || art.get(game.genre) || 'moon') + '.png';
}

function score(game) {
  return Number(game.rating).toFixed(1);
}

function metadata(game) {
  return [game.genre, game.platform, game.year].join('  ·  ');
}

async function request(path = '', method = 'GET', body) {
  const options = { method };
  if (body) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(api + path, options);
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Ошибка HTTP ' + response.status);
  return data;
}

function showError(element, error) {
  element.hidden = !error;
  element.textContent = !error ? '' : error instanceof TypeError
    ? 'Нет связи с сервером. Проверьте подключение и обновите страницу.'
    : error.message;
}

function notify(message) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 2600);
}

function addOptions(select, values) {
  const existing = new Set(Array.from(select.options, option => option.value));
  for (const value of new Set(values)) {
    if (!existing.has(value)) select.add(new Option(value, value));
  }
}

function displayHero() {
  $('#hero').hidden = favoritesOnly || !featured.length;
  if (!featured.length) return;
  const game = featured[slide];
  $('#hero-title').textContent = game.title;
  $('#banner').src = cover(game);
  $('#score').textContent = score(game);
  $('#hero-meta').textContent = metadata(game);
  $('.slides').hidden = featured.length < 2;
  $('#dots').replaceChildren(...featured.map((item, index) => {
    const dot = document.createElement('span');
    if (index === slide) dot.className = 'active';
    return dot;
  }));
}

function saveFavorites() {
  try {
    localStorage.setItem('gameshelf:likes', JSON.stringify([...favorites]));
  } catch {
    notify('Избранное доступно до закрытия страницы');
  }
}

function makeCard(game) {
  const card = $('#card').content.firstElementChild.cloneNode(true);
  const open = card.querySelector('.open');
  const like = card.querySelector('.like');
  open.title = game.title;
  card.querySelector('img').src = cover(game);
  card.querySelector('.game-name').textContent = game.title;
  const year = document.createElement('span');
  year.textContent = ' · ' + game.year;
  card.querySelector('.meta').append(game.genre + ' · ' + game.platform, year);
  card.querySelector('.value').textContent = score(game);
  open.onclick = () => showGame(game.id);

  function syncLike() {
    const liked = favorites.has(game.id);
    like.setAttribute('aria-pressed', liked);
    like.setAttribute('aria-label', (liked ? 'Убрать из избранного ' : 'В избранное ') + game.title);
  }
  syncLike();
  like.onclick = () => {
    if (favorites.has(game.id)) favorites.delete(game.id);
    else favorites.add(game.id);
    saveFavorites();
    syncLike();
    if (favoritesOnly) render();
  };
  return card;
}

function render() {
  const genre = $('#genre').value;
  const platform = $('#platform').value;
  const sort = $('#sortBy').value;
  const games = results.filter(game =>
    (!favoritesOnly || favorites.has(game.id)) &&
    (!genre || game.genre === genre) && (!platform || game.platform === platform)
  );
  if (sort === 'name') games.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  if (sort === 'rating' || sort === 'year') games.sort((a, b) => b[sort] - a[sort]);
  $('.order').classList.toggle('sorted', sort !== 'default');
  $('.order').title = $('#sortBy').selectedOptions[0].textContent;
  $('#catalog').setAttribute('aria-pressed', !favoritesOnly);
  $('#favorites').setAttribute('aria-pressed', favoritesOnly);
  $('#heading').textContent = favoritesOnly ? 'Избранное' : 'Все игры';
  $('#count').textContent = games.length;
  $('#cards').replaceChildren(...games.map(makeCard));
  $('#empty').hidden = games.length > 0;
  const filtered = Boolean(genre || platform || search.value.trim());
  $('#reset').hidden = !filtered;
  $('#status').textContent = filtered ? 'Совпадений нет. Попробуйте другой запрос.'
    : favoritesOnly ? 'Нажмите на сердце на обложке, чтобы добавить игру в избранное.'
    : 'В каталоге пока нет игр. Добавьте первую игру.';
  displayHero();
}

// Ignore late responses if the user has already entered another search.
async function load(refreshAll = false) {
  const token = ++sequence;
  const term = search.value.trim();
  $('#cards').setAttribute('aria-busy', 'true');
  showError($('#error'), null);
  try {
    const all = refreshAll || !term ? await request() : catalog;
    const matches = term ? await request('?search=' + encodeURIComponent(term)) : all;
    if (token !== sequence) return;
    catalog = all;
    results = matches;
    featured = [...all].sort((a, b) => b.rating - a.rating).slice(0, 3);
    if (slide >= featured.length) slide = 0;
    for (const select of [$('#genre'), fields.genre]) addOptions(select, [...art.keys(), ...all.map(g => g.genre)]);
    for (const select of [$('#platform'), fields.platform]) addOptions(select, [...platforms, ...all.map(g => g.platform)]);
    render();
  } catch (error) {
    if (token !== sequence) return;
    $('#empty').hidden = true;
    showError($('#error'), error);
  } finally {
    if (token === sequence) $('#cards').setAttribute('aria-busy', 'false');
  }
}

function resetFilters() {
  clearTimeout(searchTimer);
  search.value = $('#genre').value = $('#platform').value = '';
  $('#sortBy').value = 'default';
}

function switchView(liked) {
  favoritesOnly = liked;
  resetFilters();
  load(true);
}

async function showGame(id) {
  showError($('#error'), null);
  try {
    const game = await request('/' + id);
    $('#name').textContent = game.title;
    const store = $('#store');
    const steamId = release(game)?.steam;
    store.hidden = !steamId;
    if (steamId) store.href = 'https://store.steampowered.com/app/' + steamId + '/';
    else store.removeAttribute('href');
    $('#cover').src = cover(game);
    for (const key of ['genre', 'platform', 'year']) $('#info-' + key).textContent = game[key];
    $('#info-rating').textContent = score(game) + ' / 10';
    $('#edit').onclick = () => {
      $('#detail').close();
      openEditor(game);
    };
    $('#remove').onclick = () => {
      $('#detail').close();
      currentId = game.id;
      $('#warning').textContent = 'Игра «' + game.title + '» исчезнет из каталога. Отменить удаление нельзя.';
      showError($('#confirm .error'), null);
      $('#confirm').showModal();
    };
    $('#detail').showModal();
  } catch (error) {
    showError($('#error'), error);
    $('#error').scrollIntoView({ block: 'center' });
  }
}

function openEditor(game) {
  currentId = game?.id ?? null;
  $('#form-title').textContent = game ? 'Изменить игру' : 'Добавить игру';
  form.reset();
  fields.year.value = new Date().getFullYear();
  if (game) {
    for (const key of ['title', 'genre', 'platform', 'year', 'rating']) fields[key].value = game[key];
  }
  showError($('#editor .error'), null);
  $('#editor').showModal();
}

form.onsubmit = async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.year = fields.year.valueAsNumber;
  data.rating = fields.rating.valueAsNumber;
  const editing = currentId !== null;
  const submit = form.querySelector('[type=submit]');
  submit.disabled = true;
  try {
    await request(editing ? '/' + currentId : '', editing ? 'PUT' : 'POST', data);
    $('#editor').close();
    resetFilters();
    if (!editing) favoritesOnly = false;
    await load(true);
    notify(editing ? 'Изменения сохранены' : 'Игра добавлена');
  } catch (error) {
    showError($('#editor .error'), error);
  } finally {
    submit.disabled = false;
  }
};

$('#delete').onclick = async () => {
  const id = currentId;
  $('#delete').disabled = true;
  try {
    await request('/' + id, 'DELETE');
    favorites.delete(id);
    saveFavorites();
    $('#confirm').close();
    await load(true);
    notify('Игра удалена');
  } catch (error) {
    showError($('#confirm .error'), error);
  } finally {
    $('#delete').disabled = false;
  }
};

$('#catalog').onclick = () => switchView(false);
$('#favorites').onclick = () => switchView(true);
$('#add').onclick = () => openEditor();
addOptions(fields.genre, art.keys());
addOptions(fields.platform, platforms);
$('#reset').onclick = () => switchView(favoritesOnly);
$('#more').onclick = () => showGame(featured[slide].id);
$('#next').onclick = () => { slide = (slide + 1) % featured.length; displayHero(); };
$('#prev').onclick = () => { slide = (slide + featured.length - 1) % featured.length; displayHero(); };
for (const button of document.querySelectorAll('.close, .cancel')) {
  button.onclick = () => button.closest('dialog').close();
}
for (const select of [$('#genre'), $('#platform'), $('#sortBy')]) select.onchange = render;
search.oninput = () => {
  sequence++;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => load(), 180);
};
load(true);
