const uncompressedKey = [
  "482249845962ff48ba800cfb5aefc6aa9999df14887e483101a16c136818f903",
  "f31c683af1f36e0f089f1ec1c96bdca404c4631b7cb5c6ad3b0863f0d994c3ff",
];

// Determine if the y coordinate is even or odd and prepend the
// corresponding header byte to the x coordinate.
// Return a hex string
function compressPublicKey(publicKey) {
  const header_byte = {
    y_is_even: "02",
    y_is_odd: "03",
  };

  const y = BigInt(`0x${uncompressedKey[1]}`);

  const header = header_byte[y % 2n == 0n ? "y_is_even" : "y_is_odd"];

  return `${header}${uncompressedKey[0]}`;
}

console.log(compressPublicKey());
