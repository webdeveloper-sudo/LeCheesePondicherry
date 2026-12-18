// Mobile numbers are entered without the country code (10 digits for India).
// Older records may carry a "+91" / "0" prefix or spaces, so clean them first.
const normalizeMobile = (value) => {
  if (value === undefined || value === null) return "";
  let digits = String(value).replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
};

// The signup form accepts international numbers, so allow 7-15 digits here;
// the checkout form itself enforces 10-digit Indian numbers.
const isValidMobile = (value) => /^\d{7,15}$/.test(normalizeMobile(value));

module.exports = { normalizeMobile, isValidMobile };
