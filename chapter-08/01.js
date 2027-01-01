const path = require("path");
process.chdir(path.dirname(require.resolve("@savingsatoshi/bitcoin_rpcjs")));

const Bitcoinrpc = require("@savingsatoshi/bitcoin_rpcjs");
const Bitcoin = new Bitcoinrpc();
// https://github.com/saving-satoshi/bitcoin_rpcjs/blob/master/bitcoin_rpc.js

// console.log(Bitcoin.rpc("help"));
console.log(Bitcoin.rpc("getinfo").difficulty);
