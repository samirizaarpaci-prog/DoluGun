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
esit('saat aralığı', DG.satirAyikla('13.00-14.00 İlmihal'), { saat: '13:00-14:00', metin: 'İlmihal', not: false });
esit('saat aralığı: gece yarısını aşan', DG.satirAyikla('23.00 – 06.30 Uyku').saat, '23:00-06:30');
esit('saat aralığı: aynı saat aralık değil', DG.satirAyikla('13.00-13.00 X').saat, null);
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
esit('saateGoreSirala', metinler({ satirlar: DG.sirala('gun', [S(null, 'Başlık'), S('09:00', 'C'), S(null, 'C devam'), S('07:30', 'A'), S('08:00', 'B'), S('07:30', 'A2')]) }),
  ['Başlık', '07:30 A', '07:30 A2', '08:00 B', '09:00 C', 'C devam']);
esit('zamanaGoreYerlestir', metinler({ satirlar: DG.zamanaGoreYerlestir([S(null, 'Başlık'), S('07:30', 'A'), S(null, 'A devam'), S('09:00', 'C')], [S('08:00', 'B'), S(null, 'B devam'), S('06:00', 'Erken'), S('22:00', 'Gece')]) }),
  ['Başlık', '06:00 Erken', '07:30 A', 'A devam', '08:00 B', 'B devam', '09:00 C', '22:00 Gece']);
esit('zamanaGoreYerlestir saatsiz öbek sona', metinler({ satirlar: DG.zamanaGoreYerlestir([S('07:30', 'A')], [S(null, 'X'), S('06:00', 'Y')]) }),
  ['06:00 Y', '07:30 A', 'X']);

// ── Rutin senaryosu ──
const BUGUN = '2026-12-13'; // Pazar
const d = DG.yeniDurum();
const gecmis = DG.bosPlan();
gecmis.satirlar.push(S('10:00', 'Eski iş'));
d.gunler['2026-12-10'] = gecmis;
const sali = DG.bosPlan(); // rutin kurulmadan önce yazılmış gelecek gün
sali.satirlar.push(S('14:00', 'Diş hekimi'), S(null, 'Hediye al'));
d.gunler['2026-12-15'] = sali;

const bugun = DG.bosPlan();
bugun.ust.push(DG.yeniIs({ metin: 'Fatura öde' }), DG.yeniIs({ metin: '  ' }));
bugun.satirlar.push(S('07:30', 'Nefes egzersizleri'), S('08:00', "Kur'an-ı Kerim"), S(null, 'Yazı yazma'),
  DG.yeniSatir({ metin: '// öğleden sonra', not: true }), S('12:00', 'Kahvaltı'), S(null, ''));
bugun.satirlar[0].bitti = true;
d.gunler[BUGUN] = bugun;

const r = DG.rutinKur(d, { ad: '', gunler: [1, 2, 3, 4, 5, 6, 7], bas: BUGUN, bit: null }, BUGUN, BUGUN);
esit('rutin: adı günlerden', DG.rutinAdi(r), 'Her gün');
esit('rutin: plan', metinler(r.plan), ['07:30 Nefes egzersizleri', "08:00 Kur'an-ı Kerim", 'Yazı yazma', '// öğleden sonra', '12:00 Kahvaltı']);
esit('rutin: üst işler (boş alınmaz)', r.plan.ust.map(o => o.metin), ['Fatura öde']);
dogru('rutin: kaynak gün bağlandı', bugun.rutinler.join() === r.id && bugun.satirlar.every(s => s.k) && bugun.ust.every(o => o.k));
dogru('rutin: kaynak günün işareti korundu', bugun.satirlar[0].bitti);
esit('rutin: boş satır atıldı', bugun.satirlar.length, 5);

let g = DG.planGetir(d, 'gun', '2026-12-14');
dogru('yarın: kayıtsız, rutinden', !g.kayitli && g.rutinler[0] === r && g.plan.satirlar.length === 5 && g.plan.satirlar.every(s => !s.bitti && s.k));
esit('yarın: üst iş', g.plan.ust.map(o => o.metin), ['Fatura öde']);
esit('salı: kendi satırları saatine göre araya girdi', metinler(d.gunler['2026-12-15']),
  ['07:30 Nefes egzersizleri', "08:00 Kur'an-ı Kerim", 'Yazı yazma', '// öğleden sonra', '12:00 Kahvaltı', '14:00 Diş hekimi', 'Hediye al']);
dogru('salı: rutine bağlandı', d.gunler['2026-12-15'].rutinler.join() === r.id);
esit('geçmiş güne dokunulmadı', metinler(d.gunler['2026-12-10']), ['10:00 Eski iş']);
dogru('geçmiş gün rutinsiz', !d.gunler['2026-12-10'].rutinler.length);
esit('rutinden önceki gün boş', DG.planGetir(d, 'gun', '2026-12-12').plan.satirlar.length, 0);

// Çarşamba: o güne özel değişiklikler
const car = DG.planGetir(d, 'gun', '2026-12-16').plan;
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
esit('yarın (kayıtsız) yeni rutinle', metinler(DG.planGetir(d, 'gun', '2026-12-14').plan).length, 6);
const kurulmus = JSON.stringify(d.gunler['2026-12-15']);
DG.rutinleriUygula(d, BUGUN);
esit('yeniden kurmak bir şey değiştirmez', JSON.stringify(d.gunler['2026-12-15']), kurulmus);

// Rutini çarşambanın planına göre güncelle: Kahvaltı rutinden çıkar, Çay molası ve değişen yazı girer
bugun.satirlar.find(s => s.metin === 'Kahvaltı').bitti = true; // bugün işaretlenmiş: silinmemeli
DG.rutiniPlandanGuncelle(d, 'gun', '2026-12-16', r.id, BUGUN);
esit('güncelleme: rutin planı', metinler(r.plan),
  ['07:30 Nefes egzersizleri (10 tur)', "08:00 Kur'an-ı Kerim", 'Çay molası', 'Yazı yazma (30 dk)', '// öğleden sonra', '13:00 Öğle yemeği']);
esit('güncelleme: çarşamba artık tamamen rutinden', [car.gizli.length, car.satirlar.every(s => s.k)], [0, true]);
esit('güncelleme: bugün işaretli Kahvaltı kaldı', metinler(bugun),
  ['07:30 Nefes egzersizleri (10 tur)', "08:00 Kur'an-ı Kerim", 'Çay molası', 'Yazı yazma (30 dk)', '// öğleden sonra', '12:00 Kahvaltı', '13:00 Öğle yemeği']);
esit('güncelleme: salıda işaretsiz Kahvaltı kalktı', metinler(d.gunler['2026-12-15']).includes('12:00 Kahvaltı'), false);
dogru('güncelleme: salının kendi satırları duruyor', metinler(d.gunler['2026-12-15']).includes('14:00 Diş hekimi'));

// İkinci rutin: hafta sonu → cumartesi ikisi birlikte gelir
const r2 = DG.rutinKur(d, { ad: 'Hafta sonu planı', gunler: [6, 7], bas: '2026-12-14', bit: null }, null, BUGUN);
esit('çakışma: cumartesi iki rutin', DG.gelenRutinler(d, 'gun', '2026-12-19').map(x => x.id), [r.id, r2.id]);
esit('çakışma: cuma eski rutin', DG.gelenRutinler(d, 'gun', '2026-12-18').map(x => x.id), [r.id]);
esit('çakışma: bugün (pazar, yeni rutin başlamadan önce)', DG.gelenRutinler(d, 'gun', BUGUN).map(x => x.id), [r.id]);

// Rutin bitişi: salıdan sonra bitsin
r.bit = '2026-12-15';
DG.rutinleriUygula(d, BUGUN);
esit('bitiş: çarşamba rutinden ayrıldı, yalnız işaretli satır kaldı', [car.rutinler, metinler(car)], [[], ['07:30 Nefes egzersizleri (10 tur)']]);
esit('bitiş: perşembe boş', DG.planGetir(d, 'gun', '2026-12-17').plan.satirlar.length, 0);
dogru('bitiş: salı hâlâ bağlı', d.gunler['2026-12-15'].rutinler.join() === r.id);

