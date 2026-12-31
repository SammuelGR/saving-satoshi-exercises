const json = require("./mempool.json");

class MempoolTransaction {
  constructor(json) {
    this.txid = json.txid;
    this.weight = json.weight;
    this.fee = json.fee;
    this.parents = json.parents;
  }
}

// Fix this!
function assembleBlock(mempool) {
  const MAX_WEIGHT = 4_000_000;
  const block = [];

  const sortedMempool = mempool.toSorted((a, b) => b.fee / b.weight - a.fee / a.weight);
  const mempoolMap = new Map(sortedMempool.map((tx) => [tx.txid, tx]));
  const storedTxs = new Set();

  let i = 0,
    currentWeight = 0;

  const pushTx = (txid) => {
    const tx = mempoolMap.get(txid);

    if (storedTxs.has(tx.txid)) return;

    if (tx.parents.length > 0) {
      for (const parent of tx.parents) {
        pushTx(parent);

        if (!storedTxs.has(parent)) return;
      }
    }

    if (tx.weight + currentWeight > MAX_WEIGHT) return;
    block.push(txid);
    storedTxs.add(txid);
    currentWeight += tx.weight;
  };

  do {
    const tx = sortedMempool[i];

    if (tx.weight + currentWeight > MAX_WEIGHT || storedTxs.has(tx.txid)) {
      i++;
      continue;
    }

    pushTx(tx.txid);
    i++;
  } while (currentWeight <= MAX_WEIGHT && i < sortedMempool.length);
  return block;
}

function importMempoolFromJson(json) {
  const mempool = [];
  for (const tx of json) {
    mempool.push(new MempoolTransaction(tx));
  }
  return mempool;
}

function run() {
  const mempool = importMempoolFromJson(json);
  const block = assembleBlock(mempool);
  return block;
}

//debug
run();
// console.log(run());
