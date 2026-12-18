// DoluGün çekirdek kurallarının denemesi. Kullanım: node test/cekirdek_test.js
'use strict';
const DG = require('../app/src/main/assets/cekirdek.js');

let gecen = 0;
const hatalar = [];
function esit(ad, gelen, beklenen) {
  const g = JSON.stringify(gelen);
  const b = JSON.stringify(beklenen);
  if (g === b) gecen++;
  else hatalar.push(`${ad}\n    gelen:    ${g}\n    beklenen: ${b}`);
}
const dogru = (ad, kosul) => esit(ad, !!kosul, true);
const metinler = gun => gun.satirlar.map(s => (s.saat ? s.saat + ' ' : '') + s.metin);

// ── Saat ──
for (const [ham, beklenen] of [
  ['7', '07:00'], ['7.30', '07:30'], ['7:30', '07:30'], ['730', '07:30'], ['0730', '07:30'], ['7.3', '07:30'],
  [' 9,15 ', '09:15'], ['12', '12:00'], ['1200', '12:00'], ['23.59', '23:59'], ['0', '00:00'], ['00.00', '00:00'],
  ['24', null], ['7.75', null], ['25.00', null], ['abc', null], ['', null], ['12345', null], ['7.300', null], [null, null],
]) esit(`saatCoz(${JSON.stringify(ham)})`, DG.saatCoz(ham), beklenen);

esit('dakika', [DG.dakika('07:30'), DG.dakika('00:00'), DG.dakika(null)], [450, 0, -1]);

// ── Satır ayıklama ──
esit('başta saat', DG.satirAyikla('7.30 Nefes egzersizleri'), { saat: '07:30', metin: 'Nefes egzersizleri', not: false });
esit('iki nokta', DG.satirAyikla('10:00 HEMBA / Türkçe'), { saat: '10:00', metin: 'HEMBA / Türkçe', not: false });
esit('sayı saat değil', DG.satirAyikla('3 bardak su iç'), { saat: null, metin: '3 bardak su iç', not: false });
esit('yalnız saat', DG.satirAyikla('21.00'), { saat: '21:00', metin: '', not: false });
esit('geçersiz saat metinde kalır', DG.satirAyikla('25.00 Uyku'), { saat: null, metin: '25.00 Uyku', not: false });
esit('aralık ayrılmaz', DG.satirAyikla('13.00-14.00 İlmihal').saat, null);
esit('not satırı', DG.satirAyikla('// Mesleğe başladıktan sonra erkene alınacak //').not, true);
esit('saatli not', DG.satirAyikla('7.00 // Erken Sabah'), { saat: '07:00', metin: '// Erken Sabah', not: true });
esit('fazla boşluk', DG.satirAyikla('   8.00    Kahvaltı   ').metin, 'Kahvaltı');

const yapisan = DG.metniBol([
  'Erken Sabah (Beceri Takviye)', '', '7.30 Nefes egzersizleri', "8.00 Kur'an-ı Kerim'i Güzel Okuma (Taklit Çalışması)",
  '// Mesleğe başladıktan sonra bu kısım daha erkene alınacak //', '☐ 9.00 Nesnelere odaklanma çalışması',
  '- 9.10 O nesne hakkında yazı yazma', '• Kitap okuma', '[x] 12.00 Kahvaltı', '21.00', '   ',
].join('\r\n'));
esit('yapıştırma: satır sayısı', yapisan.length, 9);
esit('yapıştırma: saatler', yapisan.map(s => s.saat), [null, '07:30', '08:00', null, '09:00', '09:10', null, '12:00', '21:00']);
esit('yapıştırma: işaretler atıldı', yapisan.map(s => s.metin).slice(4, 8),
  ['Nesnelere odaklanma çalışması', 'O nesne hakkında yazı yazma', 'Kitap okuma', 'Kahvaltı']);
esit('yapıştırma: not', yapisan.map(s => s.not), [false, false, false, true, false, false, false, false, false]);

// ── Tarih ──
esit('gunEkle ay/yıl', [DG.gunEkle('2026-12-31', 1), DG.gunEkle('2026-03-01', -1), DG.gunEkle('2024-02-28', 1)],
  ['2027-01-01', '2026-02-28', '2024-02-29']);