// Günü boşalt (rutinsiz) → rutin gelmez
const cmt = DG.bosPlan();
cmt.rutinsiz = true;
d.gunler['2026-12-19'] = cmt;
DG.rutinleriUygula(d, BUGUN);
dogru('rutinsiz gün boş kalır', d.gunler['2026-12-19'].satirlar.length === 0 && !d.gunler['2026-12-19'].rutinler.length);

// Rutini sil → bugün yerinde kalır, salı kendi satırlarıyla kalır
DG.rutinSil(d, r.id, BUGUN);
dogru('silme: bugün yerinde, rutinsiz', !bugun.rutinler.length && bugun.satirlar.length === 7 && bugun.satirlar.every(s => !s.k));
esit('silme: salı yalnız kendi satırları', metinler(d.gunler['2026-12-15']), ['14:00 Diş hekimi', 'Hediye al']);
esit('silme: rutin listesi', d.rutinler.map(x => x.id), [r2.id]);

// Kayıtsız bugün rutinden geliyorsa silinince bugünkü plan kaydedilir
const d2 = DG.yeniDurum();
const r3 = DG.rutinKur(d2, { gunler: [7], bas: '2026-12-06', bit: null }, null, BUGUN);
r3.plan.satirlar.push({ id: DG.yeniId(), saat: '09:00', metin: 'Pazar kahvaltısı', not: false });
DG.rutinSil(d2, r3.id, BUGUN);
esit('silme: kayıtsız bugün korundu', metinler(d2.gunler[BUGUN] || DG.bosPlan()), ['09:00 Pazar kahvaltısı']);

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
esit('denetim: satır', bozuk.gunler['2026-12-13'].satirlar[0], { id: 'x', saat: null, metin: '5', not: false, bosluk: false, zil: null, zilOzel: false, bitti: true, istisna: null, k: null, r: null });
esit('denetim: rutin', [bozuk.rutinler.length, bozuk.rutinler[0].gunler, bozuk.rutinler[0].bit, bozuk.rutinler[0].plan.satirlar[0].saat], [1, [1, 3], null, '08:00']);
esit('denetim: ayarlar', bozuk.ayarlar, { gorunum: 'dogal', tema: 'koyu', modernTema: 'koyu', masa: 'mese', boyut: 'orta', ses: true, genel: { acik: false, saat: '08:00' } });
esit('denetim: görünüm, ışık ve masa okunur, tanınmayan alınmaz', [
  { gorunum: 'modern', tema: 'sistem', modernTema: 'acik', masa: 'ceviz' }, { gorunum: 'yok', tema: 'mavi', modernTema: 7, masa: '../x' },
].map(ayarlar => (a => [a.gorunum, a.tema, a.modernTema, a.masa])(DG.durumuDuzelt({ ayarlar }).ayarlar)), [['modern', 'sistem', 'acik', 'ceviz'], ['dogal', 'acik', 'koyu', 'mese']]);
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
esit('aralikCoz', ['18-24', '18 – 24', '5', '0', '24-18', '30-32', '12345', '18,24', ''].map(x => DG.aralikCoz(x, 31)),
  [[18, 24], [18, 24], [5, 5], null, null, null, null, null, null]);
esit('aralikCoz şubat', DG.aralikCoz('27-30', 28), null);
esit('gunEtiketi', [[[1, 1]], [[6, 6]], [[1, 4]], [[6, 7]], [[1, 1], [5, 5]], [[1, 2], [4, 4]], null].map(DG.gunEtiketi),
  ['Pazartesi', 'Cumartesi', 'Pzt–Per', 'Cmt–Paz', 'Pzt, Cum', 'Pzt–Sal, Per', '']);
esit('aralikEtiketi', [[[18, 24]], [[5, 5]], [[5, 5], [12, 12], [19, 21]], null].map(DG.aralikEtiketi), ['18–24', '5', '5, 12, 19–21', '']);

esit('hafta ayıkla: aralık', DG.haftaSatirAyikla('Salı-Perşembe Proje teslimi'), { sol: [[2, 4]], metin: 'Proje teslimi', not: false });
esit('hafta ayıkla: kısa aralık iki nokta', DG.haftaSatirAyikla('Pzt–Per: Proje'), { sol: [[1, 4]], metin: 'Proje', not: false });
esit('hafta ayıkla: tek gün iki nokta', DG.haftaSatirAyikla('Cuma: Ev temizliği'), { sol: [[5, 5]], metin: 'Ev temizliği', not: false });
esit('hafta ayıkla: "Cuma namazı" metin kalır', DG.haftaSatirAyikla('Cuma namazı'), { sol: null, metin: 'Cuma namazı', not: false });
esit('hafta ayıkla: pazara git', DG.haftaSatirAyikla('Pazara git'), { sol: null, metin: 'Pazara git', not: false });
esit('hafta ayıkla: geriye aralık metin', DG.haftaSatirAyikla('Cuma-Salı tatil').sol, null);
esit('hafta ayıkla: yalnız gün', DG.haftaSatirAyikla('Cumartesi:'), { sol: [[6, 6]], metin: '', not: false });
esit('hafta ayıkla: not', DG.haftaSatirAyikla('// hafta sonu dinlenme').not, true);
esit('ay ayıkla: aralık', DG.aySatirAyikla('18-24 Proje', 31), { sol: [[18, 24]], metin: 'Proje', not: false });
esit('ay ayıkla: aralık iki nokta', DG.aySatirAyikla('1 – 3: Tatil', 31), { sol: [[1, 3]], metin: 'Tatil', not: false });
esit('ay ayıkla: tek gün iki nokta', DG.aySatirAyikla('5: Fatura öde', 31), { sol: [[5, 5]], metin: 'Fatura öde', not: false });
esit('ay ayıkla: sayı metin kalır', DG.aySatirAyikla('3 bardak su', 31).sol, null);
esit('ay ayıkla: saat metin kalır', DG.aySatirAyikla('10:00 Toplantı', 31), { sol: null, metin: '10:00 Toplantı', not: false });
esit('ay ayıkla: ayı aşan metin kalır', DG.aySatirAyikla('27-30 Kamp', 28).sol, null);
esit('yapıştırma: haftalık', DG.metniBol('Pazartesi: KPSS deneme\n• Salı-Perşembe Proje\nCuma namazı', { ayikla: DG.haftaSatirAyikla })
  .map(x => [x.sol, x.metin]), [[[[1, 1]], 'KPSS deneme'], [[[2, 4]], 'Proje'], [null, 'Cuma namazı']]);

const P = (sol, metin) => DG.yeniPlanSatiri({ sol: sol && [sol], metin });
esit('solaGoreSirala', DG.sirala('hafta', [P(null, 'Not'), P([3, 5], 'C'), P(null, 'C devam'), P([1, 4], 'A'), P([1, 1], 'A0'), P([2, 2], 'B')]).map(x => x.metin),
  ['Not', 'A0', 'A', 'B', 'C', 'C devam']);
const ayPlan = { ust: [], satirlar: [P([18, 24], 'Proje'), P([20, 20], 'Doğum günü'), DG.yeniPlanSatiri({ sol: [[1, 3]], metin: '// not', not: true }), P([30, 31], 'Kapanış')] };
ayPlan.satirlar[1].bitti = true;
const oz = DG.gunOzetleri(ayPlan, DG.sayilara([[1, 30]]));
esit('ay özeti', [oz[17], oz[18], oz[20], oz[1], oz[30], Object.keys(oz).length], [{ toplam: 0, biten: 0 }, { toplam: 1, biten: 0 }, { toplam: 2, biten: 1 },
  { toplam: 0, biten: 0 }, { toplam: 1, biten: 0 }, 30]);
const kopya = DG.planKopyasi({ ust: [DG.yeniIs({ metin: 'A', bitti: true }), DG.yeniIs({ metin: ' ' })], satirlar: ayPlan.satirlar }, 'ay', '2026-11');
esit('plan kopyası: işaretsiz, kırpılmış', [kopya.ust.map(o => [o.metin, o.bitti]), kopya.satirlar.map(x => [x.sol, x.bitti]), kopya.satirlar[0].id !== ayPlan.satirlar[0].id],
  [[['A', false]], [[[[18, 24]], false], [[[20, 20]], false], [[[1, 3]], false], [[[30, 30]], false]], true]);

