const crypto = require("crypto");

const key = "03482249845962ff48ba800cfb5aefc6aa9999df14887e483101a16c136818f903";

// Get the sha256 digest of the compressed public key.
// Then get the ripemd160 digest of that sha256 hash
// Return 20-byte array
function hashCompressed(compressedPublicKey) {
  const hashedSha256 = crypto.hash("sha256", Buffer.from(compressedPublicKey, "hex"));
  const hashedRipemd160 = crypto.hash("ripemd160", Buffer.from(hashedSha256, "hex"));

  return hashedRipemd160;
}

console.log(hashCompressed(key));
