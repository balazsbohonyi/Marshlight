// Packs two photographed HDR skies for the game: node tools/skies.mjs <folder with night.hdr and dawn.hdr>
// Only the half above the horizon is kept. Each colour is stored as (c / top)^(1/2.5), so eight bits hold the bright sun and the faint stars.
// Needs ImageMagick for the last step. Sources: Poly Haven "Rogland Clear Night" and "Belfast Sunset (Pure Sky)", 4k, CC0.
import fs from 'fs'; import { execFileSync } from 'child_process'; import path from 'path';
const dir = process.argv[2], W = 4096, H = 1024;
/** Radiance file to plain numbers: run length coded scanlines, one shared exponent per pixel. */
function read(f) {
  const b = fs.readFileSync(f); let p = b.indexOf('\n\n') + 2, e = b.indexOf('\n', p); const [, h, , w] = b.toString('latin1', p, e).split(' ').map(Number); p = e + 1; const o = new Float32Array(w * h * 3), row = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) { p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = b[p++]; if (n > 128) { n -= 128; const v = b[p++]; while (n--) row[c * w + x++] = v; } else while (n--) row[c * w + x++] = b[p++]; } for (let x = 0; x < w; x++) { const k = Math.pow(2, row[3 * w + x] - 136); for (let c = 0; c < 3; c++) o[(y * w + x) * 3 + c] = row[c * w + x] * k; } }
  return { w, h, d: o };
}
const lum = (d, i) => d[i] * .2126 + d[i + 1] * .7152 + d[i + 2] * .0722;
function pack(name, turn, look, avg, top) {
  const { w, h, d } = read(path.join(dir, name + '.hdr')); if (w !== W || h !== W / 2) throw new Error('expected a 4k sky'); let s = 0, n = 0; for (let y = 0; y < H; y++) { const k = Math.sin((H - .5 - y) / H * Math.PI / 2), a = Math.cos((H - .5 - y) / H * Math.PI / 2); if (name === 'night' && k < .25) continue; for (let x = 0; x < W; x += 2) { s += Math.min(lum(d, (y * W + x) * 3), 1e3) * a; n += a; } }
  const g = avg / (s / n), sh = Math.round(turn(d) * W), out = Buffer.alloc(W * H * 3), rnd = () => Math.random() - .5; let hi = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + (x - sh + W * 2) % W) * 3, c = look([d[i] * g, d[i + 1] * g, d[i + 2] * g]), o = (y * W + x) * 3; for (let k = 0; k < 3; k++) { if (c[k] > top) hi++; out[o + k] = Math.max(0, Math.min(255, Math.round(255 * Math.pow(Math.min(1, Math.max(0, c[k]) / top), .4) + rnd() * .8))); } }
  const t = path.join(dir, name + '.ppm'); fs.writeFileSync(t, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), out])); fs.mkdirSync('public/sky', { recursive: true }); execFileSync('magick', [t, '-quality', name === 'night' ? '93' : '96', `public/sky/${name}.webp`]); console.log(name, 'gain', g.toExponential(2), 'turned', sh, 'clipped', hi, (fs.statSync(`public/sky/${name}.webp`).size / 1e6).toFixed(2) + ' MB');
}
// the night keeps a little of its colour and leans towards blue, like the old painted sky it replaces
pack('night', () => -.02, c => { const l = c[0] * .2126 + c[1] * .7152 + c[2] * .0722; return [l * .62 * .6 + c[0] * .30, l * .92 * .6 + c[1] * .38, l * 1.50 * .6 + c[2] * .52]; }, .040, 1.6);
// the dawn is turned until its sun stands where the light of the game comes from
pack('dawn', d => { let m = 0, a = 0; const c = new Float64Array(W); for (let y = H - 200; y < H; y++) for (let x = 0; x < W; x++) c[x] += lum(d, (y * W + x) * 3); for (let x = 0; x < W; x++) { let q = 0; for (let k = -30; k <= 30; k++) q += c[(x + k + W) % W]; if (q > m) { m = q; a = x; } } return .5 + Math.atan2(.3, .86) / 2 / Math.PI - a / W; }, c => c, .42, 9);
