const secp256k1 = require("@savingsatoshi/secp256k1js");
const { randomBytes } = require("crypto");
const { createHash } = require("crypto");
const assert = require("assert");
const bech32 = require("@savingsatoshi/bech32js");

class Witness {
  constructor() {
    this.items = [];
  }

  push_item(data) {
    const item = Buffer.from(data);
    this.items.push({ length: item.byteLength, data: item });
  }

  serialize() {
    const count = this.items.length;
    let itemsSize = 0;
    this.items.forEach((item) => (itemsSize += item.length));

    const buf = Buffer.alloc(1 + count + itemsSize);

    buf.writeUInt8(count, 0);

    let lastOffset = 1;

    for (let i = 0; i < count; i++) {
      const item = this.items[i];

      buf.writeUInt8(item.length, lastOffset);
      lastOffset++;

      item.data.copy(buf, lastOffset);
      lastOffset += item.data.byteLength;
    }

    return buf;
  }
}

class Transaction {
  constructor() {
    this.version = 2;
    this.flags = Buffer.from("0001", "hex");
    this.inputs = [];
    this.outputs = [];
    this.witnesses = [];
    this.locktime = 0;
  }
  serialize() {
    let size = 4 + 2 + 1 + 1 + 4;

    this.inputs.forEach((input) => (size += input.serialize().byteLength));
    this.outputs.forEach((output) => (size += output.serialize().byteLength));
    this.witnesses.forEach((witness) => (size += witness.serialize().byteLength));

    const buf = Buffer.alloc(size);

    buf.writeUInt32LE(this.version, 0);
    this.flags.copy(buf, 4);

    buf.writeUInt8(this.inputs.length, 6);
    let lastOffset = 7;

    for (const input of this.inputs) {
      const serializedData = input.serialize();
      serializedData.copy(buf, lastOffset);
      lastOffset += serializedData.byteLength;
    }

    buf.writeUInt8(this.outputs.length, lastOffset);
    lastOffset++;

    for (const output of this.outputs) {
      const serializedData = output.serialize();
      serializedData.copy(buf, lastOffset);
      lastOffset += serializedData.byteLength;
    }

    for (const witness of this.witnesses) {
      const serializedData = witness.serialize();
      serializedData.copy(buf, lastOffset);
      lastOffset += serializedData.byteLength;
    }

    buf.writeUInt32LE(this.locktime, lastOffset);

    return buf;
  }

  digest(input_index) {
    const sighash = 1;
    let bufOffset = 0;
    const input = this.inputs[input_index];

    const buf = Buffer.alloc(4 + 32 + 32 + 36 + input.scriptcode.byteLength + 8 + 4 + 32 + 4 + 4);

    buf.writeUInt32LE(this.version, (bufOffset += 0));

    const outpointHash = createHash("sha256");
    const sequenceHash = createHash("sha256");

    this.inputs.forEach((inputItem) => {
      outpointHash.update(inputItem.outpoint.serialize());

      const sequence = Buffer.alloc(4);
      sequence.writeUInt32LE(inputItem.sequence);
      sequenceHash.update(sequence);
    });

    const firstHashOutpoint = outpointHash.digest();
    const secondHashOutpoint = createHash("sha256").update(firstHashOutpoint).digest();

    secondHashOutpoint.copy(buf, (bufOffset += 4));

    const firstHashSequence = sequenceHash.digest();
    const secondHashSequence = createHash("sha256").update(firstHashSequence).digest();

    secondHashSequence.copy(buf, (bufOffset += 32));

    input.outpoint.serialize().copy(buf, (bufOffset += 32));

    input.scriptcode.copy(buf, (bufOffset += 36));

    buf.writeBigUInt64LE(BigInt(input.value), (bufOffset += input.scriptcode.byteLength));

    buf.writeUInt32LE(input.sequence, (bufOffset += 8));

    const outputHash = createHash("sha256");

    this.outputs.forEach((outputItem) => {
      outputHash.update(outputItem.serialize());
    });

    const firstHashOutput = outputHash.digest();
    const secondHashOutput = createHash("sha256").update(firstHashOutput).digest();

    secondHashOutput.copy(buf, (bufOffset += 4));

    buf.writeUInt32LE(this.locktime, (bufOffset += 32));

    buf.writeUInt32LE(sighash, (bufOffset += 4));

    const messageHash = createHash("sha256");

    const firstHashMessage = messageHash.update(buf).digest();
    const secondHashMessage = createHash("sha256").update(firstHashMessage).digest();

    return secondHashMessage;
  }

