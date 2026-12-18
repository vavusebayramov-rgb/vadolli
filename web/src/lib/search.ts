/** backend/src/common/search.ts searchWords() ilə eyni normallaşdırma (müştəri tərəfi). */
export function searchKey(value: string): string {
  return value
    .toLocaleLowerCase('az')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[əı]/g, (c) => (c === 'ə' ? 'e' : 'i'))
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => w.replace(/sh|ch|kh|gh/g, (k) => ({ sh: 's', ch: 'c', kh: 'x', gh: 'g' })[k]!))
    .join(' ');
}
