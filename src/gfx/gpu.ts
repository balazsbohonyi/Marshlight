/** Times parts of a frame on the graphics chip. Development only (?gpu). */
export class GpuTimer {
  ext: any; on = false; pend: { q: WebGLQuery; n: string }[] = []; ms: Record<string, number> = {}; gl: WebGL2RenderingContext; open = false;
  constructor(gl: WebGLRenderingContext | WebGL2RenderingContext) { this.gl = gl as WebGL2RenderingContext; this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); }
  begin(n: string) { if (!this.on || !this.ext) return; this.end(); const q = this.gl.createQuery()!; this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.pend.push({ q, n }); this.open = true; }
  end() { if (this.open) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.open = false; } }
  poll() { const g = this.gl; while (this.pend.length > (this.open ? 1 : 0)) { const p = this.pend[0]; if (!g.getQueryParameter(p.q, g.QUERY_RESULT_AVAILABLE)) break; const v = g.getQueryParameter(p.q, g.QUERY_RESULT) / 1e6; g.deleteQuery(p.q); this.pend.shift(); this.ms[p.n] = this.ms[p.n] == null ? v : this.ms[p.n] * .95 + v * .05; } }
}
