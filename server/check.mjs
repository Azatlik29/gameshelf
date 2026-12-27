// Run against a local, running catalog. Only the temporary game is removed.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

export async function check(port = 3000) {
  const base = 'http://127.0.0.1:' + port;
  let passed = 0;
  async function request(expected, method, path, body) {
    const response = await fetch(base + path, {
      method, headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(5000)
    });
    const text = await response.text();
    assert.equal(response.status, expected, method + ' ' + path + ' → ' + response.status + ', ожидался ' + expected + '. ' + text.slice(0, 180));
    if (expected === 204) assert.equal(text, '');
    else assert.match(response.headers.get('content-type') || '', /application\/json/i);
    const data = text ? JSON.parse(text) : null;
    if (expected >= 400) {
      assert.ok(typeof data.message === 'string' && data.message.trim(), 'Ошибка без message');
      assert.ok(!('stack' in data), 'В ответе есть stack');
    }
    console.log('✓ ' + method + ' ' + path + ' → ' + expected);
    passed++;
    return data;
  }

  const api = '/api/games';
  const before = await request(200, 'GET', api);
  assert.ok(Array.isArray(before), 'GET должен вернуть массив');
  const game = { title: 'Test' + Date.now(), genre: 'RPG', platform: 'PC', year: 2025, rating: 8.5 };
  await request(400, 'GET', api + '/abc');
  await request(400, 'GET', api + '/0');
  await request(400, 'GET', api + '/1.5');
  await request(404, 'GET', '/api/no-such-route');
  await request(400, 'POST', api, {});
  await request(400, 'POST', api, { ...game, year: '2025' });
  await request(400, 'POST', api, { ...game, title: '    ' });
  await request(400, 'POST', api, { ...game, rating: 11 });
  await request(400, 'POST', api, '{"title":');

  const saved = await request(201, 'POST', api, game);
  assert.ok(Number.isSafeInteger(saved.id) && saved.id > 0 && !before.some(g => g.id === saved.id), 'Нужен новый числовой id');
  const url = api + '/' + saved.id;
  let removed = false;
  try {
    const get = await request(200, 'GET', url);
    for (const key of Object.keys(game)) assert.equal(get[key], game[key], key);
    const found = await request(200, 'GET', api + '?search=' + game.title.toLowerCase());
    assert.deepEqual(found.map(g => g.id), [saved.id], 'Проверьте поиск без учёта регистра');
    await request(400, 'PUT', url, { ...game, platform: false });
    await request(400, 'PUT', url, { title: game.title });
    assert.deepEqual(await request(200, 'GET', url), get, 'Неверный PUT изменил данные');
    const edited = await request(200, 'PUT', url, { ...game, rating: 9 });
    assert.equal(edited.id, saved.id);
    assert.equal((await request(200, 'GET', url)).rating, 9);
    await request(204, 'DELETE', url);
    removed = true;
    await request(404, 'GET', url);
    await request(404, 'PUT', url, game);
    await request(404, 'DELETE', url);
    assert.deepEqual(await request(200, 'GET', api), before, 'Исходный каталог изменился');
  } finally {
    if (!removed) await fetch(base + url, { method: 'DELETE' }).catch(() => {});
  }
  console.log('Успешно проверено HTTP-запросов: ' + passed);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await check(process.env.PORT || 3000);
  } catch (error) {
    console.error('Проверка прервана. ' + (error.cause?.message || error.message));
    if (error.cause?.code === 'ECONNREFUSED') console.error('Запустите сервер в другом терминале и проверьте порт.');
    process.exitCode = 1;
  }
}
