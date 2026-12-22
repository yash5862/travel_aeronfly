import { useCallback, useState, type ReactNode } from 'react'

type RecoveryCodesPanelProps = {
  recoveryCodes: string[]
  footer?: ReactNode
}

export function RecoveryCodesPanel({ recoveryCodes, footer }: RecoveryCodesPanelProps) {
  const [copiedAll, setCopiedAll] = useState(false)

  const copyAllCodes = useCallback(() => {
    navigator.clipboard.writeText(recoveryCodes.join('\n'))
    setCopiedAll(true)
    setTimeout(() => setCopiedAll(false), 2000)
  }, [recoveryCodes])

  const downloadCodes = useCallback(() => {
    const content = [
      '2FA Recovery Codes',
      '==================',
      'Each code can only be used once.',
      '',
      ...recoveryCodes.map((code, i) => `${i + 1}. ${code}`),
    ].join('\n')

    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'recovery-codes.txt'
    anchor.click()
    URL.revokeObjectURL(url)
  }, [recoveryCodes])

  return (
    <>
      <div className="tpin-recovery-section">
        <div className="tpin-recovery-grid">
          {recoveryCodes.map((code, i) => (
            <div key={code} className="tpin-recovery-code">
              <span className="tpin-recovery-code__num">{i + 1}.</span>
              <code>{code}</code>
            </div>
          ))}
        </div>
      </div>

      <div className="recovery-codes-actions">
        <button type="button" className="profile-form__btn profile-form__btn--outline" onClick={copyAllCodes}>
          {copiedAll ? 'Copied all' : 'Copy all codes'}
        </button>
        <button type="button" className="profile-form__btn profile-form__btn--outline" onClick={downloadCodes}>
          Download .txt
        </button>
      </div>

      {footer ? <div className="recovery-codes-footer">{footer}</div> : null}
    </>
  )
}
