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
