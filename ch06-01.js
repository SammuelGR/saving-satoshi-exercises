import assert from "assert";
// const assert = require("assert");

class Outpoint {
  constructor(txid, index) {
    assert(Buffer.isBuffer(txid));
    assert(txid.length === 32);
    assert(Number.isInteger(index));
    this.txid = txid;
    this.index = index;
  }

  serialize() {
    const buf = Buffer.alloc(36);
    this.txid.copy(buf, 0);
    buf.writeUInt32LE(this.index, 32);
    return buf;
  }
}

class Input {
  constructor() {
    this.outpoint = null;
    this.script = Buffer.alloc(0);
    this.sequence = 0xffffffff;
    this.value = 0;
    this.scriptcode = Buffer.alloc(0);
  }

  static from_output(txid, vout, value, scriptcode) {
    const self = new this();

    const reversedTxid = Buffer.from(txid, "hex").reverse();
    const outpoint = new Outpoint(reversedTxid, vout);
    self.outpoint = outpoint;

    self.value = value;
    self.scriptcode = scriptcode;

    return self;
  }

  serialize() {
    const buf = Buffer.alloc(41);
    this.outpoint.serialize().copy(buf, 0);
    buf.writeInt8(0, 36);
    buf.writeUInt32LE(this.sequence, 37);

    return buf;
  }
}
