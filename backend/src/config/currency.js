/** Virtual brokerage uses INR as the native currency. */
export const INITIAL_VIRTUAL_CASH = 8300000; // ₹83,00,000

export const formatINR = (amount) => {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};
