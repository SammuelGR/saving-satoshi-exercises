const bech32 = require("@savingsatoshi/bech32js");

const compressedPublicKeyHash = Buffer.from("577d61711318f9af652c5bed434cacee4c2a32a0", "hex");

// Insert checksum and metadata, encode using bech32 and return a string
// See the library source code for the exact API.
// https://github.com/saving-satoshi/bech32js/blob/main/bech32.js
function hashToAddress(hash) {
  return bech32.encode("tb", 0, hash);
}

console.log(hashToAddress(compressedPublicKeyHash));
// tb1q2a7kzugnrru67efvt0k5xn9vaexz5v4q4nd0j9
