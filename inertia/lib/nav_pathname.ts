export function navPathname(url: string): string {
  return url.split('?')[0]?.split('#')[0] ?? url
}

export function isNavPathActive(currentUrl: string, href: string): boolean {
  const pathname = navPathname(currentUrl)
  const itemPath = navPathname(href)
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`)
}

export function isNavPathExactActive(currentUrl: string, href: string): boolean {
  return navPathname(currentUrl) === navPathname(href)
}

export function isNavSectionActive(currentUrl: string, sectionPrefix: string): boolean {
  const pathname = navPathname(currentUrl)
  return pathname === sectionPrefix || pathname.startsWith(`${sectionPrefix}/`)
}
