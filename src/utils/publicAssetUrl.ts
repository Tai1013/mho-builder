/** Resolve public-folder paths under Vite's configured base (including GitHub Pages project paths). */
export function publicAssetUrl(src?: string | null): string | undefined {
  if (!src) return undefined
  if (!src.startsWith('/images/')) return src

  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`
  return `${base}${src.slice(1)}`
}
