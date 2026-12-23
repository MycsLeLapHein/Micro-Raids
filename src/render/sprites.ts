/** Charge tous les fichiers de /assets/sprites ; un .png remplace le .svg du même nom. */
const files = import.meta.glob<string>('/assets/sprites/*.{svg,png}', { eager: true, query: '?url', import: 'default' });

export const spriteUrl: Record<string, string> = {};
for (const [path, url] of Object.entries(files).sort(([a]) => (a.endsWith('.png') ? 1 : -1))) {
  spriteUrl[path.split('/').pop()!.replace(/\.(svg|png)$/, '')] = url;
}

export const hasSprite = (name: string) => name in spriteUrl;

const cache = new Map<string, HTMLImageElement>();
export function sprite(name: string): HTMLImageElement | null {
  let img = cache.get(name);
  if (!img) {
    if (!spriteUrl[name]) return null;
    img = new Image();
    img.src = spriteUrl[name];
    cache.set(name, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}
