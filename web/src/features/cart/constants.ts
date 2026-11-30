export const FREE_SHIPPING_THRESHOLD = 50000 // AED 500.00 in minor units (fils)
export const STANDARD_SHIPPING_FEE = 3000 // AED 30.00 in minor units (fils)
export const ORDER_NOTE_STORAGE_KEY = 'shaghaf_order_note'

export function calculateShippingAmount(subtotalAmount: number): number {
  if (subtotalAmount <= 0 || subtotalAmount >= FREE_SHIPPING_THRESHOLD) {
    return 0
  }
  return STANDARD_SHIPPING_FEE
}