esit('haftaGunu', [DG.haftaGunu('2026-12-13'), DG.haftaGunu('2026-12-14'), DG.haftaGunu('2026-12-19')], [7, 1, 6]);
esit('gunFarki', [DG.gunFarki('2026-12-13', '2027-01-02'), DG.gunFarki('2026-03-28', '2026-03-30')], [20, 2]);
esit('tarihYazisi bugün', DG.tarihYazisi('2026-12-13', '2026-12-13'), { yakin: 'Bugün', gunAy: '13 Aralık', haftaGunu: 'Pazar' });
esit('tarihYazisi yarın/dün', [DG.tarihYazisi('2026-12-14', '2026-12-13').yakin, DG.tarihYazisi('2026-12-12', '2026-12-13').yakin], ['Yarın', 'Dün']);
esit('tarihYazisi başka yıl', DG.tarihYazisi('2027-01-05', '2026-12-13').gunAy, '5 Ocak 2027');
esit('aydaki gün', [DG.aydakiGunSayisi(2026, 1), DG.aydakiGunSayisi(2028, 1), DG.aydakiGunSayisi(2026, 11)], [28, 29, 31]);

// ── Rutin yardımcıları ──
esit('kezdenBitis hafta içi 5 kez (pazardan)', DG.kezdenBitis([1, 2, 3, 4, 5], '2026-12-13', 5), '2026-12-18');
esit('kezdenBitis her gün 1 kez', DG.kezdenBitis([1, 2, 3, 4, 5, 6, 7], '2026-12-13', 1), '2026-12-13');
esit('kezSay', DG.kezSay([6, 7], '2026-12-13', '2026-12-31'), 5);
esit('gunlerYazisi', [[1, 2, 3, 4, 5, 6, 7], [5, 4, 3, 2, 1], [7, 6], [1, 3, 5], [3], []].map(DG.gunlerYazisi),
  ['Her gün', 'Hafta içi', 'Hafta sonu', 'Pzt, Çar, Cum', 'Çarşamba', 'Gün seçilmedi']);
esit('rutinDonemi sürekli', DG.rutinDonemi({ bas: '2026-12-13', bit: null }, '2026-12-13'), "13 Aralık'tan itibaren, sürekli");
esit('rutinDonemi bitişli', DG.rutinDonemi({ bas: '2026-12-13', bit: '2027-02-01' }, '2026-12-13'), "13 Aralık'tan 1 Şubat'a (2027) kadar");
esit('rutinDonemi ekler', DG.rutinDonemi({ bas: '2026-04-01', bit: '2026-09-30' }, '2026-04-01'), "1 Nisan'dan 30 Eylül'e kadar");

// ── Sıralama ──
const S = (saat, metin) => DG.yeniSatir({ saat, metin });
esit('saateGoreSirala', metinler({ satirlar: DG.saateGoreSirala([S(null, 'Başlık'), S('09:00', 'C'), S(null, 'C devam'), S('07:30', 'A'), S('08:00', 'B'), S('07:30', 'A2')]) }),
  ['Başlık', '07:30 A', '07:30 A2', '08:00 B', '09:00 C', 'C devam']);
esit('zamanaGoreYerlestir', metinler({ satirlar: DG.zamanaGoreYerlestir([S(null, 'Başlık'), S('07:30', 'A'), S(null, 'A devam'), S('09:00', 'C')], [S('08:00', 'B'), S(null, 'B devam'), S('06:00', 'Erken'), S('22:00', 'Gece')]) }),
  ['Başlık', '06:00 Erken', '07:30 A', 'A devam', '08:00 B', 'B devam', '09:00 C', '22:00 Gece']);
esit('zamanaGoreYerlestir saatsiz öbek sona', metinler({ satirlar: DG.zamanaGoreYerlestir([S('07:30', 'A')], [S(null, 'X'), S('06:00', 'Y')]) }),
  ['06:00 Y', '07:30 A', 'X']);

// ── Rutin senaryosu ──
const BUGUN = '2026-12-13'; // Pazar
const d = DG.yeniDurum();
const gecmis = DG.bosGun();
gecmis.satirlar.push(S('10:00', 'Eski iş'));
d.gunler['2026-12-10'] = gecmis;
const sali = DG.bosGun(); // rutin kurulmadan önce yazılmış gelecek gün
sali.satirlar.push(S('14:00', 'Diş hekimi'), S(null, 'Hediye al'));
d.gunler['2026-12-15'] = sali;

const bugun = DG.bosGun();
bugun.ust.push(DG.yeniIs({ metin: 'Fatura öde' }), DG.yeniIs({ metin: '  ' }));
bugun.satirlar.push(S('07:30', 'Nefes egzersizleri'), S('08:00', "Kur'an-ı Kerim"), S(null, 'Yazı yazma'),
  DG.yeniSatir({ metin: '// öğleden sonra', not: true }), S('12:00', 'Kahvaltı'), S(null, ''));
