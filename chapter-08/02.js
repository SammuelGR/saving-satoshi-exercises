const path = require("path");
process.chdir(path.dirname(require.resolve("@savingsatoshi/bitcoin_rpcjs")));

const Bitcoinrpc = require("@savingsatoshi/bitcoin_rpcjs");
const Bitcoin = new Bitcoinrpc();

const CODE_CHALLENGE_2_HEIGHT = 6929996;
let txCount = Infinity;

const getBlockHeight = (height) => {
  let blockHash = "";

  const candidatesBlockHashes = Bitcoin.rpc("getblocksbyheight", height);

  for (const hash of candidatesBlockHashes) {
    const block = Bitcoin.rpc("getblock", hash);

    if (block.txs.length < txCount) {
      txCount = block.txs.length;
      blockHash = hash;
    }
  }

  return blockHash;
};

console.log(getBlockHeight(CODE_CHALLENGE_2_HEIGHT));
