// node --test tools/identity/identity.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEVICES } from './devices.mjs';
import { acceptedLanguages, countryLanguage, identity, ownTimezone } from './identity.mjs';
import { click, moveTo, path } from './mouse.mjs';

const SYSTEMS = { Windows: 'Windows NT 10.0', macOS: 'Macintosh', Linux: 'Linux x86_64' };
const COUNTRIES = ['', 'US', 'BR', 'DE', 'FR', 'JP', 'NO', 'TW', 'MX', 'IN', 'IS'];
/** A repeatable `Math.random`. */
const dice = n => () => (n = (n * 16807) % 2147483647) / 2147483647;

test('every identity is one the browser takes, and agrees with itself', () => {
  for (const [system, named] of Object.entries(SYSTEMS)) {
    for (let i = 0; i < 300; i++) {
      const d = identity({ system, seed: `s${i}`, country: COUNTRIES[i % COUNTRIES.length] });
      const { screen: s, window: w } = d;
      const said = `${system} s${i}: ${JSON.stringify({ s, w })}`;
      // What `Identity.complete` in pkg/engine/web/identity.blood asks for.
      assert.ok(d.user_agent.includes(named) && /^[ -~]+$/.test(d.user_agent), said);
      assert.equal(d.hints.uaFullVersion.split('.')[0], d.user_agent.match(/Chrome\/(\d+)/)[1]);
      assert.ok([0.25, 0.5, 1, 2, 4, 8, 16, 32].includes(d.memory) && d.cores >= 1 && d.cores <= 512, said);
      assert.ok([24, 30].includes(s.depth) && s.scale >= 1, said);
      assert.ok(d.timezone && d.timezone === ownTimezone(), said);
      assert.ok(d.languages.every(l => /^[A-Za-z0-9-]+$/.test(l)));
      // The window is where the system lets windows be.
      assert.ok(w.x >= 0 && w.y >= s.top && w.x + w.width <= s.width && w.y + w.height <= s.height - s.bottom, said);
      assert.ok(w.width >= 1200 && w.height - w.bar >= 500, said);
      assert.ok([w.x, w.y, w.width, w.height].every(Number.isInteger), said);
      assert.ok(d.gpu_vendor && d.gpu_renderer.includes(d.gpu_vendor.match(/\((.*)\)/)[1]), said);
      assert.equal(new Set(d.fonts).size, d.fonts.length, said);
      // Voices: one default, the first; no name twice.
      assert.deepEqual(d.voices.flatMap((v, k) => (v.default ? [k] : [])), [0], said);
      assert.equal(new Set(d.voices.map(v => v.name)).size, d.voices.length, said);
      assert.ok(system !== 'macOS' || d.gpu_renderer.includes('Apple M'), said);
      assert.ok(system === 'macOS' || !d.gpu_renderer.includes('Apple'), said);
    }
  }
});

test('a seed always gives the same device, and other seeds others', () => {
  assert.deepEqual(identity({ system: 'Windows', seed: 'a' }), identity({ system: 'Windows', seed: 'a' }));
  const many = Array.from({ length: 200 }, (_, i) => identity({ system: 'Windows', seed: `${i}` }));
  assert.ok(new Set(many.map(d => d.gpu_renderer)).size >= 10);
  assert.ok(new Set(many.map(d => `${d.screen.width}x${d.screen.height}`)).size >= 4);
  // Where it is changes what it speaks, not what it is.
  const [br, de] = ['BR', 'DE'].map(country => identity({ system: 'macOS', seed: 'a', country }));
  assert.deepEqual([br.gpu_renderer, br.screen, br.window], [de.gpu_renderer, de.screen, de.window]);
  assert.notDeepEqual(br.languages, de.languages);
});

test('languages follow the country as in Chrome', () => {
  const of = country => acceptedLanguages(countryLanguage(country)).join();
  assert.equal(of('BR'), 'pt-BR,pt,en-US,en');
  assert.equal(of('US'), 'en-US,en');
  assert.equal(of('GB'), 'en-GB,en-US,en');
  assert.equal(of('MX'), 'es-419,es');
  assert.equal(of('NO'), 'nb-NO,nb,no,nn,en-US,en');
  assert.equal(of('AT'), 'de-DE,de,en-US,en');
  assert.equal(of('IS'), 'en-US,en');
  assert.equal(acceptedLanguages('fr-CH').join(), 'fr-CH,fr,en-US,en');
  assert.equal(identity({ system: 'Windows', seed: 'a', country: 'BR' }).voices[0].lang, 'pt-BR');
  assert.equal(identity({ system: 'macOS', seed: 'a', country: 'FR' }).voices[0].lang, 'fr-FR');
});

test('devices have what they need', () => {
  for (const d of Object.values(DEVICES).flat()) assert.ok(d.share > 0 && d.screen.length === 2 && d.cores.length && d.memory.length && d.gpus.length, JSON.stringify(d));
  assert.throws(() => identity({ system: 'Amiga' }), /No devices/);
});

test('the mouse ends where it should, without jumps or standing still', () => {
  for (let i = 1; i <= 300; i++) {
    const random = dice(i * 7919);
    const from = [Math.floor(random() * 1200), Math.floor(random() * 700)], to = [Math.floor(random() * 1200), Math.floor(random() * 700)];
    const points = path(from, to, { random });
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (far < 1) continue;
    assert.deepEqual(points.at(-1).slice(1), to);
    let [t, x, y] = [0, ...from];
    for (const [t2, x2, y2] of points) {
      assert.ok(t2 > t && Number.isInteger(x2) && Number.isInteger(y2));
      assert.ok(Math.hypot(x2 - x, y2 - y) <= Math.max(12, far * 0.35), `${from} ${to}: ${[x, y]} to ${[x2, y2]}`);
      [t, x, y] = [t2, x2, y2];
    }
    assert.ok(t > 50 && t < 1600, `${t} ms for ${far}`);
  }
  assert.deepEqual(path([5, 5], [5, 5]), []);
});

test('a click lands in the element, after the mouse got there', async () => {
  const seen = [];
  const box = { x: 700, y: 500, width: 80, height: 20 };
  const page = {
    mouse: { move: async (x, y) => seen.push(['move', x, y]), down: async () => seen.push(['down']), up: async () => seen.push(['up']) },
    $: async s => (s === '#buy' ? { scrollIntoViewIfNeeded: async () => seen.push(['scroll']), boundingBox: async () => box } : null),
  };
  const random = dice(42);
  await click(page, '#buy', { random });
  assert.equal(seen[0][0], 'scroll');
  assert.deepEqual(seen.slice(-2), [['down'], ['up']]);
  const [, x, y] = seen.at(-3);
  assert.ok(x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height);
  // The next movement starts there.
  const before = seen.length;
  await moveTo(page, [x + 3, y], { random });
  assert.ok(Math.abs(seen[before][1] - x) <= 3);
  await assert.rejects(click(page, '#none'), /Nothing matches/);
});