bugun.satirlar[0].bitti = true;
d.gunler[BUGUN] = bugun;

const r = DG.rutinKur(d, { ad: '', gunler: [1, 2, 3, 4, 5, 6, 7], bas: BUGUN, bit: null }, BUGUN, BUGUN);
esit('rutin: adı günlerden', DG.rutinAdi(r), 'Her gün');
esit('rutin: plan', metinler(r.plan), ['07:30 Nefes egzersizleri', "08:00 Kur'an-ı Kerim", 'Yazı yazma', '// öğleden sonra', '12:00 Kahvaltı']);
esit('rutin: üst işler (boş alınmaz)', r.plan.ust.map(o => o.metin), ['Fatura öde']);
dogru('rutin: kaynak gün bağlandı', bugun.rutin === r.id && bugun.satirlar.every(s => s.k) && bugun.ust.every(o => o.k));
dogru('rutin: kaynak günün işareti korundu', bugun.satirlar[0].bitti);
esit('rutin: boş satır atıldı', bugun.satirlar.length, 5);

let g = DG.gunGetir(d, '2026-12-14');
dogru('yarın: kayıtsız, rutinden', !g.kayitli && g.rutin === r && g.gun.satirlar.length === 5 && g.gun.satirlar.every(s => !s.bitti && s.k));
esit('yarın: üst iş', g.gun.ust.map(o => o.metin), ['Fatura öde']);
esit('salı: kendi satırları saatine göre araya girdi', metinler(d.gunler['2026-12-15']),
  ['07:30 Nefes egzersizleri', "08:00 Kur'an-ı Kerim", 'Yazı yazma', '// öğleden sonra', '12:00 Kahvaltı', '14:00 Diş hekimi', 'Hediye al']);
dogru('salı: rutine bağlandı', d.gunler['2026-12-15'].rutin === r.id);
esit('geçmiş güne dokunulmadı', metinler(d.gunler['2026-12-10']), ['10:00 Eski iş']);
dogru('geçmiş gün rutinsiz', !d.gunler['2026-12-10'].rutin);
esit('rutinden önceki gün boş', DG.gunGetir(d, '2026-12-12').gun.satirlar.length, 0);

// Çarşamba: o güne özel değişiklikler
const car = DG.gunGetir(d, '2026-12-16').gun;
d.gunler['2026-12-16'] = car;
DG.ogeSil(car, 'satirlar', car.satirlar[4].id); // Kahvaltı o gün yok
DG.bagiKopar(car, car.satirlar[2]);
car.satirlar[2].metin = 'Yazı yazma (30 dk)';
car.satirlar.splice(2, 0, S(null, 'Çay molası')); // Kur'an'dan sonra
car.satirlar[0].bitti = true;
esit('çarşamba: gizli', car.gizli.length, 2);

// Rutin değişti: ilk satırın yazısı, yeni 13:00 satırı
r.plan.satirlar[0].metin = 'Nefes egzersizleri (10 tur)';
r.plan.satirlar.push({ id: DG.yeniId(), saat: '13:00', metin: 'Öğle yemeği', not: false });
DG.rutinleriUygula(d, BUGUN);
esit('bugün: rutin değişikliği geldi', metinler(bugun).slice(0, 1).concat(metinler(bugun).slice(-1)), ['07:30 Nefes egzersizleri (10 tur)', '13:00 Öğle yemeği']);
dogru('bugün: işaret korundu', bugun.satirlar[0].bitti);
esit('çarşamba: kendi değişiklikleri korundu', metinler(car),
  ['07:30 Nefes egzersizleri (10 tur)', "08:00 Kur'an-ı Kerim", 'Çay molası', 'Yazı yazma (30 dk)', '// öğleden sonra', '13:00 Öğle yemeği']);
dogru('çarşamba: işaret korundu', car.satirlar[0].bitti);
esit('salı: değişiklik geldi, kendi satırları yerinde', metinler(d.gunler['2026-12-15']),
  ['07:30 Nefes egzersizleri (10 tur)', "08:00 Kur'an-ı Kerim", 'Yazı yazma', '// öğleden sonra', '12:00 Kahvaltı', '13:00 Öğle yemeği', '14:00 Diş hekimi', 'Hediye al']);
