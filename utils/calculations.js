// Calculation log for debugging purposes
const MAX_LOGS = 1000;
let calculationLog = [];

const addLog = (log) => {
  calculationLog.push(log);

  if (calculationLog.length > MAX_LOGS) {
    calculationLog.shift(); // remove oldest
  }
};

/**
 * Calculate the total investment amount based on shares and price per share
 */
const calculateInvestmentAmount = (shares, pricePerShare) => {
  const amount = shares * pricePerShare;

  // calculationLog.push({
  //   type: 'investment',
  //   shares,
  //   pricePerShare,
  //   result: amount,
  //   timestamp: new Date()
  // });
  addLog({
    type: "investment",
    shares,
    pricePerShare,
    result: amount,
    timestamp: new Date(),
  });

  return Math.round(amount * 100) / 100;
};

/**
 * Calculate the return on investment
 */
const calculateROI = (investedAmount, currentValue) => {
  const roi = ((currentValue - investedAmount) / investedAmount) * 100;

  // calculationLog.push({
  //   type: 'roi',
  //   investedAmount,
  //   currentValue,
  //   result: roi,
  //   timestamp: new Date()
  // });
  addLog({
    type: "roi",
    investedAmount,
    currentValue,
    result: amount,
    timestamp: new Date(),
  });

  return Math.round(roi * 100) / 100;
};

/**
 * Calculate distribution amount per share
 */
const calculateDistributionPerShare = (totalDistribution, totalShares) => {
  const perShare = totalDistribution / totalShares;

  // calculationLog.push({
  //   type: "distribution",
  //   totalDistribution,
  //   totalShares,
  //   result: perShare,
  //   timestamp: new Date(),
  // });
  addLog({
    type: "distribution",
    totalDistribution,
    totalShares,
    result: perShare,
    timestamp: new Date(),
  });

  return perShare;
};

/**
 * Get calculation logs (for debugging)
 */
const getCalculationLogs = () => {
  return calculationLog;
};

module.exports = {
  calculateInvestmentAmount,
  calculateROI,
  calculateDistributionPerShare,
  getCalculationLogs,
};