const hd = DG.durumuDuzelt({
  haftalar: { '2026-12-14': { ust: [{ metin: 'X' }], satirlar: [{ sol: [[2, 4]], metin: 'P' }, { sol: [[5, 9]], metin: 'Q' }, { sol: 'x', metin: 'R' }] }, '2026-12-15': {} },
  aylar: { '2026-02': { satirlar: [{ sol: [[27, 28]], metin: 'A' }, { sol: [[27, 30]], metin: 'B' }] }, '2026-13': {} },
});
esit('denetim: haftalar (yalnız pazartesi)', Object.keys(hd.haftalar), ['2026-12-14']);
esit('denetim: hafta satırları', hd.haftalar['2026-12-14'].satirlar.map(x => x.sol), [[[2, 4]], null, null]);
esit('denetim: aylar', [Object.keys(hd.aylar), hd.aylar['2026-02'].satirlar.map(x => x.sol)], [['2026-02'], [[[27, 28]], null]]);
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
  haftalar: { '2026-12-14': { satirlar: [{ id: 'p', sol: null, metin: '' }, { id: 'q', sol: null, metin: '', bosluk: true }, { id: 's', sol: [[2, 2]], metin: '' }] } },
});
const ys = yarim.gunler['2026-12-18'].satirlar;
esit('açılışta yarım kalmış boş satırlar atılır, boşluk kalır', ys.map(x => [x.id, x.bosluk]), [['a', false], ['d', true], ['e', false], ['f', false], ['h', false]]);
esit('boşluğun işareti temizlenir', ys[1].bitti, false);
esit('açılışta boş üst işler atılır', yarim.gunler['2026-12-18'].ust.map(o => o.id), ['v']);
esit('rutinde de', yarim.rutinler[0].plan.satirlar.map(x => [x.id, x.bosluk]), [['x', false], ['z', true]]);
esit('haftada da', yarim.haftalar['2026-12-14'].satirlar.map(x => [x.id, x.bosluk]), [['q', true], ['s', false]]);

// Rutin boşlukları taşır
const db = DG.yeniDurum();
const gb = DG.bosPlan();
gb.satirlar.push(S('12:00', 'Kahvaltı'), DG.yeniSatir({ bosluk: true }), S('13:00', 'İlmihal'), DG.yeniSatir({ metin: '' }));
db.gunler['2026-12-18'] = gb;
const rb = DG.rutinKur(db, { gunler: [1, 2, 3, 4, 5, 6, 7], bas: '2026-12-18', bit: null }, '2026-12-18', '2026-12-18');
esit('rutin planında boşluk var, yarım satır yok', rb.plan.satirlar.map(x => (x.bosluk ? '—' : x.saat + ' ' + x.metin)), ['12:00 Kahvaltı', '—', '13:00 İlmihal']);
const ertesi = DG.planGetir(db, 'gun', '2026-12-19').plan;
esit('rutinden gelen günde boşluk', ertesi.satirlar.map(x => !!x.bosluk), [false, true, false]);
esit('boşluk yapılacak sayılmaz', DG.gunOzeti(db, '2026-12-19'), { toplam: 2, biten: 0 });
rb.plan.satirlar.splice(1, 1); // rutinden boşluk kalktı
DG.rutinleriUygula(db, '2026-12-18');
esit('rutinden kalkan boşluk bağlı günden de kalkar', db.gunler['2026-12-18'].satirlar.map(x => !!x.bosluk), [false, false]);
esit('saate göre sıralamada boşluk üstündeki satırla gider', DG.sirala('gun', [S('13:00', 'B'), DG.yeniSatir({ bosluk: true }), S('12:00', 'A')]).map(x => x.bosluk ? '—' : x.metin), ['A', 'B', '—']);
esit('plan kopyası boşluğu taşır', DG.planKopyasi({ ust: [], satirlar: [DG.yeniPlanSatiri({ sol: [[1, 1]], metin: 'A' }), DG.yeniPlanSatiri({ bosluk: true }), DG.yeniPlanSatiri({ metin: '' })] }, 'hafta', '2026-12-14')
  .satirlar.map(x => !!x.bosluk), [false, true]);

// ── Çakışan rutinler: aynı güne gelen rutinlerin işleri birlikte yazılır ──
const HG = [1, 2, 3, 4, 5, 6, 7];
const C = '2026-12-24'; // Perşembe
const gunPlani = (dd, t) => DG.planGetir(dd, 'gun', t).plan;
const yaz = p => p.satirlar.map(x => (x.bosluk ? '—' : (x.saat ? DG.saatYazisi(x.saat) + ' ' : '') + x.metin));
const dc = DG.yeniDurum();
const A = DG.rutinKur(dc, { ad: 'Sabah', gunler: HG, bas: '2026-12-20', bit: null }, null, C);
A.plan.ust.push({ id: 'a0', metin: 'Su iç' });
A.plan.satirlar.push({ id: 'a1', saat: '07:30', metin: 'Nefes', not: false }, { id: 'a2', saat: '08:00', metin: 'Okuma', not: false },
  { id: 'a3', saat: null, metin: 'Tekrar', not: false }, { id: 'a4', saat: '12:00', metin: 'Kahvaltı', not: false });
const B = DG.rutinKur(dc, { ad: 'Ders', gunler: [1, 2, 3, 4, 5], bas: '2026-12-21', bit: null }, null, C);
B.plan.ust.push({ id: 'b0', metin: 'su  iç' }, { id: 'b9', metin: 'Vitamin' });
B.plan.satirlar.push({ id: 'b1', saat: '07:00', metin: 'Kalk', not: false }, { id: 'b2', saat: '08:00', metin: 'okuma', not: false },
  { id: 'b3', saat: null, metin: 'Özet çıkar', not: false }, { id: 'b4', saat: '10:00', metin: 'Ders', not: false }, { id: 'b5', saat: null, metin: '', bosluk: true },
  { id: 'b6', saat: '12:00', metin: 'Öğle arası', not: false });
esit('çakışan gün: iki rutinin işleri saat sırasıyla, ortak iş bir kez', yaz(gunPlani(dc, '2026-12-25')),
  ['07:00 Kalk', '07:30 Nefes', '08:00 Okuma', 'Özet çıkar', 'Tekrar', '10:00 Ders', '—', '12:00 Kahvaltı', '12:00 Öğle arası']);
esit('çakışan gün: üst işler de birleşir', gunPlani(dc, '2026-12-25').ust.map(o => o.metin), ['Su iç', 'Vitamin']);
esit('ortak iş iki rutine de bağlı', gunPlani(dc, '2026-12-25').satirlar[2].r, [A.id, B.id]);
esit('hafta sonu yalnız ilk rutin', yaz(gunPlani(dc, '2026-12-26')), ['07:30 Nefes', '08:00 Okuma', 'Tekrar', '12:00 Kahvaltı']);
esit('takvim özeti birleşik planı sayar', DG.gunOzeti(dc, '2026-12-25'), { toplam: 10, biten: 0 });