esit('yarın (kayıtsız) yeni rutinle', metinler(DG.gunGetir(d, '2026-12-14').gun).length, 6);
const kurulmus = JSON.stringify(d.gunler['2026-12-15']);
DG.rutinleriUygula(d, BUGUN);
esit('yeniden kurmak bir şey değiştirmez', JSON.stringify(d.gunler['2026-12-15']), kurulmus);

// Rutini çarşambanın planına göre güncelle: Kahvaltı rutinden çıkar, Çay molası ve değişen yazı girer
bugun.satirlar.find(s => s.metin === 'Kahvaltı').bitti = true; // bugün işaretlenmiş: silinmemeli
DG.rutiniGundenGuncelle(d, '2026-12-16', BUGUN);
esit('güncelleme: rutin planı', metinler(r.plan),
  ['07:30 Nefes egzersizleri (10 tur)', "08:00 Kur'an-ı Kerim", 'Çay molası', 'Yazı yazma (30 dk)', '// öğleden sonra', '13:00 Öğle yemeği']);
esit('güncelleme: çarşamba artık tamamen rutinden', [car.gizli.length, car.satirlar.every(s => s.k)], [0, true]);
esit('güncelleme: bugün işaretli Kahvaltı kaldı', metinler(bugun),
  ['07:30 Nefes egzersizleri (10 tur)', "08:00 Kur'an-ı Kerim", 'Çay molası', 'Yazı yazma (30 dk)', '// öğleden sonra', '12:00 Kahvaltı', '13:00 Öğle yemeği']);
esit('güncelleme: salıda işaretsiz Kahvaltı kalktı', metinler(d.gunler['2026-12-15']).includes('12:00 Kahvaltı'), false);
dogru('güncelleme: salının kendi satırları duruyor', metinler(d.gunler['2026-12-15']).includes('14:00 Diş hekimi'));

// İkinci rutin: hafta sonu (daha yeni) → cumartesi ona geçer
const r2 = DG.rutinKur(d, { ad: 'Hafta sonu planı', gunler: [6, 7], bas: '2026-12-14', bit: null }, null, BUGUN);
esit('çakışma: cumartesi yeni rutin', DG.gununRutini(d, '2026-12-19').id, r2.id);
esit('çakışma: cuma eski rutin', DG.gununRutini(d, '2026-12-18').id, r.id);
esit('çakışma: bugün (pazar, yeni rutin başlamadan önce)', DG.gununRutini(d, BUGUN).id, r.id);

// Rutin bitişi: salıdan sonra bitsin
r.bit = '2026-12-15';
DG.rutinleriUygula(d, BUGUN);
esit('bitiş: çarşamba rutinden ayrıldı, yalnız işaretli satır kaldı', [car.rutin, metinler(car)], [null, ['07:30 Nefes egzersizleri (10 tur)']]);
esit('bitiş: perşembe boş', DG.gunGetir(d, '2026-12-17').gun.satirlar.length, 0);
dogru('bitiş: salı hâlâ bağlı', d.gunler['2026-12-15'].rutin === r.id);

// Günü boşalt (rutinsiz) → rutin gelmez
const cmt = DG.bosGun();
cmt.rutinsiz = true;
d.gunler['2026-12-19'] = cmt;
DG.rutinleriUygula(d, BUGUN);
dogru('rutinsiz gün boş kalır', d.gunler['2026-12-19'].satirlar.length === 0 && !d.gunler['2026-12-19'].rutin);

// Rutini sil → bugün yerinde kalır, salı kendi satırlarıyla kalır
DG.rutinSil(d, r.id, BUGUN);
dogru('silme: bugün yerinde, rutinsiz', !bugun.rutin && bugun.satirlar.length === 7 && bugun.satirlar.every(s => !s.k));
esit('silme: salı yalnız kendi satırları', metinler(d.gunler['2026-12-15']), ['14:00 Diş hekimi', 'Hediye al']);
esit('silme: rutin listesi', d.rutinler.map(x => x.id), [r2.id]);

// Kayıtsız bugün rutinden geliyorsa silinince bugünkü plan kaydedilir
const d2 = DG.yeniDurum();
const r3 = DG.rutinKur(d2, { gunler: [7], bas: '2026-12-06', bit: null }, null, BUGUN);
r3.plan.satirlar.push({ id: DG.yeniId(), saat: '09:00', metin: 'Pazar kahvaltısı', not: false });
DG.rutinSil(d2, r3.id, BUGUN);
esit('silme: kayıtsız bugün korundu', metinler(d2.gunler[BUGUN] || DG.bosGun()), ['09:00 Pazar kahvaltısı']);

