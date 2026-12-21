// İstanbul turist kataloqu — tək mənbə.
// Bu faylı dəyiş, sonra: node catalog/build-catalog.mjs
// Yazır: backend/src/catalog/istanbul.json  və  mobile/assets/istanbul_catalog.json (eyni məzmun).
// Qiymətlər TRY ilə, 2026 üçün TƏXMİNİ aralıqdır (turist bölgələri). Real satıcı və ya dəqiq tarif deyil.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Turist bölgələri (təxmini mərkəz koordinatları).
const AREAS = {
  'Sultanahmet': [41.0055, 28.9768], 'Eminönü': [41.0170, 28.9700], 'Sirkeci': [41.0130, 28.9770],
  'Beyazıt': [41.0107, 28.9680], 'Laleli': [41.0090, 28.9560], 'Fatih': [41.0186, 28.9397],
  'Balat': [41.0290, 28.9490], 'Karaköy': [41.0240, 28.9770], 'Galata': [41.0256, 28.9742],
  'Taksim': [41.0369, 28.9850], 'Cihangir': [41.0310, 28.9830], 'Nişantaşı': [41.0520, 28.9940],
  'Şişli': [41.0602, 28.9877], 'Beşiktaş': [41.0431, 29.0068], 'Ortaköy': [41.0480, 29.0270],
  'Bebek': [41.0770, 29.0430], 'Kadıköy': [40.9909, 29.0275], 'Moda': [40.9810, 29.0260],
  'Üsküdar': [41.0260, 29.0150], 'Büyükada': [40.8740, 29.1290], 'Sarıyer': [41.1670, 29.0570],
  'Eyüpsultan': [41.0480, 28.9340], 'Bakırköy': [40.9800, 28.8720],
  'İstanbul Hava Limanı': [41.2753, 28.7519], 'Sabiha Gökçen': [40.8986, 29.3092],
};
const CENTRAL = ['Sultanahmet', 'Eminönü', 'Beyazıt', 'Laleli', 'Karaköy', 'Galata', 'Taksim', 'Cihangir',
  'Beşiktaş', 'Ortaköy', 'Kadıköy', 'Moda', 'Üsküdar', 'Şişli', 'Nişantaşı', 'Fatih', 'Balat', 'Sirkeci'];

// g(slug, ad, satıcı sözü, {kind, hours, areas, twice}, [[ad, vahid, min, max], ...])
const g = (slug, name, vendor, opts, items) => ({ slug, name, vendor, ...opts, items });