// Kayıtlı bugün: ikinci rutin sonradan kurulunca işaretler kaybolmadan eklenir
const dd = DG.yeniDurum();
const A2 = DG.rutinKur(dd, { ad: 'A', gunler: HG, bas: '2026-12-20', bit: null }, null, C);
A2.plan.satirlar.push({ id: 'x1', saat: '09:00', metin: 'Bir', not: false }, { id: 'x2', saat: '11:00', metin: 'İki', not: false });
const bg = dd.gunler[C] = gunPlani(dd, C);
bg.satirlar[0].bitti = true;
bg.satirlar.splice(1, 0, S(null, 'Kendi işim'));
bg.satirlar.push(S('15:00', 'Üç'));
const B2 = DG.rutinKur(dd, { ad: 'B', gunler: HG, bas: C, bit: null }, null, C);
B2.plan.satirlar.push({ id: 'y1', saat: '10:00', metin: 'On', not: false }, { id: 'y2', saat: '15:00', metin: 'Üç', not: false });
DG.rutinleriUygula(dd, C);
esit('bugüne ikinci rutin eklendi', yaz(bg), ['09:00 Bir', 'Kendi işim', '10:00 On', '11:00 İki', '15:00 Üç']);
esit('işaret korundu, elle yazılmış aynı iş rutine bağlandı', [bg.satirlar[0].bitti, bg.satirlar[4].k, bg.rutinler], [true, ['y2'], [A2.id, B2.id]]);
// Bugün tekrar tekrar gelip giden rutin satırları çoğaltmaz
B2.gunler = [1];
DG.rutinleriUygula(dd, C);
esit('bugünden kalkan rutinin satırları yerinde kalır', [yaz(bg).length, bg.rutinler], [5, [A2.id]]);
B2.gunler = HG;
DG.rutinleriUygula(dd, C);
esit('geri gelince çoğalmaz', yaz(bg), ['09:00 Bir', 'Kendi işim', '10:00 On', '11:00 İki', '15:00 Üç']);
// Ortak iş silinince ikisi için de gizlenir
A2.plan.satirlar.push({ id: 'x3', saat: '15:00', metin: 'Üç', not: false });
DG.rutinleriUygula(dd, C);
esit('ortak iş bir satırda birleşti', [yaz(bg).length, bg.satirlar[4].k.slice().sort()], [5, ['x3', 'y2']]);
DG.ogeSil(bg, 'satirlar', bg.satirlar[4].id);
DG.rutinleriUygula(dd, C);
esit('silinen ortak iş geri gelmez', [yaz(bg), bg.gizli.slice().sort()], [['09:00 Bir', 'Kendi işim', '10:00 On', '11:00 İki'], ['x3', 'y2']]);
// Gelecek gün: rutin silinince yalnız onun işleri kalkar
const yarinki = dd.gunler['2026-12-25'] = gunPlani(dd, '2026-12-25');
DG.rutinSil(dd, B2.id, C);
esit('silinen rutinin işleri gelecek günden kalkar, öteki kalır', yaz(yarinki), ['09:00 Bir', '11:00 İki', '15:00 Üç']);
esit('bugünkü işleri yerinde kalır', yaz(bg), ['09:00 Bir', 'Kendi işim', '10:00 On', '11:00 İki']);

// Rutinli günde "yeni rutin": yalnız rutinde olmayan satırlar alınır; saatsiz satırın yeri (çapa) başka günde de korunur
const de = DG.yeniDurum();
const A3 = DG.rutinKur(de, { ad: 'A', gunler: HG, bas: C, bit: null }, null, C);
A3.plan.satirlar.push({ id: 'p1', saat: null, metin: 'Bir', not: false }, { id: 'p2', saat: null, metin: 'İki', not: false }, { id: 'p3', saat: null, metin: 'Üç', not: false });
const ge = de.gunler[C] = gunPlani(de, C);
ge.satirlar.splice(1, 0, S(null, 'Araya 1'), S(null, 'Araya 2'));
DG.bagiKopar(ge, ge.satirlar[4]);
ge.satirlar[4].metin = 'Üç (kısa)';
const B3 = DG.rutinKur(de, { ad: 'B', gunler: HG, bas: C, bit: null }, C, C);
esit('yeni rutin yalnız rutinde olmayanları alır', yaz(B3.plan), ['Araya 1', 'Araya 2']);
esit('saatsiz satırların yeri başka günde de aynı', yaz(gunPlani(de, '2026-12-25')), ['Bir', 'Araya 1', 'Araya 2', 'İki', 'Üç']);
esit('kaynak gün olduğu gibi', yaz(ge), ['Bir', 'Araya 1', 'Araya 2', 'İki', 'Üç (kısa)']);
const C3 = DG.rutinKur(de, { ad: 'C', gunler: HG, bas: C, bit: null }, null, C);
C3.plan.satirlar.push({ id: 'q1', saat: null, metin: 'Araya 3', not: false, capa: ['p1'] });
esit('aynı çapaya bağlı öbekler sırayla girer', yaz(gunPlani(de, '2026-12-25')), ['Bir', 'Araya 1', 'Araya 2', 'Araya 3', 'İki', 'Üç']);
// Güncelleme: yalnız seçilen rutin değişir
const ce = de.gunler['2026-12-25'] = gunPlani(de, '2026-12-25');
ce.satirlar.push(S(null, 'Yeni iş'));
DG.rutiniPlandanGuncelle(de, 'gun', '2026-12-25', B3.id, C);
esit('güncelleme yalnız seçilen rutine yazar', [yaz(A3.plan), yaz(B3.plan), yaz(C3.plan)], [['Bir', 'İki', 'Üç'], ['Araya 1', 'Araya 2', 'Yeni iş'], ['Araya 3']]);
esit('güncellenen rutin sonraki günde', yaz(gunPlani(de, '2026-12-26')), ['Bir', 'Araya 1', 'Araya 2', 'Araya 3', 'İki', 'Üç', 'Yeni iş']);

// ── Haftalık ve aylık rutin ──
const dh = DG.yeniDurum();
const W = '2026-12-21';
dh.haftalar[W] = DG.bosPlan();
dh.haftalar[W].ust.push(DG.yeniIs({ metin: 'Market' }));
dh.haftalar[W].satirlar.push(P([1, 4], 'Proje'), P([5, 5], 'Temizlik'));
const H1 = DG.rutinKur(dh, { tur: 'hafta', ad: '', bas: W, bit: null }, W, C);
const H2 = DG.rutinKur(dh, { tur: 'hafta', ad: 'Spor', bas: '2026-12-28', bit: '2027-01-11' }, null, C);
H2.plan.satirlar.push({ id: 'h1', sol: [[2, 2], [4, 4]], metin: 'Yürüyüş', not: false });
const hs = t => DG.planGetir(dh, 'hafta', t).plan.satirlar.map(x => DG.gunEtiketi(x.sol) + ' ' + x.metin);
esit('haftalık rutin: bu hafta', hs(W), ['Pzt–Per Proje', 'Cuma Temizlik']);
esit('haftalık rutinler çakışınca ikisi de yazar', hs('2026-12-28'), ['Pzt–Per Proje', 'Sal, Per Yürüyüş', 'Cuma Temizlik']);
esit('haftalık rutin biter', hs('2027-01-18'), ['Pzt–Per Proje', 'Cuma Temizlik']);
esit('haftalık rutin: üst iş', DG.planGetir(dh, 'hafta', '2027-01-18').plan.ust.map(o => o.metin), ['Market']);
esit('haftalık rutin adı ve dönemi', [DG.rutinAdi(H1), DG.rutinSikligi(H1), DG.rutinDonemi(H1, C), DG.rutinDonemi(H2, C)],
  ['Haftalık rutin', 'Her hafta', '21 Aralık haftasından itibaren, sürekli', '28 Aralık haftasından 11 Ocak (2027) haftasına kadar']);
esit('haftalık rutin günlük plana karışmaz', gunPlani(dh, C).satirlar.length, 0);
esit('kaç kez: hafta ve ay', [DG.kezdenBitis([], W, 4, 'hafta'), DG.kezSay([], W, '2027-01-11', 'hafta'), DG.kezdenBitis([], '2026-12', 3, 'ay'), DG.kezSay([], '2026-12', '2027-02', 'ay')],
  ['2027-01-11', 4, '2027-02', 3]);
const M1 = DG.rutinKur(dh, { tur: 'ay', bas: '2026-12', bit: null }, null, C);
M1.plan.satirlar.push({ id: 'm1', sol: [[31, 31]], metin: 'Hesap', not: false }, { id: 'm2', sol: [[1, 3]], metin: 'Kira', not: false });
const M2 = DG.rutinKur(dh, { tur: 'ay', bas: '2027-01', bit: null }, null, C);
M2.plan.satirlar.push({ id: 'm3', sol: [[5, 5], [15, 15]], metin: 'Fatura', not: false });
const as = t => DG.planGetir(dh, 'ay', t).plan.satirlar.map(x => DG.aralikEtiketi(x.sol) + ' ' + x.metin);
esit('aylık rutinler birlikte, kısa aya kırpılır', [as('2026-12'), as('2027-02')], [['31 Hesap', '1–3 Kira'], ['5, 15 Fatura', '28 Hesap', '1–3 Kira']]);
const sub = dh.aylar['2027-02'] = DG.planGetir(dh, 'ay', '2027-02').plan;
sub.satirlar.push(P([10, 10], 'Yeni'));
DG.rutiniPlandanGuncelle(dh, 'ay', '2027-02', M1.id, C);
esit('kısa aydan güncellenen rutin 31. günü unutmaz', M1.plan.satirlar.map(x => [x.metin, x.sol]), [['Hesap', [[31, 31]]], ['Kira', [[1, 3]]], ['Yeni', [[10, 10]]]]);
esit('aylık rutin dönemi', [DG.rutinDonemi(M1, C), DG.rutinDonemi({ tur: 'ay', bas: '2026-12', bit: '2027-03' }, C)],
  ["Aralık'tan itibaren, sürekli", "Aralık'tan Mart'a (2027) kadar"]);