// Özet
esit('özet: bugün', DG.gunOzeti(d, BUGUN), { toplam: 7, biten: 2 }); // 1 üst iş + 6 satır (not hariç); Nefes ve Kahvaltı bitti
const d3 = DG.yeniDurum();
DG.rutinKur(d3, { gunler: [1, 2, 3, 4, 5, 6, 7], bas: BUGUN, bit: null }, null, BUGUN).plan.satirlar.push(
  { id: 'a', saat: '07:00', metin: 'Kalk', not: false }, { id: 'b', saat: null, metin: '// not', not: true });
esit('özet: kayıtsız gün rutinden', DG.gunOzeti(d3, '2026-12-20'), { toplam: 1, biten: 0 });

// Kayıt denetimi ve yedek
esit('bozuk kayıt → boş', DG.durumuDuzelt('saçma'), DG.yeniDurum());
const bozuk = DG.durumuDuzelt({
  gunler: { '2026-12-13': { satirlar: [{ id: 'x', saat: '7.30', metin: 5, bitti: 1 }] }, 'yanlis': {} },
  rutinler: [{ id: 'r', gunler: [0, 1, 9, '3'], bas: '2026-12-13', bit: 'yok', plan: { satirlar: [{ saat: '08:00', metin: 'A' }] } }, { bas: 'x' }],
  ayarlar: { tema: 'koyu', boyut: 'dev' },
});
esit('denetim: günler', Object.keys(bozuk.gunler), ['2026-12-13']);
esit('denetim: satır', bozuk.gunler['2026-12-13'].satirlar[0], { id: 'x', saat: null, metin: '5', bitti: true, istisna: null, not: false, k: null, bosluk: false });
esit('denetim: rutin', [bozuk.rutinler.length, bozuk.rutinler[0].gunler, bozuk.rutinler[0].bit, bozuk.rutinler[0].plan.satirlar[0].saat], [1, [1, 3], null, '08:00']);
esit('denetim: ayarlar', bozuk.ayarlar, { tema: 'koyu', boyut: 'orta' });
const yedek = DG.yedekYaz(d, new Date(Date.UTC(2026, 11, 13, 7)));
esit('yedek: geri okunur', JSON.stringify(DG.yedekOku(yedek)), JSON.stringify(DG.durumuDuzelt(JSON.parse(JSON.stringify(d)))));
let mesaj = '';
try { DG.yedekOku('{"a":1}'); } catch (e) { mesaj = e.message; }
esit('yedek: yanlış dosya', mesaj, 'Bu dosya bir DoluGün yedeği değil.');
try { DG.yedekOku('{bozuk'); } catch (e) { mesaj = e.message; }
esit('yedek: okunamayan dosya', mesaj, 'Dosya okunamadı.');

// ── Haftalık ve aylık plan ──
esit('haftaBasi', [DG.haftaBasi('2026-12-17'), DG.haftaBasi('2026-12-14'), DG.haftaBasi('2026-12-20'), DG.haftaBasi('2027-01-01')],
  ['2026-12-14', '2026-12-14', '2026-12-14', '2026-12-28']);
esit('haftaYazisi bu hafta', DG.haftaYazisi('2026-12-14', '2026-12-17'), { yakin: 'Bu hafta', aralik: '14–20 Aralık' });
esit('haftaYazisi gelecek/geçen', [DG.haftaYazisi('2026-12-21', '2026-12-17').yakin, DG.haftaYazisi('2026-12-07', '2026-12-17').yakin], ['Gelecek hafta', 'Geçen hafta']);
esit('haftaYazisi iki ay', DG.haftaYazisi('2026-11-30', '2026-12-17').aralik, '30 Kasım – 6 Aralık');
esit('haftaYazisi yıl dönümü', DG.haftaYazisi('2026-12-28', '2026-12-17'), { yakin: '', aralik: '28 Aralık 2026 – 3 Ocak 2027' });
esit('ayEkle', [DG.ayEkle('2026-12', 1), DG.ayEkle('2026-01', -1), DG.ayEkle('2026-05', 0)], ['2027-01', '2025-12', '2026-05']);
esit('ayinGunSayisi', [DG.ayinGunSayisi('2026-02'), DG.ayinGunSayisi('2028-02'), DG.ayinGunSayisi('2026-12')], [28, 29, 31]);
esit('ayYazisi', [DG.ayYazisi('2026-12', '2026-12-17'), DG.ayYazisi('2027-01', '2026-12-17').yakin, DG.ayYazisi('2026-10', '2026-12-17').yakin],
  [{ yakin: 'Bu ay', ad: 'Aralık 2026' }, 'Gelecek ay', '']);

