// The boatyard at dawn: what you fished out of the canals pays for a better lantern, pole and hull. Kept in the browser between nights.
import type { Kit } from './sim';
export type Part = keyof Kit; type Save = { scrap: number; kit: Kit };
export const PRICE = [4, 9, 16], PARTS: Record<Part, { name: string; does: (n: number) => string }> = {
  lantern: { name: 'Lantern', does: n => `reaches ${(2.5 * n).toFixed(n % 2 ? 1 : 0)} m farther, burns ${16 * n}% less oil when raised` },
  pole: { name: 'Pole', does: n => `pushes ${(5.5 * n).toFixed(n % 2 ? 1 : 0)}% harder` },
  hull: { name: 'Hull', does: n => `the fog and the ghost boats take ${17 * n}% less oil` },
};
const KEY = 'marshlight.yard', lvl = (v: unknown) => Math.max(0, Math.min(3, Math.floor(Number(v) || 0)));
export class Yard {
  s: Save = { scrap: 0, kit: { lantern: 0, pole: 0, hull: 0 } };
  constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null) { try { const o = JSON.parse(store?.getItem(KEY) ?? 'null'); if (o) this.s = { scrap: Math.max(0, Math.floor(Number(o.scrap) || 0)), kit: { lantern: lvl(o.kit?.lantern), pole: lvl(o.kit?.pole), hull: lvl(o.kit?.hull) } }; } catch { /* a damaged save starts afresh */ } }
  private save() { try { this.store?.setItem(KEY, JSON.stringify(this.s)); } catch { /* private window: it lasts until the page is closed */ } }
  /** At dawn you keep everything you found. If the marsh won, half of it is lost with the boat. */
  bring(found: number, won: boolean) { const n = won ? found : Math.ceil(found / 2); this.s.scrap += n; this.save(); return n; }
  price(p: Part) { return PRICE[this.s.kit[p]] ?? null; }
  buy(p: Part) { const c = this.price(p); if (c == null || this.s.scrap < c) return false; this.s.scrap -= c; this.s.kit = { ...this.s.kit, [p]: this.s.kit[p] + 1 }; this.save(); return true; }
}
