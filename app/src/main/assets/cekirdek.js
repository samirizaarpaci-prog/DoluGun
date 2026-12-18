/*
 * DoluGün — çekirdek kurallar: tarih, saat, günlük plan ve rutinler.
 * Ekrandan bağımsızdır; tarayıcıda window.DG, Node'da require('./cekirdek.js') ile kullanılır.
 *
 * Kayıt düzeni (telefonda localStorage "dolugun"):
 *   durum = { surum, gunler: { 'YYYY-MM-DD': gun }, haftalar: { pazartesi: plan }, aylar: { 'YYYY-MM': plan },
 *             rutinler: [rutin], ayarlar, gorulenSurum }
 *   gun   = { ust: [is], satirlar: [satir], rutin: rutinId|null, gizli: [rutinOgeId], rutinsiz }
 *   is    = { id, metin, bitti, k }                      — tablonun üstündeki saatsiz, sırasız işler
 *   satir = { id, saat, metin, bitti, istisna, not, k }  — tablo satırı; saat 'SS:DD' ya da null
 *   rutin = { id, ad, gunler: [1..7], bas, bit|null, olusma, plan: { ust: [{id, metin}], satirlar: [{id, saat, metin, not}] } }
 *
 * k: öğe rutinden geldiyse rutindeki karşılığının kimliği. Kullanıcı o günde öğeyi değiştirir, siler ya da taşırsa
 * bağ kopar: k silinir, rutindeki karşılığı o günün "gizli" listesine girer. Rutin sonradan değişirse bugünden
 * sonraki bağlı günler yeniden kurulur; kullanıcının o güne özel eklediği ve değiştirdiği satırlar yerinde kalır.
 * Geçmiş günlere hiç dokunulmaz. rutinsiz: kullanıcı günü boşalttı, rutin o güne gelmez.
 *
 * Haftalık ve aylık plan: plan = { ust: [is], satirlar: [psatir] }, psatir = { id, sol: [bas, bit]|null, metin, bitti, istisna, not }.
 *
 * Satır boşluğu: bosluk: true olan satır; yazısı ve saati (günü) yoktur, onay kutusu ve noktası görünmez. Kullanıcı bilerek bırakır
 * (boş satırda Enter); içine yazılınca normal satır olur. bosluk işareti olmadan boş kalmış satır yarım kalmıştır, açılışta atılır.
 * Haftada sol, haftanın günleridir (1 = Pazartesi … 7 = Pazar; [1, 4] = Pazartesi–Perşembe); ayda ayın günleridir ([18, 24]).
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
  const SAAT_BICIMI = /^\d{2}:\d{2}$/;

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

  function dakika(saat) {
    return saat ? +saat.slice(0, 2) * 60 + +saat.slice(3, 5) : -1;
  }

  /**
   * Yazılan satırı ayırır: başta "7.30" gibi bir saat varsa saat sütununa geçer; "//" ile başlayan satır not satırıdır.
   * "3 bardak su" gibi saat olmayan sayılar metinde kalır (saat yalnız "S.DD" ya da "S:DD" biçiminde tanınır).
   */
  function satirAyikla(ham) {
    let metin = String(ham == null ? '' : ham).replace(/\s+/g, ' ').trim();
    let saat = null;
    const r = metin.match(/^(\d{1,2})[.:](\d{2})(?:\s+|$)/);
    if (r) {
      const s = saatCoz(r[1] + ':' + r[2]);
      if (s) {
        saat = s;
        metin = metin.slice(r[0].length).trim();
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

  // ───────────── Gün ─────────────

  function bosGun() {
    return { ust: [], satirlar: [], rutin: null, gizli: [], rutinsiz: false };
  }

  function yeniIs(o) {
    return Object.assign({ id: yeniId(), metin: '', bitti: false, k: null }, o || {});
  }

  function yeniSatir(o) {
    return Object.assign({ id: yeniId(), saat: null, metin: '', bitti: false, istisna: null, not: false, k: null, bosluk: false }, o || {});
  }

  const isDolu = o => gorunurMu(o.metin);
  const satirDolu = s => gorunurMu(s.metin) || !!s.saat;
  /** Rutine ve kopyalara giren satır: dolu satır ya da satır boşluğu. */
  const satirKalir = s => satirDolu(s) || !!s.bosluk;
  /** Yapılacak sayılan satır: not satırı ya da boşluk değil ve yazısı var. */
  const yapilacak = s => !s.not && !s.bosluk && gorunurMu(s.metin);

  /** Öğeyi rutinden kopar: o gün için kendi satırı olur, rutin değişse de korunur. */
  function bagiKopar(gun, oge) {
    if (oge && oge.k) {
      if (!gun.gizli.includes(oge.k)) gun.gizli.push(oge.k);
      oge.k = null;
    }
  }

  /** Öğeyi listeden siler; rutinden geldiyse o gün için gizlenir (rutin değişse de geri gelmez). */
  function ogeSil(gun, liste, id) {
    const i = gun[liste].findIndex(o => o.id === id);
    if (i < 0) return null;
    const o = gun[liste].splice(i, 1)[0];
    if (o.k && gun.gizli && !gun.gizli.includes(o.k)) gun.gizli.push(o.k);
    return o;
  }

  /**
   * Eklenecek satırları saatlerine göre yerleştirir; tabandaki sıra bozulmaz.
   * Saatli bir satır, ardındaki saatsiz satırlarla birlikte bir öbektir. Öbek, kendisinden geç saatli ilk satırın önüne girer.
   * Saatsiz satırlarla başlayan öbek sona eklenir.
   */
  function zamanaGoreYerlestir(taban, eklenecek) {
    const sonuc = taban.slice();
    const obekler = [];
    let o = null;
    for (const s of eklenecek) {
      if (s.saat || !o) {
        o = { saat: s.saat || null, satirlar: [] };
        obekler.push(o);
      }
      o.satirlar.push(s);
    }
    for (const ob of obekler) {
      let i = sonuc.length;
      if (ob.saat) {
        const dk = dakika(ob.saat);
        const j = sonuc.findIndex(s => s.saat && dakika(s.saat) > dk);
        if (j >= 0) i = j;
      }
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

  /** Günlük plan: saate göre. */
  function saateGoreSirala(satirlar) {
    return siraliDiz(satirlar, s => (s.saat ? dakika(s.saat) : null));
  }

  /** Haftalık ve aylık plan: başlangıç gününe, sonra bitiş gününe göre (tek gün, aynı gün başlayan aralıktan önce). */
  function solaGoreSirala(satirlar) {
    return siraliDiz(satirlar, s => (s.sol ? s.sol[0] * 100 + s.sol[1] : null));
  }

  // ───────────── Rutin ─────────────

  function rutinBul(durum, id) {
    return id ? durum.rutinler.find(r => r.id === id) || null : null;
  }

  function rutinGecerli(r, t) {
    return r.gunler.includes(haftaGunu(t)) && t >= r.bas && (!r.bit || t <= r.bit);
  }

  /** O güne gelen rutin. Birden fazlası uyuyorsa en son başlayanı (eşitse en son kurulanı) geçerlidir. */
  function gununRutini(durum, t) {
    let secilen = null;
    for (const r of durum.rutinler) {
      if (!rutinGecerli(r, t)) continue;
      if (!secilen || r.bas > secilen.bas || (r.bas === secilen.bas && (r.olusma || 0) >= (secilen.olusma || 0))) secilen = r;
    }
    return secilen;
  }

  /** Başlangıçtan itibaren seçili günlerden "kez"incisinin tarihi. */
  function kezdenBitis(gunler, bas, kez) {
    let t = bas;
    let say = 0;
    if (!gunler.length || kez < 1) return bas;
    for (let i = 0; i < 4000; i++) {
      if (gunler.includes(haftaGunu(t)) && ++say === kez) return t;
      t = gunEkle(t, 1);
    }
    return t;
  }

  /** Başlangıç ile bitiş arasında rutinin kaç kez geldiği. */
  function kezSay(gunler, bas, bit) {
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

  function rutinAdi(r) {
    return (r.ad && r.ad.trim()) || gunlerYazisi(r.gunler);
  }

  function rutinDonemi(r, bugun) {
    const d = tarihten(r.bas);
    const bas = d.getDate() + ' ' + AYDAN[d.getMonth()] + (bugun && r.bas.slice(0, 4) !== bugun.slice(0, 4) ? ' (' + r.bas.slice(0, 4) + ')' : '');
    if (!r.bit) return bas + ' itibaren, sürekli';
    const b = tarihten(r.bit);
    return bas + ' ' + b.getDate() + ' ' + AYA[b.getMonth()] + (bugun && r.bit.slice(0, 4) !== bugun.slice(0, 4) ? ' (' + r.bit.slice(0, 4) + ')' : '') + ' kadar';
  }

  /** Rutinin planından o güne kopya: işaretler boş, her öğe rutindeki karşılığına bağlı. */
  function sablondanGun(r) {
    const g = bosGun();
    g.rutin = r.id;
    g.ust = r.plan.ust.map(x => yeniIs({ metin: x.metin, k: x.id }));
    g.satirlar = r.plan.satirlar.map(x => yeniSatir({ saat: x.saat || null, metin: x.metin, not: !!x.not, k: x.id, bosluk: !!x.bosluk }));
    return g;
  }

  /** Bir günün planından rutin planı (işaretsiz). Yarım kalmış boş satırlar alınmaz, satır boşlukları alınır. */
  function plandanSablon(gun) {
    return {
      ust: gun.ust.filter(isDolu).map(o => ({ id: yeniId(), metin: o.metin.trim() })),
      satirlar: gun.satirlar.filter(satirKalir).map(s => ({ id: yeniId(), saat: s.saat || null, metin: s.metin.trim(), not: !!s.not, bosluk: !!s.bosluk })),
    };
  }

  /**
   * Günü rutine göre (yeniden) kurar. Rutinden gelen öğeler rutinin şimdiki haline getirilir (işaretleri korunur),
   * o güne özel satırlar yerinde kalır: önceki satırlarına tutunurlar, tutundukları satır kalktıysa saatine göre yerleşir.
   * Gün ilk kez bu rutine bağlanıyorsa kendi satırları saatlerine göre rutinin arasına yerleşir.
   */
  function gunuKur(gun, r) {
    const ilk = gun.rutin !== r.id;
    if (ilk) {
      rutinOgeleriniKaldir(gun);
      gun.gizli = [];
    }
    const gizli = new Set(gun.gizli);
    // Rutinden çıkarılan ama bu günde işaretlenmiş (ya da istisna yazılmış) öğeler silinmez, güne ait olur.
    const rutinde = new Set(r.plan.ust.map(x => x.id).concat(r.plan.satirlar.map(x => x.id)));
    for (const o of gun.ust.concat(gun.satirlar)) {
      if (o.k && (!rutinde.has(o.k) || gizli.has(o.k)) && isaretli(o)) o.k = null;
    }

    const eskiUst = gun.ust;
    const ust = [];
    for (const x of r.plan.ust) {
      if (gizli.has(x.id)) continue;
      const e = eskiUst.find(o => o.k === x.id);
      ust.push(e ? Object.assign(e, { metin: x.metin }) : yeniIs({ metin: x.metin, k: x.id }));
    }
    for (const o of eskiUst) if (!o.k) ust.push(o);

    // Güne özel satırlar: saatli olanlar (ardındaki saatsizlerle birlikte) saatine göre yerleşir;
    // saatsiz olanlar üstlerindeki rutin satırına tutunur.
    const eski = gun.satirlar;
    const capa = new Map();
    const tutunan = [];
    const saatli = [];
    let son = '';
    let obek = false;
    for (const s of eski) {
      if (s.k) {
        son = s.k;
        obek = false;
      } else if (ilk) {
        saatli.push(s);
      } else if (s.saat || obek) {
        saatli.push(s);
        obek = true;
      } else {
        tutunan.push(s);
        capa.set(s.id, son);
      }
    }
    const sonuc = [];
    const yerlesen = new Set();
    const tutunaniEkle = a => {
      for (const s of tutunan) {
        if (capa.get(s.id) === a) {
          sonuc.push(s);
          yerlesen.add(s.id);
        }
      }
    };
    tutunaniEkle('');
    for (const x of r.plan.satirlar) {
      if (gizli.has(x.id)) continue;
      const e = eski.find(o => o.k === x.id);
      sonuc.push(e ? Object.assign(e, { saat: x.saat || null, metin: x.metin, not: !!x.not, bosluk: !!x.bosluk })
        : yeniSatir({ saat: x.saat || null, metin: x.metin, not: !!x.not, k: x.id, bosluk: !!x.bosluk }));
      tutunaniEkle(x.id);
    }
    // Tutunduğu satır kalkanlar başa (saatsiz öbek olarak sona yerleşir), saatliler saatine göre.
    gun.satirlar = zamanaGoreYerlestir(sonuc, tutunan.filter(s => !yerlesen.has(s.id)).concat(saatli));
    gun.ust = ust;
    gun.rutin = r.id;
    gun.rutinsiz = false;
    gun.gizli = gun.gizli.filter(id => rutinde.has(id));
    return gun;
  }

  const isaretli = o => !!(o.bitti || o.istisna);

  /** Rutinden gelen öğeleri kaldırır; işaretlenmiş olanlar güne ait olarak kalır. */
  function rutinOgeleriniKaldir(gun) {
    for (const o of gun.ust.concat(gun.satirlar)) if (o.k && isaretli(o)) o.k = null;
    gun.ust = gun.ust.filter(o => !o.k);
    gun.satirlar = gun.satirlar.filter(s => !s.k);
  }

  /** Günü rutinden ayırır. Gelecek günlerde rutinden gelen öğeler kalkar (işaretliler kalır); bugünde hepsi yerinde kalır. */
  function rutindenAyir(gun, gelecek) {
    if (gelecek) {
      rutinOgeleriniKaldir(gun);
    } else {
      gun.ust.forEach(o => { o.k = null; });
      gun.satirlar.forEach(s => { s.k = null; });
    }
    gun.rutin = null;
    gun.gizli = [];
    return gun;
  }

  /**
   * Rutinlerde bir değişiklikten sonra bugünden itibaren kayıtlı günleri rutinlerine uydurur.
   * Kayıtsız günlere gerek yok: açılınca rutinden hesaplanır. Geçmiş günler olduğu gibi kalır.
   * Bugün başka bir rutine bağlıysa değiştirilmez (o günün işaretleri kaybolmasın).
   */
  function rutinleriUygula(durum, bugun, haric) {
    for (const t of Object.keys(durum.gunler)) {
      if (t < bugun || t === haric) continue;
      const gun = durum.gunler[t];
      const gelecek = t > bugun;
      let ayrildi = false;
      if (gun.rutin && (gun.rutinsiz || !rutinBul(durum, gun.rutin))) {
        rutindenAyir(gun, gelecek);
        ayrildi = true;
      }
      if (gun.rutinsiz) continue;
      const r = gununRutini(durum, t);
      if (r) {
        // Bağlı olduğu rutin: güncellenir. Gelecek gün: geçerli rutine geçer. Bugün: yalnız hiçbir rutine bağlı değilse bağlanır.
        if (gun.rutin === r.id || gelecek || (!gun.rutin && !ayrildi)) gunuKur(gun, r);
      } else if (gun.rutin) {
        rutindenAyir(gun, gelecek);
      }
    }
  }

  /**
   * Günün planından yeni rutin kurar ve kaynak günü ona bağlar.
   * ayar = { ad, gunler, bas, bit } — bit null ise sürekli.
   */
  function rutinKur(durum, ayar, kaynakTarih, bugun) {
    const r = {
      id: yeniId(),
      ad: (ayar.ad || '').trim(),
      gunler: Array.from(new Set(ayar.gunler)).sort((a, b) => a - b),
      bas: ayar.bas,
      bit: ayar.bit || null,
      olusma: Date.now(),
      plan: { ust: [], satirlar: [] },
    };
    const kaynak = kaynakTarih ? durum.gunler[kaynakTarih] : null;
    if (kaynak) {
      // Kaynak günün öğeleri rutinin öğeleri olur; gün de rutine bağlanır (işaretleri yerinde kalır).
      for (const o of kaynak.ust) {
        if (!isDolu(o)) continue;
        const id = yeniId();
        r.plan.ust.push({ id, metin: o.metin.trim() });
        if (rutinGecerli(r, kaynakTarih)) o.k = id;
      }
      for (const s of kaynak.satirlar) {
        if (!satirKalir(s)) continue;
        const id = yeniId();
        r.plan.satirlar.push({ id, saat: s.saat || null, metin: s.metin.trim(), not: !!s.not, bosluk: !!s.bosluk });
        if (rutinGecerli(r, kaynakTarih)) s.k = id;
      }
      if (rutinGecerli(r, kaynakTarih)) {
        kaynak.ust = kaynak.ust.filter(isDolu);
        kaynak.satirlar = kaynak.satirlar.filter(satirKalir);
        kaynak.rutin = r.id;
        kaynak.gizli = [];
        kaynak.rutinsiz = false;
      }
    }
    durum.rutinler.push(r);
    rutinleriUygula(durum, bugun, kaynak && kaynak.rutin === r.id ? kaynakTarih : null);
    return r;
  }

  /**
   * Rutini bu günün planına göre günceller: bu günde olan her şey rutine girer, bu günde olmayanlar rutinden çıkar.
   * Rutinden gelmiş satırların kimlikleri korunur; böylece başka günlerdeki silmeler ve değişiklikler geçerli kalır.
   */
  function rutiniGundenGuncelle(durum, t, bugun) {
    const gun = durum.gunler[t];
    const r = gun && rutinBul(durum, gun.rutin);
    if (!r) return null;
    gun.ust = gun.ust.filter(isDolu);
    gun.satirlar = gun.satirlar.filter(satirKalir);
    r.plan = {
      ust: gun.ust.map(o => {
        if (!o.k) o.k = yeniId();
        return { id: o.k, metin: o.metin.trim() };
      }),
      satirlar: gun.satirlar.map(s => {
        if (!s.k) s.k = yeniId();
        return { id: s.k, saat: s.saat || null, metin: s.metin.trim(), not: !!s.not, bosluk: !!s.bosluk };
      }),
    };
    gun.gizli = [];
    rutinleriUygula(durum, bugun, t);
    return r;
  }

  /** Rutini siler. Bugünkü plan yerinde kalır (rutinden ayrılır), sonraki günlere rutin gelmez. */
  function rutinSil(durum, id, bugun) {
    const r = rutinBul(durum, id);
    if (!r) return;
    if (!durum.gunler[bugun] && gununRutini(durum, bugun) === r) durum.gunler[bugun] = sablondanGun(r);
    durum.rutinler = durum.rutinler.filter(x => x.id !== id);
    rutinleriUygula(durum, bugun);
  }

  /** Günü getirir: kayıtlıysa kendisi, değilse rutininden hesaplanan kopya (henüz kaydedilmemiş). */
  function gunGetir(durum, t) {
    const g = durum.gunler[t];
    if (g) return { gun: g, kayitli: true, rutin: rutinBul(durum, g.rutin) };
    const r = gununRutini(durum, t);
    return { gun: r ? sablondanGun(r) : bosGun(), kayitli: false, rutin: r };
  }

  /** Takvim için: o günün kaç işi var, kaçı bitti. */
  function gunOzeti(durum, t) {
    let toplam = 0;
    let biten = 0;
    const g = durum.gunler[t];
    if (g) {
      for (const o of g.ust) if (isDolu(o)) { toplam++; if (o.bitti) biten++; }
      for (const s of g.satirlar) if (yapilacak(s)) { toplam++; if (s.bitti) biten++; }
    } else {
      const r = gununRutini(durum, t);
      if (r) toplam = r.plan.ust.filter(isDolu).length + r.plan.satirlar.filter(yapilacak).length;
    }
    return { toplam, biten };
  }

  // ───────────── Haftalık ve aylık plan ─────────────

  const GUN_ADLARI = [
    ['pazartesi', 'pzt', 'pts', 'ptesi'],
    ['salı', 'sali', 'sal'],
    ['çarşamba', 'carsamba', 'çar', 'car', 'çarş', 'çrş', 'crs'],
    ['perşembe', 'persembe', 'per', 'perş', 'prş', 'prs'],
    ['cuma', 'cum'],
    ['cumartesi', 'cmt', 'cts', 'ctesi'],
    ['pazar', 'paz', 'pzr'],
  ];

  function bosPlan() {
    return { ust: [], satirlar: [] };
  }

  function yeniPlanSatiri(o) {
    return Object.assign({ id: yeniId(), sol: null, metin: '', bitti: false, istisna: null, not: false, bosluk: false }, o || {});
  }

  const planSatiriDolu = s => gorunurMu(s.metin) || !!s.sol;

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

  /** Haftalık planın başlığı: { yakin: 'Bu hafta'|'Gelecek hafta'|'Geçen hafta'|'', aralik: '14–20 Aralık' } */
  function haftaYazisi(hb, bugun) {
    const fark = Math.round(gunFarki(haftaBasi(bugun), hb) / 7);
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
    return { yakin: fark === 0 ? 'Bu hafta' : fark === 1 ? 'Gelecek hafta' : fark === -1 ? 'Geçen hafta' : '', aralik };
  }

  /** Aylık planın başlığı: { yakin: 'Bu ay'|'Gelecek ay'|'Geçen ay'|'', ad: 'Aralık 2026' } */
  function ayYazisi(ay, bugun) {
    const fark = ayFarki(bugun.slice(0, 7), ay);
    const p = ay.split('-').map(Number);
    return { yakin: fark === 0 ? 'Bu ay' : fark === 1 ? 'Gelecek ay' : fark === -1 ? 'Geçen ay' : '', ad: AYLAR[p[1] - 1] + ' ' + p[0] };
  }

  /** "Pazartesi", "pzt", "SALI", "çarşamba" → 1 … 7 */
  function gunAdiCoz(ham) {
    const s = String(ham == null ? '' : ham).toLocaleLowerCase('tr').replace(/[.\s]/g, '');
    for (let i = 0; i < 7; i++) if (GUN_ADLARI[i].includes(s)) return i + 1;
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

  /** "18" → [18, 18]; "18-24", "18–24", "18.24", "18,24", "18 24" → [18, 24]. Ayın gün sayısını aşan anlaşılmaz. */
  function aralikCoz(ham, gunSayisi) {
    const s = String(ham == null ? '' : ham).trim();
    let r = s.match(/^(\d{1,2})$/);
    if (r) return +r[1] >= 1 && +r[1] <= gunSayisi ? [+r[1], +r[1]] : null;
    r = s.match(/^(\d{1,2})\s*[-–—.,/ ]\s*(\d{1,2})$/);
    if (!r) return null;
    const a = +r[1];
    const b = +r[2];
    return a >= 1 && b <= gunSayisi && a <= b ? [a, b] : null;
  }

  /** Haftalık planın sol sütunu: tek gün tam adıyla, aralık kısaltmalarla (Pzt–Per). */
  function gunEtiketi(sol) {
    if (!sol) return '';
    return sol[0] === sol[1] ? GUNLER[sol[0] - 1] : GUN_KISA[sol[0] - 1] + '–' + GUN_KISA[sol[1] - 1];
  }

  /** Aylık planın sol sütunu: 18 ya da 18–24. */
  function aralikEtiketi(sol) {
    if (!sol) return '';
    return sol[0] === sol[1] ? String(sol[0]) : sol[0] + '–' + sol[1];
  }

  /**
   * Haftalık planda yazılan satırı ayırır. Gün aralığı başta yazılırsa sola geçer: "Salı-Perşembe Proje", "Pzt–Per: Proje".
   * Tek gün yalnız iki noktayla ayrılır ("Cuma: Temizlik"); böylece "Cuma namazı" gibi yazılar olduğu gibi kalır.
   */
  function haftaSatirAyikla(ham) {
    let metin = String(ham == null ? '' : ham).replace(/\s+/g, ' ').trim();
    let sol = null;
    let r = metin.match(/^([^\s:–—-]+)\s*[-–—]\s*([^\s:]+?)(?:\s*:\s*|\s+|$)/);
    if (r) {
      const a = gunAdiCoz(r[1]);
      const b = gunAdiCoz(r[2]);
      if (a && b && a <= b) {
        sol = [a, b];
        metin = metin.slice(r[0].length).trim();
      }
    }
    if (!sol && (r = metin.match(/^([^\s:]+)\s*:(?!\d)\s*/))) {
      const a = gunAdiCoz(r[1]);
      if (a) {
        sol = [a, a];
        metin = metin.slice(r[0].length).trim();
      }
    }
    if (!gorunurMu(metin)) metin = '';
    return { sol, metin, not: metin.startsWith('//') };
  }

  /**
   * Aylık planda yazılan satırı ayırır: "18-24 Proje" ya da "18-24: Proje" → [18, 24]; tek gün iki noktayla: "5: Fatura".
   * "3 bardak su" ya da "10:00 Toplantı" gibi yazılar olduğu gibi kalır.
   */
  function aySatirAyikla(ham, gunSayisi) {
    let metin = String(ham == null ? '' : ham).replace(/\s+/g, ' ').trim();
    let sol = null;
    const r = metin.match(/^(\d{1,2})\s*[-–—]\s*(\d{1,2})(?:\s*:\s*|\s+|$)/) || metin.match(/^(\d{1,2})()\s*:(?!\d)\s*/);
    if (r) {
      const a = +r[1];
      const b = r[2] ? +r[2] : a;
      if (a >= 1 && b <= (gunSayisi || 31) && a <= b) {
        sol = [a, b];
        metin = metin.slice(r[0].length).trim();
      }
    }
    if (!gorunurMu(metin)) metin = '';
    return { sol, metin, not: metin.startsWith('//') };
  }

  /** Aylık takvim için her günün kaç işi var, kaçı bitti (dizinin 1'den gün sayısına kadarı). */
  function ayGunOzetleri(plan, gunSayisi) {
    const g = [];
    for (let d = 0; d <= gunSayisi; d++) g.push({ toplam: 0, biten: 0 });
    if (!plan) return g;
    for (const s of plan.satirlar) {
      if (!s.sol || s.not || s.bosluk || !gorunurMu(s.metin)) continue;
      for (let d = s.sol[0]; d <= Math.min(s.sol[1], gunSayisi); d++) {
        g[d].toplam++;
        if (s.bitti) g[d].biten++;
      }
    }
    return g;
  }

  /** Planın işaretsiz kopyası (geçen haftadan, geçen aydan getirmek için). Ay aralıkları yeni ayın gün sayısına kırpılır. */
  function planKopyasi(kaynak, gunSayisi) {
    const kirp = v => (v && gunSayisi ? [Math.min(v[0], gunSayisi), Math.min(v[1], gunSayisi)] : v ? v.slice() : null);
    return {
      ust: kaynak.ust.filter(isDolu).map(o => yeniIs({ metin: o.metin })),
      satirlar: kaynak.satirlar.filter(s => planSatiriDolu(s) || s.bosluk)
        .map(s => yeniPlanSatiri({ sol: kirp(s.sol), metin: s.metin, not: !!s.not, bosluk: !!s.bosluk })),
    };
  }

  // ───────────── Kayıt ─────────────

  function yeniDurum() {
    return { surum: 1, gunler: {}, haftalar: {}, aylar: {}, rutinler: [], ayarlar: { tema: 'acik', boyut: 'orta' }, gorulenSurum: null };
  }

  const yazi = (v, uzun) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, uzun || 2000);
  const saatMi = v => (typeof v === 'string' && SAAT_BICIMI.test(v) ? v : null);

  function isDuzelt(o) {
    return { id: yazi(o && o.id, 80) || yeniId(), metin: yazi(o && o.metin), bitti: !!(o && o.bitti), k: (o && o.k) ? yazi(o.k, 80) : null };
  }

  function satirDuzelt(s) {
    s = s || {};
    return {
      id: yazi(s.id, 80) || yeniId(),
      saat: saatMi(s.saat),
      metin: yazi(s.metin),
      bitti: !!s.bitti,
      istisna: s.istisna ? yazi(s.istisna) : null,
      not: !!s.not,
      k: s.k ? yazi(s.k, 80) : null,
      bosluk: !!s.bosluk,
    };
  }

  /**
   * Okunan satırı süzer: görünmez yazı boşaltılır; satır boşluğu yalnız boşsa boşluktur; ne yazısı, ne saati (günü) olan ve
   * boşluk da olmayan satır yarım kalmıştır (yeni satır açıkken uygulama kapandıysa) ve atılır.
   */
  function satirSuz(s, sol) {
    if (!gorunurMu(s.metin)) s.metin = '';
    s.bosluk = !!s.bosluk && !s.metin && !sol;
    if (s.bosluk) {
      s.not = false;
      s.bitti = false;
      s.istisna = null;
    }
    return !!(s.metin || sol || s.bosluk);
  }

  function solDuzelt(v, enCok) {
    if (!Array.isArray(v) || v.length !== 2) return null;
    const a = Math.round(+v[0]);
    const b = Math.round(+v[1]);
    return a >= 1 && b <= enCok && a <= b ? [a, b] : null;
  }

  function planDuzelt(p, enCok) {
    p = p && typeof p === 'object' ? p : {};
    return {
      ust: Array.isArray(p.ust) ? p.ust.map(isDuzelt).filter(isDolu) : [],
      satirlar: Array.isArray(p.satirlar) ? p.satirlar.map(s => {
        s = s || {};
        return {
          id: yazi(s.id, 80) || yeniId(),
          sol: solDuzelt(s.sol, enCok),
          metin: yazi(s.metin),
          bitti: !!s.bitti,
          istisna: s.istisna ? yazi(s.istisna) : null,
          not: !!s.not,
          bosluk: !!s.bosluk,
        };
      }).filter(s => satirSuz(s, s.sol)) : [],
    };
  }

  /** Okunan kaydı denetler; eksik ya da bozuk alanları düzeltir. */
  function durumuDuzelt(o) {
    const d = yeniDurum();
    if (!o || typeof o !== 'object') return d;
    if (o.gunler && typeof o.gunler === 'object') {
      for (const t of Object.keys(o.gunler)) {
        const g = o.gunler[t];
        if (!TARIH_BICIMI.test(t) || !g || typeof g !== 'object') continue;
        d.gunler[t] = {
          ust: Array.isArray(g.ust) ? g.ust.map(isDuzelt).filter(isDolu) : [],
          satirlar: Array.isArray(g.satirlar) ? g.satirlar.map(satirDuzelt).filter(x => satirSuz(x, x.saat)) : [],
          rutin: g.rutin ? yazi(g.rutin, 80) : null,
          gizli: Array.isArray(g.gizli) ? g.gizli.map(x => yazi(x, 80)) : [],
          rutinsiz: !!g.rutinsiz,
        };
      }
    }
    if (o.haftalar && typeof o.haftalar === 'object') {
      for (const t of Object.keys(o.haftalar)) {
        if (TARIH_BICIMI.test(t) && haftaGunu(t) === 1) d.haftalar[t] = planDuzelt(o.haftalar[t], 7);
      }
    }
    if (o.aylar && typeof o.aylar === 'object') {
      for (const a of Object.keys(o.aylar)) {
        if (/^\d{4}-(0[1-9]|1[0-2])$/.test(a)) d.aylar[a] = planDuzelt(o.aylar[a], ayinGunSayisi(a));
      }
    }
    if (Array.isArray(o.rutinler)) {
      for (const r of o.rutinler) {
        if (!r || typeof r !== 'object' || !TARIH_BICIMI.test(r.bas)) continue;
        const gunler = Array.isArray(r.gunler) ? r.gunler.map(Number).filter(x => x >= 1 && x <= 7) : [];
        d.rutinler.push({
          id: yazi(r.id, 80) || yeniId(),
          ad: yazi(r.ad, 80),
          gunler: Array.from(new Set(gunler)).sort((a, b) => a - b),
          bas: r.bas,
          bit: TARIH_BICIMI.test(r.bit) ? r.bit : null,
          olusma: +r.olusma || 0,
          plan: {
            ust: r.plan && Array.isArray(r.plan.ust) ? r.plan.ust.map(x => ({ id: yazi(x && x.id, 80) || yeniId(), metin: yazi(x && x.metin) })).filter(isDolu) : [],
            satirlar: r.plan && Array.isArray(r.plan.satirlar) ? r.plan.satirlar.map(x => ({
              id: yazi(x && x.id, 80) || yeniId(), saat: saatMi(x && x.saat), metin: yazi(x && x.metin), not: !!(x && x.not), bosluk: !!(x && x.bosluk),
            })).filter(x => satirSuz(x, x.saat)) : [],
          },
        });
      }
    }
    const a = o.ayarlar || {};
    if (a.tema === 'koyu') d.ayarlar.tema = 'koyu';
    if (['kucuk', 'orta', 'buyuk', 'cokbuyuk'].includes(a.boyut)) d.ayarlar.boyut = a.boyut;
    if (typeof o.gorulenSurum === 'string') d.gorulenSurum = o.gorulenSurum;
    return d;
  }

  function yedekYaz(durum, simdi) {
    return JSON.stringify({ uygulama: 'DoluGün', tur: 'yedek', surum: 1, tarih: (simdi || new Date()).toISOString(), durum });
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
    AYLAR, GUNLER, GUN_KISA,
    yeniId, tarihStr, tarihten, gunEkle, haftaGunu, gunFarki, aydakiGunSayisi, kisaTarih, tarihYazisi,
    saatCoz, dakika, satirAyikla, metniBol,
    gorunurMu, bosGun, yeniIs, yeniSatir, isDolu, satirDolu, satirKalir, yapilacak, bagiKopar, ogeSil, zamanaGoreYerlestir, saateGoreSirala,
    rutinBul, rutinGecerli, gununRutini, kezdenBitis, kezSay, gunlerYazisi, rutinAdi, rutinDonemi,
    sablondanGun, plandanSablon, gunuKur, rutindenAyir, rutinleriUygula, rutinKur, rutiniGundenGuncelle, rutinSil,
    gunGetir, gunOzeti,
    siraliDiz, solaGoreSirala, bosPlan, yeniPlanSatiri, planSatiriDolu, haftaBasi, ayEkle, ayinGunSayisi, ayFarki,
    haftaYazisi, ayYazisi, gunAdiCoz, gunAraligiCoz, aralikCoz, gunEtiketi, aralikEtiketi, haftaSatirAyikla, aySatirAyikla,
    ayGunOzetleri, planKopyasi,
    yeniDurum, durumuDuzelt, yedekYaz, yedekOku,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DG;
  else kok.DG = DG;
})(typeof window !== 'undefined' ? window : globalThis);
