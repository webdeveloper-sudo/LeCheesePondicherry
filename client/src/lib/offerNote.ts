/**
 * Explains the lower rate to customers who have ordered before.
 * The server decides the rate; empty when they got the full first-order rate.
 */
export function returningCustomerNote(firstOrderPercent?: number, givenPercent?: number): string {
  if (!firstOrderPercent || !givenPercent || givenPercent >= firstOrderPercent) return "";
  return `The ${firstOrderPercent}% offer is for the first order only. As a returning customer, you get ${givenPercent}% off.`;
}
