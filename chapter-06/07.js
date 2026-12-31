const secp256k1 = require("@savingsatoshi/secp256k1js");
const { randomBytes } = require("crypto");
const { createHash } = require("crypto");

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
