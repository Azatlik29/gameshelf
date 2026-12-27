import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import app from '../src/app.js';
import games from '../src/models/games.js';
import { check } from '../check.mjs';

let server, port, base;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  port = server.address().port;
  base = 'http://127.0.0.1:' + port;
});

after(() => new Promise(resolve => server.close(resolve)));

test('client is served by the same app', async () => {
  const response = await fetch(base);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /GameShelf/);
});

test('CRUD, search, validation and JSON error messages', () => check(port));

test('repeated search is rejected', async () => {
  const response = await fetch(base + '/api/games?search=x&search=y');
  assert.equal(response.status, 400);
  assert.ok((await response.json()).message);
});

test('all five fields are required and must have correct types', async () => {
  const valid = { title: 'Firewatch', genre: 'RPG', platform: 'PC', year: 2024, rating: 9.4 };
  for (const key of Object.keys(valid)) {
    for (const value of [undefined, null, false, []]) {
      const response = await fetch(base + '/api/games/1', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...valid, [key]: value })
      });
      assert.equal(response.status, 400, key);
      assert.ok((await response.json()).message);
    }
  }
});

test('an unexpected exception returns JSON without the internal error', async t => {
  t.mock.method(console, 'error', () => {});
  t.mock.method(games, 'list', () => { throw new Error('internal information'); });
  const response = await fetch(base + '/api/games');
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { message: 'Внутренняя ошибка сервера.' });
});
