import { useRef, useCallback, type KeyboardEvent, type ClipboardEvent } from 'react'
import { pinInputGroupClassName, usePinInputShake } from '~/hooks/use_pin_input_shake'
import '~/css/profile.css'

type PinInputProps = {
  name: string
  length?: number
  value: string
  onChange: (value: string) => void
  error?: string
  /** Increment to replay the invalid shake animation (e.g. repeated client-side failures). */
  shakeToken?: number
  label?: string
  autoFocus?: boolean
  /** Mask digits like a PIN field (default). Set false for visible OTP entry. */
  masked?: boolean
  className?: string
}

export function PinInput({
  name,
  length = 4,
  value,
  onChange,
  error,
  shakeToken = 0,
  label,
  autoFocus,
  masked = true,
  className = '',
}: PinInputProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])
  const valueRef = useRef(value)
  valueRef.current = value
  const shaking = usePinInputShake(error, shakeToken, inputsRef)

  const getDigits = () => valueRef.current.padEnd(length, ' ').slice(0, length).split('')

  const focusInput = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(idx, length - 1))
      inputsRef.current[clamped]?.focus()
    },
    [length]
  )

  const handleChange = useCallback(
    (idx: number, char: string) => {
      if (!/^\d$/.test(char)) return

      const digits = getDigits()
      digits[idx] = char
      onChange(digits.join('').replace(/ /g, ''))

      if (idx < length - 1) {
        focusInput(idx + 1)
      }
    },
    [onChange, length, focusInput]
  )

  const handleKeyDown = useCallback(
    (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace') {
        e.preventDefault()
        const digits = getDigits()
        if (digits[idx] && digits[idx] !== ' ') {
          digits[idx] = ' '
          onChange(digits.join('').replace(/ /g, ''))
        } else if (idx > 0) {
          digits[idx - 1] = ' '
          onChange(digits.join('').replace(/ /g, ''))
          focusInput(idx - 1)
        }
      } else if (e.key === 'ArrowLeft') {
        focusInput(idx - 1)
      } else if (e.key === 'ArrowRight') {
        focusInput(idx + 1)
      }
    },
    [onChange, focusInput]
  )

  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault()
      const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
      if (pasted.length > 0) {
        onChange(pasted)
        focusInput(Math.min(pasted.length, length - 1))
      }
    },
    [onChange, length, focusInput]
  )

  const digits = value.padEnd(length, ' ').slice(0, length).split('')

  return (
    <div className="profile-form__group">
      {label && <label className="profile-form__label">{label}</label>}
      <input type="hidden" name={name} value={value} />
      <div
        className={pinInputGroupClassName(shaking, error, className)}
        role="group"
        aria-label={label ?? 'PIN input'}
        aria-invalid={error ? true : undefined}
      >
        {Array.from({ length }, (_, i) => (
          <input
            key={i}
            ref={(el) => {
              inputsRef.current[i] = el
            }}
            type="tel"
            inputMode="numeric"
            maxLength={1}
            className={`pin-input__digit${error ? ' pin-input__digit--error' : ''}${masked ? '' : ' pin-input__digit--visible'}`}
            value={digits[i] === ' ' ? '' : digits[i]}
            autoFocus={autoFocus && i === 0}
            onChange={(e) => handleChange(i, e.target.value.slice(-1))}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={i === 0 ? handlePaste : undefined}
            onFocus={(e) => e.target.select()}
            autoComplete="off"
            data-lpignore="true"
            data-1p-ignore
            aria-label={`Digit ${i + 1}`}
          />
        ))}
      </div>
      {error && <span className="profile-form__error">{error}</span>}
    </div>
  )
}
