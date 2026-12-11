const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
export const price = (n: number) => '₹' + inr.format(n)
export const pad2 = (n: number) => String(n).padStart(2, '0')
