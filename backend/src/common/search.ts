/**
 * Azərbaycan hərfləri və klaviatura əvəzləmələri ilə axtarış normallaşdırması.
 * "şalvar" ≈ "shalvar" ≈ "salvar", "qısaltma" ≈ "qisaltma", "ə" ≈ "e".
 * Prototip 0.7-dəki searchWords() funksiyasının server versiyası.
 */
const DIGRAPHS: Record<string, string> = { sh: 's', ch: 'c', kh: 'x', gh: 'g' };

export function searchWords(value: string): string[] {
  return value
    .toLocaleLowerCase('az')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[əı]/g, (c) => (c === 'ə' ? 'e' : 'i'))
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) => word.replace(/sh|ch|kh|gh/g, (k) => DIGRAPHS[k]));
}

/** Bazada saxlanılan axtarış mətni: sözlər tək boşluqla. */
export function searchText(...parts: Array<string | null | undefined>): string {
  return searchWords(parts.filter(Boolean).join(' ')).join(' ');
}

/** Qiymət müqayisəsi üçün xidmət açarı ("Toyuq dönər" = "toyuq doner"). */
export function serviceKey(service: string): string {
  return searchWords(service).join(' ');
}
