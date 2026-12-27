# Identities

`--identity=FILE` makes every page of a DevTools browser believe that it runs on the device the file describes: a Windows laptop with an Intel GPU in São Paulo, say. Without it Blood Browser says what it is.

```sh
node tools/identity/identity.mjs make --system Windows --country BR --timezone America/Sao_Paulo > device.json
blood-browser serve --cdp --port 9222 --identity=device.json
```

One file answers every question about the device, so the answers agree: headers and scripts, pages and their workers and frames, the size of the window and where the mouse is on the screen. What a client overrides later (`Emulation.setTimezoneOverride`, `Emulation.setGeolocationOverride`, …) still wins.

It goes with `serve --cdp`, with `--remote-debugging-port` and with launches by Puppeteer or Playwright, but not with `--user-agent` or `--lang`, which the file already names. `--window-size` keeps its meaning, the size of the page.

## The launcher

`tools/identity/` needs Node 22 and no packages.

```sh
node tools/identity/identity.mjs start --exe ./blood-browser --proxy http://user:password@host:port --seed account-7
```

It prints the address to connect to. As a module:

```js
import { start } from './tools/identity/identity.mjs'
import { click } from './tools/identity/mouse.mjs'

const browser = await start({ exe: './blood-browser', proxy, seed: 'account-7', userDataDir: './account-7' })
const context = (await chromium.connectOverCDP(browser.url)).contexts()[0]
const page = await context.newPage()
await click(page, 'button[type=submit]')
```

- **Devices** (`devices.mjs`) are whole: a screen comes with the graphics, processors and memory that are sold with it, a system with its own fonts and voices. The version is that of the newest stable Chrome.
- **A seed** always gives the same device. Use one for each account and keep its `--user-data-dir`: a device that changes under the same cookies stands out.
- **Behind a proxy** the time zone, the languages and the place follow the proxy's address. The browser asks `ipwho.is`, or else `ipinfo.io`, through that proxy. Give `--timezone` and `--language` (or `--country`) and nobody is asked. Without a proxy they stay those of this machine, and nobody is asked either.
- **The system** is macOS on a Mac and otherwise Windows, which most people have. `--system` chooses.
- **`mouse.mjs`** moves along a curve, slowly at both ends, at times a little too far, and clicks near the middle of an element rather than in it. It takes pages of Playwright and Puppeteer.

Playwright gives a new context a viewport of its own, 1280 by 720, and then the window has that size. Use `browser.contexts()[0]` or `newContext({ viewport: null })`; with Puppeteer `connect({ defaultViewport: null })`. A proxy's password is among the arguments of the process, where other users of the machine can see it.

## The file

Only `user_agent` and `screen`'s size are needed. A file that contradicts itself is refused, with the reason.

| Member | What | Without it |
|---|---|---|
| `user_agent` | `navigator.userAgent` and the header | |
| `platform` | `navigator.platform` | From the user agent: `Win32`, `MacIntel` |
| `languages` | `navigator.languages`, `Accept-Language` | `["en-US", "en"]` |
| `hints` | Members of `getHighEntropyValues()`; `uaFullVersion` and `platformVersion` are worth giving | From the user agent |
| `cores`, `memory` | `hardwareConcurrency`; `deviceMemory`, a power of two up to 32 | 8, 8 |
| `touch_points` | `navigator.maxTouchPoints` | 0 |
| `timezone` | An IANA name | That of the variable `TZ`, or UTC. The tool writes this machine's |
| `place` | `[latitude, longitude, accuracy]`, for pages with the permission | None |
| `screen` | `width`, `height`, `scale`, `depth`, and `left`, `top`, `right`, `bottom`: what a menu bar, Dock or task bar takes | Scale 1, depth 24, no bars |
| `window` | `x`, `y`, `width`, `height`, and `bar`: how much of the height tabs and address take | The whole screen between its bars |
| `gpu_vendor`, `gpu_renderer` | `WEBGL_debug_renderer_info` | The software rasterizer's |
| `fonts` | Families that count as installed. One this machine lacks is drawn with a similar one | This machine's |
| `voices` | `speechSynthesis.getVoices()`: `name`, `lang`, `uri`, `local`, `default` | None |

## What still tells it apart

An identity changes what pages are told, not what the engine can do.

- **WebGL** has 17 extensions and textures up to 4096. Real graphics have over 30, and 16384.
- **Canvas and WebGL pictures** are Blood's own: the same for every identity, and unlike those of any Chrome.
- **Missing parts**: `RTCPeerConnection`, `AudioContext`, `MediaSource` and the codecs. They stay away, because a page that finds them relies on them.
- **Devices** are never there. `navigator.gpu` exists and has no adapter, as in a Chrome without a usable graphics card, although WebGL names one. `navigator.usb`, `hid`, `serial`, `bluetooth` and `xr` find nothing, and whoever would be asked closes the question.
- **Speed**: JavaScript is interpreted. A page that times a long loop notices.
- **TCP** is this machine's, or the proxy's. A Windows identity on a Mac without a proxy has the packets of a Mac.
- **The address** counts most. No identity makes a datacenter's address look like a home's.

Servers get the hints beyond the usual three when they ask with `Accept-CH`, and at once with `Critical-CH`. Each tab remembers that for itself; Chrome does for the whole profile.

TLS, HTTP/2 and the headers of a request follow Chrome 160 with or without an identity (`pkg/tls12/chrome_tests.blood`, `pkg/netio/h2_tests.blood`, `pkg/netio/headers_tests.blood`): their order, their compression, and how urgent each request says it is. `Accept` names JPEG XL, which Blood can't draw. When a server sends one, the picture is asked for again without it.

Console calls and errors are told to the client without running anything of the page: no getter, no trap of a proxy, no `toString`. What Chrome itself asks an object for during the call, for its line of text, is asked for here too.

## Tests

`node --test tools/identity/identity.test.mjs` checks the launcher, `node tests/cdp/identity.mjs BIN` a browser with Playwright and Puppeteer, and `blood test pkg/app -k identity` and `pkg/engine/web -k identity` the parts below. The code is in `pkg/engine/web/identity.blood`, `identity_objects.blood` and `pkg/app/cdp_identity.blood`, the fonts in `pkg/fonts/catalog.blood`.
