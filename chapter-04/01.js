const secp256k1 = require("@savingsatoshi/secp256k1js");
// Multiply the private key by the ECDSA generator point G to
// produce a new curve point which is the public key.
// Return that curve point (also known as a group element)
// which will be an instance of secp256k1.GE
// See the library source code for the exact definition
// https://github.com/saving-satoshi/secp256k1js/blob/main/secp256k1.js
const G = secp256k1.G;

function privateKeyToPublicKey(privateKey) {
  const pkInt = BigInt(`0x${privateKey}`);

  return G.mul(pkInt);
}
