/**
 * Resolves root-relative public asset paths (e.g. "/assets/..." or "/src/assets/...")
 * against Vite's configured base path so the game loads cleanly from any domain root
 * or GitHub Pages repository subpath (e.g. https://<user>.github.io/<repo>/).
 */
export function getBaseUrl(overrideBase?: string): string {
  if (typeof overrideBase === 'string' && overrideBase.length > 0) {
    return overrideBase.endsWith('/') ? overrideBase : `${overrideBase}/`;
  }
  const envBase = (
    import.meta as ImportMeta & { env?: { BASE_URL?: string } }
  ).env?.BASE_URL;
  const base =
    typeof envBase === 'string' && envBase.length > 0 ? envBase : './';
  return base.endsWith('/') ? base : `${base}/`;
}

export function resolveAssetUrl(
  url: string | undefined,
  overrideBase?: string
): string {
  if (!url) return '';
  if (/^(data:|blob:|https?:|\/\/)/i.test(url)) return url;
  if (url.startsWith('/')) {
    return `${getBaseUrl(overrideBase)}${url.slice(1)}`;
  }
  return url;
}
