// Move the mouse of a Playwright or Puppeteer page the way a hand does: along a curve, slow at both ends,
// sometimes a little too far, and never onto the exact middle of what it is after.

const places = new WeakMap();
const wait = ms => new Promise(r => setTimeout(r, ms));
/** A number around 0 that is rarely beyond 2. */
const spread = random => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

/** The points of one movement as `[milliseconds, x, y]`, a screen refresh apart. */
export function path(from, to, { size = 40, random = Math.random } = {}) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const far = Math.hypot(dx, dy);
  if (far < 1) return [];
  // The farther and the smaller the target, the longer it takes (Fitts's law).
  const time = (90 + 120 * Math.log2(far / Math.max(size, 4) + 1)) * (0.85 + 0.3 * random());
  const bend = () => spread(random) * Math.min(far * 0.12, 60);
  const [a, b] = [bend(), bend()];
  const at = (t, along, off) => [from[0] + dx * along - (dy / far) * off, from[1] + dy * along + (dx / far) * off];
  const [p1, p2] = [at(0, 0.3, a), at(0, 0.7, b)];
  const out = [];
  const steps = Math.max(2, Math.round(time / 16.7));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    // The smoothest way from rest to rest.
    const s = t * t * t * (10 - 15 * t + 6 * t * t), r = 1 - s;
    const shake = i === steps ? 0 : 0.4;
    const point = [0, 1].map(k => Math.round(r * r * r * from[k] + 3 * r * r * s * p1[k] + 3 * r * s * s * p2[k] + s * s * s * to[k] + shake * spread(random)));
    const last = out.at(-1);
    if (!last || last[1] !== point[0] || last[2] !== point[1]) out.push([t * time, ...point]);
  }
  return out;
}

/** Take the mouse to `[x, y]`. */
export async function moveTo(page, to, { size, random = Math.random } = {}) {
  let from = places.get(page) ?? [Math.round(20 + 300 * random()), Math.round(20 + 200 * random())];
  const go = async (target, width) => {
    const start = performance.now();
    for (const [ms, x, y] of path(from, target, { size: width, random })) {
      const early = start + ms - performance.now();
      if (early > 1) await wait(early);
      await page.mouse.move(x, y);
    }
    from = target.map(Math.round);
    places.set(page, from);
  };
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (far > 350 && random() < 0.35) {
    // Too far, and back.
    const more = 1 + (6 + 14 * random()) / far;
    await go([Math.max(0, from[0] + (to[0] - from[0]) * more), Math.max(0, from[1] + (to[1] - from[1]) * more)], size);
    await wait(40 + 80 * random());
  }
  await go(to, size);
}

/** Take the mouse to an element, given as a selector, a locator or a handle, and click it. */
export async function click(page, target, { random = Math.random } = {}) {
  const element = typeof target === 'string' ? await page.$(target) : target;
  if (!element) throw new Error(`Nothing matches ${target}`);
  await (element.scrollIntoViewIfNeeded ?? element.scrollIntoView)?.call(element);
  const box = await element.boundingBox();
  if (!box) throw new Error('The element has no box to click');
  const within = (start, length) => start + length * Math.min(0.85, Math.max(0.15, 0.5 + 0.14 * spread(random)));
  await moveTo(page, [within(box.x, box.width), within(box.y, box.height)], { size: Math.min(box.width, box.height), random });
  await wait(50 + 120 * random());
  await page.mouse.down();
  await wait(45 + 70 * random());
  await page.mouse.up();
}
