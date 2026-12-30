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
}
