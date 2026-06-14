/** Virtual brokerage uses INR as the native currency. */
export const INITIAL_VIRTUAL_CASH = 8300000; // ₹83,00,000

export const formatINR = (amount, options = {}) => {
  const value = Number(amount) || 0;
  const {
    minimumFractionDigits = 2,
    maximumFractionDigits = 2,
  } = options;

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(value);
};

/** Compact axis labels for charts (₹83L, ₹8.3Cr, etc.) */
export const formatINRCompact = (value) => {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  if (abs >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`;
  if (abs >= 100000) return `₹${(num / 100000).toFixed(0)}L`;
  if (abs >= 1000) return `₹${(num / 1000).toFixed(0)}K`;
  return `₹${num.toFixed(0)}`;
};
