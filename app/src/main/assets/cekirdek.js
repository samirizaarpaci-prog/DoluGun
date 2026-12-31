/*
 * DoluGün — çekirdek kurallar: tarih, saat, planlar, rutinler ve zincirler.
 * Ekrandan bağımsızdır; tarayıcıda window.DG, Node'da require('./cekirdek.js') ile kullanılır.
 *
 * Kayıt düzeni (telefonda localStorage "dolugun"):
 *   durum = { surum, gunler: { 'YYYY-MM-DD': plan }, haftalar: { pazartesi: plan }, aylar: { 'YYYY-MM': plan }, yillar: { 'YYYY': plan },
 *             rutinler: [rutin], zincirler: [zincir], arsiv: [taslak], ayarlar, gorulenSurum }
 *   plan  = { ust: [is], satirlar: [satir], rutinler: [rutinId], gizli: [rutinOgeId], rutinsiz }
 *   is    = { id, metin, bitti, k, r }                              — tablonun üstündeki saatsiz (günsüz, tarihsiz), sırasız işler
 *   satir = { id, saat ya da sol, metin, bitti, istisna, not, bosluk, k, r, zil, zilOzel } — tablo satırı
 *   rutin = { id, tur: 'gun'|'hafta'|'ay', ad, gunler: [1..7], bas, bit|null, olusma, zincirsiz,
 *             plan: { ust: [{id, metin}], satirlar: [{id, saat ya da sol, metin, not, bosluk, capa, zil}] } }
 *   zincir = { id, ad, rutin: rutinId|null, gunler: { 'YYYY-MM-DD': 1|2 }, gecmis: [[tarih, öncekiHal]], olusma, arsiv }
 *   taslak = { id, tur: 'gun'|'hafta'|'ay'|'yil', rutin: true|false, ad, gunler, olusma, plan: rutinin planı gibi } — Plan Arşivi:
 *             başlangıç tarihi seçilip başlatılana kadar hiçbir plana yazılmaz, bildirimi gelmez
 *
 * Sol sütun: günlük planda saat: '09:00'; aralıkta '09:00-11:00'; ayrı ayrı saatlerde '09:00,14:00'. Ötekilerde sol, gün
 * aralıklarının listesidir: haftada haftanın günleri ([[1, 5]] = Pazartesi–Cuma, [[1, 1], [5, 5]] = Pazartesi ve Cuma), ayda ayın
 * günleri ([[18, 24]]), yılda ay*100+gün ([[118, 224]] = 18 Ocak – 24 Şubat).
 *
 * Rutinler: bir güne (haftaya, aya) birden çok rutin gelebilir; hepsinin işleri o planda birlikte yazar. Aynı iş (yazısı ve saati aynı)
 * iki rutinde de varsa bir kez yazılır. k: öğenin rutinlerdeki karşılıklarının kimlikleri; r: ait olduğu rutinler. Kullanıcı o planda
 * öğeyi değiştirir, siler ya da taşırsa bağ kopar: k silinir, rutindeki karşılıkları o planın "gizli" listesine girer; r kalır (zincir,
 * rutinin işlerinin bitip bitmediğini buradan bilir). Rutin sonradan değişirse şimdiki ve sonraki planlar yeniden kurulur; kullanıcının
 * o plana özel eklediği ve değiştirdiği satırlar yerinde kalır. Geçmiş planlara dokunulmaz. rutinsiz: kullanıcı planı boşalttı, rutin gelmez.
 * capa: saatsiz rutin satırının, kurulduğu günde altında durduğu başka rutin satırı; iki rutin aynı güne gelince sıra korunur.
 *
 * Bildirim: zil: null kapalı, 0 zamanında, 10 on dakika önce. Yalnız günlük planın saatli satırlarında gelir. Rutinden gelen satır
 * rutindeki zili alır; kullanıcı o günde değiştirirse zilOzel olur ve o gün rutininkiyle değişmez (satırın rutin bağı kopmaz).
 *
 * Satır boşluğu: bosluk: true olan satır; yazısı ve saati (günü) yoktur, onay kutusu ve noktası görünmez. Kullanıcı bilerek bırakır
 * (boş satırda Enter); içine yazılınca normal satır olur. bosluk işareti olmadan boş kalmış satır yarım kalmıştır, açılışta atılır.
 */
