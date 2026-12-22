import { Fragment, useRef, useCallback, type ClipboardEvent, type KeyboardEvent } from 'react'
import { pinInputGroupClassName, usePinInputShake } from '~/hooks/use_pin_input_shake'
import '~/css/profile.css'

const GROUP_LENGTH = 5
const TOTAL_GROUPS = 2

type RecoveryCodeInputProps = {
  name: string
  value: string
  onChange: (value: string) => void
  error?: string
  shakeToken?: number
  label?: string
  autoFocus?: boolean
  className?: string
}

function parseRecoveryValue(value: string) {
  const [first = '', second = ''] = value.split('-', 2)
  return {
    first: first.replace(/[^a-zA-Z0-9]/g, '').slice(0, GROUP_LENGTH),
    second: second.replace(/[^a-zA-Z0-9]/g, '').slice(0, GROUP_LENGTH),
  }
}

function buildRecoveryValue(first: string, second: string) {
  if (!first && !second) return ''
  if (!second) return first
  return `${first}-${second}`
}

export function RecoveryCodeInput({
  name,
  value,
  onChange,
  error,
  shakeToken = 0,
  label,
  autoFocus,
  className = '',
}: RecoveryCodeInputProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])
  const shaking = usePinInputShake(error, shakeToken, inputsRef)
  const { first, second } = parseRecoveryValue(value)
  const slots = [
    ...first.padEnd(GROUP_LENGTH, ' ').slice(0, GROUP_LENGTH).split(''),
    ...second.padEnd(GROUP_LENGTH, ' ').slice(0, GROUP_LENGTH).split(''),
  ]

  const focusInput = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(idx, GROUP_LENGTH * TOTAL_GROUPS - 1))
    inputsRef.current[clamped]?.focus()
  }, [])

  const updateGroups = useCallback(
    (nextFirst: string, nextSecond: string) => {
      onChange(buildRecoveryValue(nextFirst, nextSecond))
    },
    [onChange]
  )

  const handleChange = useCallback(
    (idx: number, char: string) => {
      if (!/^[a-zA-Z0-9]$/.test(char)) return

      const nextFirst = [...first.padEnd(GROUP_LENGTH, ' ').slice(0, GROUP_LENGTH)]
      const nextSecond = [...second.padEnd(GROUP_LENGTH, ' ').slice(0, GROUP_LENGTH)]

      if (idx < GROUP_LENGTH) {
        nextFirst[idx] = char
      } else {
        nextSecond[idx - GROUP_LENGTH] = char
      }

      updateGroups(nextFirst.join('').replace(/ /g, ''), nextSecond.join('').replace(/ /g, ''))

      if (idx < GROUP_LENGTH * TOTAL_GROUPS - 1) {
        focusInput(idx + 1)
      }
    },
    [first, second, updateGroups, focusInput]
  )

  const handleKeyDown = useCallback(
    (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace') {
        e.preventDefault()
        const nextFirst = [...first.padEnd(GROUP_LENGTH, ' ').slice(0, GROUP_LENGTH)]
        const nextSecond = [...second.padEnd(GROUP_LENGTH, ' ').slice(0, GROUP_LENGTH)]

        if (idx < GROUP_LENGTH) {
          if (nextFirst[idx] && nextFirst[idx] !== ' ') {
            nextFirst[idx] = ' '
          } else if (idx > 0) {
            nextFirst[idx - 1] = ' '
            focusInput(idx - 1)
          }
        } else {
          const secondIdx = idx - GROUP_LENGTH
          if (nextSecond[secondIdx] && nextSecond[secondIdx] !== ' ') {
            nextSecond[secondIdx] = ' '
          } else if (secondIdx > 0) {
            nextSecond[secondIdx - 1] = ' '
            focusInput(idx - 1)
          } else {
            focusInput(GROUP_LENGTH - 1)
          }
        }

        updateGroups(nextFirst.join('').replace(/ /g, ''), nextSecond.join('').replace(/ /g, ''))
      } else if (e.key === 'ArrowLeft') {
        focusInput(idx - 1)
      } else if (e.key === 'ArrowRight') {
        focusInput(idx + 1)
      }
    },
    [first, second, updateGroups, focusInput]
  )

  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault()
      const raw = e.clipboardData.getData('text').trim()
      if (!raw) return

      if (raw.includes('-')) {
        const parsed = parseRecoveryValue(raw)
        updateGroups(parsed.first, parsed.second)
        focusInput(
          parsed.second.length >= GROUP_LENGTH
            ? GROUP_LENGTH * TOTAL_GROUPS - 1
            : GROUP_LENGTH + parsed.second.length
        )
        return
      }

      const alnum = raw.replace(/[^a-zA-Z0-9]/g, '')
      const parsedFirst = alnum.slice(0, GROUP_LENGTH)
      const parsedSecond = alnum.slice(GROUP_LENGTH, GROUP_LENGTH * TOTAL_GROUPS)
      updateGroups(parsedFirst, parsedSecond)
      focusInput(Math.min(GROUP_LENGTH * TOTAL_GROUPS - 1, alnum.length))
    },
    [updateGroups, focusInput]
  )

  const isComplete = first.length === GROUP_LENGTH && second.length === GROUP_LENGTH

  return (
    <div className="profile-form__group">
      {label ? <label className="profile-form__label">{label}</label> : null}
      <input type="hidden" name={name} value={value} />
      <div
        className={pinInputGroupClassName(
          shaking,
          error,
          `pin-input--recovery${className ? ` ${className}` : ''}`
        )}
        role="group"
        aria-label={label ?? 'Recovery code input'}
        aria-invalid={error ? true : undefined}
      >
        {Array.from({ length: GROUP_LENGTH * TOTAL_GROUPS }, (_, i) => (
          <Fragment key={i}>
            {i === GROUP_LENGTH ? (
              <span className="pin-input__sep" aria-hidden>
                -
              </span>
            ) : null}
            <input
              ref={(el) => {
                inputsRef.current[i] = el
              }}
              type="text"
              inputMode="text"
              maxLength={1}
              className={`pin-input__digit pin-input__digit--visible pin-input__digit--recovery${error ? ' pin-input__digit--error' : ''}`}
              value={slots[i] === ' ' ? '' : slots[i]}
              autoFocus={autoFocus && i === 0}
              onChange={(e) => handleChange(i, e.target.value.slice(-1))}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={i === 0 ? handlePaste : undefined}
              onFocus={(e) => e.target.select()}
              autoComplete="off"
              data-lpignore="true"
              data-1p-ignore
              aria-label={
                i < GROUP_LENGTH
                  ? `Recovery code part 1, character ${i + 1}`
                  : `Recovery code part 2, character ${i - GROUP_LENGTH + 1}`
              }
            />
          </Fragment>
        ))}
      </div>
      {!error && !isComplete ? (
        <span className="profile-form__hint">Format: xxxxx-xxxxx</span>
      ) : null}
      {error ? <span className="profile-form__error">{error}</span> : null}
    </div>
  )
}

export function isRecoveryCodeComplete(value: string) {
  const { first, second } = parseRecoveryValue(value)
  return first.length === GROUP_LENGTH && second.length === GROUP_LENGTH
}