// ── Yıllık plan ──
esit('ayAdiCoz', ['Ocak', 'şub', 'MART', 'Ağu.', 'Ocakta'].map(DG.ayAdiCoz), [1, 2, 3, 8, null]);
esit('yilAraligiCoz', ['18 Ocak-24 Şubat', '18-24 oca', '5 Mart', 'Ocak-Mart', 'Mart', '30 Şubat', '24 Şubat-18 Ocak', 'e-posta', '3 bardak'].map(x => DG.yilAraligiCoz(x, '2027')),
  [[118, 224], [118, 124], [305, 305], [101, 331], [301, 331], null, null, null, null]);
esit('yıl ayıkla', ['18 Ocak-24 Şubat Proje', 'Ocak-Mart Kurs', '5 Mart: Sınav', 'Mart ayında tatil', 'Ocak, Mart: Rapor', 'e-posta yaz', '29 Şubat: X'].map(x => { const a = DG.yilSatirAyikla(x, '2027'); return [a.sol, a.metin]; }),
  [[[[118, 224]], 'Proje'], [[[101, 331]], 'Kurs'], [[[305, 305]], 'Sınav'], [null, 'Mart ayında tatil'], [[[101, 131], [301, 331]], 'Rapor'], [null, 'e-posta yaz'], [null, '29 Şubat: X']]);
esit('yilEtiketi', [[[118, 224]], [[118, 124]], [[305, 305]], [[301, 331]], [[101, 331]], [[101, 228]], [[118, 124], [305, 305]]].map(x => DG.yilEtiketi(x, '2027')),
  ['18 Oca–24 Şub', '18–24 Oca', '5 Mar', 'Mart', 'Oca–Mar', 'Oca–Şub', '18–24 Oca, 5 Mar']);
esit('yilEtiketi uzun', DG.yilEtiketi([[118, 224]], '2027', true), '18 Ocak – 24 Şubat');
esit('yılın günleri', [DG.yilinGunleri('2027').length, DG.yilinGunleri('2028').length, DG.yilinGunleri('2027')[58], DG.yilinGunleri('2027')[59]], [365, 366, 228, 301]);
esit('yıl yazısı', [DG.yilYazisi('2026', C), DG.yilYazisi('2027', C).yakin, DG.yilYazisi('2024', C).yakin], [{ yakin: 'Bu yıl', ad: '2026' }, 'Gelecek yıl', '']);
esit('yıl kopyası 29 Şubatı uydurur', DG.planKopyasi({ ust: [], satirlar: [P([229, 305], 'A')] }, 'yil', '2029').satirlar[0].sol, [[228, 305]]);
esit('yıl sıralaması', DG.sirala('yil', [P([305, 305], 'C'), P([118, 224], 'B'), P([118, 118], 'A')]).map(x => x.metin), ['A', 'B', 'C']);

// ── Aralıklar ve saat aralıkları ──
esit('araliklara/sayilara', [DG.araliklara([5, 1, 3, 2, 1]), DG.sayilara([[1, 3], [5, 5]]), DG.araliklara([])], [[[1, 3], [5, 5]], [1, 2, 3, 5], []]);
esit('hafta ayıkla: ayrı günler', ['Pzt, Cum: Spor', 'Salı ve Perşembe: Ders', 'Pzt-Çar, Cum: X'].map(x => DG.haftaSatirAyikla(x).sol), [[[1, 1], [5, 5]], [[2, 2], [4, 4]], [[1, 3], [5, 5]]]);
esit('ay ayıkla: ayrı günler', DG.aySatirAyikla('5, 12, 19-21: Ders', 31), { sol: [[5, 5], [12, 12], [19, 21]], metin: 'Ders', not: false });
esit('saatAraliklari', ['09:00', '09:00-11:00,14:00', '23:00-06:00', null].map(DG.saatAraliklari), [[[540, 540]], [[540, 660], [840, 840]], [[1380, 1800]], []]);
esit('araliklardanSaat', [[[840, 840], [540, 660]], [[1380, 1800]], []].map(DG.araliklardanSaat), ['09:00-11:00,14:00', '23:00-06:00', null]);
esit('aralıklı saat sıraya başlangıcıyla girer', yaz({ satirlar: DG.sirala('gun', [S('11:00', 'C'), S('09:00-12:00', 'B'), S('08:00,20:00', 'A')]) }), ['08:00, 20:00 A', '09:00–12:00 B', '11:00 C']);

// ── Zinciri Kırma ──
const dz = DG.yeniDurum();
const Z = DG.yeniZincir({ ad: 'Kitap okuma' });
dz.zincirler.push(Z);
esit('zincir: dokunuşlar 0→1→2, sonra değişmez', [DG.zincirDokun(Z, C), DG.zincirDokun(Z, C), DG.zincirDokun(Z, C), Z.gunler[C]], [1, 2, 0, 2]);
DG.zincirDokun(Z, '2026-12-23');
esit('zincir: ay', DG.zincirAyi(dz, Z, '2026-12').filter(x => x.hal).map(x => [x.gun, x.hal]), [[23, 1], [24, 2]]);
esit('zincir: arşive konur, günleri kalır, kayıttan okunur', [DG.zincirArsivle(dz, Z.id, true).arsiv, Object.keys(Z.gunler).length,
  DG.durumuDuzelt(JSON.parse(JSON.stringify(dz))).zincirler.find(z => z.id === Z.id).arsiv, DG.zincirArsivle(dz, Z.id, false).arsiv, DG.zincirArsivle(dz, 'yok', true)], [true, 2, true, false, null]);
{
  const d = DG.durumuDuzelt({ zincirler: ['A', 'B', 'C', 'D', 'E'].map(ad => ({ id: 'z' + ad, ad, arsiv: ad === 'B' || ad === 'D' })) });
  const sira = () => d.zincirler.map(z => z.ad).join('');
  const tasi = (a, b) => [DG.zincirTasi(d, 'z' + a, 'z' + b), sira()];
  esit('zincir sırası: aşağı ve yukarı taşınır, arşivdekiler yerinde', [tasi('A', 'E'), tasi('E', 'C'), tasi('A', 'E')], [[true, 'CBEDA'], [true, 'EBCDA'], [true, 'ABEDC']]);
  esit('zincir sırası: arşivdekiler kendi aralarında', tasi('D', 'B'), [true, 'ADEBC']);
  esit('zincir sırası: bölüm değişmez, kendine ve olmayana taşınmaz', [tasi('A', 'B'), tasi('A', 'A'), tasi('A', 'X')], [[false, 'ADEBC'], [false, 'ADEBC'], [false, 'ADEBC']]);
  esit('zincir sırası: kayıttan aynen okunur', DG.durumuDuzelt(JSON.parse(JSON.stringify(d))).zincirler.map(z => z.ad).join(''), 'ADEBC');
}
esit('zincir: eski kayıtta arşiv yok sayılır', DG.durumuDuzelt({ zincirler: [{ ad: 'X' }] }).zincirler[0].arsiv, false);
esit('zincir: geri al adım adım', [DG.zincirGeriAl(Z), DG.zincirGeriAl(Z), DG.zincirGeriAl(Z), DG.zincirGeriAl(Z), Z.gunler],
  [{ tarih: '2026-12-23', hal: 0 }, { tarih: C, hal: 1 }, { tarih: C, hal: 0 }, null, {}]);
