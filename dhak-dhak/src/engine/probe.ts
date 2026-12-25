/* Which picture can this phone really draw into? Some say yes to very bright light and then show nothing, others know it
   but cannot smooth its edges. So every way is tried out once on a tiny picture: paint, smooth, read it back. */
export type Canvas = { /** light brighter than white */ hdr: boolean; /** points per pixel, for smooth edges */ samples: number; /** ten bits for every colour instead of eight */ ten: boolean };

export function probe(g: WebGL2RenderingContext): Canvas {
  const bright = !!(g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float"));
  const ways: Canvas[] = [{ hdr: true, samples: 4, ten: false }, { hdr: true, samples: 0, ten: false }, { hdr: false, samples: 4, ten: true }, { hdr: false, samples: 0, ten: true }, { hdr: false, samples: 4, ten: false }];
  for (const w of ways) if ((bright || !w.hdr) && works(g, w)) return w;
  return { hdr: false, samples: 0, ten: false };
}

function works(g: WebGL2RenderingContext, { hdr, samples, ten }: Canvas) {
  const S = 8, format = hdr ? g.RGBA16F : ten ? g.RGB10_A2 : g.RGBA8, trash: (() => void)[] = [];
  const buffer = (f: number, at: number) => { const r = g.createRenderbuffer(); trash.push(() => g.deleteRenderbuffer(r)); g.bindRenderbuffer(g.RENDERBUFFER, r); if (samples) g.renderbufferStorageMultisample(g.RENDERBUFFER, samples, f, S, S); else g.renderbufferStorage(g.RENDERBUFFER, f, S, S); g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, r); };
  const frame = () => { const f = g.createFramebuffer(); trash.push(() => g.deleteFramebuffer(f)); g.bindFramebuffer(g.FRAMEBUFFER, f); return f; }, whole = () => g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE;
  try {
    for (let i = 0; i < 8 && g.getError(); i++);
    if (samples) { const can = g.getInternalformatParameter(g.RENDERBUFFER, format, g.SAMPLES) as Int32Array | null; if (!can || !Array.from(can).some((n) => n >= samples)) return false; }
    const t = g.createTexture(); trash.push(() => g.deleteTexture(t)); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, format, S, S);
    const flat = frame(); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); if (!samples) buffer(g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT); if (!whole()) return false;
    let from = flat; if (samples) { from = frame(); buffer(format, g.COLOR_ATTACHMENT0); buffer(g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT); if (!whole()) return false; }
    g.disable(g.SCISSOR_TEST); g.colorMask(true, true, true, true); g.clearColor(.5, hdr ? 3 : .25, .75, 1); g.clear(g.COLOR_BUFFER_BIT);
    if (samples) { g.bindFramebuffer(g.READ_FRAMEBUFFER, from); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, flat); g.blitFramebuffer(0, 0, S, S, 0, 0, S, S, g.COLOR_BUFFER_BIT, g.NEAREST); }
    if (g.getError()) return false;
    g.bindFramebuffer(g.FRAMEBUFFER, flat); let r: ArrayLike<number>;
    if (hdr) { const a = new Float32Array(4); g.readPixels(3, 3, 1, 1, g.RGBA, g.FLOAT, a); r = a; }
    else if (ten) { const a = new Uint32Array(1); g.readPixels(3, 3, 1, 1, g.RGBA, g.UNSIGNED_INT_2_10_10_10_REV, a); r = [(a[0] & 1023) / 1023, ((a[0] >>> 10) & 1023) / 1023]; }
    else { const a = new Uint8Array(4); g.readPixels(3, 3, 1, 1, g.RGBA, g.UNSIGNED_BYTE, a); r = [a[0] / 255, a[1] / 255]; }
    if (g.getError()) return true; // it can be painted, it only does not like to be read
    return Math.abs(r[0] - .5) < .02 && Math.abs(r[1] - (hdr ? 3 : .25)) < .05;
  } catch { return false; } finally { g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindRenderbuffer(g.RENDERBUFFER, null); g.bindTexture(g.TEXTURE_2D, null); g.clearColor(0, 0, 0, 0); trash.forEach((f) => f()); }
}
