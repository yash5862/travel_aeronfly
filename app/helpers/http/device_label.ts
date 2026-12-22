export type DeviceFormFactor = 'desktop' | 'phone' | 'tablet' | 'unknown'
export type DeviceBrowser =
  'chrome' | 'firefox' | 'safari' | 'edge' | 'opera' | 'browser' | 'unknown'

export type DeviceDisplay = {
  label: string
  browserName: string
  osName: string
  formFactor: DeviceFormFactor
  browser: DeviceBrowser
}

function browserFromUa(ua: string): DeviceBrowser {
  const lower = ua.toLowerCase()
  if (lower.includes('edg/')) return 'edge'
  if (lower.includes('chrome')) return 'chrome'
  if (lower.includes('firefox')) return 'firefox'
  if (lower.includes('safari')) return 'safari'
  if (lower.includes('opera') || lower.includes('opr/')) return 'opera'
  return ua ? 'browser' : 'unknown'
}

function osFromUa(ua: string): string {
  if (/windows/i.test(ua)) return 'Windows'
  if (/mac os|macintosh/i.test(ua)) return 'macOS'
  if (/android/i.test(ua)) return 'Android'
  if (/iphone|ipad|ios/i.test(ua)) return 'iOS'
  if (/linux/i.test(ua)) return 'Linux'
  return 'Unknown OS'
}

function formFactorFromUa(ua: string): DeviceFormFactor {
  if (/ipad|tablet/i.test(ua)) return 'tablet'
  if (/mobile|iphone|android/i.test(ua)) return 'phone'
  if (ua) return 'desktop'
  return 'unknown'
}

export function deviceDisplayFromUserAgent(
  userAgent: string | null,
  deviceLabel?: string | null
): DeviceDisplay {
  if (deviceLabel) {
    return {
      label: deviceLabel,
      browserName: 'Browser',
      osName: 'Unknown OS',
      formFactor: 'unknown',
      browser: 'unknown',
    }
  }

  const ua = userAgent ?? ''
  const browser = browserFromUa(ua)
  const osName = osFromUa(ua)
  const formFactor = formFactorFromUa(ua)
  const browserName =
    browser === 'unknown' ? 'Unknown browser' : browser.charAt(0).toUpperCase() + browser.slice(1)

  return {
    label: ua ? `${browserName} on ${osName}` : 'Unknown device',
    browserName,
    osName,
    formFactor,
    browser,
  }
}

export function parseUserAgentMeta(userAgent: string | null) {
  const display = deviceDisplayFromUserAgent(userAgent)
  return {
    browserName: display.browserName,
    browserVersion: null as string | null,
    osName: display.osName,
    osVersion: null as string | null,
    deviceType: display.formFactor === 'phone' ? 'mobile' : display.formFactor,
    deviceLabel: display.label,
  }
}