const R1 = DG.rutinKur(dz, { ad: 'Sabah', gunler: [1, 2, 3, 4, 5], bas: '2026-12-21', bit: null }, null, C);
R1.plan.ust.push({ id: 'z0', metin: 'Su' });
R1.plan.satirlar.push({ id: 'z1', saat: '07:00', metin: 'Nefes', not: false }, { id: 'z2', saat: null, metin: '// not', not: true }, { id: 'z3', saat: null, metin: '', bosluk: true }, { id: 'z4', saat: '08:00', metin: 'Okuma', not: false });
const ZR = dz.zincirler.find(z => z.rutin === R1.id);
esit('rutin zincir olarak kendiliğinden eklendi', [dz.zincirler.length, DG.zincirAdi(dz, ZR)], [2, 'Sabah']);
const zg = dz.gunler[C] = gunPlani(dz, C);
zg.satirlar.push(S('20:00', 'Rutinde olmayan iş'));
zg.ust[0].bitti = true;
zg.satirlar[0].bitti = true;
esit('rutin: hepsi işaretli değilse hiç yansımaz', DG.zincirGunu(dz, ZR, C), 0);
DG.bagiKopar(zg, zg.satirlar[3]);
zg.satirlar[3].metin = 'Okuma (20 sayfa)';
zg.satirlar[3].bitti = true;
esit('rutin: hepsi işaretlenince tamamı (o gün değiştirilen satır da sayılır, kendi işleri sayılmaz)', DG.zincirGunu(dz, ZR, C), 2);
esit('rutin: gelmediği günler', DG.zincirAyi(dz, ZR, '2026-12').filter(x => !x.disi).map(x => x.gun), [21, 22, 23, 24, 25, 28, 29, 30, 31]);
DG.rutinleriUygula(dz, C);
esit('rutin yeniden kurulunca da sayılır', DG.zincirGunu(dz, ZR, C), 2);
DG.zincirArsivle(dz, ZR.id, true);
DG.rutinZinciri(dz, R1);
esit('arşivdeki rutin zinciri ikinci kez eklenmez, dolmaya devam eder', [dz.zincirler.length, ZR.arsiv, DG.zincirGunu(dz, ZR, C)], [2, true, 2]);
DG.zincirSil(dz, ZR.id);
esit('rutin zinciri silinir, rutin kalır', [dz.zincirler.length, dz.rutinler.length, R1.zincirsiz], [1, 1, true]);
esit('silinen rutin zinciri açılışta geri gelmez', DG.durumuDuzelt(JSON.parse(JSON.stringify(dz))).zincirler.length, 1);
DG.rutinZinciri(dz, R1);
DG.rutinSil(dz, R1.id, C);
const kalan = dz.zincirler[1];
esit('rutin silinince dolu zinciri normal zincir olur', [kalan.rutin, DG.zincirAdi(dz, kalan), kalan.gunler], [null, 'Sabah', { [C]: 2 }]);
DG.rutinSil(dz, DG.rutinKur(dz, { ad: 'Boş', gunler: HG, bas: C, bit: null }, null, C).id, C);
esit('boş zincir rutinle birlikte kalkar', dz.zincirler.length, 2);
const zh = dh.haftalar[W];
const ZH = dh.zincirler.find(z => z.rutin === H1.id);
zh.ust.concat(zh.satirlar).forEach(o => { o.bitti = true; });
esit('haftalık rutin bitince haftanın günleri boyanır', DG.zincirAyi(dh, ZH, '2026-12').filter(x => x.hal === 2).map(x => x.gun), [21, 22, 23, 24, 25, 26, 27]);
const ZM = dh.zincirler.find(z => z.rutin === M1.id);
sub.satirlar.forEach(o => { o.bitti = true; });
esit('aylık rutin bitince ayın günleri boyanır', DG.zincirAyi(dh, ZM, '2027-02').filter(x => x.hal === 2).length, 28);

// ── Eski sürümlerin kaydı (1.0.3) yeni düzene geçer ──
const eski = DG.durumuDuzelt({
  surum: 1,
  gunler: {
    '2026-12-23': { ust: [{ id: 'u', metin: 'Su', bitti: true, k: 'e0' }], satirlar: [{ id: 's', saat: '07:30', metin: 'Nefes', bitti: true, istisna: null, not: false, k: 'e1' }, { id: 't', saat: null, metin: 'Kendi', bitti: false, k: null }], rutin: 'R', gizli: ['e2'], rutinsiz: false },
    [C]: { ust: [], satirlar: [{ id: 'v', saat: '07:30', metin: 'Nefes', bitti: false, k: 'e1' }], rutin: 'R', gizli: [], rutinsiz: false },
  },
  haftalar: { [W]: { ust: [], satirlar: [{ id: 'w', sol: [1, 4], metin: 'Proje' }] } },
  aylar: { '2026-12': { ust: [], satirlar: [{ id: 'y', sol: [18, 24], metin: 'Hazırlık' }] } },
  rutinler: [{ id: 'R', ad: 'Sabah', gunler: HG, bas: '2026-12-17', bit: null, olusma: 1, plan: { ust: [{ id: 'e0', metin: 'Su' }], satirlar: [{ id: 'e1', saat: '07:30', metin: 'Nefes', not: false }, { id: 'e2', saat: '08:00', metin: 'Okuma', not: false }] } }],
  ayarlar: { tema: 'koyu', boyut: 'buyuk' }, gorulenSurum: '1.0.3',
});
esit('eski kayıt: rutin bağı', [eski.gunler[C].rutinler, eski.gunler[C].satirlar[0].k, eski.gunler[C].satirlar[0].r, eski.gunler['2026-12-23'].satirlar[1].r], [['R'], ['e1'], ['R'], null]);
esit('eski kayıt: gün aralıkları', [eski.haftalar[W].satirlar[0].sol, eski.aylar['2026-12'].satirlar[0].sol, eski.haftalar[W].rutinler], [[[1, 4]], [[18, 24]], []]);
esit('eski kayıt: rutin zinciri kendiliğinden, geçmiş gün dolu', [eski.zincirler.length, DG.zincirGunu(eski, eski.zincirler[0], '2026-12-23'), DG.zincirGunu(eski, eski.zincirler[0], C)], [1, 2, 0]);
esit('eski kayıt: ayarlar', [eski.ayarlar, eski.gorulenSurum, eski.surum], [{ gorunum: 'dogal', tema: 'koyu', modernTema: 'koyu', masa: 'mese', boyut: 'buyuk', ses: true, genel: { acik: false, saat: '08:00' } }, '1.0.3', 2]);
DG.rutinleriUygula(eski, C);
esit('eski kayıt: bugün yeniden kurulur', yaz(eski.gunler[C]), ['07:30 Nefes', '08:00 Okuma']);
esit('yeniden okumak bir şey değiştirmez', JSON.stringify(DG.durumuDuzelt(JSON.parse(JSON.stringify(dh)))), JSON.stringify(DG.durumuDuzelt(JSON.parse(JSON.stringify(DG.durumuDuzelt(JSON.parse(JSON.stringify(dh))))))));
esit('bozuk zincir ve saat', [DG.durumuDuzelt({ zincirler: [{ ad: 'X', gunler: { '2026-12-24': 5, 'a': 1, '2026-12-23': 1 }, gecmis: [['2026-12-23', 0], 'x'] }, null, 7] }).zincirler.map(z => [z.ad, z.gunler, z.gecmis]),
  DG.durumuDuzelt({ gunler: { [C]: { satirlar: [{ saat: '09:00-11:00', metin: 'A' }, { saat: '29:00', metin: 'B' }, { saat: '09:00,14:00', metin: 'C' }] } } }).gunler[C].satirlar.map(x => x.saat)],
  [[['X', { '2026-12-23': 1 }, [['2026-12-23', 0]]]], ['09:00-11:00', null, '09:00,14:00']]);

