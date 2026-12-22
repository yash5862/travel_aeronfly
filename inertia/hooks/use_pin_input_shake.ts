import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { usePage } from '@inertiajs/react'

const SHAKE_MS = 520

export function usePinInputShake(
  error: string | undefined,
  shakeToken = 0,
  inputsRef?: RefObject<(HTMLInputElement | null)[]>
) {
  const [shaking, setShaking] = useState(false)
  const prevErrorRef = useRef<string | undefined>(undefined)
  const prevShakeTokenRef = useRef(0)
  const prevVersionRef = useRef<string | null | undefined>(undefined)
  const { version } = usePage()

  const triggerShake = useCallback(() => {
    setShaking(true)
    inputsRef?.current?.[0]?.focus()
    return window.setTimeout(() => setShaking(false), SHAKE_MS)
  }, [inputsRef])

  useEffect(() => {
    if (shakeToken <= 0 || shakeToken === prevShakeTokenRef.current) return

    prevShakeTokenRef.current = shakeToken
    const timer = triggerShake()
    return () => window.clearTimeout(timer)
  }, [shakeToken, triggerShake])

  useEffect(() => {
    if (!error) {
      prevErrorRef.current = undefined
      return
    }

    const versionChanged =
      prevVersionRef.current !== undefined && version !== prevVersionRef.current
    const errorChanged = error !== prevErrorRef.current
    const firstError = prevErrorRef.current === undefined

    if (firstError || errorChanged || versionChanged) {
      prevErrorRef.current = error
      prevVersionRef.current = version
      const timer = triggerShake()
      return () => window.clearTimeout(timer)
    }

    prevVersionRef.current = version
  }, [error, version, triggerShake])

  return shaking
}

export function pinInputGroupClassName(
  shaking: boolean,
  error: string | undefined,
  className = ''
) {
  return [
    'pin-input',
    shaking ? 'pin-input--shake' : '',
    error ? 'pin-input--invalid' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')
}
