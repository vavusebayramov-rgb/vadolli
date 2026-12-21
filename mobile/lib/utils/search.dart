/// backend/src/common/search.ts searchWords() ilə eyni normallaşdırma (Unicode: kiril də qalır).
/// "şalvar" ≈ "shalvar" ≈ "salvar", "дёшево" ≈ "дешево".
List<String> searchWords(String v) {
  const map = {
    'ə': 'e', 'ı': 'i', 'ş': 's', 'ç': 'c', 'ğ': 'g', 'ö': 'o', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u', 'é': 'e',
    'i̇': 'i', 'й': 'и', 'ё': 'е',
  };
  var s = v.replaceAll('İ', 'i').replaceAll('I', 'ı').toLowerCase();
  map.forEach((k, r) => s = s.replaceAll(k, r));
  s = s.replaceAll('\u0307', '');
  return s
      .split(RegExp(r'[^\p{L}\p{N}]+', unicode: true))
      .where((w) => w.isNotEmpty)
      .map((w) => w.replaceAllMapped(RegExp('sh|ch|kh|gh'), (m) => const {'sh': 's', 'ch': 'c', 'kh': 'x', 'gh': 'g'}[m[0]]!))
      .toList();
}
