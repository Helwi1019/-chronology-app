const SHARE_CODE_CHARS = 'abcdefghijkmnopqrstuvwxyz23456789'
const SHARE_CODE_LENGTH = 8

export function generateShareCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(SHARE_CODE_LENGTH))
  return Array.from(bytes, (b) => SHARE_CODE_CHARS[b % SHARE_CODE_CHARS.length]).join('')
}

export function normalizeShareCode(input: string): string {
  return input.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
}

/** URL またはコード文字列から共有コードを取り出す */
export function extractShareCodeFromInput(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ''

  try {
    const url = trimmed.includes('://')
      ? new URL(trimmed)
      : trimmed.startsWith('?')
        ? new URL(`http://local${trimmed}`)
        : null
    if (url) {
      const fromParam = url.searchParams.get('s') ?? url.searchParams.get('share')
      if (fromParam) return normalizeShareCode(fromParam)
    }
  } catch {
    /* fall through */
  }

  return normalizeShareCode(trimmed)
}

export function isValidShareCode(code: string): boolean {
  return /^[a-z0-9]{6,12}$/.test(code)
}

export function getShareCodeFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search)
  const raw = params.get('s') ?? params.get('share')
  if (!raw) return null
  const code = normalizeShareCode(raw)
  return isValidShareCode(code) ? code : null
}

export function getShareUrl(shareCode: string): string {
  const url = new URL(window.location.href)
  url.search = ''
  url.searchParams.set('s', shareCode)
  return url.toString()
}

export async function copyShareUrl(shareCode: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(getShareUrl(shareCode))
    return true
  } catch {
    return false
  }
}
