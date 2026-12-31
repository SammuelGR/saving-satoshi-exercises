const crypto = require("crypto");

function msg_to_integer(msg) {
  // Given a hex string to sign, convert that string to a Buffer of bytes,
  // double-SHA256 the bytes and then return a BigInt() from the 32-byte digest.
  const firstHash = crypto.hash("sha256", Buffer.from(msg, "hex"));
  const secondHash = crypto.hash("sha256", Buffer.from(firstHash, "hex"));

  return BigInt(`0x${secondHash}`);
}

console.log(msg_to_integer("123123123"));