// ── Bildirimler ve widget ──
{
  const B = '2026-12-24';
  const d = DG.yeniDurum();
  const S = (saat, metin, zil) => DG.yeniSatir({ saat, metin, zil: zil === undefined ? null : zil });
  const zam = (saat, zil, t) => DG.satirBildirimleri(t || B, S(saat, 'x', zil)).map(b => b.zaman + ' ' + b.saat);
  esit('zil: zamanında ve önce', [zam('09:00', 0), zam('09:00', 10), zam('09:00', null)], [['2026-12-24T09:00 09:00'], ['2026-12-24T08:50 09:00'], []]);
  esit('zil: aralığın başı, ayrı saatlerin her biri', [zam('09:00-11:00', 5), zam('09:00,14:00', 0)], [['2026-12-24T08:55 09:00–11:00'], ['2026-12-24T09:00 09:00', '2026-12-24T14:00 14:00']]);
  esit('zil: önceki güne ve yıla taşar', [zam('00:05', 10), zam('00:00', 1440, '2027-01-01')], [['2026-12-23T23:55 00:05'], ['2026-12-31T00:00 00:00']]);
  esit('zil: saatsiz, not, boş satırda olmaz', [S(null, 'a', 0), Object.assign(S('09:00', 'a', 0), { not: true }), S('09:00', '', 0)].map(s => DG.satirBildirimleri(B, s).length), [0, 0, 0]);
  esit('zil: bozuk değer', DG.durumuDuzelt({ gunler: { [B]: { satirlar: [{ saat: '09:00', metin: 'a', zil: 10 }, { saat: '09:00', metin: 'b', zil: -3 }, { saat: '09:00', metin: 'c', zil: 'x' }, { saat: '09:00', metin: 'd', zil: 0 }] } } }).gunler[B].satirlar.map(s => s.zil), [10, null, null, 0]);
  esit('genel bildirim: ayar okunur, bozuk saat düzelir', [{ acik: true, saat: '21:30' }, { acik: 1, saat: '29:00' }, 5].map(genel => DG.durumuDuzelt({ ayarlar: { genel } }).ayarlar.genel), [{ acik: true, saat: '21:30' }, { acik: true, saat: '08:00' }, { acik: false, saat: '08:00' }]);

  d.gunler[B] = Object.assign(DG.bosPlan(), { satirlar: [S('07:30', 'Nefes', 10), S('09:00', 'Ders')] });
  const r = DG.rutinKur(d, { tur: 'gun', ad: 'Sabah', gunler: [1, 2, 3, 4, 5, 6, 7], bas: B, bit: null }, B, B);
  const zil = t => DG.planGetir(d, 'gun', t).plan.satirlar.map(s => s.zil);
  esit('rutine zil de girer, sonraki günlere gelir', [r.plan.satirlar.map(s => s.zil), zil('2026-12-25')], [[10, null], [10, null]]);
  const bugunku = d.gunler[B].satirlar;
  Object.assign(bugunku[1], { zil: 0, zilOzel: true });
  r.plan.satirlar[0].zil = 5;
  DG.rutinleriUygula(d, B);
  esit('rutindeki zil değişince günün kendi zili kalır, ötekisi değişir', [zil(B), zil('2026-12-25'), bugunku[1].k.length], [[5, 0], [5, null], 1]);
  DG.rutiniPlandanGuncelle(d, 'gun', B, r.id, B);
  esit('rutini plana göre güncelleyince zil de geçer', [zil('2026-12-25'), bugunku[1].zilOzel], [[5, 0], false]);
  esit('plan kopyasında zil kalır', DG.planKopyasi(d.gunler[B], 'gun', B).satirlar.map(s => s.zil), [5, 0]);
  esit('kayıttan okununca zil kalır', DG.durumuDuzelt(JSON.parse(JSON.stringify(d))).rutinler[0].plan.satirlar.map(s => s.zil), [5, 0]);

  const o = DG.telefonOzeti(d, B + 'T08:00', 3);
  esit('özet: günler ve gelmemiş bildirimler sırayla', [Object.keys(o.gunler), o.bildirimler.map(b => b.z + ' ' + b.m + ' ' + b.d)],
    [[B, '2026-12-25', '2026-12-26'], ['2026-12-24T09:00 Ders 0', '2026-12-25T07:25 Nefes 5', '2026-12-25T09:00 Ders 0', '2026-12-26T07:25 Nefes 5', '2026-12-26T09:00 Ders 0']]);
  const o2 = DG.telefonOzeti(d, B + 'T08:00', 3);
  esit('özet: kaydedilmemiş günde kimlikler değişmez', o2, o);
  const a = o.gunler['2026-12-25'].s[0].a;
  esit('widget tiki kaydedilmemiş güne de işlenir', [DG.widgetIsi(d, { t: '2026-12-25', a, b: true }), d.gunler['2026-12-25'].satirlar.map(s => s.bitti)], [true, [true, false]]);
  esit('widget tiki geri alınır, olmayan iş yok sayılır', [DG.widgetIsi(d, { t: '2026-12-25', a, b: false }), d.gunler['2026-12-25'].satirlar[0].bitti, DG.widgetIsi(d, { t: B, a: 'yok', b: true }), DG.widgetIsi(d, null)], [true, false, false, false]);
}

// ── Sol sütuna yazılan saat ──
{
  const c = m => { const a = DG.saatSutunuCoz(m); return a.gecerli ? a.saat : 'hata'; };
  esit('sütun: tek saat', ['7.45', '745', '7:45', '7,45', '9', ' 23 ', '', null].map(c), ['07:45', '07:45', '07:45', '07:45', '09:00', '23:00', null, null]);
  esit('sütun: aralık', ['9-11', '9.00 – 11.30', '9.00 11.00', '09001100', '930-1015', '22-2', '9-9'].map(c), ['09:00-11:00', '09:00-11:30', '09:00-11:00', '09:00-11:00', '09:30-10:15', '22:00-02:00', '09:00']);
  esit('sütun: ayrı saatler', ['20:00, 14:00', '14.00,20.00', '09:00–11:00, 14:00'].map(c), ['14:00,20:00', '14:00,20:00', '09:00-11:00,14:00']);
  esit('sütun: anlaşılmayan', ['7.75', '25', 'sabah', '9-', '-9', '9-11-13', '14.00, x'].map(c), Array(7).fill('hata'));
}

// ── Tamamını kopyalama, yapıştırma ──
{
  const S = o => DG.yeniSatir(o);
  const gun = { ust: [DG.yeniIs({ metin: 'Fatura', bitti: true }), DG.yeniIs({})], satirlar: [
    S({ saat: '07:30', metin: 'Nefes', bitti: true, zil: 10, k: ['x'] }), S({ bosluk: true }), S({ saat: '14:00,20:00', metin: 'İlaç', istisna: 'unuttum' }),
    S({ saat: '09:00-11:00', metin: 'Ders' }), S({ metin: '// not', not: true }), S({ metin: 'Çay' }), S({})] };
  const p = DG.planPanosu(gun, 'gun', '2026-12-24');
  esit('pano: yazı', p.metin, 'Fatura\n\n07:30 Nefes\n\n14:00, 20:00 İlaç\n09:00-11:00 Ders\n// not\nÇay');
  const kisalt = g => g.satirlar.map(s => (s.bosluk ? '—' : [JSON.stringify(s.sol), s.metin, s.not ? 'not' : '', s.zil == null ? '' : s.zil].join('|')));
  const ayni = DG.panodanPlan(p, p.metin.replace(/\n/g, '\r\n') + '\n', 'gun', '2026-12-25');
  esit('pano: güne', [ayni.ust, kisalt(ayni)], [['Fatura'], ['"07:30"|Nefes||10', '—', '"14:00,20:00"|İlaç||', '"09:00-11:00"|Ders||', 'null|// not|not|', 'null|Çay||']]);
  esit('pano: okunamazsa uygulamanın kopyası', DG.panodanPlan(p, null, 'gun', null), ayni);
  esit('pano: haftaya, saat yazıda kalır', kisalt(DG.panodanPlan(p, p.metin, 'hafta', '2026-12-21')).slice(0, 3), ['null|07:30 Nefes||', '—', 'null|14:00, 20:00 İlaç||']);
  const hafta = DG.panodanPlan(p, p.metin, 'hafta', '2026-12-21');
  const geri = DG.panodanPlan(DG.planPanosu({ ust: [], satirlar: hafta.satirlar }, 'hafta', '2026-12-21'), null, 'gun', '2026-12-24');
  esit('pano: haftadan güne saat geri ayrılır', geri.satirlar.map(s => s.sol), ['07:30', null, '14:00,20:00', '09:00-11:00', null, null]);
  esit('pano: başka yazı kopyalanmışsa o gelir', kisalt(DG.panodanPlan(p, '- 9.00 Süt al\n• Ekmek', 'gun', '2026-12-24')), ['"09:00"|Süt al||', 'null|Ekmek||']);
  esit('pano: boş', DG.panodanPlan(null, '', 'gun', null), { ust: [], satirlar: [] });
  for (const [tur, t, L] of [['hafta', '2026-12-21', [[[1, 1]], [[1, 4]], [[1, 1], [5, 5]]]], ['ay', '2027-01', [[[18, 18]], [[18, 24]], [[5, 5], [29, 31]]]], ['yil', '2027', [[[118, 118]], [[118, 224]], [[301, 331]], [[101, 331]]]]]) {
    const pl = { ust: [], satirlar: L.map((sol, i) => DG.yeniPlanSatiri({ sol, metin: 'İş ' + i })) };
    const pn = DG.planPanosu(pl, tur, t);
    esit('pano: ' + tur + ' yazıdan aynı günler', DG.panodanPlan(null, pn.metin, tur, t).satirlar.map(s => [s.sol, s.metin]), L.map((sol, i) => [sol, 'İş ' + i]));
    esit('pano: ' + tur + ' rutinine', DG.panodanPlan(pn, pn.metin, tur, null).satirlar.map(s => s.sol), L);
  }
  const oc = DG.planPanosu({ ust: [], satirlar: [DG.yeniPlanSatiri({ sol: [[29, 31]], metin: 'Kira' })] }, 'ay', '2027-01');
  esit('pano: kısa aya kırpılır', DG.panodanPlan(oc, null, 'ay', '2027-02').satirlar[0].metin, 'Kira');
}

