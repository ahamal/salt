// Bytes in and out: a writer that grows as needed and a reader over what arrived. Little-endian.
// Nothing here knows what a message means; src/net/protocol.ts does.

export class Writer {
  buf: Uint8Array;
  dv: DataView;
  n = 0;
  constructor(size = 2048) { this.buf = new Uint8Array(size); this.dv = new DataView(this.buf.buffer); }
  reset(): this { this.n = 0; return this; }
  private need(k: number) {
    if (this.n + k <= this.buf.length) return;
    const nb = new Uint8Array(Math.max(this.buf.length * 2, this.n + k));
    nb.set(this.buf.subarray(0, this.n));
    this.buf = nb; this.dv = new DataView(nb.buffer);
  }
  u8(v: number): this { this.need(1); this.buf[this.n++] = v & 255; return this; }
  i8(v: number): this { this.need(1); this.dv.setInt8(this.n++, v); return this; }
  u16(v: number): this { this.need(2); this.dv.setUint16(this.n, v & 0xffff, true); this.n += 2; return this; }
  i16(v: number): this { this.need(2); this.dv.setInt16(this.n, v, true); this.n += 2; return this; }
  u24(v: number): this { this.need(3); this.buf[this.n++] = v & 255; this.buf[this.n++] = (v >> 8) & 255; this.buf[this.n++] = (v >> 16) & 255; return this; }
  u32(v: number): this { this.need(4); this.dv.setUint32(this.n, v >>> 0, true); this.n += 4; return this; }
  i32(v: number): this { this.need(4); this.dv.setInt32(this.n, v | 0, true); this.n += 4; return this; }
  f32(v: number): this { this.need(4); this.dv.setFloat32(this.n, v, true); this.n += 4; return this; }
  /** A whole number of any size (0 and up) in as few bytes as it needs: seven bits a byte. */
  varint(v: number): this {
    v = v >>> 0;
    while (v > 127) { this.u8((v & 127) | 128); v >>>= 7; }
    return this.u8(v);
  }
  bytes(b: Uint8Array): this { this.need(b.length); this.buf.set(b, this.n); this.n += b.length; return this; }
  str(s: string): this {
    const b = ENC.encode(s);
    this.varint(b.length); return this.bytes(b);
  }
  /** Go back and write a u16 where room was left for it. */
  patch16(at: number, v: number) { this.dv.setUint16(at, v & 0xffff, true); }
  /** A copy of what has been written (the writer can then be reused). */
  done(): Uint8Array { return this.buf.slice(0, this.n); }
}

export class Reader {
  dv: DataView;
  n = 0;
  constructor(public buf: Uint8Array) { this.dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); }
  get left(): number { return this.buf.length - this.n; }
  u8(): number { return this.dv.getUint8(this.n++); }
  i8(): number { return this.dv.getInt8(this.n++); }
  u16(): number { const v = this.dv.getUint16(this.n, true); this.n += 2; return v; }
  i16(): number { const v = this.dv.getInt16(this.n, true); this.n += 2; return v; }
  u24(): number { const v = this.buf[this.n] | (this.buf[this.n + 1] << 8) | (this.buf[this.n + 2] << 16); this.n += 3; return v; }
  u32(): number { const v = this.dv.getUint32(this.n, true); this.n += 4; return v; }
  i32(): number { const v = this.dv.getInt32(this.n, true); this.n += 4; return v; }
  f32(): number { const v = this.dv.getFloat32(this.n, true); this.n += 4; return v; }
  varint(): number {
    let v = 0, s = 0;
    for (;;) { const b = this.u8(); v |= (b & 127) << s; if (b < 128) break; s += 7; }
    return v >>> 0;
  }
  bytes(k: number): Uint8Array { const b = this.buf.subarray(this.n, this.n + k); this.n += k; return b; }
  str(): string { return DEC.decode(this.bytes(this.varint())); }
}

const ENC = new TextEncoder(), DEC = new TextDecoder();
