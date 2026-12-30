const assert = require("assert");
const bech32 = require("@savingsatoshi/bech32js");
// Use the bech32 library to find the version and data components from the address
// See the library source code for the exact definition
// https://github.com/saving-satoshi/bech32js/blob/main/bech32.js

class Output {
  constructor() {
    this.value = 0;
    this.witness_version = 0;
    this.witness_data = Buffer.alloc(0);
  }

  static from_options(addr, value) {
    assert(Number.isInteger(value));
    const self = new this();

    const decodedAddr = bech32.decode("bc", addr);
    self.witness_version = decodedAddr.version;
    self.witness_data = Buffer.from(decodedAddr.program);

    self.value = value;

    return self;
  }

  serialize() {
    const witness_data_length = this.witness_data.byteLength;

    const buf = Buffer.alloc(8 + 1 + 1 + 1 + witness_data_length);

    buf.writeBigUInt64LE(BigInt(this.value), 0); // value
    buf.writeUInt8(1 + 1 + witness_data_length, 8); // length
    buf.writeUInt8(this.witness_version, 9); // version
    buf.writeUInt8(witness_data_length, 10); // length
    this.witness_data.copy(buf, 11); // index

    return buf;
  }
}

// debug
const newOutput = Output.from_options("bc1qgghq08syehkym52ueu9nl5x8gth23vr8hurv9dyfcmhaqk4lrlgs28epwj", 123);
console.log(newOutput);