esit('gunAdiCoz', ['Pazartesi', 'pzt', 'SALI', 'Sali', 'çarşamba', 'Çar', 'perşembe', 'Cuma', 'cumartesi', 'Cmt', 'Pazar', 'paz.', 'pazara', 'Not']
  .map(DG.gunAdiCoz), [1, 1, 2, 2, 3, 3, 4, 5, 6, 6, 7, 7, null, null]);
esit('gunAraligiCoz', ['Pazartesi-Perşembe', 'pzt – per', 'Salı', 'Cuma-Salı', 'Salı-Salı', 'x-y', 'Pzt-Sal-Çar'].map(DG.gunAraligiCoz),
  [[1, 4], [1, 4], [2, 2], null, [2, 2], null, null]);
esit('aralikCoz', ['18-24', '18–24', '18.24', '18,24', '18 24', '5', '0', '24-18', '30-32', '12345', ''].map(x => DG.aralikCoz(x, 31)),
  [[18, 24], [18, 24], [18, 24], [18, 24], [18, 24], [5, 5], null, null, null, null, null]);
esit('aralikCoz şubat', DG.aralikCoz('27-30', 28), null);
esit('gunEtiketi', [[1, 1], [6, 6], [1, 4], [6, 7], null].map(DG.gunEtiketi), ['Pazartesi', 'Cumartesi', 'Pzt–Per', 'Cmt–Paz', '']);
esit('aralikEtiketi', [[18, 24], [5, 5], null].map(DG.aralikEtiketi), ['18–24', '5', '']);

esit('hafta ayıkla: aralık', DG.haftaSatirAyikla('Salı-Perşembe Proje teslimi'), { sol: [2, 4], metin: 'Proje teslimi', not: false });
esit('hafta ayıkla: kısa aralık iki nokta', DG.haftaSatirAyikla('Pzt–Per: Proje'), { sol: [1, 4], metin: 'Proje', not: false });
esit('hafta ayıkla: tek gün iki nokta', DG.haftaSatirAyikla('Cuma: Ev temizliği'), { sol: [5, 5], metin: 'Ev temizliği', not: false });
esit('hafta ayıkla: "Cuma namazı" metin kalır', DG.haftaSatirAyikla('Cuma namazı'), { sol: null, metin: 'Cuma namazı', not: false });
esit('hafta ayıkla: pazara git', DG.haftaSatirAyikla('Pazara git'), { sol: null, metin: 'Pazara git', not: false });
esit('hafta ayıkla: geriye aralık metin', DG.haftaSatirAyikla('Cuma-Salı tatil').sol, null);
esit('hafta ayıkla: yalnız gün', DG.haftaSatirAyikla('Cumartesi:'), { sol: [6, 6], metin: '', not: false });
esit('hafta ayıkla: not', DG.haftaSatirAyikla('// hafta sonu dinlenme').not, true);
esit('ay ayıkla: aralık', DG.aySatirAyikla('18-24 Proje', 31), { sol: [18, 24], metin: 'Proje', not: false });
esit('ay ayıkla: aralık iki nokta', DG.aySatirAyikla('1 – 3: Tatil', 31), { sol: [1, 3], metin: 'Tatil', not: false });
esit('ay ayıkla: tek gün iki nokta', DG.aySatirAyikla('5: Fatura öde', 31), { sol: [5, 5], metin: 'Fatura öde', not: false });
esit('ay ayıkla: sayı metin kalır', DG.aySatirAyikla('3 bardak su', 31).sol, null);
esit('ay ayıkla: saat metin kalır', DG.aySatirAyikla('10:00 Toplantı', 31), { sol: null, metin: '10:00 Toplantı', not: false });
esit('ay ayıkla: ayı aşan metin kalır', DG.aySatirAyikla('27-30 Kamp', 28).sol, null);
esit('yapıştırma: haftalık', DG.metniBol('Pazartesi: KPSS deneme\n• Salı-Perşembe Proje\nCuma namazı', { ayikla: DG.haftaSatirAyikla })
  .map(x => [x.sol, x.metin]), [[[1, 1], 'KPSS deneme'], [[2, 4], 'Proje'], [null, 'Cuma namazı']]);