(function (kok) {
  'use strict';

  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const AYDAN = ["Ocak'tan", "Şubat'tan", "Mart'tan", "Nisan'dan", "Mayıs'tan", "Haziran'dan", "Temmuz'dan", "Ağustos'tan",
    "Eylül'den", "Ekim'den", "Kasım'dan", "Aralık'tan"];
  const AYA = ["Ocak'a", "Şubat'a", "Mart'a", "Nisan'a", "Mayıs'a", "Haziran'a", "Temmuz'a", "Ağustos'a", "Eylül'e", "Ekim'e",
    "Kasım'a", "Aralık'a"];
  const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const TARIH_BICIMI = /^\d{4}-\d{2}-\d{2}$/;
  const SAAT_BICIMI = /^\d{2}:\d{2}(?:-\d{2}:\d{2})?(?:,\d{2}:\d{2}(?:-\d{2}:\d{2})?)*$/;
  const AY_KISA = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

  const iki = n => (n < 10 ? '0' : '') + n;

  // Boşluk ve görünmez işaretler: sıfır genişlikli boşluk, yön işaretleri, nesne yer tutucusu (not uygulamalarından kopyalanınca gelebilir)…
  const GORUNMEZ = /[\s\u200B-\u200F\u202A-\u202E\u2060-\u2064\u206A-\u206F\uFEFF\uFFFC\u00AD\u034F\u180E]/g;
  /** Yazıda görünen en az bir harf ya da işaret var mı. */
  function gorunurMu(m) {
    return !!m && String(m).replace(GORUNMEZ, '').length > 0;
  }

  let sayac = 0;
  function yeniId() {
    sayac = (sayac + 1) % 1296;
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + sayac.toString(36);
  }

  // ───────────── Tarih ─────────────

  function tarihStr(d) {
    return d.getFullYear() + '-' + iki(d.getMonth() + 1) + '-' + iki(d.getDate());
  }

  /** Öğlen 12'ye kurulur: yaz saati geçişlerinde gün kaymaz. */
  function tarihten(s) {
    const p = s.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2], 12);
  }

  function gunEkle(s, n) {
    const d = tarihten(s);
    d.setDate(d.getDate() + n);
    return tarihStr(d);
  }

  /** 1 = Pazartesi … 7 = Pazar */
  function haftaGunu(s) {
    const g = tarihten(s).getDay();
    return g === 0 ? 7 : g;
  }

  function gunFarki(a, b) {
    return Math.round((tarihten(b) - tarihten(a)) / 864e5);
  }

  function aydakiGunSayisi(yil, ay) {
    return new Date(yil, ay + 1, 0).getDate();
  }

  function kisaTarih(t, bugun) {
    const d = tarihten(t);
    return d.getDate() + ' ' + AYLAR[d.getMonth()] + (bugun && t.slice(0, 4) !== bugun.slice(0, 4) ? ' ' + t.slice(0, 4) : '');
  }

  /** Sayfanın başındaki tarih: { yakin: 'Bugün'|'Yarın'|'Dün'|'', gunAy: '13 Aralık', haftaGunu: 'Pazar' } */
  function tarihYazisi(t, bugun) {
    const fark = gunFarki(bugun, t);
    return {
      yakin: fark === 0 ? 'Bugün' : fark === 1 ? 'Yarın' : fark === -1 ? 'Dün' : '',
      gunAy: kisaTarih(t, bugun),
      haftaGunu: GUNLER[haftaGunu(t) - 1],
    };
  }

  // ───────────── Saat ─────────────

  /** "7", "7.30", "7:30", "730", "0730", "7.3" → "07:30" biçimine çevirir; anlaşılmazsa null. */
  function saatCoz(ham) {
    if (ham == null) return null;
    const s = String(ham).trim().replace(/[,;]/g, '.').replace(/\s+/g, '');
    if (!s) return null;
    let h;
    let m;
    let r = s.match(/^(\d{1,2})[.:](\d{1,2})$/);
    if (r) {
      h = +r[1];
      m = r[2].length === 1 ? +r[2] * 10 : +r[2];
    } else if (/^\d{1,2}$/.test(s)) {
      h = +s;
      m = 0;
    } else if ((r = s.match(/^(\d{1,2})(\d{2})$/))) {
      h = +r[1];
      m = +r[2];
    } else {
      return null;
    }
    if (h > 23 || m > 59) return null;
    return iki(h) + ':' + iki(m);
  }

  /** Saatin (aralıkta başlangıcın, birden çok saatte ilkinin) gün içindeki dakikası. */
  function dakika(saat) {
    return saat ? +saat.slice(0, 2) * 60 + +saat.slice(3, 5) : -1;
  }

  const dkSaat = dk => iki(Math.floor((dk % 1440) / 60)) + ':' + iki(dk % 60);

  /** '09:00-11:00,14:00' → [[540, 660], [840, 840]]. Gece yarısını aşan aralıkta bitiş 1440'tan büyüktür ('23:00-06:00' → [1380, 1800]). */
  function saatAraliklari(saat) {
    if (!saat) return [];
    return saat.split(',').map(p => {
      const [a, b] = p.split('-').map(dakika);
      return [a, b == null ? a : b < a ? b + 1440 : b];
    });
  }

  /** [[540, 660], [840, 840]] → '09:00-11:00,14:00'; boşsa null. */
  function araliklardanSaat(L) {
    if (!L || !L.length) return null;
    return L.slice().sort((x, y) => x[0] - y[0]).map(([a, b]) => (a === b ? dkSaat(a) : dkSaat(a) + '-' + dkSaat(b))).join(',');
  }

  /** Ekranda: '09:00–11:00, 14:00' */
  function saatYazisi(saat) {
    return saat ? saat.replace(/-/g, '–').replace(/,/g, ', ') : '';
  }

  /**
   * Sol sütuna elle yazılan saat: '7.45', '745', '9'; aralık '9-11', '9.00 11.00' ya da '09001100'; ayrı saatler '14.00, 20.00'.
   * Boşsa saat kalkar. Anlaşılmazsa gecerli: false.
   */
  function saatSutunuCoz(ham) {
    const m = String(ham == null ? '' : ham).replace(/[–—]/g, '-').replace(/\s*-\s*/g, '-').trim();
    if (!m) return { gecerli: true, saat: null };
    const parcalar = m.split(/\s*;\s*|,\s+|,(?=\d{1,2}[.:]\d{2})/).map(p => {
      const r = p.match(/^(\d{1,2})(\d{2})(\d{2})(\d{2})$/); // 09001100
      const [a, b, fazla] = (r ? [r[1] + ':' + r[2], r[3] + ':' + r[4]] : p.split(/-|\s+/)).map(saatCoz);
      return !a || b === null || fazla !== undefined ? null : b && b !== a ? a + '-' + b : a;
    });
    if (parcalar.includes(null)) return { gecerli: false, saat: null };
    return { gecerli: true, saat: Array.from(new Set(parcalar)).sort().join(',') };
  }

  /**
   * Yazılan satırı ayırır: başta "7.30" gibi bir saat ya da "9.00-11.00" gibi bir aralık varsa saat sütununa geçer; "//" ile başlayan
   * satır not satırıdır. "3 bardak su" gibi saat olmayan sayılar metinde kalır (saat yalnız "S.DD" ya da "S:DD" biçiminde tanınır).
   */
  const COK_SAAT = /^((?:\d{1,2}[.:]\d{2}(?:\s*[-–—]\s*\d{1,2}[.:]\d{2})?\s*,\s*)+\d{1,2}[.:]\d{2}(?:\s*[-–—]\s*\d{1,2}[.:]\d{2})?)(?:\s+|$)/;
  function satirAyikla(ham) {
    let metin = String(ham == null ? '' : ham).replace(/\s+/g, ' ').trim();
    let saat = null;
    const r = metin.match(/^(\d{1,2})[.:](\d{2})(?:\s*[-–—]\s*(\d{1,2})[.:](\d{2}))?(?:\s+|$)/);
    if (r) {
      const a = saatCoz(r[1] + ':' + r[2]);
      const b = r[3] ? saatCoz(r[3] + ':' + r[4]) : null;
      if (a && (!r[3] || (b && b !== a))) {
        saat = b ? a + '-' + b : a;
        metin = metin.slice(r[0].length).trim();
      }
    }
    // Ayrı saatler: "14:00, 20:00 İlaç"
    const l = metin.match(COK_SAAT);
    if (l) {
      const a = saatSutunuCoz(l[1]);
      if (a.gecerli) {
        saat = a.saat;
        metin = metin.slice(l[0].length).trim();
      }
    }
    if (!gorunurMu(metin)) metin = '';
    return { saat, metin, not: metin.startsWith('//') };
  }

  /**
   * Yapıştırılan çok satırlı yazıyı satırlara böler; madde işaretlerini ve onay kutusu işaretlerini atar.
   * saatsiz: true ise saat ayrılmaz (tablonun üstündeki işler için). ayikla: satırı ayıran işlev (haftalık, aylık plan için).
   * bosluklu: true ise yazının arasındaki boş satırlar satır boşluğu olur (art arda boş satırlar tek boşluk; baştakiler, sondakiler atılır).
   */
  function metniBol(ham, ayar) {
    const saatsiz = !!(ayar && ayar.saatsiz);
    const bosluklu = !!(ayar && ayar.bosluklu);
    const ayikla = (ayar && ayar.ayikla) || satirAyikla;
    const sonuc = [];
    let bosVar = false;
    for (const satir of String(ham == null ? '' : ham).split(/\r?\n/)) {
      const l = satir.replace(/^[\s•·*☐☑☒✓✔□■▢◻◼▪●○◦–-]+(?=\S)/, '').replace(/^\[[ xX✓✔]?\]\s*/, '').trim();
      if (!gorunurMu(l) || /^[•·*☐☑☒✓✔□■▢◻◼▪●○◦–-]+$/.test(l)) {
        if (sonuc.length) bosVar = true;
        continue;
      }
      if (bosVar && bosluklu) sonuc.push({ saat: null, sol: null, metin: '', not: false, bosluk: true });
      bosVar = false;
      sonuc.push(saatsiz ? { saat: null, sol: null, metin: l.replace(/\s+/g, ' '), not: false } : ayikla(l));
    }
    return sonuc;
  }

  // ───────────── Plan ─────────────

  /** Plan türleri: nerede durur, bir tarihin bu türdeki dönemi (gün, haftanın pazartesisi, ay, yıl) hangisi. */
  const TURLER = {
    gun: { depo: 'gunler', donem: t => t },
    hafta: { depo: 'haftalar', donem: t => haftaBasi(t) },
    ay: { depo: 'aylar', donem: t => t.slice(0, 7) },
    yil: { depo: 'yillar', donem: t => t.slice(0, 4) },
  };
  const depo = (durum, tur) => durum[TURLER[tur].depo];

  function bosPlan() {
    return { ust: [], satirlar: [], rutinler: [], gizli: [], rutinsiz: false };
  }

  function yeniIs(o) {
    return Object.assign({ id: yeniId(), metin: '', bitti: false, k: null, r: null }, o || {});
  }

  /** Günlük planın satırı. */
  function yeniSatir(o) {
    return Object.assign({ id: yeniId(), saat: null, metin: '', bitti: false, istisna: null, not: false, bosluk: false, k: null, r: null, zil: null, zilOzel: false }, o || {});
  }

  /** Satırda zil durabilir mi: saatli, yazılı bir iş. */
  const zilOlur = s => !!s.saat && yapilacak(s);
  const zilDuzelt = v => (typeof v === 'number' && v >= 0 && v <= 1440 ? Math.round(v) : null);

  /** Haftalık, aylık ve yıllık planın satırı. */
  function yeniPlanSatiri(o) {
    return Object.assign({ id: yeniId(), sol: null, metin: '', bitti: false, istisna: null, not: false, bosluk: false, k: null, r: null }, o || {});
  }

  const isDolu = o => gorunurMu(o.metin);
  const satirDolu = s => gorunurMu(s.metin) || !!s.saat || !!(s.sol && s.sol.length);
  /** Rutine ve kopyalara giren satır: dolu satır ya da satır boşluğu. */
  const satirKalir = s => satirDolu(s) || !!s.bosluk;
  /** Yapılacak sayılan satır: not satırı ya da boşluk değil ve yazısı var. */
  const yapilacak = s => !s.not && !s.bosluk && gorunurMu(s.metin);
  const planDolu = p => p.ust.some(isDolu) || p.satirlar.some(satirDolu);
  const kesisir = (a, b) => !!a && !!b && a.some(x => b.includes(x));

  /** Satırın sırasını belirleyen değer: günlükte saat, ötekilerde ilk aralığın başı, sonra sonu. Yoksa null. */
  function solDeger(tur, s) {
    if (tur === 'gun') return s.saat ? dakika(s.saat) : null;
    return s.sol && s.sol.length ? s.sol[0][0] * 10000 + s.sol[0][1] : null;
  }

  /** Öğeyi rutinden kopar: o plan için kendi satırı olur, rutin değişse de korunur. */
  function bagiKopar(plan, oge) {
    if (!oge || !oge.k) return;
    for (const id of oge.k) if (!plan.gizli.includes(id)) plan.gizli.push(id);
    oge.k = null;
  }

  /** Öğeyi listeden siler; rutinden geldiyse o plan için gizlenir (rutin değişse de geri gelmez). */
  function ogeSil(plan, liste, id) {
    const i = plan[liste].findIndex(o => o.id === id);
    if (i < 0) return null;
    const o = plan[liste].splice(i, 1)[0];
    if (o.k && plan.gizli) for (const x of o.k) if (!plan.gizli.includes(x)) plan.gizli.push(x);
    return o;
  }

  /** Silinen öğeyi eski yerine koyar. */
  function ogeGeriKoy(plan, liste, yer, o) {
    plan[liste].splice(Math.min(yer, plan[liste].length), 0, o);
    if (o.k && plan.gizli) plan.gizli = plan.gizli.filter(x => !o.k.includes(x));
  }

  /**
   * Eklenecek satırları tabana yerleştirir; tabandaki sıra bozulmaz.
   * Saatli (günlü) bir satır, ardındaki saatsiz satırlarla birlikte bir öbektir. Öbek, kendisinden geç saatli ilk satırın önüne girer.
   * Çapası tabanda olan saatsiz satır (ve ardındakiler) çapasının hemen altına girer. Kalan saatsiz öbek sona eklenir.
   * Taban boşsa satırlar yazıldıkları sırada kalır.
   */
  function zamanaGoreYerlestir(taban, eklenecek, deger) {
    deger = deger || (s => solDeger('gun', s));
    if (!taban.length) return eklenecek.slice();
    const sonuc = taban.slice();
    const obekler = [];
    let o = null;
    for (const s of eklenecek) {
      const d = deger(s);
      const capa = d == null && s.capa && taban.some(y => kesisir(y.k, s.capa)) ? s.capa : null;
      if (d != null || capa || !o) {
        o = { deger: d, capa, satirlar: [] };
        obekler.push(o);
      }
      o.satirlar.push(s);
    }
    for (const ob of obekler) {
      let i = sonuc.length;
      if (ob.capa) {
        i = sonuc.findIndex(y => kesisir(y.k, ob.capa)) + 1;
        while (i < sonuc.length && kesisir(sonuc[i].capa, ob.capa)) i++;
      } else if (ob.deger != null) {
        const j = sonuc.findIndex(s => {
          const d = deger(s);
          return d != null && d > ob.deger;
        });
        if (j >= 0) i = j;
      }
      if (ob.capa) for (const s of ob.satirlar) s.capa = ob.capa; // aynı çapanın sonraki öbeği bunların altına girsin
      sonuc.splice(i, 0, ...ob.satirlar);
    }
    return sonuc;
  }

  /**
   * Satırları anahtara göre dizer. Anahtarı olmayan (saatsiz, günsüz) satırlar üstlerindeki satırla birlikte taşınır;
   * baştakiler başta kalır. Anahtarı eşit olanlar yazıldıkları sırayı korur.
   */
  function siraliDiz(satirlar, anahtar) {
    const bas = [];
    const obekler = [];
    let o = null;
    for (const s of satirlar) {
      const k = anahtar(s);
      if (k != null) {
        o = { k, sira: obekler.length, satirlar: [s] };
        obekler.push(o);
      } else if (o) {
        o.satirlar.push(s);
      } else {
        bas.push(s);
      }
    }
    obekler.sort((a, b) => a.k - b.k || a.sira - b.sira);
    return bas.concat(...obekler.map(x => x.satirlar));
  }

  /** Günlük planı saate, ötekileri başlangıç gününe (sonra bitiş gününe) göre dizer. */
  function sirala(tur, satirlar) {
    return siraliDiz(satirlar, s => solDeger(tur, s));
  }

  // ───────────── Gün aralıkları (haftalık, aylık, yıllık planın sol sütunu) ─────────────

  /** Sayılardan birleşik aralıklar: [1, 2, 3, 5] → [[1, 3], [5, 5]] */
  function araliklara(sayilar) {
    const L = Array.from(new Set(sayilar)).sort((a, b) => a - b);
    const sonuc = [];
    for (const n of L) {
      const son = sonuc[sonuc.length - 1];
      if (son && n === son[1] + 1) son[1] = n;
      else sonuc.push([n, n]);
    }
    return sonuc;
  }

  /** [[1, 3], [5, 5]] → [1, 2, 3, 5] */
  function sayilara(araliklar) {
    const L = [];
    for (const [a, b] of araliklar || []) for (let n = a; n <= b; n++) L.push(n);
    return L;
  }

  /** Yılın günleri, ay*100+gün olarak: [101, 102, …, 1231]. Sırası, yılın kaçıncı günü olduğudur (0'dan). */
  function yilinGunleri(yil) {
    const L = [];
    for (let a = 1; a <= 12; a++) for (let g = 1; g <= aydakiGunSayisi(+yil, a - 1); g++) L.push(a * 100 + g);
    return L;
  }

  /** Sol sütunu hedef döneme uydurur: ayda ayın gün sayısına, yılda 29 Şubat'ın olup olmadığına göre kırpılır. */
  function solKirp(tur, t, sol) {
    if (!sol) return null;
    if (tur === 'ay') {
      const n = ayinGunSayisi(t);
      return araliklara(sayilara(sol).map(x => Math.min(x, n)));
    }
    if (tur === 'yil' && aydakiGunSayisi(+t, 1) < 29) return sol.map(v => v.map(x => (x === 229 ? 228 : x)));
    return sol.map(v => v.slice());
  }

  // ───────────── Rutin ─────────────

  function rutinBul(durum, id) {
    return id ? durum.rutinler.find(r => r.id === id) || null : null;
  }

  /** Rutin o döneme (gün, haftanın pazartesisi, ay) gelir mi. */
  function rutinGecerli(r, t) {
    return (r.tur !== 'gun' || r.gunler.includes(haftaGunu(t))) && t >= r.bas && (!r.bit || t <= r.bit);
  }

  /** O güne (haftaya, aya) gelen rutinler, kurulma sırasıyla. */
  function gelenRutinler(durum, tur, t) {
    return durum.rutinler.filter(r => r.tur === tur && rutinGecerli(r, t)).sort((a, b) => (a.olusma || 0) - (b.olusma || 0));
  }

  /** Başlangıçtan itibaren rutinin "kez"inci gelişinin dönemi. */
  function kezdenBitis(gunler, bas, kez, tur) {
    if (kez < 1) return bas;
    if (tur === 'hafta') return gunEkle(bas, 7 * (kez - 1));
    if (tur === 'ay') return ayEkle(bas, kez - 1);
    let t = bas;
    let say = 0;
    if (!gunler.length) return bas;
    for (let i = 0; i < 4000; i++) {
      if (gunler.includes(haftaGunu(t)) && ++say === kez) return t;
      t = gunEkle(t, 1);
    }
    return t;
  }

  /** Başlangıç ile bitiş arasında rutinin kaç kez geldiği. */
  function kezSay(gunler, bas, bit, tur) {
    if (bit < bas) return 0;
    if (tur === 'hafta') return Math.round(gunFarki(bas, bit) / 7) + 1;
    if (tur === 'ay') return ayFarki(bas, bit) + 1;
    let say = 0;
    for (let t = bas, i = 0; t <= bit && i < 4000; t = gunEkle(t, 1), i++) if (gunler.includes(haftaGunu(t))) say++;
    return say;
  }

  function gunlerYazisi(gunler) {
    const g = Array.from(new Set(gunler)).sort((a, b) => a - b);
    if (g.length === 7) return 'Her gün';
    if (g.join() === '1,2,3,4,5') return 'Hafta içi';
    if (g.join() === '6,7') return 'Hafta sonu';
    if (!g.length) return 'Gün seçilmedi';
    if (g.length === 1) return GUNLER[g[0] - 1];
    return g.map(x => GUN_KISA[x - 1]).join(', ');
  }

  /** Rutinin ne sıklıkta geldiği: "Hafta içi", "Her hafta", "Her ay". */
  function rutinSikligi(r) {
    return r.tur === 'hafta' ? 'Her hafta' : r.tur === 'ay' ? 'Her ay' : gunlerYazisi(r.gunler);
  }

  function rutinAdi(r) {
    return (r.ad && r.ad.trim()) || (r.tur === 'hafta' ? 'Haftalık rutin' : r.tur === 'ay' ? 'Aylık rutin' : gunlerYazisi(r.gunler));
  }

  function rutinDonemi(r, bugun) {
    const yil = t => (bugun && t.slice(0, 4) !== bugun.slice(0, 4) ? ' (' + t.slice(0, 4) + ')' : '');
    const ay = t => +t.slice(5, 7) - 1;
    const gun = t => (r.tur === 'ay' ? '' : +t.slice(8, 10) + ' ');
    const hafta = r.tur === 'hafta';
    const bas = gun(r.bas) + (hafta ? AYLAR[ay(r.bas)] + yil(r.bas) + ' haftasından' : AYDAN[ay(r.bas)] + yil(r.bas));
    if (!r.bit) return bas + ' itibaren, sürekli';
    return bas + ' ' + gun(r.bit) + (hafta ? AYLAR[ay(r.bit)] + yil(r.bit) + ' haftasına' : AYA[ay(r.bit)] + yil(r.bit)) + ' kadar';
  }

  const sade = m => String(m).replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');
  /** Aynı iş mi: yazısı ve saati (günü) aynı. */
  function ayniIs(tur, a, b) {
    return sade(a.metin) === sade(b.metin) && !!a.not === !!b.not && !a.bosluk && !b.bosluk
      && (tur === 'gun' ? (a.saat || null) === (b.saat || null) : JSON.stringify(a.sol || null) === JSON.stringify(b.sol || null));
  }

  const solAl = (tur, t, x) => (tur === 'gun' ? { saat: x.saat || null } : { sol: t ? solKirp(tur, t, x.sol) : x.sol ? x.sol.map(v => v.slice()) : null });

  /**
   * Bir döneme gelen rutinlerin birleşik planı: ilk rutinin sırası korunur, sonrakilerin satırları saatlerine göre (saatsizler
   * çapalarına göre) araya girer. İki rutinde de olan iş bir kez yazılır ve ikisine de bağlanır.
   */
  function birlesikSablon(rutinler, tur, t) {
    const ust = [];
    let satirlar = [];
    for (const r of rutinler) {
      const bagla = (L, x) => {
        const y = L.find(o => !o.r.includes(r.id) && ayniIs(tur, o, x));
        if (y) {
          y.k.push(x.id);
          y.r.push(r.id);
          if (y.zil == null && x.zil != null) y.zil = x.zil;
        }
        return y || null;
      };
      for (const x of r.plan.ust) if (!bagla(ust, x)) ust.push({ metin: x.metin, k: [x.id], r: [r.id] });
      const yeniler = [];
      let ortak = null; // başka rutinle ortak son satır: ardındaki boşluk alınmaz, saatsiz satırlar onun altına girer
      let atla = satirlar.length > 0;
      for (const x of r.plan.satirlar) {
        if (x.bosluk && atla) continue;
        const y = Object.assign({ id: x.id, metin: x.metin, not: !!x.not, bosluk: !!x.bosluk, k: [x.id], r: [r.id], capa: x.capa || null, zil: zilDuzelt(x.zil) }, solAl(tur, t, x));
        const e = y.bosluk ? null : bagla(satirlar, y);
        atla = !!e;
        if (e) {
          ortak = e;
          continue;
        }
        if (ortak && !y.capa && solDeger(tur, y) == null) y.capa = ortak.k.slice();
        ortak = null;
        yeniler.push(y);
      }
      satirlar = zamanaGoreYerlestir(satirlar, yeniler, s => solDeger(tur, s));
    }
    return { ust, satirlar };
  }

  const isaretli = o => !!(o.bitti || o.istisna);

  /**
   * Planı gelen rutinlere göre (yeniden) kurar. Rutinden gelen öğeler rutinin şimdiki haline getirilir (işaretleri korunur),
   * o plana özel satırlar yerinde kalır: üstlerindeki rutin satırına tutunurlar, saatliler saatine göre yerleşir.
   * Artık gelmeyen rutinin öğeleri şimdiki planda yerinde kalır (plana ait olur), gelecek planlardan kalkar (işaretliler kalır).
   */
  function planiKur(plan, rutinler, tur, t, gelecek) {
    const uygun = new Set(rutinler.map(r => r.id));
    const ilk = !plan.rutinler.some(id => uygun.has(id));
    const kimlikler = new Set();
    for (const r of rutinler) for (const x of r.plan.ust.concat(r.plan.satirlar)) kimlikler.add(x.id);
    const gizli = new Set(plan.gizli);
    const kalir = o => {
      if (!o.k) return true;
      o.k = o.k.filter(id => kimlikler.has(id) && !gizli.has(id));
      if (o.k.length) return true;
      o.k = null;
      return isaretli(o) || (!gelecek && !(o.r || []).some(id => uygun.has(id)));
    };
    plan.ust = plan.ust.filter(kalir);
    plan.satirlar = plan.satirlar.filter(kalir);
    plan.rutinler = rutinler.map(r => r.id);
    plan.gizli = plan.gizli.filter(id => kimlikler.has(id));
    if (!rutinler.length) return plan;

    const sablon = birlesikSablon(rutinler, tur, t);
    // Şablon öğesinin plandaki karşılığı: bağlı öğe, yoksa kullanıcının yazdığı aynı iş, o da yoksa yeni öğe.
    const al = (eski, x, satirMi) => {
      const k = x.k.filter(id => !gizli.has(id));
      if (!k.length) return null;
      const esler = eski.filter(o => kesisir(o.k, k));
      const e = esler[0] || (x.bosluk ? null : eski.find(o => !o.k && ayniIs(tur, o, x)));
      const v = { metin: x.metin, k, r: x.r.slice() };
      if (satirMi) Object.assign(v, { not: x.not, bosluk: x.bosluk }, solAl(tur, null, x));
      if (satirMi && tur === 'gun') {
        if (e && !e.k && e.zil != null && e.zil !== x.zil) e.zilOzel = true; // kullanıcının kendi yazdığı işin zili kalır
        if (!(e && e.zilOzel) && !esler.some(o => o.zilOzel)) v.zil = x.zil;
      }
      if (!e) return satirMi ? (tur === 'gun' ? yeniSatir(v) : yeniPlanSatiri(v)) : yeniIs(v);
      for (const o of esler) {
        if (o.bitti) e.bitti = true;
        if (o.istisna && !e.istisna) e.istisna = o.istisna;
        if (o.zilOzel && !e.zilOzel) Object.assign(e, { zil: o.zil, zilOzel: true });
        if (o !== e) o.k = [];
      }
      return Object.assign(e, v);
    };
    const eskiUst = plan.ust;
    const ust = sablon.ust.map(x => al(eskiUst, x, false)).filter(Boolean);
    plan.ust = ust.concat(eskiUst.filter(o => !o.k));

    const eski = plan.satirlar;
    const kurulan = sablon.satirlar.map(x => al(eski, x, true)).filter(Boolean);
    const yerinde = new Set(kurulan);
    // Plana özel satırlar: saatli olanlar (ardındaki saatsizlerle birlikte) saatine göre, saatsizler üstlerindeki rutin satırına göre yerleşir.
    const tutunan = [];
    const saatli = [];
    let son = null;
    let obek = false;
    for (const s of eski) {
      if (s.k) {
        if (yerinde.has(s)) {
          son = s;
          obek = false;
        }
      } else if (ilk || obek || solDeger(tur, s) != null) {
        saatli.push(s);
        obek = true;
      } else {
        tutunan.push([son, s]);
      }
    }
    const sonuc = [];
    const tutunaniEkle = a => { for (const [c, s] of tutunan) if (c === a) sonuc.push(s); };
    tutunaniEkle(null);
    for (const o of kurulan) {
      sonuc.push(o);
      tutunaniEkle(o);
    }
    plan.satirlar = zamanaGoreYerlestir(sonuc, saatli, s => solDeger(tur, s));
    return plan;
  }

  /** Rutinlerden o döneme kopya: işaretler boş, her öğe rutindeki karşılığına bağlı. */
  function sablondanPlan(rutinler, tur, t) {
    return planiKur(bosPlan(), rutinler, tur, t, true);
  }

  /** Planı getirir: kayıtlıysa kendisi, değilse rutinlerinden hesaplanan kopya (henüz kaydedilmemiş). */
  function planGetir(durum, tur, t) {
    const p = depo(durum, tur)[t];
    if (p) return { plan: p, kayitli: true, rutinler: p.rutinler.map(id => rutinBul(durum, id)).filter(Boolean) };
    const L = gelenRutinler(durum, tur, t);
    return { plan: sablondanPlan(L, tur, t), kayitli: false, rutinler: L };
  }

  /**
   * Rutinlerde bir değişiklikten sonra kayıtlı şimdiki ve gelecek planları rutinlerine uydurur.
   * Kayıtsız planlara gerek yok: açılınca rutinden hesaplanır. Geçmiş planlar olduğu gibi kalır.
   */
  function rutinleriUygula(durum, bugun, haric) {
    for (const tur of ['gun', 'hafta', 'ay']) {
      const simdiki = TURLER[tur].donem(bugun);
      const d = depo(durum, tur);
      for (const t of Object.keys(d)) {
        if (t < simdiki || (haric && haric.tur === tur && haric.t === t)) continue;
        planiKur(d[t], d[t].rutinsiz ? [] : gelenRutinler(durum, tur, t), tur, t, t > simdiki);
      }
    }
  }

  /** Öğe var olan bir rutine mi ait (rutinden gelmiş ya da rutinden gelip o planda değiştirilmiş). */
  const rutindenMi = (durum, o) => !!(o.k || (o.r && o.r.some(id => rutinBul(durum, id))));

  /**
   * Yeni rutin kurar. kaynak verilirse o planın (başka rutinden gelmeyen) öğeleri rutinin öğeleri olur ve plan rutine bağlanır.
   * ayar = { tur, ad, gunler, bas, bit } — bit null ise sürekli. Rutin, zincirler listesine de eklenir.
   */
  function rutinKur(durum, ayar, kaynak, bugun) {
    const tur = ayar.tur || 'gun';
    const r = {
      id: yeniId(),
      tur,
      ad: (ayar.ad || '').trim(),
      gunler: tur === 'gun' ? Array.from(new Set(ayar.gunler)).sort((a, b) => a - b) : [],
      bas: ayar.bas,
      bit: ayar.bit || null,
      olusma: Date.now(),
      zincirsiz: false,
      plan: { ust: [], satirlar: [] },
    };
    const plan = kaynak ? depo(durum, tur)[kaynak] : null;
    const baglanir = !!plan && rutinGecerli(r, kaynak);
    if (plan) {
      const bagla = (o, id) => {
        if (baglanir) {
          o.k = [id];
          o.r = [r.id];
        }
      };
      for (const o of plan.ust) {
        if (!isDolu(o) || rutindenMi(durum, o)) continue;
        const id = yeniId();
        r.plan.ust.push({ id, metin: o.metin.trim() });
        bagla(o, id);
      }
      let capa = null;
      for (const s of plan.satirlar) {
        if (!satirKalir(s)) continue;
        if (rutindenMi(durum, s)) {
          capa = s.k ? s.k.slice() : capa;
          continue;
        }
        const x = Object.assign({ id: yeniId(), metin: s.metin.trim(), not: !!s.not, bosluk: !!s.bosluk }, solAl(tur, null, s));
        if (tur === 'gun') x.zil = zilDuzelt(s.zil);
        if (capa && solDeger(tur, s) == null) x.capa = capa;
        capa = null;
        r.plan.satirlar.push(x);
        bagla(s, x.id);
      }
      if (baglanir) {
        plan.ust = plan.ust.filter(isDolu);
        plan.satirlar = plan.satirlar.filter(satirKalir);
        plan.rutinler = plan.rutinler.concat(r.id);
        plan.rutinsiz = false;
      }
    }
    durum.rutinler.push(r);
    rutinZinciri(durum, r);
    rutinleriUygula(durum, bugun, baglanir ? { tur, t: kaynak } : null);
    return r;
  }

  /**
   * Rutini bu plana göre günceller: planda bu rutine ait olan ve hiçbir rutine ait olmayan her şey rutine girer, planda olmayanlar
   * rutinden çıkar. Rutinden gelmiş satırların kimlikleri korunur; böylece başka planlardaki silmeler ve değişiklikler geçerli kalır.
   */
  function rutiniPlandanGuncelle(durum, tur, t, id, bugun) {
    const plan = depo(durum, tur)[t];
    const r = rutinBul(durum, id);
    if (!plan || !r) return null;
    plan.ust = plan.ust.filter(isDolu);
    plan.satirlar = plan.satirlar.filter(satirKalir);
    const eski = new Map(r.plan.ust.concat(r.plan.satirlar).map(x => [x.id, x]));
    const benim = o => !!(o.r && o.r.includes(r.id)) || !rutindenMi(durum, o);
    const kimlik = o => {
      let k = (o.k || []).find(x => eski.has(x));
      if (!k) {
        k = yeniId();
        o.k = (o.k || []).concat(k);
      }
      if (!o.r || !o.r.includes(r.id)) o.r = (o.r || []).concat(r.id);
      return k;
    };
    const ust = plan.ust.filter(benim).map(o => ({ id: kimlik(o), metin: o.metin.trim() }));
    const satirlar = [];
    let capa = null;
    for (const s of plan.satirlar) {
      if (!benim(s)) {
        capa = s.k ? s.k.slice() : capa;
        continue;
      }
      const x = Object.assign({ id: kimlik(s), metin: s.metin.trim(), not: !!s.not, bosluk: !!s.bosluk }, solAl(tur, null, s));
      if (tur === 'gun') {
        x.zil = zilDuzelt(s.zil);
        s.zilOzel = false;
      }
      const e = eski.get(x.id);
      // Kısa ayda kırpılmış gün (31 → 28) rutine kırpılmış haliyle yazılmasın.
      if (tur === 'ay' && e && JSON.stringify(solKirp(tur, t, e.sol)) === JSON.stringify(x.sol)) x.sol = e.sol;
      if (solDeger(tur, s) == null) {
        if (capa) x.capa = capa;
        else if (e && e.capa && !plan.satirlar.some(y => kesisir(y.k, e.capa))) x.capa = e.capa;
      }
      capa = null;
      satirlar.push(x);
    }
    r.plan = { ust, satirlar };
    plan.gizli = plan.gizli.filter(x => !eski.has(x));
    if (!plan.rutinler.includes(r.id)) plan.rutinler.push(r.id);
    rutinleriUygula(durum, bugun, { tur, t });
    return r;
  }

  /** Rutini siler. Şimdiki plan yerinde kalır (rutinden ayrılır), sonrakilere rutin gelmez. Zinciri normal zincir olur. */
  function rutinSil(durum, id, bugun) {
    const r = rutinBul(durum, id);
    if (!r) return;
    const t = TURLER[r.tur].donem(bugun);
    const d = depo(durum, r.tur);
    if (!d[t] && rutinGecerli(r, t)) d[t] = planGetir(durum, r.tur, t).plan;
    zinciriAyir(durum, r);
    durum.rutinler = durum.rutinler.filter(x => x.id !== id);
    rutinleriUygula(durum, bugun);
  }

  /** Takvim için: o günün kaç işi var, kaçı bitti. */
  function gunOzeti(durum, t) {
    let toplam = 0;
    let biten = 0;
    let g = durum.gunler[t];
    if (!g) {
      const L = gelenRutinler(durum, 'gun', t);
      if (!L.length) return { toplam, biten };
      g = birlesikSablon(L, 'gun', t);
    }
    for (const o of g.ust) if (isDolu(o)) { toplam++; if (o.bitti) biten++; }
    for (const s of g.satirlar) if (yapilacak(s)) { toplam++; if (s.bitti) biten++; }
    return { toplam, biten };
  }

  // ───────────── Plan Arşivi ─────────────

  /** Arşivde duran, başlatılmamış plan ya da rutin. Yıllık planın rutini olmaz. */
  function yeniTaslak(o) {
    const tur = TURLER[o.tur] ? o.tur : 'gun';
    const gunler = (Array.isArray(o.gunler) ? o.gunler : []).map(Number).filter(g => g >= 1 && g <= 7);
    return {
      id: yeniId(),
      tur,
      rutin: !!o.rutin && tur !== 'yil',
      ad: (o.ad || '').trim(),
      gunler: gunler.length ? Array.from(new Set(gunler)).sort((a, b) => a - b) : [1, 2, 3, 4, 5, 6, 7],
      olusma: Date.now(),
      plan: { ust: [], satirlar: [] },
    };
  }

  const taslakBul = (durum, id) => durum.arsiv.find(a => a.id === id) || null;
  const taslakTuru = a => ({ gun: 'Günlük', hafta: 'Haftalık', ay: 'Aylık', yil: 'Yıllık' })[a.tur] + (a.rutin ? ' rutin' : ' plan');
  const taslakAdi = a => (a.ad && a.ad.trim()) || taslakTuru(a);

  function taslakSil(durum, id) {
    durum.arsiv = durum.arsiv.filter(a => a.id !== id);
  }

  /**
   * Taslağı başlatır ve arşivden çıkarır. ayar: { bas, bit } — dönemler. Rutinse rutin kurulur ve döner. Planse bas dönemine yazılır;
   * orada plan varsa silinmez, işler araya (saatine, gününe göre) girer.
   */
  function taslakBaslat(durum, id, ayar, bugun) {
    const a = taslakBul(durum, id);
    if (!a || !planDolu(a.plan)) return null;
    let r = null;
    if (a.rutin) {
      r = rutinKur(durum, { tur: a.tur, ad: a.ad, gunler: a.gunler, bas: ayar.bas, bit: ayar.bit }, null, bugun);
      r.plan = { ust: a.plan.ust.filter(isDolu), satirlar: a.plan.satirlar.filter(satirKalir) };
      rutinleriUygula(durum, bugun);
    } else {
      const { plan } = planGetir(durum, a.tur, ayar.bas);
      const yeni = planKopyasi(a.plan, a.tur, ayar.bas);
      plan.ust = plan.ust.filter(isDolu).concat(yeni.ust);
      plan.satirlar = zamanaGoreYerlestir(plan.satirlar.filter(satirKalir), yeni.satirlar, s => solDeger(a.tur, s));
      depo(durum, a.tur)[ayar.bas] = plan;
    }
    taslakSil(durum, id);
    return { rutin: r };
  }

  // ───────────── Bildirimler ve ana ekran widget'ı ─────────────

  /** Bildirimin ne zaman geleceği: 'Zamanında', '10 dk önce'. */
  const zilYazisi = dk => (dk ? dk + ' dk önce' : 'Zamanında');

  /** Satırın o günkü bildirimleri. zaman: bildirimin geleceği yerel an ('2026-12-24T08:50'); saat: işin yazılacak saati. */
  function satirBildirimleri(t, s) {
    if (s.zil == null || !zilOlur(s)) return [];
    return saatAraliklari(s.saat).map(([a, b]) => {
      const dk = a - s.zil;
      const kay = Math.floor(dk / 1440);
      return { zaman: gunEkle(t, kay) + 'T' + dkSaat(dk - kay * 1440), saat: a === b ? dkSaat(a) : dkSaat(a) + '–' + dkSaat(b) };
    });
  }

  /** Öğenin telefondaki kimliği: rutinden gelen işte rutindeki kimliktir; kaydedilmemiş günler yeniden hesaplansa da değişmez. */
  const telefonKimligi = o => (o.k && o.k[0]) || o.id;

  /**
   * Telefona verilen özet: bugünden başlayarak gunSayisi günün planı (widget için) ve o günlerin gelmemiş bildirimleri. Uygulama
   * günlerce açılmasa da widget doğru günü gösterir, bildirimler gelir. an: şimdiki yerel an ('2026-12-24T09:30').
   * gunler[t] = { u: [{a, m, b}], s: [{a, h, m, b, x, n, o}] } — a kimlik, h saat, m yazı, b bitti, x istisna, n not, o boşluk.
   */
  function telefonOzeti(durum, an, gunSayisi) {
    const gunler = {};
    const bildirimler = [];
    let t = an.slice(0, 10);
    for (let i = 0; i < gunSayisi; i++, t = gunEkle(t, 1)) {
      const p = planGetir(durum, 'gun', t).plan;
      const kisa = m => m.trim().slice(0, 200);
      const satirlar = p.satirlar.filter(satirKalir);
      gunler[t] = {
        u: p.ust.filter(isDolu).map(o => ({ a: telefonKimligi(o), m: kisa(o.metin), b: !!o.bitti })),
        s: satirlar.map(s => {
          const x = { a: telefonKimligi(s), h: saatYazisi(s.saat), m: kisa(s.metin), b: !!s.bitti };
          if (s.istisna) x.x = kisa(s.istisna);
          if (s.not) x.n = true;
          if (s.bosluk) x.o = true;
          return x;
        }),
      };
      for (const s of satirlar) {
        for (const b of satirBildirimleri(t, s)) {
          if (b.zaman > an) bildirimler.push({ z: b.zaman, t, a: telefonKimligi(s), m: kisa(s.metin), h: b.saat, d: s.zil });
        }
      }
    }
    bildirimler.sort((x, y) => (x.z < y.z ? -1 : x.z > y.z ? 1 : 0));
    return { gunler, bildirimler: bildirimler.slice(0, 1000) };
  }

  /** Widget'ta atılan tik: { t: gün, a: kimlik, b: bitti }. Gün kayıtlı değilse kaydedilir. İş bulunamazsa false. */
  function widgetIsi(durum, is) {
    if (!is || !TARIH_BICIMI.test(is.t)) return false;
    const { plan, kayitli } = planGetir(durum, 'gun', is.t);
    const L = plan.ust.concat(plan.satirlar);
    const o = L.find(x => x.id === is.a) || L.find(x => x.k && x.k.includes(is.a));
    if (!o) return false;
    if (!kayitli) durum.gunler[is.t] = plan;
    o.bitti = !!is.b;
    return true;
  }

  // ───────────── Zincir (Zinciri Kırma) ─────────────

  function yeniZincir(o) {
    return Object.assign({ id: yeniId(), ad: '', rutin: null, gunler: {}, gecmis: [], olusma: Date.now(), arsiv: false }, o || {});
  }

  function zincirBul(durum, id) {
    return durum.zincirler.find(z => z.id === id) || null;
  }

  /** Zinciri arşive koyar ya da arşivden çıkarır; günleri ve rutin bağı aynen kalır. */
  function zincirArsivle(durum, id, arsivde) {
    const z = zincirBul(durum, id);
    if (z) z.arsiv = !!arsivde;
    return z;
  }

  /** Zinciri, hedef zincirin yerine taşır; aradakiler kayar. Yalnız kendi bölümünde (açık ya da arşivde) yer değiştirir. */
  function zincirTasi(durum, id, hedefId) {
    const z = zincirBul(durum, id);
    const h = zincirBul(durum, hedefId);
    if (!z || !h || z === h || !!z.arsiv !== !!h.arsiv) return false;
    const yerler = [];
    durum.zincirler.forEach((x, i) => { if (!!x.arsiv === !!z.arsiv) yerler.push(i); });
    const bolum = yerler.map(i => durum.zincirler[i]);
    const hedef = bolum.indexOf(h);
    bolum.splice(bolum.indexOf(z), 1);
    bolum.splice(hedef, 0, z);
    yerler.forEach((yer, k) => { durum.zincirler[yer] = bolum[k]; });
    return true;
  }

  /** Rutini zincirler listesine ekler (yoksa). */
  function rutinZinciri(durum, r) {
    let z = durum.zincirler.find(x => x.rutin === r.id);
    if (!z) {
      z = yeniZincir({ rutin: r.id, olusma: r.olusma || Date.now() });
      durum.zincirler.push(z);
    }
    r.zincirsiz = false;
    return z;
  }

  function zincirAdi(durum, z) {
    const r = rutinBul(durum, z.rutin);
    return r ? rutinAdi(r) : (z.ad || '').trim() || 'Adsız zincir';
  }

  /** Rutinin o plandaki işlerinin hepsi işaretli mi (en az bir işi olmalı; not satırları ve boşluklar sayılmaz). */
  function rutinTamam(plan, id) {
    if (!plan) return false;
    const L = plan.ust.filter(isDolu).concat(plan.satirlar.filter(yapilacak)).filter(o => o.r && o.r.includes(id));
    return L.length > 0 && L.every(o => o.bitti);
  }

  /**
   * Zincirin o günkü hali: 0 boş, 1 yarısı, 2 tamamı. Rutinin zincirinde yalnız 0 ve 2 vardır: o günün (haftanın, ayın) planında
   * rutinin bütün işleri işaretliyse 2; haftalık rutin haftanın, aylık rutin ayın bütün günlerini boyar.
   */
  function zincirGunu(durum, z, t) {
    const r = rutinBul(durum, z.rutin);
    if (!r) return z.gunler[t] || 0;
    return rutinTamam(depo(durum, r.tur)[TURLER[r.tur].donem(t)], r.id) ? 2 : 0;
  }

  /** Ayın bütün günleri: [{ gun, tarih, hal, disi }]. disi: rutinin gelmediği gün. */
  function zincirAyi(durum, z, ay) {
    const r = rutinBul(durum, z.rutin);
    const L = [];
    for (let g = 1; g <= ayinGunSayisi(ay); g++) {
      const tarih = ay + '-' + iki(g);
      const hal = zincirGunu(durum, z, tarih);
      L.push({ gun: g, tarih, hal, disi: !!r && !hal && !rutinGecerli(r, TURLER[r.tur].donem(tarih)) });
    }
    return L;
  }

  /** Günün halini değiştirir; öncekini "geri al" için saklar. */
  function zincirYaz(z, t, hal) {
    const once = z.gunler[t] || 0;
    if (once === hal) return false;
    z.gecmis.push([t, once]);
    if (z.gecmis.length > 200) z.gecmis.shift();
    if (hal) z.gunler[t] = hal;
    else delete z.gunler[t];
    return true;
  }

  /** Güne dokunuldu: boş → yarısı → tamamı. Tamamı dolmuş gün değişmez. Yeni hali döner, değişmediyse 0. */
  function zincirDokun(z, t) {
    const once = z.gunler[t] || 0;
    if (once >= 2) return 0;
    zincirYaz(z, t, once + 1);
    return once + 1;
  }

  /** Son değişikliği geri alır: { tarih, hal } ya da null. */
  function zincirGeriAl(z) {
    const s = z.gecmis.pop();
    if (!s) return null;
    if (s[1]) z.gunler[s[0]] = s[1];
    else delete z.gunler[s[0]];
    return { tarih: s[0], hal: s[1] };
  }

  /** Zinciri siler. Rutinin zinciriyse rutin kalır, zinciri bir daha kendiliğinden eklenmez. */
  function zincirSil(durum, id) {
    const z = zincirBul(durum, id);
    if (!z) return null;
    durum.zincirler = durum.zincirler.filter(x => x !== z);
    const r = rutinBul(durum, z.rutin);
    if (r) r.zincirsiz = true;
    return z;
  }

  /** Rutin silinirken: dolu günü varsa zinciri normal zincir olarak kalır, yoksa o da kalkar. */
  function zinciriAyir(durum, r) {
    const z = durum.zincirler.find(x => x.rutin === r.id);
    if (!z) return;
    const gunler = {};
    const d = depo(durum, r.tur);
    for (const t of Object.keys(d)) {
      if (!rutinTamam(d[t], r.id)) continue;
      const n = r.tur === 'hafta' ? 7 : r.tur === 'ay' ? ayinGunSayisi(t) : 1;
      for (let i = 0; i < n; i++) gunler[gunEkle(r.tur === 'ay' ? t + '-01' : t, i)] = 2;
    }
    if (Object.keys(gunler).length) Object.assign(z, { ad: rutinAdi(r), rutin: null, gunler, gecmis: [] });
    else durum.zincirler = durum.zincirler.filter(x => x !== z);
  }

  // ───────────── Haftalık, aylık ve yıllık plan ─────────────

  const GUN_ADLARI = [
    ['pazartesi', 'pzt', 'pts', 'ptesi'],
    ['salı', 'sali', 'sal'],
    ['çarşamba', 'carsamba', 'çar', 'car', 'çarş', 'çrş', 'crs'],
    ['perşembe', 'persembe', 'per', 'perş', 'prş', 'prs'],
    ['cuma', 'cum'],
    ['cumartesi', 'cmt', 'cts', 'ctesi'],
    ['pazar', 'paz', 'pzr'],
  ];

  /** Haftanın pazartesisi (haftalık planın anahtarı). */
  function haftaBasi(t) {
    return gunEkle(t, 1 - haftaGunu(t));
  }

  function ayEkle(ay, n) {
    const p = ay.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1 + n, 1, 12);
    return d.getFullYear() + '-' + iki(d.getMonth() + 1);
  }

  function ayinGunSayisi(ay) {
    const p = ay.split('-').map(Number);
    return aydakiGunSayisi(p[0], p[1] - 1);
  }

  function ayFarki(a, b) {
    const x = a.split('-').map(Number);
    const y = b.split('-').map(Number);
    return (y[0] - x[0]) * 12 + (y[1] - x[1]);
  }

  const yakinYazisi = (fark, ad) => (fark === 0 ? 'Bu ' + ad : fark === 1 ? 'Gelecek ' + ad : fark === -1 ? 'Geçen ' + ad : '');

  /** Haftalık planın başlığı: { yakin: 'Bu hafta'|'Gelecek hafta'|'Geçen hafta'|'', aralik: '14–20 Aralık' } */
  function haftaYazisi(hb, bugun) {
    const bit = gunEkle(hb, 6);
    const d1 = tarihten(hb);
    const d2 = tarihten(bit);
    const yil = hb.slice(0, 4) !== bugun.slice(0, 4) || bit.slice(0, 4) !== bugun.slice(0, 4);
    let aralik;
    if (d1.getMonth() === d2.getMonth()) {
      aralik = d1.getDate() + '–' + d2.getDate() + ' ' + AYLAR[d1.getMonth()] + (yil ? ' ' + d1.getFullYear() : '');
    } else {
      aralik = d1.getDate() + ' ' + AYLAR[d1.getMonth()] + (yil && d1.getFullYear() !== d2.getFullYear() ? ' ' + d1.getFullYear() : '')
        + ' – ' + d2.getDate() + ' ' + AYLAR[d2.getMonth()] + (yil ? ' ' + d2.getFullYear() : '');
    }
    return { yakin: yakinYazisi(Math.round(gunFarki(haftaBasi(bugun), hb) / 7), 'hafta'), aralik };
  }

  /** Aylık planın başlığı: { yakin: 'Bu ay'|'Gelecek ay'|'Geçen ay'|'', ad: 'Aralık 2026' } */
  function ayYazisi(ay, bugun) {
    const p = ay.split('-').map(Number);
    return { yakin: yakinYazisi(ayFarki(bugun.slice(0, 7), ay), 'ay'), ad: AYLAR[p[1] - 1] + ' ' + p[0] };
  }

  /** Yıllık planın başlığı: { yakin: 'Bu yıl'|'Gelecek yıl'|'Geçen yıl'|'', ad: '2026' } */
  function yilYazisi(yil, bugun) {
    return { yakin: yakinYazisi(+yil - +bugun.slice(0, 4), 'yıl'), ad: String(+yil) };
  }

  /** "Pazartesi", "pzt", "SALI", "çarşamba" → 1 … 7 */
  function gunAdiCoz(ham) {
    const s = String(ham == null ? '' : ham).toLocaleLowerCase('tr').replace(/[.\s]/g, '');
    for (let i = 0; i < 7; i++) if (GUN_ADLARI[i].includes(s)) return i + 1;
    return null;
  }

  /** "Ocak", "oca", "ŞUBAT" → 1 … 12 */
  function ayAdiCoz(ham) {
    const s = String(ham == null ? '' : ham).toLocaleLowerCase('tr').replace(/[.\s]/g, '');
    for (let i = 0; i < 12; i++) if (s === AYLAR[i].toLocaleLowerCase('tr') || s === AY_KISA[i].toLocaleLowerCase('tr')) return i + 1;
    return null;
  }

  /** "Salı" → [2, 2]; "Pazartesi-Perşembe", "pzt – per" → [1, 4]. Geriye giden aralık (Cuma–Salı) anlaşılmaz. */
  function gunAraligiCoz(ham) {
    const p = String(ham == null ? '' : ham).trim().split(/\s*[-–—]\s*/);
    if (p.length === 1) {
      const g = gunAdiCoz(p[0]);
      return g ? [g, g] : null;
    }
    if (p.length !== 2) return null;
    const a = gunAdiCoz(p[0]);
    const b = gunAdiCoz(p[1]);
    return a && b && a <= b ? [a, b] : null;
  }

  /** "18" → [18, 18]; "18-24", "18–24" → [18, 24]. Ayın gün sayısını aşan anlaşılmaz. */
  function aralikCoz(ham, gunSayisi) {
    const r = String(ham == null ? '' : ham).trim().match(/^(\d{1,2})(?:\s*[-–—]\s*(\d{1,2}))?$/);
    if (!r) return null;
    const a = +r[1];
    const b = r[2] ? +r[2] : a;
    return a >= 1 && b <= gunSayisi && a <= b ? [a, b] : null;
  }

  /**
   * "18 Ocak-24 Şubat" → [118, 224]; "18-24 Ocak" → [118, 124]; "5 Mart" → [305, 305]; "Ocak-Mart" → [101, 331]; "Mart" → [301, 331].
   */
  function yilAraligiCoz(ham, yil) {
    const s = String(ham == null ? '' : ham).trim();
    const n = a => aydakiGunSayisi(+yil, a - 1);
    const gecerli = (a, g) => a && g >= 1 && g <= n(a);
    let r = s.match(/^(\d{1,2})\s*([^\d\s–—-]+)\s*[-–—]\s*(\d{1,2})\s*([^\d\s–—-]+)$/);
    let x = null;
    if (r) {
      const a = ayAdiCoz(r[2]);
      const b = ayAdiCoz(r[4]);
      if (gecerli(a, +r[1]) && gecerli(b, +r[3])) x = [a * 100 + +r[1], b * 100 + +r[3]];
    } else if ((r = s.match(/^(\d{1,2})(?:\s*[-–—]\s*(\d{1,2}))?\s*([^\d\s–—-]+)$/))) {
      const a = ayAdiCoz(r[3]);
      if (gecerli(a, +r[1]) && (!r[2] || gecerli(a, +r[2]))) x = [a * 100 + +r[1], a * 100 + +(r[2] || r[1])];
    } else if ((r = s.match(/^([^\d\s–—-]+)(?:\s*[-–—]\s*([^\d\s–—-]+))?$/))) {
      const a = ayAdiCoz(r[1]);
      const b = r[2] ? ayAdiCoz(r[2]) : a;
      if (a && b) x = [a * 100 + 1, b * 100 + n(b)];
    }
    return x && x[0] <= x[1] ? x : null;
  }

  /** "Pzt, Cum", "Salı-Perşembe ve Cumartesi", "5, 12, 19" gibi listeyi aralıklara çevirir; bir parçası bile anlaşılmazsa null. */
  function listeCoz(ham, coz) {
    const L = [];
    for (const p of String(ham).split(/\s*,\s*|\s+ve\s+/)) {
      const a = coz(p);
      if (!a) return null;
      L.push(a);
    }
    return birlestir(L);
  }

  /** Aralıkları sıralar, üst üste binenleri birleştirir. */
  function birlestir(L) {
    const sonuc = [];
    for (const [a, b] of L.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1])) {
      const son = sonuc[sonuc.length - 1];
      if (son && a <= son[1] + 1) son[1] = Math.max(son[1], b);
      else sonuc.push([a, b]);
    }
    return sonuc;
  }

  /** Haftalık planın sol sütunu: tek gün tam adıyla, ötekiler kısaltmalarla (Pzt–Per; Pzt, Cum). */
  function gunEtiketi(sol) {
    if (!sol || !sol.length) return '';
    if (sol.length === 1 && sol[0][0] === sol[0][1]) return GUNLER[sol[0][0] - 1];
    return sol.map(([a, b]) => (a === b ? GUN_KISA[a - 1] : GUN_KISA[a - 1] + '–' + GUN_KISA[b - 1])).join(', ');
  }

  /** Aylık planın sol sütunu: 18; 18–24; 5, 12, 19. */
  function aralikEtiketi(sol) {
    if (!sol) return '';
    return sol.map(([a, b]) => (a === b ? String(a) : a + '–' + b)).join(', ');
  }

  /** Yıllık planın sol sütunu: "18 Oca", "18–24 Oca", "18 Oca–24 Şub"; bütün aylar "Ocak", "Oca–Mar". uzun: ay adları kısaltılmaz. */
  function yilEtiketi(sol, yil, uzun) {
    if (!sol) return '';
    const ad = uzun ? AYLAR : AY_KISA;
    return sol.map(([x, y]) => {
      const a = Math.floor(x / 100);
      const b = Math.floor(y / 100);
      const g = x % 100;
      const h = y % 100;
      const tam = g === 1 && h === aydakiGunSayisi(+yil, b - 1);
      if (tam) return a === b ? AYLAR[a - 1] : ad[a - 1] + (uzun ? ' – ' : '–') + ad[b - 1];
      if (x === y) return g + ' ' + ad[a - 1];
      if (a === b) return g + '–' + h + ' ' + ad[a - 1];
      return g + ' ' + ad[a - 1] + (uzun ? ' – ' : '–') + h + ' ' + ad[b - 1];
    }).join(', ');
  }

  /** Satırın başındaki "…:" listesini (Pzt, Cum: Spor) sol sütuna ayırır. */
  function ikiNoktaAyir(metin, coz) {
    const r = metin.match(/^([^:]{1,60}?)\s*:(?!\d)\s*/);
    const sol = r ? listeCoz(r[1], coz) : null;
    return sol ? { sol, metin: metin.slice(r[0].length).trim() } : null;
  }

  function solAyiklaBitir(sol, metin) {
    if (!gorunurMu(metin)) metin = '';
    return { sol, metin, not: metin.startsWith('//') };
  }

  /**
   * Haftalık planda yazılan satırı ayırır. Gün aralığı başta yazılırsa sola geçer: "Salı-Perşembe Proje", "Pzt–Per: Proje".
   * Tek gün ve ayrı ayrı günler yalnız iki noktayla ayrılır ("Cuma: Temizlik", "Pzt, Cum: Spor"); böylece "Cuma namazı" olduğu gibi kalır.
   */
  function haftaSatirAyikla(ham) {
    const metin = String(ham == null ? '' : ham).replace(/\s+/g, ' ').trim();
    const l = ikiNoktaAyir(metin, gunAraligiCoz);
    if (l) return solAyiklaBitir(l.sol, l.metin);
    const r = metin.match(/^([^\s:–—-]+\s*[-–—]\s*[^\s:]+?)(?:\s+|$)/);
    const a = r ? gunAraligiCoz(r[1]) : null;
    return a ? solAyiklaBitir([a], metin.slice(r[0].length).trim()) : solAyiklaBitir(null, metin);
  }

  /**
   * Aylık planda yazılan satırı ayırır: "18-24 Proje" ya da "18-24: Proje"; tek gün ve ayrı ayrı günler iki noktayla: "5: Fatura", "5, 12: Ders".
   * "3 bardak su" ya da "10:00 Toplantı" gibi yazılar olduğu gibi kalır.
   */
  function aySatirAyikla(ham, gunSayisi) {
    const metin = String(ham == null ? '' : ham).replace(/\s+/g, ' ').trim();
    const coz = m => aralikCoz(m, gunSayisi || 31);
    const l = ikiNoktaAyir(metin, coz);
    if (l) return solAyiklaBitir(l.sol, l.metin);
    const r = metin.match(/^(\d{1,2}\s*[-–—]\s*\d{1,2})(?:\s+|$)/);
    const a = r ? coz(r[1]) : null;
    return a ? solAyiklaBitir([a], metin.slice(r[0].length).trim()) : solAyiklaBitir(null, metin);
  }

  /**
   * Yıllık planda yazılan satırı ayırır: "18 Ocak-24 Şubat Proje", "18-24 Ocak Proje", "Ocak-Mart Kurs"; tek gün ve tek ay iki noktayla:
   * "5 Mart: Sınav", "Mart: Kitap".
   */
  function yilSatirAyikla(ham, yil) {
    const metin = String(ham == null ? '' : ham).replace(/\s+/g, ' ').trim();
    const coz = m => yilAraligiCoz(m, yil);
    const l = ikiNoktaAyir(metin, coz);
    if (l) return solAyiklaBitir(l.sol, l.metin);
    const r = metin.match(/^(\d{1,2}\s*[^\d\s:–—-]+\s*[-–—]\s*\d{1,2}\s*[^\d\s:–—-]+|\d{1,2}\s*[-–—]\s*\d{1,2}\s*[^\d\s:–—-]+|[^\d\s:–—-]+\s*[-–—]\s*[^\d\s:–—-]+)(?:\s+|$)/);
    const a = r ? coz(r[1]) : null;
    return a ? solAyiklaBitir([a], metin.slice(r[0].length).trim()) : solAyiklaBitir(null, metin);
  }

  /** Takvim işaretleri için her günün kaç işi var, kaçı bitti: { gün: { toplam, biten } }. gunler: takvimdeki günlerin değerleri. */
  function gunOzetleri(plan, gunler) {
    const g = {};
    for (const d of gunler) g[d] = { toplam: 0, biten: 0 };
    for (const s of plan ? plan.satirlar : []) {
      if (!s.sol || !yapilacak(s)) continue;
      for (const d of gunler) {
        if (!s.sol.some(([a, b]) => d >= a && d <= b)) continue;
        g[d].toplam++;
        if (s.bitti) g[d].biten++;
      }
    }
    return g;
  }

  /** Planın işaretsiz kopyası (geçen haftadan, aydan, yıldan getirmek için); gün aralıkları hedef döneme uydurulur. */
  function planKopyasi(kaynak, tur, t) {
    return {
      ust: kaynak.ust.filter(isDolu).map(o => yeniIs({ metin: o.metin })),
      satirlar: kaynak.satirlar.filter(satirKalir).map(s => (tur === 'gun'
        ? yeniSatir({ saat: s.saat, metin: s.metin, not: !!s.not, bosluk: !!s.bosluk, zil: zilDuzelt(s.zil) })
        : yeniPlanSatiri({ sol: solKirp(tur, t, s.sol), metin: s.metin, not: !!s.not, bosluk: !!s.bosluk }))),
    };
  }

  // ───────────── Tamamını kopyalama ve yapıştırma ─────────────

  /** Satırın yazı hali; yapıştırılınca aynı saate ya da güne ayrılır: "07:30 Nefes", "Pzt–Per: Proje", "18–24 Oca: Kurs". */
  function satirYazisi(tur, t, s) {
    const sol = tur === 'gun' ? (s.saat || '').split(',').join(', ') : tur === 'hafta' ? gunEtiketi(s.sol) : tur === 'ay' ? aralikEtiketi(s.sol) : yilEtiketi(s.sol, t);
    return (sol ? sol + (tur === 'gun' ? ' ' : ': ') : '') + s.metin;
  }

  /**
   * Planın ya da rutinin tamamının kopyası: { tur, metin, ust, satirlar }. metin telefonun panosuna yazılır (saatsiz işler, boş satır,
   * tablo; satır boşlukları boş satır). Geri kalanı uygulama içine yapıştırmak içindir. İşaretler ve istisnalar kopyaya girmez.
   */
  function planPanosu(plan, tur, t) {
    const ust = plan.ust.filter(isDolu).map(o => o.metin);
    const satirlar = plan.satirlar.filter(satirKalir).map(s => ({ sol: (tur === 'gun' ? s.saat : s.sol) || null, metin: s.metin, not: !!s.not, bosluk: !!s.bosluk, zil: zilDuzelt(s.zil), yazi: satirYazisi(tur, t, s) }));
    const metin = ust.concat(ust.length && satirlar.length ? [''] : [], satirlar.map(s => s.yazi)).join('\n').trim();
    return { tur, metin, ust, satirlar };
  }

  /**
   * Yapıştırılacak işler: { ust: [yazı], satirlar: [{ sol, metin, not, bosluk, zil }] }. okunan: telefonun panosundaki yazı (yoksa null).
   * Pano hâlâ uygulamanın kopyasıysa saatsiz işler ve ziller de gelir; başka yazıysa satırlara ayrılır. Başka tür plana yapıştırılan
   * satırın saati ya da günü yazının başında kalır. t: hedef dönem; rutinde ve taslakta null.
   */
  function panodanPlan(pano, okunan, tur, t) {
    const duz = m => String(m).replace(/\r/g, '').replace(/\u00a0/g, ' ').trim();
    const ayikla = m => {
      const a = tur === 'gun' ? satirAyikla(m) : tur === 'hafta' ? haftaSatirAyikla(m) : tur === 'ay' ? aySatirAyikla(m, t ? ayinGunSayisi(t) : 31) : yilSatirAyikla(m, t || '2028');
      return { sol: (tur === 'gun' ? a.saat : a.sol) || null, metin: a.metin, not: a.not, bosluk: false, zil: null };
    };
    const dis = okunan && gorunurMu(okunan) ? duz(okunan) : '';
    if (dis && !(pano && duz(pano.metin) === dis)) {
      const satirlar = metniBol(dis.slice(0, 60000), { ayikla, bosluklu: true }).slice(0, 500);
      return { ust: [], satirlar: satirlar.map(s => (s.bosluk ? { sol: null, metin: '', not: false, bosluk: true, zil: null } : s)) };
    }
    if (!pano) return { ust: [], satirlar: [] };
    return {
      ust: pano.ust.slice(),
      satirlar: pano.satirlar.map(s => {
        if (s.bosluk || s.not) return { sol: s.not && pano.tur === tur ? s.sol : null, metin: s.not && pano.tur !== tur ? s.yazi : s.metin, not: s.not, bosluk: s.bosluk, zil: null };
        if (pano.tur !== tur) return ayikla(s.yazi);
        const sol = tur === 'gun' || tur === 'hafta' || !s.sol ? s.sol : solKirp(tur, t || (tur === 'ay' ? '2028-01' : '2028'), s.sol);
        return { sol, metin: s.metin, not: false, bosluk: false, zil: tur === 'gun' ? s.zil : null };
      }),
    };
  }

  // ───────────── Kayıt ─────────────

  const GORUNUMLER = ['dogal', 'modern'];
  const MASALAR = ['mese', 'ceviz', 'hus', 'zeytin', 'rahle', 'maun', 'bahce', 'hasir', 'keten', 'mermer', 'traverten', 'kayrak'];

  function yeniDurum() {
    return {
      surum: 2, gunler: {}, haftalar: {}, aylar: {}, yillar: {}, rutinler: [], zincirler: [], arsiv: [],
      ayarlar: { gorunum: 'dogal', tema: 'acik', modernTema: 'koyu', masa: 'mese', boyut: 'orta', ses: true, genel: { acik: false, saat: '08:00' } }, gorulenSurum: null,
    };
  }

  const nesneMi = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const yazi = (v, uzun) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, uzun || 2000);
  const kimlikler = v => (Array.isArray(v) ? v : v ? [v] : []).map(x => yazi(x, 80)).filter(Boolean);
  const kimliklerYaDaBos = v => {
    const L = kimlikler(v);
    return L.length ? L : null;
  };

  function saatDuzelt(v) {
    if (typeof v !== 'string' || !SAAT_BICIMI.test(v)) return null;
    return v.split(/[-,]/).every(s => +s.slice(0, 2) < 24 && +s.slice(3) < 60) ? v : null;
  }

  /** Sol sütunu denetler. 1.0.3'e kadar tek aralık [bas, bit] olarak yazılıyordu; o da aralık listesine çevrilir. */
  function solDuzelt(v, tur, t) {
    if (!Array.isArray(v) || !v.length) return null;
    if (v.length === 2 && v.every(x => typeof x === 'number')) v = [v];
    const enCok = tur === 'hafta' ? 7 : tur === 'ay' ? (t ? ayinGunSayisi(t) : 31) : 1231;
    const gecerli = n => n >= 1 && n <= enCok && (tur !== 'yil' || (n > 100 && n % 100 >= 1 && n % 100 <= aydakiGunSayisi(+t, Math.floor(n / 100) - 1)));
    const L = v.slice(0, 200).filter(x => Array.isArray(x) && x.length === 2).map(x => x.map(n => Math.round(+n)))
      .filter(([a, b]) => gecerli(a) && gecerli(b) && a <= b);
    return L.length ? birlestir(L) : null;
  }

  /**
   * Okunan satırı süzer: görünmez yazı boşaltılır; satır boşluğu yalnız boşsa boşluktur; ne yazısı, ne saati (günü) olan ve
   * boşluk da olmayan satır yarım kalmıştır (yeni satır açıkken uygulama kapandıysa) ve atılır.
   */
  function satirSuz(s) {
    if (!gorunurMu(s.metin)) s.metin = '';
    s.bosluk = !!s.bosluk && !satirDolu(s);
    if (s.bosluk) Object.assign(s, { not: false }, 'bitti' in s ? { bitti: false, istisna: null } : {});
    return satirKalir(s);
  }

  /** Planı (ya da rutinin planını: sablon) denetler. eskiRutin: 1.0.3'e kadar güne bağlı tek rutinin kimliği. */
  function planDuzelt(p, tur, t, sablon) {
    p = nesneMi(p) ? p : {};
    const eskiRutin = p.rutin ? yazi(p.rutin, 80) : null;
    const bag = o => {
      const k = kimliklerYaDaBos(o.k);
      return { k, r: kimliklerYaDaBos(o.r) || (k && eskiRutin ? [eskiRutin] : null) };
    };
    const ust = (Array.isArray(p.ust) ? p.ust : []).map(o => {
      o = o || {};
      const x = { id: yazi(o.id, 80) || yeniId(), metin: yazi(o.metin) };
      return sablon ? x : Object.assign(x, { bitti: !!o.bitti }, bag(o));
    }).filter(isDolu);
    const satirlar = (Array.isArray(p.satirlar) ? p.satirlar : []).map(s => {
      s = s || {};
      const x = { id: yazi(s.id, 80) || yeniId() };
      if (tur === 'gun') x.saat = saatDuzelt(s.saat);
      else x.sol = solDuzelt(s.sol, tur, t);
      Object.assign(x, { metin: yazi(s.metin), not: !!s.not, bosluk: !!s.bosluk });
      if (tur === 'gun') {
        x.zil = zilDuzelt(s.zil);
        if (!sablon) x.zilOzel = !!s.zilOzel;
      }
      if (!sablon) return Object.assign(x, { bitti: !!s.bitti, istisna: s.istisna ? yazi(s.istisna) : null }, bag(s));
      const capa = kimliklerYaDaBos(s.capa);
      return capa ? Object.assign(x, { capa }) : x;
    }).filter(satirSuz);
    if (sablon) return { ust, satirlar };
    return { ust, satirlar, rutinler: Array.isArray(p.rutinler) ? kimlikler(p.rutinler) : kimlikler(eskiRutin), gizli: kimlikler(p.gizli), rutinsiz: !!p.rutinsiz };
  }

  const DONEM_BICIMI = {
    gun: t => TARIH_BICIMI.test(t),
    hafta: t => TARIH_BICIMI.test(t) && haftaGunu(t) === 1,
    ay: t => /^\d{4}-(0[1-9]|1[0-2])$/.test(t),
    yil: t => /^\d{4}$/.test(t),
  };

  /** Okunan kaydı denetler; eksik ya da bozuk alanları düzeltir, eski sürümlerin kaydını yeni düzene çevirir. */
  function durumuDuzelt(o) {
    const d = yeniDurum();
    if (!nesneMi(o)) return d;
    for (const tur of Object.keys(TURLER)) {
      const kaynak = o[TURLER[tur].depo];
      if (!nesneMi(kaynak)) continue;
      for (const t of Object.keys(kaynak)) if (DONEM_BICIMI[tur](t) && nesneMi(kaynak[t])) depo(d, tur)[t] = planDuzelt(kaynak[t], tur, t);
    }
    for (const r of Array.isArray(o.rutinler) ? o.rutinler : []) {
      const tur = r && ['hafta', 'ay'].includes(r.tur) ? r.tur : 'gun';
      if (!nesneMi(r) || !DONEM_BICIMI[tur](r.bas)) continue;
      const gunler = Array.isArray(r.gunler) ? r.gunler.map(Number).filter(x => x >= 1 && x <= 7) : [];
      d.rutinler.push({
        id: yazi(r.id, 80) || yeniId(),
        tur,
        ad: yazi(r.ad, 80),
        gunler: tur === 'gun' ? Array.from(new Set(gunler)).sort((a, b) => a - b) : [],
        bas: r.bas,
        bit: DONEM_BICIMI[tur](r.bit) ? r.bit : null,
        olusma: +r.olusma || 0,
        zincirsiz: !!r.zincirsiz,
        plan: planDuzelt(r.plan, tur, null, true),
      });
    }
    for (const z of Array.isArray(o.zincirler) ? o.zincirler : []) {
      if (!nesneMi(z)) continue;
      const rutin = z.rutin && rutinBul(d, yazi(z.rutin, 80)) ? yazi(z.rutin, 80) : null;
      if (rutin && d.zincirler.some(x => x.rutin === rutin)) continue;
      const gunler = {};
      for (const t of Object.keys(nesneMi(z.gunler) ? z.gunler : {})) if (TARIH_BICIMI.test(t) && [1, 2].includes(z.gunler[t])) gunler[t] = z.gunler[t];
      d.zincirler.push(yeniZincir({
        id: yazi(z.id, 80) || yeniId(),
        ad: yazi(z.ad, 80),
        rutin,
        gunler,
        gecmis: (Array.isArray(z.gecmis) ? z.gecmis : []).filter(x => Array.isArray(x) && TARIH_BICIMI.test(x[0]) && [0, 1, 2].includes(x[1])).slice(-200),
        olusma: +z.olusma || 0,
        arsiv: !!z.arsiv,
      }));
    }
    for (const r of d.rutinler) if (!r.zincirsiz) rutinZinciri(d, r);
    for (const x of Array.isArray(o.arsiv) ? o.arsiv : []) {
      if (!nesneMi(x)) continue;
      const a = yeniTaslak({ tur: x.tur, rutin: x.rutin, ad: yazi(x.ad, 80), gunler: x.gunler });
      d.arsiv.push(Object.assign(a, { id: yazi(x.id, 80) || a.id, olusma: +x.olusma || 0, plan: planDuzelt(x.plan, a.tur, a.tur === 'yil' ? '2028' : null, true) })); // 2028: artık yıl, 29 Şubat kaybolmasın
    }
    const a = o.ayarlar || {};
    if (GORUNUMLER.includes(a.gorunum)) d.ayarlar.gorunum = a.gorunum;
    if (['koyu', 'sistem'].includes(a.tema)) d.ayarlar.tema = a.tema;
    if (['acik', 'sistem'].includes(a.modernTema)) d.ayarlar.modernTema = a.modernTema;
    if (MASALAR.includes(a.masa)) d.ayarlar.masa = a.masa;
    if (['kucuk', 'orta', 'buyuk', 'cokbuyuk'].includes(a.boyut)) d.ayarlar.boyut = a.boyut;
    if (a.ses === false) d.ayarlar.ses = false;
    if (nesneMi(a.genel)) d.ayarlar.genel = { acik: !!a.genel.acik, saat: /^([01]\d|2[0-3]):[0-5]\d$/.test(a.genel.saat) ? a.genel.saat : '08:00' };
    if (typeof o.gorulenSurum === 'string') d.gorulenSurum = o.gorulenSurum;
    return d;
  }

  function yedekYaz(durum, simdi) {
    return JSON.stringify({ uygulama: 'DoluGün', tur: 'yedek', surum: 2, tarih: (simdi || new Date()).toISOString(), durum });
  }

  function yedekOku(metin) {
    let o;
    try {
      o = JSON.parse(metin);
    } catch (e) {
      throw new Error('Dosya okunamadı.');
    }
    if (!o || o.uygulama !== 'DoluGün' || !o.durum) throw new Error('Bu dosya bir DoluGün yedeği değil.');
    return durumuDuzelt(o.durum);
  }

  const DG = {
    AYLAR, AY_KISA, GUNLER, GUN_KISA, TURLER,
    yeniId, tarihStr, tarihten, gunEkle, haftaGunu, gunFarki, aydakiGunSayisi, kisaTarih, tarihYazisi,
    saatCoz, dakika, saatAraliklari, araliklardanSaat, saatYazisi, saatSutunuCoz, satirAyikla, metniBol,
    gorunurMu, bosPlan, yeniIs, yeniSatir, yeniPlanSatiri, isDolu, satirDolu, satirKalir, yapilacak, planDolu,
    solDeger, bagiKopar, ogeSil, ogeGeriKoy, zamanaGoreYerlestir, siraliDiz, sirala,
    araliklara, sayilara, yilinGunleri, solKirp, birlestir,
    rutinBul, rutinGecerli, gelenRutinler, kezdenBitis, kezSay, gunlerYazisi, rutinSikligi, rutinAdi, rutinDonemi, rutindenMi,
    yeniTaslak, taslakBul, taslakTuru, taslakAdi, taslakSil, taslakBaslat,
    zilOlur, zilYazisi, satirBildirimleri, telefonOzeti, widgetIsi,
    birlesikSablon, planiKur, planGetir, rutinleriUygula, rutinKur, rutiniPlandanGuncelle, rutinSil, gunOzeti,
    yeniZincir, zincirBul, zincirArsivle, zincirTasi, rutinZinciri, zincirAdi, rutinTamam, zincirGunu, zincirAyi, zincirYaz, zincirDokun, zincirGeriAl, zincirSil,
    haftaBasi, ayEkle, ayinGunSayisi, ayFarki, haftaYazisi, ayYazisi, yilYazisi,
    gunAdiCoz, ayAdiCoz, gunAraligiCoz, aralikCoz, yilAraligiCoz, gunEtiketi, aralikEtiketi, yilEtiketi,
    haftaSatirAyikla, aySatirAyikla, yilSatirAyikla, gunOzetleri, planKopyasi, planPanosu, panodanPlan,
    yeniDurum, durumuDuzelt, yedekYaz, yedekOku,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DG;
  else kok.DG = DG;
})(typeof window !== 'undefined' ? window : globalThis);
