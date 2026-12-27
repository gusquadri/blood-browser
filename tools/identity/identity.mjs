#!/usr/bin/env node
// Describe a device for `blood-browser serve --cdp --identity=FILE`, or start the browser as one: docs/identity.md.
//   node identity.mjs make [OPTIONS] > device.json
//   node identity.mjs start --exe PATH [--port 9222] [--user-data-dir DIR] [OPTIONS]
import { execFile, spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import * as known from './devices.mjs';

/** What this browser's TLS and HTTP/2 were last compared with. Used when the current version can't be asked for. */
const CHROME = '160.0.8195.45';
const AGENTS = { Windows: 'Windows NT 10.0; Win64; x64', macOS: 'Macintosh; Intel Mac OS X 10_15_7', Linux: 'X11; Linux x86_64' };
/** Where Chrome mostly speaks English although another language is the first one. */
const ENGLISH = new Set('BD GH IE IN KE LK MY NG PK SG TZ UG ZA'.split(' '));

/** The system that goes best with this machine. Few people browse on Linux. */
export const ownSystem = () => (process.platform === 'darwin' ? 'macOS' : 'Windows');
export const ownTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The language Chrome has in a country, as `ui/base/l10n/l10n_util.cc` narrows it down. */
export function countryLanguage(country) {
  const language = ENGLISH.has(country) ? 'en' : new Intl.Locale(`und-${country}`).maximize().language;
  if (language === 'en') return ['US', 'LR', 'PH'].includes(country) ? 'en-US' : 'en-GB';
  if (language === 'es') return country === 'ES' ? 'es' : 'es-419';
  if (language === 'pt') return country === 'BR' ? 'pt-BR' : 'pt-PT';
  if (language === 'zh') return ['TW', 'HK', 'MO'].includes(country) ? 'zh-TW' : 'zh-CN';
  // Chrome speaks no Icelandic, say.
  return known.CHROME_LANGUAGES[language] ? language : 'en-US';
}

/** The language of this machine, where English with the region of another language is the American one. */
function ownLanguage() {
  const own = Intl.DateTimeFormat().resolvedOptions().locale;
  const [base, region] = own.split('-');
  return base === 'en' && region && countryLanguage(region).split('-')[0] !== 'en' ? 'en-US' : own;
}

/** `navigator.languages` of a new profile, for a language of Chrome or a tag such as `fr-CH`. */
export function acceptedLanguages(tag) {
  const base = tag.split('-')[0];
  const list = known.CHROME_LANGUAGES[tag] ?? (tag.includes('-') ? `${tag},${base}${base === 'en' ? '' : ',en-US,en'}` : known.CHROME_LANGUAGES[base] ?? `${tag},en-US,en`);
  return list.split(',');
}

/** The newest stable Chrome. */
export async function chromeVersion(system = ownSystem()) {
  const platform = { Windows: 'win64', macOS: 'mac_arm64', Linux: 'linux' }[system];
  try {
    const r = await fetch(`https://versionhistory.googleapis.com/v1/chrome/platforms/${platform}/channels/stable/versions?pageSize=1`, { signal: AbortSignal.timeout(5000) });
    return (await r.json()).versions[0].version;
  } catch { return CHROME; }
}

/** Where the internet sees a proxy, asked through it: `{ country, timezone, place }`. */
export async function locate(exe, proxy) {
  const services = [
    ['https://ipwho.is/', d => ({ country: d.country_code, timezone: d.timezone.id, place: [d.latitude, d.longitude] })],
    ['https://ipinfo.io/json', d => ({ country: d.country, timezone: d.timezone, place: d.loc.split(',').map(Number) })],
  ];
  const wrong = [];
  for (const [url, read] of services) {
    try {
      const { stdout } = await promisify(execFile)(exe, ['text', '--proxy', proxy, url], { timeout: 25_000 });
      const found = read(JSON.parse(stdout));
      if (/^[A-Z]{2}$/.test(found.country) && found.timezone && found.place.every(Number.isFinite)) return found;
      wrong.push(`${url}: no location`);
    } catch (e) { wrong.push(`${url}: ${(e.stderr || e.message).trim().split('\n')[0]}`); }
  }
  throw new Error(`Can't tell where the proxy is. Give --language and --timezone, or check it.\n${wrong.join('\n')}`);
}

function windowsVoices(language, country) {
  const base = language.split('-')[0];
  const all = Object.keys(known.WINDOWS_VOICES);
  const tag = [`${base}-${country}`, language, language === 'es-419' && 'es-MX'].find(t => all.includes(t)) ?? all.find(t => t.startsWith(`${base}-`)) ?? 'en-US';
  const names = { 'zh-CN': 'Chinese (Simplified, PRC)', 'zh-TW': 'Chinese (Traditional, Taiwan)', 'zh-HK': 'Chinese (Traditional, Hong Kong S.A.R.)', 'nb-NO': 'Norwegian (Bokmål, Norway)' };
  const name = names[tag] ?? new Intl.DisplayNames(['en'], { type: 'language', languageDisplay: 'standard' }).of(tag);
  return known.WINDOWS_VOICES[tag].split('|').map(v => ({ name: `Microsoft ${v} - ${name}`, lang: tag }));
}

/** As `content/browser/speech/tts_mac.mm` lists them: the default first, the rest by name, and the language where a name repeats. */
function macVoices(language, country) {
  const all = Object.entries(known.MAC_VOICES).flatMap(([lang, names]) => names.split('|').map(name => ({ name, lang })));
  for (const name of known.MAC_VOICE_SET) {
    for (const lang of known.MAC_VOICE_SET_LANGUAGES) all.push({ name: name === 'Reed' && lang === 'fr-FR' ? 'Jacques' : name, lang });
  }
  all.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const base = language.split('-')[0];
  const single = Object.keys(known.MAC_VOICES);
  const tag = [`${base}-${country}`, language, language === 'es-419' && 'es-MX'].find(t => single.includes(t)) ?? single.find(t => t.startsWith(`${base}-`)) ?? 'en-US';
  const first = tag === 'en-US' ? 'Samantha' : known.MAC_VOICES[tag].split('|')[0];
  const at = all.findIndex(v => v.name === first && v.lang === tag);
  all.unshift(...all.splice(at, 1));
  const names = new Intl.DisplayNames([language], { type: 'language', languageDisplay: 'standard' });
  const called = lang => (language.startsWith('en') && lang === 'zh-CN' ? 'Chinese (China mainland)' : names.of(lang));
  const often = Map.groupBy(all, v => v.name);
  return all.map(({ name, lang }) => ({ name: often.get(name).length > 1 ? `${name} (${called(lang)})` : name, lang }));
}

/**
 * A device that people really use. The same `seed` gives the same one.
 * `country` sets the language unless `language` does. The time zone is this machine's without a value.
 */
export function identity({ system = ownSystem(), seed = randomBytes(8).toString('hex'), chrome = CHROME, country = '', language = '', timezone = ownTimezone(), place = [] } = {}) {
  if (!known.DEVICES[system]) throw new Error(`No devices for ${system}: ${Object.keys(known.DEVICES).join(', ')}`);
  // Each choice has a number of its own, so that new entries in one table don't change the others.
  const chance = what => createHash('sha256').update(`${seed}\0${what}`).digest().readUInt32LE(0) / 2 ** 32;
  const pick = (what, list) => list[Math.floor(chance(what) * list.length)];
  const between = (what, low, high) => Math.round(low + chance(what) * (high - low));

  const device = pick('device', known.DEVICES[system].flatMap(d => Array(d.share).fill(d)));
  const [width, height] = device.screen;
  const screen = { width, height, top: device.top ?? 0, bottom: 0, depth: system === 'macOS' ? 30 : 24, scale: device.scale };
  // The task bar of Windows 11; the Dock, unless it hides.
  if (system === 'Windows') screen.bottom = 48;
  if (system === 'macOS' && chance('dock') < 0.7) screen.bottom = between('dock size', 62, 92);
  const room = [width, height - screen.top - screen.bottom];
  const window = { x: 0, y: screen.top, width: room[0], height: room[1], bar: 87 };
  if (system === 'macOS') {
    // On a Mac few windows fill the screen.
    window.width = between('window width', Math.min(1200, room[0]), room[0]);
    window.height = between('window height', room[1] * 0.9, room[1]);
    window.x = between('window x', 0, room[0] - window.width);
    window.y += between('window y', 0, room[1] - window.height);
  }

  const accepted = language ? acceptedLanguages(language) : country ? acceptedLanguages(countryLanguage(country)) : ['en-US', 'en'];
  const region = country || accepted[0].split('-')[1] || '';
  const voices = system === 'Windows' ? windowsVoices(accepted[0], region) : system === 'macOS' ? macVoices(accepted[0], region) : [];
  for (const [name, lang] of known.GOOGLE_VOICES) voices.push({ name, lang, local: false });
  voices[0].default = true;

  let fonts = { Windows: known.WINDOWS_FONTS, macOS: known.MAC_FONTS, Linux: known.LINUX_FONTS }[system];
  if (system === 'Windows') {
    const own = known.WINDOWS_LANGUAGE_FONTS[accepted[0]] ?? known.WINDOWS_LANGUAGE_FONTS[accepted[0].split('-')[0]];
    if (own) fonts = fonts.concat(own.split('|'));
    if (chance('office') < 0.5) fonts = fonts.concat(known.OFFICE_FONTS);
  }
  return {
    user_agent: `Mozilla/5.0 (${AGENTS[system]}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chrome.split('.')[0]}.0.0.0 Safari/537.36`,
    languages: accepted,
    hints: { uaFullVersion: chrome, platformVersion: pick('system version', known.SYSTEM_VERSIONS[system]) },
    cores: pick('cores', device.cores),
    memory: pick('memory', device.memory),
    timezone, place, screen, window,
    ...pick('gpu', device.gpus),
    fonts, voices,
  };
}

/** An identity for this machine or, with a proxy, for where that is. */
export async function describe({ exe, proxy, chrome, country, language, timezone, place, ...rest } = {}) {
  const system = rest.system ?? ownSystem();
  if (proxy && !(timezone && (language || country))) {
    if (!exe) throw new Error('Finding out where the proxy is takes the browser: give --exe, or --language and --timezone');
    const found = await locate(exe, proxy);
    country ??= found.country;
    timezone ??= found.timezone;
    place ??= found.place;
  }
  if (!proxy) language ??= country ? undefined : ownLanguage();
  return identity({ ...rest, system, chrome: chrome ?? (await chromeVersion(system)), country, language, timezone, place });
}

/**
 * Start the browser as a device. Connect with `chromium.connectOverCDP(url)` and use `browser.contexts()[0]`, or
 * contexts made with `viewport: null`: any other viewport is Playwright's, not the device's.
 */
export async function start({ exe, port = 0, userDataDir, args = [], identity: given, ...options }) {
  const device = given ?? (await describe({ exe, ...options }));
  const dir = await mkdtemp(path.join(os.tmpdir(), 'blood-identity-'));
  const file = path.join(dir, 'device.json');
  await writeFile(file, JSON.stringify(device));
  const flags = ['serve', '--cdp', `--port=${port}`, `--identity=${file}`, '--shared', ...args];
  if (options.proxy) flags.push(`--proxy-server=${options.proxy}`);
  if (userDataDir) flags.push(`--user-data-dir=${userDataDir}`);
  const child = spawn(exe, flags, { stdio: ['ignore', 'ignore', 'pipe'] });
  const gone = new Promise(yes => child.once('close', code => yes(code)));
  gone.then(() => rm(dir, { recursive: true, force: true }));
  let said = '';
  const url = await new Promise((yes, no) => {
    child.once('error', no);
    gone.then(code => no(new Error(`The browser ended with ${code}: ${said.trim()}`)));
    child.stderr.on('data', d => {
      if (said.length < 10_000) said += d;
      const found = said.match(/listening on (ws:\/\/\S+)/);
      if (found) yes(found[1]);
    });
  });
  return { url, identity: device, process: child, gone, close: () => { child.kill(); return gone; } };
}

async function main() {
  const text = { type: 'string' };
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { system: text, seed: text, chrome: text, country: text, language: text, timezone: text, place: text, proxy: text, exe: text, port: text, 'user-data-dir': text },
  });
  const { 'user-data-dir': userDataDir, place, ...options } = values;
  options.seed ??= randomBytes(8).toString('hex');
  if (place) options.place = place.split(',').map(Number);
  if (positionals[0] === 'make') {
    console.log(JSON.stringify(await describe(options), null, 2));
    console.error(`seed ${options.seed}`);
  } else if (positionals[0] === 'start' && options.exe) {
    const browser = await start({ ...options, userDataDir });
    console.log(`${browser.url}\nseed ${options.seed}`);
    for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => browser.close());
    process.exitCode = (await browser.gone) ?? 0;
  } else {
    console.error('identity.mjs make|start [--exe PATH] [--system Windows|macOS|Linux] [--seed TEXT] [--proxy URL] [--country BR] [--language TAG]\n'
      + '  [--timezone NAME] [--place LAT,LONG] [--chrome VERSION] [--port N] [--user-data-dir DIR]');
    process.exitCode = 2;
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) await main();