const P = (sol, metin) => DG.yeniPlanSatiri({ sol, metin });
esit('solaGoreSirala', DG.solaGoreSirala([P(null, 'Not'), P([3, 5], 'C'), P(null, 'C devam'), P([1, 4], 'A'), P([1, 1], 'A0'), P([2, 2], 'B')]).map(x => x.metin),
  ['Not', 'A0', 'A', 'B', 'C', 'C devam']);
const ayPlan = { ust: [], satirlar: [P([18, 24], 'Proje'), P([20, 20], 'Doğum günü'), DG.yeniPlanSatiri({ sol: [1, 3], metin: '// not', not: true }), P([30, 31], 'Kapanış')] };
ayPlan.satirlar[1].bitti = true;
const oz = DG.ayGunOzetleri(ayPlan, 30);
esit('ay özeti', [oz[17], oz[18], oz[20], oz[1], oz[30], oz.length], [{ toplam: 0, biten: 0 }, { toplam: 1, biten: 0 }, { toplam: 2, biten: 1 },
  { toplam: 0, biten: 0 }, { toplam: 1, biten: 0 }, 31]);
const kopya = DG.planKopyasi({ ust: [DG.yeniIs({ metin: 'A', bitti: true }), DG.yeniIs({ metin: ' ' })], satirlar: ayPlan.satirlar }, 30);
esit('plan kopyası: işaretsiz, kırpılmış', [kopya.ust.map(o => [o.metin, o.bitti]), kopya.satirlar.map(x => [x.sol, x.bitti]), kopya.satirlar[0].id !== ayPlan.satirlar[0].id],
  [[['A', false]], [[[18, 24], false], [[20, 20], false], [[1, 3], false], [[30, 30], false]], true]);

const hd = DG.durumuDuzelt({
  haftalar: { '2026-12-14': { ust: [{ metin: 'X' }], satirlar: [{ sol: [2, 4], metin: 'P' }, { sol: [5, 9], metin: 'Q' }, { sol: 'x', metin: 'R' }] }, '2026-12-15': {} },
  aylar: { '2026-02': { satirlar: [{ sol: [27, 28], metin: 'A' }, { sol: [27, 30], metin: 'B' }] }, '2026-13': {} },
});
esit('denetim: haftalar (yalnız pazartesi)', Object.keys(hd.haftalar), ['2026-12-14']);
esit('denetim: hafta satırları', hd.haftalar['2026-12-14'].satirlar.map(x => x.sol), [[2, 4], null, null]);
esit('denetim: aylar', [Object.keys(hd.aylar), hd.aylar['2026-02'].satirlar.map(x => x.sol)], [['2026-02'], [[27, 28], null]]);
esit('yeni durumda boş haftalar/aylar', [DG.yeniDurum().haftalar, DG.yeniDurum().aylar], [{}, {}]);

// ── Satır boşluğu ve görünmez yazılar ──
esit('gorunurMu', ['', '   ', '\u200B', '\uFEFF\u200B ', '\uFFFC', 'a', '👍', '\u200Ba', null].map(DG.gorunurMu),
  [false, false, false, false, false, true, true, true, false]);
esit('görünmez yazı boş sayılır', [DG.satirAyikla('\u200B').metin, DG.satirAyikla('12.00 \u200B'), DG.haftaSatirAyikla('\uFFFC').metin, DG.aySatirAyikla('\u200B', 31).metin],
  ['', { saat: '12:00', metin: '', not: false }, '', '']);
esit('satirDolu/yapilacak görünmezi saymaz', [DG.satirDolu(S(null, '\u200B')), DG.yapilacak(S(null, '\u200B')), DG.isDolu({ metin: '\uFEFF' })], [false, false, false]);
const bolunmus = DG.metniBol('\n\n12.00 Kahvaltı\n\n\n13.00 İlmihal\n\u200B\n☐\n14.00 Ders\n\n', { bosluklu: true });
esit('yapıştırma: boş satırlar boşluk olur (art arda tek, baş/son atılır)', bolunmus.map(x => (x.bosluk ? '—' : (x.saat || '') + ' ' + x.metin)),
  ['12:00 Kahvaltı', '—', '13:00 İlmihal', '—', '14:00 Ders']);
esit('yapıştırma: boşluksuz istenince boş satırlar atılır', DG.metniBol('A\n\nB', {}).length, 2);
esit('yapıştırma: üst listede boşluk yok', DG.metniBol('A\n\nB', { saatsiz: true }).map(x => x.metin), ['A', 'B']);