  compute_input_signature(index, key) {
    assert(typeof key === "bigint");
    assert(Number.isInteger(index));
    // Helper function:
    // Find modular multiplicative inverse using Extended Euclidean Algorithm
    function invert(value, modulus = secp256k1.ORDER) {
      let x0 = 0n;
      let x1 = 1n;
      let a = value;
      let m = modulus;

      while (a > 1n) {
        const q = a / m;
        let t = m;
        m = a % m;
        a = t;
        t = x0;
        x0 = x1 - q * x0;
        x1 = t;
      }

      if (x1 < 0n) x1 += modulus;
      return x1;
    }
    // k = random integer in [1, n-1]
    // R = G * k
    // r = x(R) mod n
    // s = (r * a + m) / k mod n
    // Extra Bitcoin rule from BIP 146
    // https://github.com/bitcoin/bips/blob/master/bip-0146.mediawiki#user-content-LOW_S
    //   s = -s mod n, if s > n / 2
    // return (r, s)
    const m = BigInt("0x" + this.digest(index).toString("hex"));

    let k, R, r;

    do {
      do {
        k = BigInt("0x" + randomBytes(32).toString("hex"));
      } while (k < 1n || k > secp256k1.ORDER - 1n);

      R = secp256k1.G.mul(k);
      r = R.x.val % secp256k1.ORDER;
    } while (r == 0n);

    let s = (invert(k) * (r * key + m)) % secp256k1.ORDER;

    if (s > secp256k1.ORDER / 2n) s = secp256k1.ORDER - s;
    return [r, s];
  }

  sign_input(index, priv, pub, sighash = 1) {
    // Represent in DER format. The byte representations of r and s have
    // length rounded up (255 bits becomes 32 bytes and 256 bits becomes 33 bytes).
    // See BIP 66
    // https://github.com/bitcoin/bips/blob/master/bip-0066.mediawiki
    const der_int = (n) => {
      const bit_length = n.toString(2).length;
      const byte_length = parseInt((bit_length + 8) / 8);
      const padded_hex = n.toString(16).padStart(byte_length * 2, "0");
      return Buffer.from(padded_hex, "hex");
    };
    const encode_der = (r, s) => {
      const rb = der_int(r);
      const sb = der_int(s);
      let buf = Buffer.from([0x30, 4 + rb.length + sb.length, 2, rb.length]);
      buf = Buffer.concat([buf, rb]);
      buf = Buffer.concat([buf, Buffer.from([2, sb.length])]);
      buf = Buffer.concat([buf, sb]);
      return buf;
    };
    const [r, s] = this.compute_input_signature(index, priv);

    const DER = encode_der(r, s);
    const signature = Buffer.concat([DER, Buffer.from([sighash])]);

    const witness = new Witness();
    witness.push_item(signature);
    witness.push_item(pub);

    this.witnesses.push(witness);
  }
}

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

// UTXO from the "The unspent UTXO" lesson (mining pool payout)
const txid = "8a081631c920636ed71f9de5ca24cb9da316c2653f4dc87c9a1616451c53748e";
const vout = 1;
const value = 161000000;

// From chapter 4 (we will reuse address for change)
const priv = 0x93485bbe0f0b2810937fc90e8145b2352b233fbd3dd7167525401dd30738503en;
const compressed_pub = Buffer.from("038cd0455a2719bf72dc1414ef8f1675cd09dfd24442cb32ae6e8c8bbf18aaf5af", "hex");
const pubkey_hash = "b234aee5ee74d7615c075b4fe81fd8ace54137f2";
const addr = "bc1qkg62ae0wwntkzhq8td87s87c4nj5zdlj2ga8j7";

// Explained in the "Build the transaction digest" lesson
const scriptcode = "1976a914" + pubkey_hash + "88ac";

const tx = new Transaction();

const txInput = Input.from_output(txid, vout, value, Buffer.from(scriptcode, "hex"));
tx.inputs.push(txInput);

const txOutput1 = Output.from_options("bc1qgghq08syehkym52ueu9nl5x8gth23vr8hurv9dyfcmhaqk4lrlgs28epwj", 100_000_000); // to Mika
const txOutput2 = Output.from_options(addr, 60_999_000); // tx change

tx.outputs.push(...[txOutput1, txOutput2]);

tx.sign_input(0, priv, compressed_pub, 1);

console.log(tx.serialize().toString("hex"));
