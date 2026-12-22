import { useEffect, useState } from 'react'
import { router } from '@inertiajs/react'

const RESEND_SECONDS = 30

const SEND_URLS: Record<string, string> = {
  'passwordReset.resendEmail': '/forgot-password/resend/email',
  'passwordReset.resendPhone': '/forgot-password/resend/phone',
}

type ResendCodeButtonProps = {
  route: string
  sendLabel?: string
  resendLabel?: string
  initialCooldownSeconds?: number
  codeAlreadySent?: boolean
}

export function ResendCodeButton({
  route,
  sendLabel = 'Send verification code',
  resendLabel = 'Resend code',
  initialCooldownSeconds = 0,
  codeAlreadySent = false,
}: ResendCodeButtonProps) {
  const [cooldown, setCooldown] = useState(() => Math.max(0, initialCooldownSeconds))
  const [hasSent, setHasSent] = useState(codeAlreadySent)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    setCooldown(Math.max(0, initialCooldownSeconds))
    setHasSent(codeAlreadySent)
  }, [initialCooldownSeconds, codeAlreadySent])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const label = cooldown > 0 ? `Resend in ${cooldown}s` : hasSent ? resendLabel : sendLabel

  const handleSend = () => {
    const url = SEND_URLS[route]
    if (!url || sending || cooldown > 0) return

    setSending(true)
    router.post(
      url,
      {},
      {
        preserveScroll: true,
        onSuccess: () => {
          setHasSent(true)
          setCooldown(RESEND_SECONDS)
        },
        onFinish: () => setSending(false),
      }
    )
  }

  return (
    <button
      type="button"
      className="profile-form__btn profile-form__btn--soft"
      disabled={sending || cooldown > 0}
      onClick={handleSend}
    >
      {sending ? 'Sending…' : label}
    </button>
  )
}