const yarim = DG.durumuDuzelt({
  gunler: { '2026-12-18': {
    ust: [{ id: 'u', metin: '' }, { id: 'v', metin: 'İş' }, { id: 'w', metin: '\u200B' }],
    satirlar: [
      { id: 'a', saat: '12:00', metin: 'Kahvaltı' },
      { id: 'b', saat: null, metin: '' },
      { id: 'c', saat: null, metin: '\u200B\u200B' },
      { id: 'd', saat: null, metin: '', bosluk: true, bitti: true },
      { id: 'e', saat: null, metin: 'Yazılı', bosluk: true },
      { id: 'f', saat: '13:00', metin: '' },
      { id: 'g', saat: null, metin: '', not: true },
      { id: 'h', saat: '14:00', metin: '', bosluk: true },
    ] } },
  rutinler: [{ id: 'r', gunler: [5], bas: '2026-12-18', plan: { satirlar: [{ id: 'x', metin: 'A' }, { id: 'y', metin: '' }, { id: 'z', metin: '', bosluk: true }] } }],
  haftalar: { '2026-12-14': { satirlar: [{ id: 'p', sol: null, metin: '' }, { id: 'q', sol: null, metin: '', bosluk: true }, { id: 's', sol: [2, 2], metin: '' }] } },
});
const ys = yarim.gunler['2026-12-18'].satirlar;
esit('açılışta yarım kalmış boş satırlar atılır, boşluk kalır', ys.map(x => [x.id, x.bosluk]), [['a', false], ['d', true], ['e', false], ['f', false], ['h', false]]);
esit('boşluğun işareti temizlenir', ys[1].bitti, false);
esit('açılışta boş üst işler atılır', yarim.gunler['2026-12-18'].ust.map(o => o.id), ['v']);
esit('rutinde de', yarim.rutinler[0].plan.satirlar.map(x => [x.id, x.bosluk]), [['x', false], ['z', true]]);
esit('haftada da', yarim.haftalar['2026-12-14'].satirlar.map(x => [x.id, x.bosluk]), [['q', true], ['s', false]]);

// Rutin boşlukları taşır
const db = DG.yeniDurum();
const gb = DG.bosGun();
gb.satirlar.push(S('12:00', 'Kahvaltı'), DG.yeniSatir({ bosluk: true }), S('13:00', 'İlmihal'), DG.yeniSatir({ metin: '' }));
db.gunler['2026-12-18'] = gb;
const rb = DG.rutinKur(db, { gunler: [1, 2, 3, 4, 5, 6, 7], bas: '2026-12-18', bit: null }, '2026-12-18', '2026-12-18');
esit('rutin planında boşluk var, yarım satır yok', rb.plan.satirlar.map(x => (x.bosluk ? '—' : x.saat + ' ' + x.metin)), ['12:00 Kahvaltı', '—', '13:00 İlmihal']);
const ertesi = DG.gunGetir(db, '2026-12-19').gun;
esit('rutinden gelen günde boşluk', ertesi.satirlar.map(x => !!x.bosluk), [false, true, false]);
esit('boşluk yapılacak sayılmaz', DG.gunOzeti(db, '2026-12-19'), { toplam: 2, biten: 0 });
rb.plan.satirlar.splice(1, 1); // rutinden boşluk kalktı
DG.rutinleriUygula(db, '2026-12-18');
esit('rutinden kalkan boşluk bağlı günden de kalkar', db.gunler['2026-12-18'].satirlar.map(x => !!x.bosluk), [false, false]);
esit('saate göre sıralamada boşluk üstündeki satırla gider', DG.saateGoreSirala([S('13:00', 'B'), DG.yeniSatir({ bosluk: true }), S('12:00', 'A')]).map(x => x.bosluk ? '—' : x.metin), ['A', 'B', '—']);
esit('plan kopyası boşluğu taşır', DG.planKopyasi({ ust: [], satirlar: [DG.yeniPlanSatiri({ sol: [1, 1], metin: 'A' }), DG.yeniPlanSatiri({ bosluk: true }), DG.yeniPlanSatiri({ metin: '' })] }, 7)
  .satirlar.map(x => !!x.bosluk), [false, true]);

if (hatalar.length) {
  console.log(hatalar.map(h => 'HATA  ' + h).join('\n'));
  console.log(`${gecen} geçti, ${hatalar.length} hata`);
  process.exit(1);
}
console.log(`Hepsi geçti (${gecen} kontrol)`);
