/** ₦12,450 for whole amounts, ₦12,450.50 when there are kobo. */
export function naira(n: number | undefined | null): string {
  const v = n ?? 0
  const whole = Number.isInteger(v)
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(v)
}

/** 45210937661420805573 -> "4521 0937 6614 2080 5573". Non-numeric strings pass through. */
export function groupDigits(s: string | undefined | null): string {
  if (!s) return ''
  const compact = s.replace(/[\s-]/g, '')
  if (!/^\d+$/.test(compact)) return s
  return compact.replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function shortDate(s: string | undefined): string {
  if (!s) return ''
  const d = new Date(s)
  if (isNaN(d.getTime())) return s
  return d.toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