const CATEGORIES = [
  ['yemek', 'Yemək', 'restaurant', [
    g('doner', 'Dönər', 'dönərçisi', { hours: '10:00–02:00', twice: true }, [
      ['Toyuq dönər dürüm (tavuk dürüm)', 'porsiya', 200, 350],
      ['Ət dönər dürüm (et dürüm)', 'porsiya', 300, 550],
      ['Zurna dürüm (böyük)', 'porsiya', 280, 450],
      ['Toyuq dönər çörəkarası (ekmek arası)', 'porsiya', 180, 300],
      ['Ət dönər yarım çörək (yarım ekmek)', 'porsiya', 300, 500],
      ['Pilav üstü toyuq dönər', 'porsiya', 350, 600],
      ['Pilav üstü ət dönər', 'porsiya', 450, 800],
      ['Porsiya ət dönər (porsiyon)', 'porsiya', 450, 800],
      ['İskender kabab (ət dönərdən)', 'porsiya', 500, 900],
      ['Toyuq İskender', 'porsiya', 350, 600],
      ['Yaprak dönər', 'porsiya', 450, 850],
      ['Cağ kabab (Erzurum dönəri, şiş)', 'ədəd', 150, 300],
      ['Dönər menyu (dürüm + kartof + ayran)', 'porsiya', 300, 550],
      ['Dönər kiloqramla (evə)', 'kq', 1800, 3200],
    ]),
    g('kebab', 'Kabab və manqal', 'kababxanası', { hours: '11:00–23:00', twice: true }, [
      ['Adana kabab', 'porsiya', 450, 800], ['Urfa kabab', 'porsiya', 450, 800],
      ['Beyti kabab', 'porsiya', 550, 900], ['Şiş kabab (kuzu şiş)', 'porsiya', 500, 900],
      ['Toyuq şiş (tavuk şiş)', 'porsiya', 350, 600], ['Sultanahmet köftəsi', 'porsiya', 350, 600],
      ['Ali Nazik', 'porsiya', 550, 900], ['Testi kabab (küpdə)', 'porsiya', 900, 1800],
      ['Kuzu tandır', 'porsiya', 800, 1500], ['Qarışıq manqal (karışık ızgara, 2 nəfər)', 'porsiya', 1200, 2500],
    ]),
    g('kuce', 'Küçə yeməkləri', 'küçə yeməkləri', { kind: 'Səyyar', hours: '09:00–23:00', twice: true }, [
      ['Simit', 'ədəd', 15, 30], ['Balıq çörək (balık ekmek)', 'porsiya', 150, 250],
      ['Midye dolma (doldurulmuş midye)', 'ədəd', 15, 25], ['Kokoreç (yarım çörək)', 'porsiya', 200, 350],
      ['Kumpir', 'porsiya', 250, 400], ['Qovrulmuş şabalıd (kestane, 100 q)', 'porsiya', 100, 200],
      ['Qarğıdalı (mısır)', 'ədəd', 50, 100], ['Islak hamburger', 'ədəd', 80, 150],
      ['Tantuni', 'porsiya', 200, 350], ['Çiğ köftə dürüm', 'porsiya', 100, 200],
      ['Börək (su böreği, porsiya)', 'porsiya', 100, 200], ['Poğaça', 'ədəd', 20, 40],
      ['Balıq dürüm', 'porsiya', 200, 350], ['Kumru sendviç', 'porsiya', 150, 250],
    ]),
    g('pide', 'Pide və lahmacun', 'pidəxanası', { hours: '10:00–23:00' }, [
      ['Lahmacun', 'ədəd', 80, 150], ['Qiyməli pide (kıymalı)', 'porsiya', 250, 450],
      ['Pendirli pide (kaşarlı)', 'porsiya', 250, 400], ['Qarışıq pide (karışık)', 'porsiya', 300, 500],
      ['Kuşbaşılı pide', 'porsiya', 350, 600], ['Gözləmə (gözleme)', 'porsiya', 150, 300],
    ]),
    g('balik', 'Balıq və dəniz məhsulları', 'balıq restoranı', { hours: '12:00–00:00', areas: ['Karaköy', 'Eminönü', 'Ortaköy', 'Bebek', 'Sarıyer', 'Kadıköy', 'Büyükada', 'Beşiktaş'] }, [
      ['Levrək / çipura (porsiya)', 'porsiya', 600, 1200], ['Hamsi tava', 'porsiya', 300, 600],
      ['Kalamar tava', 'porsiya', 500, 900], ['Midye tava', 'porsiya', 250, 450],
      ['Karides güveç', 'porsiya', 500, 900], ['Balıq şorbası', 'porsiya', 200, 350],
    ]),
    g('ev', 'Ev yeməkləri (esnaf lokantası)', 'lokantası', { hours: '08:00–20:00' }, [
      ['Mərcimək şorbası', 'porsiya', 100, 200], ['İşkembe şorbası', 'porsiya', 150, 300],
      ['Quru lobya + plov (kuru fasulye pilav)', 'porsiya', 250, 400], ['Karnıyarık', 'porsiya', 250, 450],
      ['Mantı', 'porsiya', 300, 550], ['Etli noxud (etli nohut)', 'porsiya', 250, 400],
      ['Hünkar bəyəndi', 'porsiya', 450, 800], ['Dolma / sarma (zeytinyağlı)', 'porsiya', 200, 400],
    ]),
    g('seher', 'Səhər yeməyi (kahvaltı)', 'kahvaltı evi', { hours: '07:00–15:00' }, [
      ['Serpme kahvaltı (1 nəfər)', 'nəfər', 600, 1500], ['Menemen', 'porsiya', 200, 350],
      ['Simit + çay', 'porsiya', 50, 90], ['Sucuklu yumurta', 'porsiya', 250, 400],
      ['Kaymak + bal', 'porsiya', 250, 450],
    ]),
    g('azeri', 'Azərbaycan mətbəxi', 'Azərbaycan mətbəxi', { hours: '11:00–23:00', areas: ['Laleli', 'Fatih', 'Beyazıt', 'Kadıköy', 'Şişli'] }, [
      ['Qutab', 'ədəd', 45, 90], ['Plov (şah plov)', 'porsiya', 400, 800],
      ['Düşbərə', 'porsiya', 300, 500], ['Dolma (yarpaq)', 'porsiya', 350, 600], ['Lülə kabab', 'porsiya', 400, 700],
    ]),
    g('vegan', 'Vegetarian və vegan', 'vegan kafesi', { hours: '10:00–22:00', areas: ['Cihangir', 'Kadıköy', 'Moda', 'Karaköy', 'Galata', 'Beşiktaş'] }, [
      ['Falafel dürüm', 'porsiya', 200, 350], ['Vegan gündəlik menyu', 'porsiya', 400, 700],
      ['Mercimek köftəsi', 'porsiya', 150, 300], ['Zeytinyağlı yeməklər boşqabı', 'porsiya', 300, 550],
    ]),
  ]],
  ['sirniyyat', 'Şirniyyat və içki', 'cafe', [
    g('sirin', 'Şirniyyat', 'şirniyyatçısı', { hours: '09:00–00:00', twice: true }, [
      ['Fıstıqlı paxlava (porsiya)', 'porsiya', 250, 500], ['Paxlava kiloqramla', 'kq', 1200, 2500],
      ['Künefe', 'porsiya', 250, 450], ['Maraş dondurması', 'porsiya', 100, 250],
      ['Sütlaç', 'porsiya', 120, 250], ['Kazandibi', 'porsiya', 120, 250],
      ['Lokma', 'porsiya', 100, 200], ['Lokum (porsiya)', 'porsiya', 100, 250], ['Trileçe', 'porsiya', 150, 280],
    ]),
    g('icki', 'Çay, qəhvə və içkilər', 'çayxanası', { hours: '08:00–00:00', twice: true }, [
      ['Türk çayı (stəkan)', 'ədəd', 25, 60], ['Türk qəhvəsi', 'ədəd', 100, 250],
      ['Salep', 'ədəd', 100, 200], ['Boza', 'ədəd', 80, 150], ['Ayran', 'ədəd', 40, 80],
      ['Təzə nar suyu', 'ədəd', 100, 200], ['Təzə portağal suyu', 'ədəd', 80, 150],
      ['Şalgam', 'ədəd', 40, 80], ['Nargilə (qəlyan)', 'xidmət', 400, 900],
    ]),
  ]],
  ['qalma', 'Qalacaq yer', 'hotel', [
    g('hostel', 'Hostel', 'hosteli', { hours: '24 saat', twice: true, areas: ['Sultanahmet', 'Taksim', 'Galata', 'Karaköy', 'Kadıköy', 'Cihangir', 'Sirkeci'] }, [
      ['Hostel yataq yeri (ümumi otaq)', 'gecə', 600, 1500], ['Hostel özəl otaq', 'gecə', 1500, 3000],
    ]),
    g('otel', 'Otel', 'oteli', { hours: '24 saat', twice: true, areas: ['Sultanahmet', 'Sirkeci', 'Laleli', 'Taksim', 'Şişli', 'Beşiktaş', 'Kadıköy', 'Karaköy', 'Nişantaşı'] }, [
      ['2–3 ulduzlu otel (2 nəfərlik otaq)', 'gecə', 2000, 4500], ['4 ulduzlu otel', 'gecə', 4000, 9000],
      ['5 ulduzlu otel', 'gecə', 9000, 25000], ['Butik otel', 'gecə', 3500, 9000],
    ]),
    g('menzil', 'Mənzil və apart', 'apartları', { hours: 'Razılaşma ilə', areas: ['Cihangir', 'Galata', 'Kadıköy', 'Moda', 'Şişli', 'Beşiktaş', 'Fatih', 'Üsküdar'] }, [
      ['Günlük apart mənzil (1+1)', 'gecə', 2500, 6000], ['Günlük apart mənzil (2+1, ailə)', 'gecə', 4000, 9000],
      ['Aylıq mənzil kirayəsi (1+1)', 'ay', 25000, 60000], ['Otaq kirayəsi (paylaşımlı mənzil)', 'ay', 12000, 25000],
    ]),
  ]],
  ['neqliyyat', 'Nəqliyyat', 'directions_bus', [
    g('transfer', 'Hava limanı transferi', 'transfer xidməti', { kind: 'Səyyar', hours: '24 saat', areas: ['İstanbul Hava Limanı', 'Sabiha Gökçen', 'Sultanahmet', 'Taksim'] }, [
      ['Özəl transfer (hava limanı → mərkəz)', 'xidmət', 1500, 3000], ['VIP minivan transfer (7 nəfər)', 'xidmət', 2500, 4500],
      ['Hava limanı avtobusu (Havaist/Havabus)', 'bilet', 150, 300], ['Taksi (hava limanı → Sultanahmet)', 'xidmət', 1800, 2800],
    ]),
    g('ictimai', 'İctimai nəqliyyat', 'nəqliyyat nöqtəsi', { hours: '06:00–00:00', areas: ['Eminönü', 'Karaköy', 'Kadıköy', 'Üsküdar', 'Beşiktaş', 'Taksim', 'Sirkeci'] }, [
      ['İstanbulkart (kart)', 'ədəd', 165, 250], ['Metro / tramvay / avtobus gedişi', 'bilet', 40, 60],
      ['Bərə (vapur) gedişi', 'bilet', 40, 60], ['Füniküler / teleferik', 'bilet', 40, 60], ['Marmaray gedişi', 'bilet', 40, 70],
    ]),
    g('icare', 'İcarə', 'icarə məntəqəsi', { hours: '08:00–22:00', areas: ['Taksim', 'Şişli', 'Beşiktaş', 'Kadıköy', 'Büyükada', 'Sultanahmet', 'İstanbul Hava Limanı'] }, [
      ['Avtomobil icarəsi (ekonom)', 'gün', 1500, 3500], ['Avtomobil icarəsi (SUV)', 'gün', 3500, 7000],
      ['Sürücülü avtomobil (VIP, gün)', 'gün', 8000, 15000], ['Elektrik skuter', 'saat', 300, 600],
      ['Velosiped icarəsi', 'saat', 150, 300],
    ]),
    g('taksi', 'Taksi', 'taksi dayanacağı', { kind: 'Səyyar', hours: '24 saat' }, [
      ['Taksi (şəhər daxili, km)', 'km', 40, 60], ['Taksi (qısa gediş, mərkəz)', 'xidmət', 250, 500],
    ]),
  ]],
  ['tur', 'Turlar və gəzinti', 'tour', [
    g('bogaz', 'Boğaz turları', 'Boğaz turları', { hours: '10:00–22:00', areas: ['Eminönü', 'Karaköy', 'Beşiktaş', 'Ortaköy', 'Üsküdar'], twice: true }, [
      ['Boğaz turu (ictimai gəmi, 1,5 saat)', 'bilet', 250, 500], ['Gün batımı Boğaz turu', 'nəfər', 900, 1800],
      ['Şam yeməyi və şou ilə Boğaz turu', 'nəfər', 1500, 3500], ['Özəl yaxta (2 saat)', 'xidmət', 10000, 30000],
    ]),
    g('seher_turu', 'Şəhər və gid turları', 'tur agentliyi', { kind: 'Fərdi', hours: '09:00–19:00', areas: ['Sultanahmet', 'Sirkeci', 'Taksim', 'Galata', 'Beyazıt'] }, [
      ['Tarixi yarımada piyada turu (gid ilə)', 'nəfər', 1000, 2500], ['Özəl gid (tam gün)', 'gün', 6000, 15000],
      ['Yemək turu (street food tour)', 'nəfər', 2500, 5000], ['Asiya tərəfi turu (Kadıköy–Üsküdar)', 'nəfər', 1200, 2500],
      ['Balat və Fener piyada turu', 'nəfər', 900, 2000],
    ]),
    g('gunluk', 'Günlük turlar', 'tur agentliyi', { hours: '08:00–20:00', areas: ['Sultanahmet', 'Laleli', 'Taksim', 'Eminönü'] }, [
      ['Adalar turu (Büyükada, günlük)', 'nəfər', 1500, 3000], ['Bursa və Uludağ turu', 'nəfər', 2500, 4500],
      ['Sapanca və Maşukiye turu', 'nəfər', 1500, 3000], ['Kapadokya turu (2 gün, uçuşla)', 'nəfər', 15000, 35000],
      ['Şile və Ağva turu', 'nəfər', 1500, 3000],
    ]),
    g('foto', 'Foto və xatirə', 'fotostudiyası', { kind: 'Fərdi', hours: '09:00–20:00', areas: ['Sultanahmet', 'Galata', 'Ortaköy', 'Balat'] }, [
      ['Osmanlı geyimində fotosessiya', 'xidmət', 1000, 2500], ['Fotoqraf (1 saat, şəhərdə)', 'saat', 2000, 5000],
      ['Uçan don (flying dress) fotosessiyası', 'xidmət', 4000, 9000],
    ]),
  ]],
  ['bilet', 'Muzey və biletlər', 'museum', [
    g('muzey', 'Muzeylər və saraylar', 'bilet kassası', { hours: '09:00–18:00', areas: ['Sultanahmet', 'Beşiktaş', 'Galata', 'Karaköy', 'Eminönü'] }, [
      ['Ayasofya (qalereya bileti)', 'bilet', 1200, 1500], ['Topqapı sarayı (Harem daxil)', 'bilet', 2500, 3200],
      ['Yerebatan sarnıcı', 'bilet', 1500, 1900], ['Dolmabahçe sarayı', 'bilet', 1500, 2200],
      ['Qalata qülləsi', 'bilet', 1300, 1700], ['Arxeologiya muzeyləri', 'bilet', 600, 900],
      ['Türk və İslam əsərləri muzeyi', 'bilet', 600, 900], ['İstanbul Modern', 'bilet', 800, 1300],
      ['Rahmi M. Koç muzeyi', 'bilet', 400, 700], ['Panorama 1453 muzeyi', 'bilet', 300, 500],
      ['Muzey Kart İstanbul (5 gün)', 'paket', 5000, 6000],
    ]),
    g('sou', 'Şou və əyləncə', 'şou salonu', { hours: '19:00–23:00', areas: ['Sirkeci', 'Sultanahmet', 'Taksim', 'Beşiktaş', 'Şişli'] }, [
      ['Dərviş səması şousu (sema)', 'bilet', 900, 1500], ['Türk gecəsi şousu (şam yeməyi ilə)', 'nəfər', 1500, 3000],
      ['Futbol oyunu bileti', 'bilet', 1500, 8000], ['İstanbul akvariumu', 'bilet', 900, 1500],
      ['Miniatürk', 'bilet', 400, 700], ['Çamlıca qülləsi seyr terası', 'bilet', 500, 900],
    ]),
  ]],
  ['hamam', 'Hamam və SPA', 'spa', [
    g('hamam', 'Türk hamamı', 'hamamı', { hours: '08:00–23:00', twice: true, areas: ['Sultanahmet', 'Beyazıt', 'Fatih', 'Karaköy', 'Üsküdar', 'Cihangir'] }, [
      ['Tarixi hamam paketi (kese + köpük + masaj)', 'nəfər', 3000, 6000], ['Məhəllə hamamı (kese + köpük)', 'nəfər', 800, 1500],
      ['Yalnız hamam girişi', 'nəfər', 400, 900],
    ]),
    g('spa', 'Masaj və SPA', 'SPA mərkəzi', { hours: '10:00–22:00' }, [
      ['Klassik masaj (1 saat)', 'saat', 1500, 3500], ['Aromaterapiya masajı', 'saat', 1800, 4000], ['Ayaq masajı (30 dəq)', 'xidmət', 700, 1500],
    ]),
  ]],
  ['berber', 'Bərbər və gözəllik', 'content_cut', [
    g('berber', 'Bərbər', 'bərbəri', { hours: '09:00–21:00', twice: true }, [
      ['Saç kəsimi', 'xidmət', 400, 1000], ['Saqqal düzəltmə', 'xidmət', 200, 500],
      ['Saç + saqqal', 'xidmət', 600, 1200], ['Üz təmizliyi (iplə / ağda)', 'xidmət', 100, 250],
      ['Türk bərbər paketi (saç, saqqal, maska)', 'xidmət', 900, 2000],
    ]),
    g('gozellik', 'Gözəllik salonu', 'gözəllik salonu', { hours: '10:00–20:00' }, [
      ['Manikür', 'xidmət', 500, 900], ['Pedikür', 'xidmət', 600, 1100], ['Fön (saç düzümü)', 'xidmət', 400, 900],
      ['Qaş dizaynı', 'xidmət', 200, 500], ['Makiyaj', 'xidmət', 1500, 4000],
    ]),
  ]],
  ['saglamliq', 'Sağlamlıq turizmi', 'medical_services', [
    g('dis', 'Diş', 'diş klinikası', { hours: '09:00–19:00', areas: ['Şişli', 'Nişantaşı', 'Beşiktaş', 'Kadıköy', 'Bakırköy', 'Fatih'] }, [
      ['Diş müayinəsi', 'xidmət', 500, 1500], ['Diş ağartma', 'xidmət', 5000, 10000],
      ['Diş implantı (1 ədəd)', 'ədəd', 20000, 45000], ['Zirkon tac (1 diş)', 'ədəd', 6000, 12000],
    ]),
    g('klinika', 'Klinika və estetika', 'klinikası', { hours: '09:00–19:00', areas: ['Şişli', 'Nişantaşı', 'Beşiktaş', 'Bakırköy', 'Kadıköy'] }, [
      ['Saç əkimi (FUE paketi)', 'paket', 60000, 150000], ['Lazer göz əməliyyatı', 'xidmət', 40000, 90000],
      ['Həkim müayinəsi (özəl klinika)', 'xidmət', 1500, 3500], ['Check-up paketi', 'paket', 6000, 15000],
    ]),
  ]],
  ['aptek', 'Aptek', 'local_pharmacy', [
    g('aptek', 'Aptek məhsulları', 'apteki', { hours: '08:30–19:30' }, [
      ['Parasetamol (ağrıkəsici)', 'ədəd', 50, 120], ['İbuprofen', 'ədəd', 80, 150],
      ['Günəş kremi (SPF 50)', 'ədəd', 400, 900], ['Plaster dəsti', 'ədəd', 50, 120],
      ['İshala qarşı dərman', 'ədəd', 100, 250], ['Termometr', 'ədəd', 150, 300],
      ['Ağcaqanad əleyhinə sprey', 'ədəd', 150, 300], ['Ağrıkəsici gel', 'ədəd', 150, 300],
    ]),
  ]],
  ['rabite', 'Rabitə və internet', 'sim_card', [
    g('sim', 'SIM və eSIM', 'rabitə mağazası', { hours: '09:00–22:00', areas: ['İstanbul Hava Limanı', 'Sabiha Gökçen', 'Taksim', 'Sultanahmet', 'Kadıköy', 'Şişli'] }, [
      ['eSIM 10 GB (30 gün)', 'paket', 600, 1200], ['eSIM limitsiz (7 gün)', 'paket', 900, 1800],
      ['Turist SIM kartı (20 GB)', 'paket', 1700, 2800], ['Portativ Wi‑Fi cihazı icarəsi', 'gün', 200, 500],
    ]),
    g('cihaz', 'Telefon və aksesuar', 'telefon ustası', { hours: '10:00–21:00' }, [
      ['Telefon ekranı təmiri', 'xidmət', 2500, 9000], ['Batareya dəyişmə', 'xidmət', 1200, 3500],
      ['Powerbank icarəsi', 'saat', 50, 120], ['Adapter / şarj kabeli', 'ədəd', 150, 400],
    ]),
  ]],
  ['pul', 'Valyuta və pul', 'currency_exchange', [
    g('pul', 'Valyuta və köçürmə', 'valyuta məntəqəsi', { hours: '09:00–20:00', areas: ['Sultanahmet', 'Beyazıt', 'Eminönü', 'Taksim', 'Laleli', 'Kadıköy'] }, [
      ['Valyuta mübadiləsi (komissiya)', 'xidmət', 0, 150], ['Pul köçürməsi (xaricdən / xaricə)', 'xidmət', 200, 800],
      ['Tax Free (ƏDV) qaytarma xidməti', 'xidmət', 0, 300],
    ]),
  ]],
  ['suvenir', 'Suvenir və hədiyyə', 'redeem', [
    g('suvenir', 'Suvenirlər', 'suvenir mağazası', { hours: '09:00–21:00', twice: true, areas: ['Beyazıt', 'Eminönü', 'Sultanahmet', 'Galata', 'Kadıköy', 'Üsküdar', 'Ortaköy'] }, [
      ['Lokum (1 kq)', 'kq', 500, 1500], ['Fıstıqlı lokum (1 kq)', 'kq', 900, 2000],
      ['Türk qəhvəsi (250 q)', 'ədəd', 200, 450], ['Türk çayı (1 kq)', 'kq', 300, 700],
      ['Nar çayı / meyvə çayı', 'ədəd', 150, 400], ['Ədviyyat dəsti', 'ədəd', 200, 600],
      ['Nazar muncuğu', 'ədəd', 50, 300], ['Mozaik lampa', 'ədəd', 600, 3000],
      ['Keramika boşqab (İznik üslubu)', 'ədəd', 300, 1500], ['Mis cezvə', 'ədəd', 300, 1000],
      ['Peştamal (hamam dəsmalı)', 'ədəd', 300, 800], ['Zeytun yağı sabunu', 'ədəd', 100, 300],
      ['Kilim (kiçik)', 'ədəd', 3000, 15000], ['Əl toxuması xalça (1×1,5 m)', 'ədəd', 15000, 80000],
      ['Nargilə dəsti', 'ədəd', 1500, 5000],
    ]),
  ]],
  ['geyim', 'Geyim və dərzi', 'checkroom', [
    g('derzi', 'Dərzi', 'dərzisi', { hours: '09:00–19:00' }, [
      ['Şalvar qısaltma', 'xidmət', 150, 300], ['Fermuar dəyişmə', 'xidmət', 200, 400],
      ['Paltar daraltma', 'xidmət', 300, 700], ['Kostyum tikişi (1–3 gün)', 'xidmət', 10000, 30000],
    ]),
    g('magaza', 'Geyim və ayaqqabı', 'butiki', { hours: '10:00–22:00', areas: ['Laleli', 'Beyazıt', 'Nişantaşı', 'Şişli', 'Taksim', 'Kadıköy', 'Bakırköy'] }, [
      ['Dəri gödəkçə', 'ədəd', 4000, 15000], ['Toptan geyim (Laleli, paket)', 'paket', 3000, 20000],
      ['Ayaqqabı təmiri', 'xidmət', 200, 600], ['Futbol forması', 'ədəd', 500, 1500],
    ]),
  ]],
  ['market', 'Market', 'shopping_basket', [
    g('market', 'Gündəlik məhsullar', 'marketi', { hours: '08:00–23:00' }, [
      ['Su 0,5 litr', 'ədəd', 10, 20], ['Su 5 litr', 'ədəd', 40, 70], ['Çörək', 'ədəd', 15, 25],
      ['Süd 1 litr', 'litr', 40, 60], ['Meyvə (mövsümi)', 'kq', 50, 150], ['Ayran (market)', 'ədəd', 20, 40],
    ]),
  ]],
  ['xidmet', 'Turist xidmətləri', 'luggage', [
    g('xidmet', 'Gündəlik xidmətlər', 'xidmət nöqtəsi', { hours: '08:00–22:00' }, [
      ['Baqaj saxlama', 'gün', 150, 400], ['Camaşırxana (yuma + qurutma)', 'kq', 100, 200],
      ['Ütü (köynək)', 'ədəd', 50, 100], ['Tərcüməçi', 'saat', 800, 2000],
      ['Kargo / poçt (xaricə kiçik paket)', 'xidmət', 1000, 3000], ['Notarial tərcümə (1 səhifə)', 'xidmət', 500, 1500],
      ['Uşaq baxıcısı', 'saat', 300, 600],
    ]),
  ]],
  ['avtomobil', 'Avtomobil', 'directions_car', [
    g('avto', 'Avtomobil xidmətləri', 'avto servisi', { hours: '09:00–19:00', areas: ['Fatih', 'Şişli', 'Bakırköy', 'Kadıköy', 'Eyüpsultan', 'Üsküdar'] }, [
      ['Təkər zənciri', 'ədəd', 700, 1500], ['Yağ dəyişmə', 'xidmət', 1500, 4000],
      ['Avtomobil yuma', 'xidmət', 300, 800], ['Təkər təmiri', 'xidmət', 200, 500],
      ['Evakuator (yol yardımı)', 'xidmət', 2000, 5000],
    ]),
  ]],
];

