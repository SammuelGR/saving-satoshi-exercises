function getSubsidy(height) {
  const STEP = 210_000;
  const INITIAL_REWARD = 5_000_000_000;

  return Math.floor(INITIAL_REWARD / 2 ** Math.floor(height / STEP));
}

// debug
console.log(getSubsidy(777)); // 50
console.log(getSubsidy(209_999)); // 50
console.log(getSubsidy(210_000)); // 25
console.log(getSubsidy(419_999)); // 25
console.log(getSubsidy(420_000)); // 12.5
console.log(getSubsidy(629_999)); // 12.5
console.log(getSubsidy(630_000)); // 6.25
console.log(getSubsidy(210_000 * 33 - 1)); // 1
console.log(getSubsidy(210_000 * 33)); // 0
