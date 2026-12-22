import '~/css/profile.css'

type TotpQrScanPanelProps = {
  qrCodeDataUrl?: string
  manualSecret?: string
}

export function TotpQrScanPanel({ qrCodeDataUrl, manualSecret }: TotpQrScanPanelProps) {
  if (!qrCodeDataUrl && !manualSecret) {
    return null
  }

  return (
    <div className="tpin-qr-section">
      {qrCodeDataUrl ? (
        <div className="tpin-qr-placeholder">
          <img src={qrCodeDataUrl} alt="2FA QR code" width={160} height={160} />
        </div>
      ) : null}

      {manualSecret ? (
        <div className="tpin-qr-manual">
          <p className="tpin-qr-manual__label">Can&apos;t scan? Enter this code manually:</p>
          <div className="tpin-qr-manual__secret">
            <code>{manualSecret}</code>
          </div>
        </div>
      ) : null}
    </div>
  )
}
