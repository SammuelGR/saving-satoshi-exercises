const crypto = require("crypto");

// Create a program that finds a sha256 hash starting with 5 zeroes.
// To submit your answer, return it from the function.

function findHashFromNonce(nonce) {
  let inc = 0;

  for (;;) {
    let nonceStr = String(Number(nonce) + inc);
    let hash = crypto.hash("sha256", nonceStr);

    if (hash.slice(0, 5) === "00000") return nonceStr;

    inc++;
  }
}

console.log(findHashFromNonce(77777777));