// ── Plan Arşivi ──
{
  const B = '2026-12-24';
  const d = DG.yeniDurum();
  d.gunler[B] = Object.assign(DG.bosPlan(), { satirlar: [DG.yeniSatir({ saat: '08:00', metin: 'Eski sabah' }), DG.yeniSatir({ saat: '20:00', metin: 'Eski akşam' })] });
  const ekle = (o, satirlar, ust) => {
    const a = DG.yeniTaslak(o);
    a.plan = { ust: (ust || []).map(metin => ({ id: DG.yeniId(), metin })), satirlar: satirlar.map(s => Object.assign({ id: DG.yeniId(), metin: '', not: false, bosluk: false }, s)) };
    d.arsiv.push(a);
    return a;
  };
  const p = ekle({ tur: 'gun', ad: 'Sınav günü' }, [{ saat: '09:00', metin: 'Tekrar', zil: 10 }], ['Kalem al']);
  const r = ekle({ tur: 'gun', rutin: true, gunler: [6] }, [{ saat: '10:00', metin: 'Koşu', zil: 0 }]);
  const y = ekle({ tur: 'yil' }, [{ sol: [[229, 301]], metin: 'Kurs' }]);
  const bos = ekle({ tur: 'hafta', rutin: true }, []);
  esit('arşiv: yılın rutini olmaz, adlar', [DG.yeniTaslak({ tur: 'yil', rutin: true }).rutin, d.arsiv.map(DG.taslakAdi)], [false, ['Sınav günü', 'Günlük rutin', 'Yıllık plan', 'Haftalık rutin']]);
  esit('arşiv: başlamadan planlara, bildirime, rutine karışmaz', [DG.telefonOzeti(d, B + 'T00:00', 31).bildirimler.length, d.rutinler.length, d.zincirler.length, d.gunler[B].satirlar.length], [0, 0, 0, 2]);
  esit('arşiv: kayıttan aynen okunur', (L => L.map(a => [a.id, a.tur, a.rutin, a.ad, a.gunler, a.plan.ust, a.plan.satirlar.map(s => [s.id, s.metin, s.saat, s.sol, s.zil])]))(DG.durumuDuzelt(JSON.parse(JSON.stringify(d))).arsiv),
    d.arsiv.map(a => [a.id, a.tur, a.rutin, a.ad, a.gunler, a.plan.ust, a.plan.satirlar.map(s => [s.id, s.metin, s.saat, s.sol, s.zil])]));
  esit('arşiv: eski kayıtta boş, bozuk kayıt atılır', [DG.durumuDuzelt({ surum: 2 }).arsiv, DG.durumuDuzelt({ arsiv: [null, 5, { tur: 'x' }] }).arsiv.map(a => a.tur)], [[], ['gun']]);
  esit('arşiv: boş taslak başlamaz', [DG.taslakBaslat(d, bos.id, { bas: '2026-12-21' }, B), d.arsiv.length], [null, 4]);
  DG.taslakBaslat(d, p.id, { bas: B }, B);
  esit('arşiv: plan dolu güne araya girer, zili gelir, arşivden çıkar', [d.gunler[B].satirlar.map(s => s.metin), d.gunler[B].ust.map(o => o.metin), d.gunler[B].satirlar[1].zil, DG.taslakBul(d, p.id)], [['Eski sabah', 'Tekrar', 'Eski akşam'], ['Kalem al'], 10, null]);
  const { rutin } = DG.taslakBaslat(d, r.id, { bas: '2027-01-01', bit: null }, B);
  const gun = t => DG.planGetir(d, 'gun', t).plan.satirlar.map(s => s.metin);
  esit('arşiv: rutin seçilen tarihten başlar, zinciri olur', [gun('2026-12-26'), gun('2027-01-02'), gun('2027-01-03'), d.zincirler.map(z => z.rutin === rutin.id)], [[], ['Koşu'], [], [true]]);
  DG.taslakBaslat(d, y.id, { bas: '2027' }, B);
  esit('arşiv: 29 Şubat artık olmayan yılda 28 olur', d.yillar['2027'].satirlar.map(s => s.sol), [[[228, 301]]]);
}

// ── Zinciri Kırma: her ayın dizilişi başka ──
{
  const MZ = require('../app/src/main/assets/mozaik.js');
  const aylar = Array.from({ length: 12 }, (_, i) => `2026-${i < 9 ? '0' : ''}${i + 1}`);
  const M = aylar.map(ay => MZ.mozaik(ay, DG.ayinGunSayisi(ay), 122));
  // Bir ayın taşlarının ötekinde en yakın taşa ortalama uzaklığı: aynı diziliş 0'a yakın çıkar
  const fark = (a, b) => a.hucreler.reduce((n, h) => n + Math.min(...b.hucreler.map(k => Math.hypot(h.x - k.x, h.y - k.y))), 0) / a.hucreler.length;
  let enAz = Infinity;
  M.forEach((a, i) => M.slice(i + 1).forEach(b => { enAz = Math.min(enAz, fark(a, b)); }));
  esit('mozaik: her ayda gün sayısı kadar taş', M.map(m => m.hucreler.length), aylar.map(DG.ayinGunSayisi));
  const hepsi = [112, 122, 142].flatMap(boy => [2026, 2027, 2028, 2029].flatMap(yil => aylar.map(ay => MZ.mozaik(yil + ay.slice(4), DG.ayinGunSayisi(yil + ay.slice(4)), boy))));
  const kose = (m, x, y) => m.hucreler.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0].gun;
  esit('mozaik: iki ay birbirine benzemez, taş dar kalmaz', [enAz > 4, hepsi.every(m => m.enDar > 4.6)], [true, true]);
  esit('mozaik: 1 sol üstte, son gün sağ altta', [hepsi.filter(m => kose(m, 0, 0) !== 1).length, hepsi.filter(m => kose(m, 100, m.boy) !== m.hucreler.length).length], [0, 0]);
  // Yatayda komşu gibi duran iki taştan soldakinin, alt alta duranlardan üsttekinin sayısı küçüktür.
  const ters = m => m.hucreler.some(a => m.hucreler.some(b => b.gun < a.gun && Math.hypot(a.x - b.x, a.y - b.y) < 22
    && ((b.x - a.x > 8 && Math.abs(b.y - a.y) < 3) || (b.y - a.y > 8 && Math.abs(b.x - a.x) < 3))));
  esit('mozaik: sayılar soldan sağa, yukarıdan aşağıya', hepsi.filter(ters).length, 0);
  esit('mozaik: ilk sıra 1, 2, 3 diye başlar', hepsi.filter(m => !(m.hucreler[0].x < m.hucreler[1].x && m.hucreler[1].x < m.hucreler[2].x && m.hucreler[2].y < 45)).length, 0);
}

if (hatalar.length) {
  console.log(hatalar.map(h => 'HATA  ' + h).join('\n'));
  console.log(`${gecen} geçti, ${hatalar.length} hata`);
  process.exit(1);
}
console.log(`Hepsi geçti (${gecen} kontrol)`);
