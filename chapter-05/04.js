const crypto = require("crypto");
// Provided by Vanderpoole
let text = "I am Vanderpoole and I have control of the private key Satoshi\n";
text += "used to sign the first-ever Bitcoin transaction confirmed in block #170.\n";
text += "This message is signed with the same private key.";

function encode_message(text) {
  // Given an ascii-encoded text message, serialize a byte array
  // with the Bitcoin protocol prefix string followed by the text
  // and both components preceded by a length byte.
  // Returns a 32-byte hex value.
  const prefix = Buffer.from("Bitcoin Signed Message:\n", "ascii");
  const prefixSize = Buffer.from([prefix.byteLength]);

  const textBuff = Buffer.from(text, "ascii");
  const textBuffSize = Buffer.from([textBuff.byteLength]);

  const template = Buffer.concat([prefixSize, prefix, textBuffSize, textBuff]);

  return crypto.hash("sha256", crypto.hash("sha256", template, "buffer"));
}

console.log(encode_message(text));
