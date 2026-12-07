export function formatPrice(amountMinor, currency = 'INR') {
  if (!Number.isInteger(amountMinor) || amountMinor < 0 || !/^[A-Z]{3}$/.test(currency)) {
    throw new Error('Price must use a non-negative minor-unit amount and ISO currency code.')
  }

  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
  })
  const minorUnitDigits = formatter.resolvedOptions().maximumFractionDigits

  return formatter.format(amountMinor / (10 ** minorUnitDigits))
}
