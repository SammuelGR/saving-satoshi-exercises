const path = require("path");
process.chdir(path.dirname(require.resolve("@savingsatoshi/bitcoin_rpcjs")));

const Bitcoinrpc = require("@savingsatoshi/bitcoin_rpcjs");
const Bitcoin = new Bitcoinrpc();
const BLOCK_HASH = "dab5708b1b3db05407e35b2004156d74f7bb5bed7f677743945cac1465b5838f";
const TX_HASH = "7bd09aa3b4795be2839d9159edff0811d6d4ec5a64abd81c0da1e73ab00bf520";

// First we need to find the block associated with the corresponding tx hash
// build a function that will call getTxFee when it finds a transaction with the correct TX_HASH
// this is the function that we will call for validation
const getBlockTxFee = () => {
  let block = Bitcoin.rpc("getblock", BLOCK_HASH);
  // YOUR CODE HERE
  const txs = new Map(block.txs.map((tx) => [tx.txid, tx]));

  return getTxFee(txs.get(TX_HASH));
};

// Now let's find the miner's fee for this transaction.
// with the transaction from above determine the fee paid to miners
const getTxFee = (tx) => {
  let fee = 0;
  // YOUR CODE HERE
  tx.inputs.forEach((input) => (fee += input.value));
  tx.outputs.forEach((output) => (fee -= output.value));
  return fee;
};

// debug
console.log(getBlockTxFee());
