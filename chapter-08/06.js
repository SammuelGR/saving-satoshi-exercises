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

const showtime = () => {
  const initialHeight = 6929850;
  const tipHeight = Bitcoin.rpc("getinfo").blocks;

  const validHashes = new Set();
  const invalidHashes = new Set();
  const blocksMap = new Map();

  for (let i = initialHeight; i <= tipHeight; i++) {
    const blocks = Bitcoin.rpc("getblocksbyheight", i);

    blocks.forEach((hash) => {
      const block = Bitcoin.rpc("getblock", hash);
      blocksMap.set(hash, block);

      if (i == initialHeight) {
        validHashes.add(hash);
      } else {
        if (validateBlock(block) && validHashes.has(block.prev)) {
          validHashes.add(hash);
        } else {
          invalidHashes.add(hash);
        }
      }
    });
  }

  const chain = [Array.from(validHashes).reverse()[0]];
  let currBlock = blocksMap.get(chain[0]);
  do {
    const parent = currBlock.prev;
    chain.push(parent);
    currBlock = blocksMap.get(parent);
  } while (currBlock.height > initialHeight);

  return { valid: chain.reverse(), invalid: Array.from(invalidHashes) };
};

// debug
console.log(showtime());
