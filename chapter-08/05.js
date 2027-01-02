const path = require("path");
process.chdir(path.dirname(require.resolve("@savingsatoshi/bitcoin_rpcjs")));

const Bitcoinrpc = require("@savingsatoshi/bitcoin_rpcjs");
const Bitcoin = new Bitcoinrpc();

const getTxFee = (tx) => {
  let fee = 0;

  tx.inputs.forEach((input) => (fee += input.value));
  tx.outputs.forEach((output) => (fee -= output.value));
  return fee;
};

function getSubsidy(height) {
  const STEP = 210_000;
  const INITIAL_REWARD = 5_000_000_000;

  return Math.floor(INITIAL_REWARD / 2 ** Math.floor(height / STEP));
}

function validateBlock(block) {
  const coinbase = block.txs[0];
  const txs = block.txs.slice(1);

  let validReward = getSubsidy(block.height);
  txs.forEach((tx) => (validReward += getTxFee(tx)));

  const candidateReward = -getTxFee(coinbase);

  return validReward === candidateReward;
}
