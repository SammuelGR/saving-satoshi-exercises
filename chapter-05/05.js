// Vanderpoole's signature
const vpSig = "H4vQbVD0pLK7pkzPto8BHourzsBrHMB3Qf5oYVmr741pPwdU2m6FaZZmxh4ScHxFoDelFC9qG0PnAUl5qMFth8k=";

function decode_sig(vpSig) {
  // Decode a base64-encoded signature string into its ECDSA signature elements r and s, returned as an array of integers.
  // Remember to throw away the first byte of metadata from the signature string!
  const decoded = Buffer.from(vpSig, "base64").subarray(1);

  const r = BigInt(`0x${decoded.subarray(0, 32).toString("hex")}`);
  const s = BigInt(`0x${decoded.subarray(32).toString("hex")}`);

  return [r, s];
}

console.log(decode_sig(vpSig));
