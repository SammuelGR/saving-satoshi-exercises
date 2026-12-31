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
}
