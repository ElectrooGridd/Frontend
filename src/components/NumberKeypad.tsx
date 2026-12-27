type NumberKeypadProps = {
  value: string
  onChange: (value: string) => void
  maxLength?: number
  decimal?: boolean
  className?: string
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', '⌫'],
]

export function NumberKeypad({
  value,
  onChange,
  maxLength = 12,
  decimal = true,
  className = '',
}: NumberKeypadProps) {
  const handleKey = (key: string) => {
    if (key === '⌫') {
      onChange(value.slice(0, -1))
      return
    }
    if (key === '.' && (value.includes('.') || !decimal)) return
    if (value.length >= maxLength) return
    if (key === '.' && value === '') onChange('0.')
    else onChange(value + key)
  }

  return (
    <div className={`grid grid-cols-3 gap-2 ${className}`}>
      {ROWS.flat().map((key) => {
        const hidden = key === '.' && !decimal
        return (
          <button
            key={key}
            type="button"
            onClick={() => handleKey(key)}
            disabled={hidden}
            aria-label={key === '⌫' ? 'Delete' : key === '.' ? 'Decimal point' : key}
            className={`h-14 rounded-2xl bg-navy-950 font-display text-2xl font-bold text-white transition-all duration-150 hover:bg-navy-900 active:scale-95 active:bg-sun-500 active:text-navy-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-current-600 ${
              hidden ? 'invisible' : ''
            }`}
          >
            {key}
          </button>
        )
      })}
    </div>
  )
}
