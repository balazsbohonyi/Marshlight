// The boatyard at dawn: what you fished out of the canals pays for a better lantern, pole and hull. Kept in the browser between nights.
import type { Kit } from './sim';
export type Part = keyof Kit; type Save = { scrap: number; kit: Kit; shelf: number[] };
/** The six kinds of lost things and what is written, stuck or hidden in each: four of every kind. They are household things of the marsh and of a made-up flood, and stand for nobody real. The number kept on the shelf is kind * 4 + line, so new lines go at the end of a kind and nothing here may change its place. */
export const FOUND: { name: string; lines: string[] }[] = [
  { name: 'A sea chest', lines: ['Full of dry reed, cut and tied. Somebody meant to mend a roof this week.', 'Under the lid, a list of eleven eel traps and who may empty them.', 'Nothing in it but one enormous boot, and a smaller one inside that.', 'The lock is new. The chest is older than the street it came from.'] },
  { name: 'A violin case', lines: ['Still dry inside. No violin, but the rosin has been used lately.', 'It holds three smoked loaches wrapped in sheet music. A waltz, by the look of it.', 'The bow is there. It smells of willow, not of horses.', 'A note under the velvet: “Play slower, the frogs cannot keep up.”'] },
  { name: 'An icon in its frame', lines: ['Saint Florian, with his bucket. The paint is worn where a thumb used to rest.', 'The glass is fogged on the inside, and it will not wipe clean.', 'On the back, in pencil: high water, and a row of years.', 'The gold has gone green, except for the lamp in the corner.'] },
  { name: 'A cradle', lines: ['It floats better than most boats. Someone had tarred it well.', 'A duck has been nesting in it. Two eggs, still warm.', 'There is a name cut into the side, then planed off, then cut again.', 'It rocks by itself. That is only the water. Probably.'] },
  { name: 'A case clock', lines: ['It stopped at ten past four. So did the tower.', 'It still runs, but it runs backwards, and only while nobody rows.', 'A water snake lives where the pendulum was. It keeps fair time.', 'The maker signed it: Berveni, last house before the reeds.'] },
  { name: 'A church candlestick', lines: ['The candle has burned down to the water line and no farther.', 'Heavy. Somebody used it to hold a boat in place.', 'Five arms, four candles, and wax on the fifth from this very night.', 'It rings when you knock on it, and far away something rings back.'] },
];
const ALL = FOUND.reduce((n, f) => n + f.lines.length, 0);
export const PRICE = [4, 9, 16], PARTS: Record<Part, { name: string; does: (n: number) => string }> = {
  lantern: { name: 'Lantern', does: n => `reaches ${(2.5 * n).toFixed(n % 2 ? 1 : 0)} m farther, burns ${16 * n}% less oil when raised` },
  pole: { name: 'Pole', does: n => `pushes ${(5.5 * n).toFixed(n % 2 ? 1 : 0)}% harder` },
  hull: { name: 'Hull', does: n => `the fog and the ghost boats take ${17 * n}% less oil` },
};
const KEY = 'marshlight.yard', lvl = (v: unknown) => Math.max(0, Math.min(3, Math.floor(Number(v) || 0)));
export class Yard {
  s: Save = { scrap: 0, kit: { lantern: 0, pole: 0, hull: 0 }, shelf: [] };
  constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null) { try { const o = JSON.parse(store?.getItem(KEY) ?? 'null'); if (o) this.s = { scrap: Math.max(0, Math.floor(Number(o.scrap) || 0)), kit: { lantern: lvl(o.kit?.lantern), pole: lvl(o.kit?.pole), hull: lvl(o.kit?.hull) }, shelf: Array.isArray(o.shelf) ? [...new Set<number>(o.shelf)].filter(v => Number.isInteger(v) && v >= 0 && v < ALL) : [] }; } catch { /* a damaged save starts afresh */ } }
  private save() { try { this.store?.setItem(KEY, JSON.stringify(this.s)); } catch { /* private window: it lasts until the page is closed */ } }
  /** The line that comes with a thing you have just fished out. New lines first; once a kind is complete they come round again. */
  find(kind: number) { const f = FOUND[kind % FOUND.length], base = kind % FOUND.length * 4, left = f.lines.map((_, i) => i).filter(i => !this.s.shelf.includes(base + i)), fresh = left.length > 0, i = fresh ? left[0] : Math.floor(Math.random() * f.lines.length); if (fresh) { this.s.shelf.push(base + i); this.save(); } return { name: f.name, line: f.lines[i], fresh, n: this.s.shelf.length, of: ALL }; }
  /** At dawn you keep everything you found. If the marsh won, half of it is lost with the boat. */
  bring(found: number, won: boolean) { const n = won ? found : Math.ceil(found / 2); this.s.scrap += n; this.save(); return n; }
  price(p: Part) { return PRICE[this.s.kit[p]] ?? null; }
  buy(p: Part) { const c = this.price(p); if (c == null || this.s.scrap < c) return false; this.s.scrap -= c; this.s.kit = { ...this.s.kit, [p]: this.s.kit[p] + 1 }; this.save(); return true; }
}
