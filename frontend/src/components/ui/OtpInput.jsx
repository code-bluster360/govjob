import { useRef } from 'react'
import { toLatinDigits } from '../../lib/mobile.js'

/**
 * 6-box auto-advancing, paste-supporting OTP input (theme.md §5.4).
 */
export default function OtpInput({ value = '', onChange, disabled = false, error = null }) {
  const inputsRef = useRef([])

  // Ensure value is always a 6-element array of characters
  const digits = Array.from({ length: 6 }, (_, index) => value[index] || '')

  const handleChange = (index, char) => {
    // Convert Bangla digits to Latin digits and strip any non-numeric characters
    const cleaned = toLatinDigits(char).replace(/\D/g, '')
    if (!cleaned) return

    const lastChar = cleaned.slice(-1)
    const nextDigits = [...digits]
    nextDigits[index] = lastChar
    const nextValue = nextDigits.join('')
    onChange?.(nextValue)

    // Move to next box if available
    if (index < 5 && lastChar) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        inputsRef.current[index - 1]?.focus()
      } else {
        const nextDigits = [...digits]
        nextDigits[index] = ''
        onChange?.(nextDigits.join(''))
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const pasted = toLatinDigits(e.clipboardData.getData('text')).replace(/\D/g, '').slice(0, 6)
    if (!pasted) return

    onChange?.(pasted)
    const targetIndex = Math.min(pasted.length, 5)
    inputsRef.current[targetIndex]?.focus()
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-between gap-1.5 sm:gap-2" onPaste={handlePaste}>
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => (inputsRef.current[index] = el)}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            value={digit}
            disabled={disabled}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            aria-label={`কোডের ${index + 1} নম্বর সংখ্যা`}
            className={`h-12 w-11 sm:h-14 sm:w-12 rounded-xl border text-center text-xl font-bold transition focus:outline-none focus:ring-2 ${
              error
                ? 'border-danger bg-surface text-danger focus:ring-danger/30'
                : 'border-line-strong bg-surface text-fg focus:border-secondary-400 focus:ring-secondary-400/30'
            } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger text-center">
          {error}
        </p>
      )}
    </div>
  )
}