// ---- tərcümələr (catalog/translations.tsv: az → en, tr, ru) ----
const LANGS = ['en', 'tr', 'ru'];
const T = new Map();
for (const line of readFileSync(join(root, 'catalog', 'translations.tsv'), 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [az, ...rest] = line.split('\t');
  if (rest.length !== 3) throw new Error(`tərcümə sətri natamamdır: ${az}`);
  T.set(az, Object.fromEntries(LANGS.map((l, i) => [l, rest[i].trim()])));
}
const tr = (az) => {
  const v = T.get(az);
  if (!v) throw new Error(`tərcümə yoxdur: "${az}" → catalog/translations.tsv`);
  return v;
};

// Nümunə (TEST) obyektlərin adı: "<bölgə> <türkcə vitrin adı>", İstanbulda olduğu kimi.
const SHOP = {
  doner: 'Dönercisi', kebab: 'Kebapçısı', kuce: 'Sokak Lezzetleri', pide: 'Pide Salonu', balik: 'Balık Evi',
  ev: 'Esnaf Lokantası', seher: 'Kahvaltı Evi', azeri: 'Azerbaycan Mutfağı', vegan: 'Vegan Kafe', sirin: 'Tatlıcısı',
  icki: 'Çay Bahçesi', hostel: 'Hostel', otel: 'Otel', menzil: 'Suites', transfer: 'Transfer', ictimai: 'Ulaşım Noktası',
  icare: 'Kiralama', taksi: 'Taksi Durağı', bogaz: 'Boğaz Turları', seher_turu: 'Rehberli Turlar', gunluk: 'Turizm Acentesi',
  foto: 'Foto Stüdyo', muzey: 'Bilet Gişesi', sou: 'Gösteri Salonu', hamam: 'Hamamı', spa: 'Spa', berber: 'Berberi',
  gozellik: 'Güzellik Salonu', dis: 'Diş Kliniği', klinika: 'Klinik', aptek: 'Eczanesi', sim: 'İletişim', cihaz: 'Telefon Tamiri',
  pul: 'Döviz', suvenir: 'Hediyelik', derzi: 'Terzisi', magaza: 'Butik', market: 'Market', xidmet: 'Turist Noktası', avto: 'Oto Servis',
};

// ---- deterministik nümunə elanları ----
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rnd(seed) { return (hash(seed) % 10000) / 10000; }
function nice(v) {
  const step = v < 100 ? 5 : v < 1000 ? 10 : v < 10000 ? 50 : 500;
  return Math.round(v / step) * step;
}

const samples = [];
const categories = CATEGORIES.map(([slug, name, icon, groups], ci) => {
  for (const grp of groups) {
    const areas = grp.areas ?? CENTRAL;
    for (const [ii, [item, unit, min, max]] of grp.items.entries()) {
      const copies = grp.twice ? 2 : 1;
      for (let k = 0; k < copies; k++) {
        const key = `${slug}/${grp.slug}/${item}/${k}`;
        const area = areas[(hash(key) + ii + k * 3) % areas.length];
        const [alat, alon] = AREAS[area];
        const price = Math.min(max, Math.max(min, nice(min + (max - min) * (0.15 + 0.7 * rnd(key + 'p')))));
        samples.push({
          name: `${area} ${SHOP[grp.slug] ?? grp.vendor}`,
          category: slug, sub: grp.slug, service: item, price, unit, area,
          kind: grp.kind ?? 'Sabit', hours: grp.hours ?? '',
          lat: +(alat + (rnd(key + 'a') - 0.5) * 0.008).toFixed(5),
          lon: +(alon + (rnd(key + 'o') - 0.5) * 0.010).toFixed(5),
        });
      }
    }
  }
  return {
    slug, name, i18n: tr(name), icon, sort: (ci + 1) * 10,
    groups: groups.map((x) => ({
      slug: x.slug, name: x.name, i18n: tr(x.name),
      items: x.items.map(([n, unit, min, max]) => ({ name: n, i18n: tr(n), unit, min, max })),
    })),
  };
});

const units = ['porsiya', 'ədəd', 'kq', 'litr', 'xidmət', 'gecə', 'gün', 'ay', 'saat', 'nəfər', 'bilet', 'paket', 'km'];
for (const c of categories) for (const gr of c.groups) for (const it of gr.items) {
  if (!units.includes(it.unit)) throw new Error(`naməlum vahid: ${it.unit} (${it.name})`);
  if (!(it.min <= it.max)) throw new Error(`min > max: ${it.name}`);
}

const out = {
  version: 2,
  languages: ['az', ...LANGS],
  city: 'İstanbul',
  currency: 'TRY',
  note: 'Qiymətlər 2026 üçün turist bölgələrində təxmini aralıqdır; real satıcı və ya rəsmi tarif deyil.',
  units,
  areas: Object.entries(AREAS).map(([name, [lat, lon]]) => ({ name, lat, lon })),
  categories,
  samples,
};
const json = JSON.stringify(out, null, 1) + '\n';
for (const p of ['backend/src/catalog/istanbul.json', 'mobile/assets/istanbul_catalog.json']) {
  mkdirSync(dirname(join(root, p)), { recursive: true });
  writeFileSync(join(root, p), json);
}
const items = categories.reduce((n, c) => n + c.groups.reduce((m, x) => m + x.items.length, 0), 0);
console.log(`${categories.length} kateqoriya, ${categories.reduce((n, c) => n + c.groups.length, 0)} qrup, ${items} növ, ${samples.length} nümunə elan`);
