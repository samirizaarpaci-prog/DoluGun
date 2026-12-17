/*
 * DoluGün — ekranlar ve dokunuşlar. Kurallar cekirdek.js'tedir (window.DG).
 * Sayfa Android'de bir WebView içinde açılır; telefon işleri window.DoluGunAndroid köprüsüyle yapılır
 * (sürüm, sistem çubuklarının rengi, titreşim, yedek dosyası). Köprü yoksa (tarayıcıda) yerine basit karşılıklar çalışır.
 */
(function () {
  'use strict';

  const DG = window.DG;
  const SURUM = '1.0.1';
  const ANAHTAR = 'dolugun';
  const android = window.DoluGunAndroid || null;

  const YENILIKLER = [
    {
      surum: '1.0.1',
      tarih: '17 Aralık 2026',
      maddeler: [
        'İlk sürüm: çizgili defter görünümünde günlük plan.',
        'Solda saat, siyah çizgi, sağda onay kutulu işler. Saat yazmak zorunlu değil; işleri sırayla da yazabilirsin.',
        '“7.30 Nefes egzersizleri” yazınca saat kendiliğinden soldaki sütuna geçer.',
        'İşin sağındaki kırmızı [ ile istisna yazılır: [İstisna: …]',
        'Tablonun üstünde o günün saatsiz, sırasız işleri.',
        'Kutuya dokununca tik atılır, işin üstü çizilir ve silikleşir.',
        'Günlük plan rutin yapılabilir: hangi günler, ne zamana kadar (sürekli, bir tarihe kadar ya da kaç kez).',
        'Takvim, kaydırarak gün değiştirme, satırları sürükleyerek sıralama, not satırları.',
        'Koyu kâğıt, yazı boyutu, yedek dosyası.',
      ],
    },
  ];

  const YARDIM = [
    ['Yazmak', 'Satıra dokun ve yaz. Enter bir alt satır açar; boş satırda Enter yazmayı bitirir.'],
    ['Saat', 'Soldaki sütuna dokunup saati yaz: 7.30, 730 ya da 7:30. Satıra “7.30 Nefes” yazarsan saat kendiliğinden sola geçer. Saat yazmak zorunlu değil; işleri sırayla da yazabilirsin.'],
    ['Yapıldı', 'Kutuya dokun: tik atılır, işin üstü çizilir ve silikleşir. Bir daha dokunursan geri alınır.'],
    ['İstisna', 'İşin sağındaki kırmızı [ işaretine dokun, planın yerine çıkan acil işi yaz. [İstisna: …] olarak görünür. Silmek için yazısını temizle.'],
    ['Saatsiz işler', 'Tablonun üstüne yazdıkların o gün yapılacak, saati ve sırası olmayan işlerdir.'],
    ['Sıra', 'Satırı basılı tutup sürükle. Basılı tutup bırakırsan ya da noktasına dokunursan satır menüsü açılır: araya satır, not satırı, taşıma, silme.'],
    ['Not satırı', '“//” ile başlayan satır kutusuz not satırı olur; başlık ya da açıklama için.'],
    ['Günler', 'Sağa sola kaydırarak ya da ‹ › ile günler arasında gezersin. Takvimden istediğin güne gidersin.'],
    ['Rutin', '⋯ menüsünden “Bu planı rutin yap”: seçtiğin günlerde bu plan kendiliğinden gelir. Bir günde yaptığın değişiklik yalnız o günü etkiler. Rutini değiştirmek için “Rutini bu plana göre güncelle”yi seç ya da Rutinler’den düzenle.'],
    ['Yapıştırma', 'Not uygulamasından kopyaladığın planı bir satıra yapıştırırsan satırlara bölünür, saatler sola geçer.'],
    ['Yedek', 'Kayıtlar yalnız bu telefonda durur. Telefon değiştirmeden önce Ayarlar’dan yedek dosyası al.'],
  ];

  // ───────────── Saat ve kayıt ─────────────

  const simdi = () => (typeof window.__saat === 'function' ? new Date(window.__saat()) : new Date());
  const bugun = () => DG.tarihStr(simdi());

  function yukle() {
    let ham = null;
    try {
      ham = localStorage.getItem(ANAHTAR);
    } catch (e) {
      return null;
    }
    if (!ham) return null;
    try {
      return DG.durumuDuzelt(JSON.parse(ham));
    } catch (e) {
      try { localStorage.setItem(ANAHTAR + '.bozuk', ham); } catch (e2) { /* yer yok */ }
      return null;
    }
  }

  let durum = yukle();
  const ilkAcilis = !durum;
  if (!durum) durum = DG.yeniDurum();

  let kayitSirada = false;
  function kaydet() {
    if (kayitSirada) return;
    kayitSirada = true;
    queueMicrotask(() => {
      kayitSirada = false;
      try {
        localStorage.setItem(ANAHTAR, JSON.stringify(durum));
        localStorage.setItem(ANAHTAR + '.gorunum', durum.ayarlar.tema + ',' + durum.ayarlar.boyut);
      } catch (e) {
        bildir('Kaydedilemedi. Telefonda yer kalmamış olabilir.');
      }
    });
  }

  const ui = {
    ekran: 'gun',
    tarih: bugun(),
    sonBugun: bugun(),
    duzen: null, // { liste, id, alan: 'metin'|'saat'|'istisna', el }
    sanal: null,
    rutinSurumu: 0,
    rutinId: null,
    takvimAy: null,
    takvimAmac: 'git',
  };

  // ───────────── Yardımcılar ─────────────

  const kac = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, k) => (k || document).querySelector(s);
  const $$ = (s, k) => Array.from((k || document).querySelectorAll(s));
  const alan = () => document.getElementById('alan');

  function kopru(ad, ...arg) {
    try {
      if (android && typeof android[ad] === 'function') return android[ad](...arg);
    } catch (e) { /* köprü hatası */ }
    return undefined;
  }

  const surumAdi = () => kopru('surum') || SURUM;
  const titret = tur => kopru('titret', tur || 'kisa');

  const cizgi = (d, k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k || 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IKON = {
    menu: cizgi('<path d="M4 7h16M4 12h16M4 17h16"/>', 2.1),
    takvim: cizgi('<rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/><path d="M3.5 10h17M8.2 3v4M15.8 3v4"/>'),
    geri: cizgi('<path d="M14.5 5.5 8 12l6.5 6.5"/>', 2.1),
    sol: cizgi('<path d="M14.5 6 8.5 12l6 6"/>', 2),
    sag: cizgi('<path d="M9.5 6l6 6-6 6"/>', 2),
    daha: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18.5" cy="12" r="1.8"/></svg>',
    rutin: cizgi('<path d="M19.5 9.5A8 8 0 0 0 5.2 7.4M4.5 4v4h4M4.5 14.5a8 8 0 0 0 14.3 2.1M19.5 20v-4h-4"/>'),
    gun: cizgi('<rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/><path d="M3.5 10h17M8.2 3v4M15.8 3v4M8 14.5h3.5"/>'),
    hafta: cizgi('<rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/><path d="M3.5 10h17M8.2 3v4M15.8 3v4M7.5 15h9"/>'),
    ay: cizgi('<rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/><path d="M3.5 10h17M8.2 3v4M15.8 3v4M7.5 13.5h1M11.5 13.5h1M15.5 13.5h1M7.5 17h1M11.5 17h1"/>'),
    yil: cizgi('<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>'),
    ayar: cizgi('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M5.6 18.4l1.7-1.7M16.7 7.3l1.7-1.7"/>'),
    yildiz: cizgi('<path d="M12 3.5l2.2 5.3 5.3 2.2-5.3 2.2L12 18.5l-2.2-5.3L4.5 11l5.3-2.2z"/>'),
    soru: cizgi('<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"/>', 2),
    arti: cizgi('<path d="M12 5v14M5 12h14"/>', 2),
    cop: cizgi('<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.2c.1 1 .9 1.8 1.9 1.8h5.6c1 0 1.8-.8 1.9-1.8L17.5 7M10 11v6M14 11v6"/>'),
    yukari: cizgi('<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/>'),
    asagi: cizgi('<path d="M12 5v13M6.5 12.5 12 18l5.5-5.5"/>'),
    not: cizgi('<path d="M5 6.5h14M5 11.5h14M5 16.5h8"/>'),
    kutu: cizgi('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.5l2.6 2.6L16.5 9"/>'),
    sirala: cizgi('<path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M13 6h7M13 11h5M13 16h3"/>'),
    kopya: cizgi('<rect x="8" y="8" width="12" height="12" rx="2.4"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
    silgi: cizgi('<path d="M4.5 20h15M8.3 16.5 4.8 13a1.6 1.6 0 0 1 0-2.3l6.9-6.9a1.6 1.6 0 0 1 2.3 0l5.2 5.2a1.6 1.6 0 0 1 0 2.3l-5.4 5.4"/><path d="M9.2 8.3l6.5 6.5"/>'),
    bayrak: cizgi('<path d="M5.5 21V4M5.5 4.5h11.5l-2.4 4 2.4 4H5.5"/>'),
    kose: cizgi('<path d="M15 4.5h-5v15h5"/>', 2.2),
    tasi: cizgi('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', 2),
    indir: cizgi('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>'),
    yukle: cizgi('<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14"/>'),
    guncelle: cizgi('<path d="M4.5 12a7.5 7.5 0 0 1 12.8-5.3L19.5 9M19.5 4.5V9H15M19.5 12a7.5 7.5 0 0 1-12.8 5.3L4.5 15M4.5 19.5V15H9"/>'),
  };
  const TIK = '<svg class="tik" viewBox="0 0 30 30" aria-hidden="true"><path pathLength="1" d="M5.6 19.4c2.1 1.5 3.7 3.3 5 5.6C14.4 17.6 19.6 10.6 27.6 4.6"/></svg>';

  // ───────────── Görünüm ─────────────

  function gorunumUygula() {
    const k = document.documentElement;
    k.dataset.tema = durum.ayarlar.tema;
    k.dataset.boyut = durum.ayarlar.boyut;
    kopru('sistemTemasi', durum.ayarlar.tema === 'koyu');
  }

  const satirBoyu = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--satir')) || 40;

  // ───────────── Gün ve bağlam ─────────────

  /** Görünen günün verisi. Kayıtlı değilse rutinden hesaplanan kopya önbellekte tutulur (kimlikleri değişmesin). */
  function gunVerisi() {
    const t = ui.tarih;
    const g = durum.gunler[t];
    if (g) return { gun: g, kayitli: true, rutin: DG.rutinBul(durum, g.rutin) };
    if (!ui.sanal || ui.sanal.tarih !== t || ui.sanal.surum !== ui.rutinSurumu) {
      ui.sanal = { tarih: t, surum: ui.rutinSurumu, veri: DG.gunGetir(durum, t) };
    }
    return ui.sanal.veri;
  }

  /** Düzenlenen planın bağlamı: günlük plan ya da rutin şablonu. */
  function baglam() {
    if (ui.ekran === 'rutin') {
      const r = DG.rutinBul(durum, ui.rutinId);
      const plan = r ? r.plan : { ust: [], satirlar: [] };
      return {
        sablon: true,
        plan,
        rutin: r,
        degistir(fn) {
          fn();
          rutinlerDegisti();
        },
        kopar() {},
        sil(liste, id) {
          const i = plan[liste].findIndex(o => o.id === id);
          return i >= 0 ? plan[liste].splice(i, 1)[0] : null;
        },
        yeni(liste, o) {
          o = o || {};
          return liste === 'ust' ? { id: DG.yeniId(), metin: o.metin || '' }
            : { id: DG.yeniId(), saat: o.saat || null, metin: o.metin || '', not: !!o.not };
        },
      };
    }
    const v = gunVerisi();
    const t = ui.tarih;
    return {
      sablon: false,
      plan: v.gun,
      rutin: v.rutin,
      degistir(fn) {
        if (!durum.gunler[t]) durum.gunler[t] = v.gun;
        fn();
        kaydet();
      },
      kopar(o) { DG.bagiKopar(v.gun, o); },
      sil(liste, id) { return DG.ogeSil(v.gun, liste, id); },
      yeni(liste, o) { return liste === 'ust' ? DG.yeniIs(o) : DG.yeniSatir(o); },
    };
  }

  function rutinlerDegisti() {
    DG.rutinleriUygula(durum, bugun());
    ui.rutinSurumu++;
    kaydet();
  }

  const bul = (ctx, liste, id) => ctx.plan[liste].find(o => o.id === id) || null;
  const ogeEl = (liste, id) => $(`[data-liste="${liste}"][data-id="${CSS.escape(id)}"]`);
  const duzenBu = (liste, id) => (ui.duzen && ui.duzen.liste === liste && ui.duzen.id === id ? ui.duzen : null);

  // ───────────── Çizim ─────────────

  function ciz(anim) {
    bitir();
    ustCiz();
    alanCiz(anim);
  }

  function ustCiz() {
    const el = document.getElementById('ust');
    if (ui.ekran === 'gun') {
      el.innerHTML = `<button class="ikon" data-eylem="cekmece" aria-label="Menü">${IKON.menu}${yeniSurumVar() ? '<i class="yeni-nokta"></i>' : ''}</button>`
        + '<h1>DoluGün</h1>'
        + `<button class="ikon" data-eylem="takvim" aria-label="Takvim">${IKON.takvim}</button>`;
      return;
    }
    const basliklar = { rutinler: 'Rutinler', rutin: 'Rutin', ayarlar: 'Ayarlar', yenilikler: 'Yenilikler', yardim: 'Nasıl kullanılır?' };
    el.innerHTML = `<button class="ikon" data-eylem="geri" aria-label="Geri">${IKON.geri}</button><h1 class="kucuk">${kac(basliklar[ui.ekran] || '')}</h1><span></span>`;
  }

  function alanCiz(anim) {
    const a = alan();
    const ekranlar = { gun: gunHTML, rutinler: rutinlerHTML, rutin: rutinHTML, ayarlar: ayarlarHTML, yenilikler: yeniliklerHTML, yardim: yardimHTML };
    a.innerHTML = `<div class="kagit${anim ? ' ' + anim : ''}">${(ekranlar[ui.ekran] || gunHTML)()}</div>`;
    tabloSiniflari();
  }

  /** Kaydırma yerini koruyarak sayfayı yeniden çizer. */
  function yerindeCiz() {
    const a = alan();
    const y = a.scrollTop;
    bitir();
    alanCiz();
    a.scrollTop = y;
  }

  function gunHTML() {
    const v = gunVerisi();
    const t = ui.tarih;
    const b = bugun();
    const y = DG.tarihYazisi(t, b);
    return `<div class="tarih-satiri">
      <button class="tarih-dugme" data-eylem="takvim">${y.yakin ? `<b>${y.yakin}</b><span class="ara">·</span><span>${kac(y.gunAy)}</span>` : `<b>${kac(y.gunAy)}</b>`}<span class="gun">${kac(y.haftaGunu)}</span>${v.rutin ? `<span class="rutin-isaret" aria-label="Rutin">${IKON.rutin}</span>` : ''}</button>
      ${t !== b ? '<button class="bugun-dugme" data-eylem="bugune">Bugün</button>' : ''}
      <button class="kucuk-ikon" data-eylem="onceki" aria-label="Önceki gün">${IKON.sol}</button>
      <button class="kucuk-ikon" data-eylem="sonraki" aria-label="Sonraki gün">${IKON.sag}</button>
      <button class="kucuk-ikon" data-eylem="gun-menu" aria-label="Gün menüsü">${IKON.daha}</button>
    </div>${planHTML(baglam())}`;
  }

  function planHTML(ctx) {
    const p = ctx.plan;
    let h = '<div class="ust-liste" data-kap="ust">';
    for (const o of p.ust) h += isHTML(o, ctx);
    h += '<div class="is ekle" data-eylem="ust-ekle" onclick="void 0"><span class="arti ipucu">+</span><div class="yazi ipucu">saatsiz iş ekle</div></div>';
    h += '</div><div class="bosluk"></div><div class="tablo" data-kap="satirlar">';
    for (const s of p.satirlar) h += satirHTML(s, ctx);
    h += '<div class="satir ekle son" data-eylem="satir-ekle" onclick="void 0"><div class="saat ipucu" data-alan="saat">saat</div><div class="hat"><i class="nokta bos"></i></div>'
      + '<span class="arti ipucu">+</span><div class="yazi ipucu">yeni satır</div></div></div>';
    if (!ctx.sablon) {
      h += '<div class="ipuclari"' + (p.satirlar.length ? ' hidden' : '') + '>'
        + ['Saat yazmak zorunlu değil.', '“7.30 Nefes” yazınca saat sola geçer.', 'Kırmızı [ ile plan yerine çıkan işi yaz.', 'Satırı basılı tut, sürükle.']
          .map(m => `<div class="ipucu-satiri">${kac(m).replace('[', '<span class="k-yazi">[</span>')}</div>`).join('') + '</div>';
    }
    return h;
  }

  function kutuHTML(o, ctx) {
    if (ctx.sablon) return '<span class="kutu sablon" aria-hidden="true"></span>';
    return `<button class="kutu" data-eylem="isaretle" role="checkbox" aria-checked="${!!o.bitti}" aria-label="Yapıldı">${TIK}</button>`;
  }

  const yazacHTML = (deger, ipucu) => `<textarea class="yazac" rows="1" enterkeyhint="enter" autocapitalize="sentences" spellcheck="true" placeholder="${kac(ipucu)}">${kac(deger)}</textarea>`;

  function isHTML(o, ctx) {
    return `<div class="is${o.bitti && !ctx.sablon ? ' bitti' : ''}" data-liste="ust" data-id="${kac(o.id)}">${kutuHTML(o, ctx)}<div class="yazi" data-eylem="yaz" onclick="void 0">${yaziIc(o, 'ust', ctx)}</div></div>`;
  }

  function satirSiniflari(s, ctx) {
    const c = ['satir'];
    if (s.not) c.push('not');
    if (!s.saat) c.push('saatsiz');
    if (s.bitti && !ctx.sablon && !s.not) c.push('bitti');
    return c.join(' ');
  }

  // Not: yazı, saat ve çizgi hücrelerindeki boş onclick bilerek konmuştur. Dokunmatik ekranda tarayıcı, dokunuşu yakındaki
  // tıklanabilir öğeye (onay kutusu) kaydırır; bu hücreler de tıklanabilir sayılınca yazının başına dokunmak işi işaretlemez.
  function satirHTML(s, ctx) {
    return `<div class="${satirSiniflari(s, ctx)}" data-liste="satirlar" data-id="${kac(s.id)}"><div class="saat" data-eylem="saat" onclick="void 0">${saatIc(s)}</div>`
      + `<div class="hat" data-eylem="hat" onclick="void 0"><i class="nokta"></i></div>${s.not ? '' : kutuHTML(s, ctx)}<div class="yazi" data-eylem="yaz" onclick="void 0">${yaziIc(s, 'satirlar', ctx)}</div></div>`;
  }

  function saatIc(s) {
    const d = duzenBu('satirlar', s.id);
    if (d && d.alan === 'saat') {
      return `<input class="yazac" inputmode="decimal" enterkeyhint="next" maxlength="5" autocomplete="off" placeholder="saat" value="${kac(s.saat || '')}">`;
    }
    return kac(s.saat || '');
  }

  function yaziIc(o, liste, ctx) {
    const d = duzenBu(liste, o.id);
    if (d && d.alan === 'metin') return yazacHTML(o.metin, liste === 'ust' ? 'Saatsiz iş' : 'Ne yapacaksın?');
    let h = `<span class="metin">${kac(o.metin)}</span>`;
    if (liste !== 'satirlar' || ctx.sablon || o.not) return h;
    if (d && d.alan === 'istisna') {
      h += ` <span class="istisna duzende"><span class="k">[İstisna:</span> <span class="i-metin" contenteditable="plaintext-only" spellcheck="true">${kac(o.istisna || '')}</span><span class="k">]</span></span>`;
    } else if (o.istisna) {
      h += ` <span class="istisna" data-eylem="istisna"><span class="k">[İstisna:</span> <span class="i-metin">${kac(o.istisna)}</span><span class="k">]</span></span>`;
    } else if (o.metin.trim()) {
      h += '<span class="kose" data-eylem="istisna" role="button" aria-label="İstisna ekle">[</span>';
    }
    return h;
  }

  /** Bir öğenin hücrelerini yerinde günceller (satırın kendisi ve onay kutusu yerinde kalır; dokunuşlar kaybolmaz). */
  function ogeYenile(liste, id) {
    const el = ogeEl(liste, id);
    if (!el) return;
    const ctx = baglam();
    const o = bul(ctx, liste, id);
    if (!o) {
      el.remove();
      tabloSiniflari();
      return;
    }
    if (liste === 'satirlar') {
      el.className = satirSiniflari(o, ctx);
      el.querySelector('.saat').innerHTML = saatIc(o);
      const kutu = el.querySelector('.kutu');
      if (o.not && kutu) kutu.remove();
      if (!o.not && !kutu) el.querySelector('.hat').insertAdjacentHTML('afterend', kutuHTML(o, ctx));
    } else {
      el.classList.toggle('bitti', !!o.bitti && !ctx.sablon);
    }
    const k = el.querySelector('button.kutu');
    if (k) k.setAttribute('aria-checked', String(!!o.bitti));
    el.querySelector('.yazi').innerHTML = yaziIc(o, liste, ctx);
    tabloSiniflari();
  }

  /** Yeni öğenin elemanını modeldeki yerine koyar. */
  function elemanEkle(liste, o) {
    const ctx = baglam();
    const kap = $(`[data-kap="${liste}"]`);
    if (!kap) return null;
    const sablon = document.createElement('div');
    sablon.innerHTML = liste === 'ust' ? isHTML(o, ctx) : satirHTML(o, ctx);
    const el = sablon.firstElementChild;
    // Modelde kendisinden sonra gelen ve ekranda olan ilk öğenin önüne girer (birkaç satır birden eklenirken de sıra korunur).
    const L = ctx.plan[liste];
    let once = null;
    for (let i = L.indexOf(o) + 1; i < L.length && !once; i++) once = ogeEl(liste, L[i].id);
    kap.insertBefore(el, once || kap.querySelector(':scope > .ekle'));
    tabloSiniflari();
    return el;
  }

  function elemaniKaldir(liste, id) {
    const el = ogeEl(liste, id);
    if (el) el.remove();
    tabloSiniflari();
  }

  /** Siyah çizginin başı (ilk satır) ve ipuçlarının görünmesi. */
  function tabloSiniflari() {
    const kap = $('[data-kap="satirlar"]');
    if (!kap) return;
    const satirlar = $$(':scope > .satir', kap);
    satirlar.forEach((s, i) => s.classList.toggle('ilk', i === 0));
    const ip = $('.ipuclari');
    if (ip) ip.hidden = satirlar.length > 1;
  }

  // ───────────── Yazma ─────────────

  function duzenle(liste, id, alan_, konum) {
    if (duzenBu(liste, id) && ui.duzen.alan === alan_) return;
    bitir();
    const ctx = baglam();
    const o = bul(ctx, liste, id);
    if (!o) return;
    if (alan_ === 'istisna' && (ctx.sablon || o.not || o.bitti)) return;
    if (alan_ === 'saat' && liste !== 'satirlar') return;
    ui.duzen = { liste, id, alan: alan_, el: null };
    ogeYenile(liste, id);
    const el = ogeEl(liste, id);
    const ed = !el ? null : alan_ === 'saat' ? el.querySelector('.saat .yazac') : alan_ === 'istisna' ? el.querySelector('.i-metin') : el.querySelector('.yazi .yazac');
    if (!ed) {
      ui.duzen = null;
      return;
    }
    ui.duzen.el = ed;
    editorBagla(ed, alan_);
    odakla(ed, alan_, konum);
  }

  function editorBagla(ed, tur) {
    ed.addEventListener('focusout', () => {
      if (ui.duzen && ui.duzen.el === ed) bitir();
    });
    if (tur === 'metin') {
      ed.addEventListener('input', e => metinGirdi(e, ed));
      ed.addEventListener('keydown', e => metinTus(e, ed));
      boyAyarla(ed);
    } else if (tur === 'saat') {
      ed.addEventListener('input', () => {
        const v = ed.value.replace(/[^\d.:,]/g, '');
        if (v !== ed.value) ed.value = v;
      });
      ed.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.keyCode !== 13) return;
        e.preventDefault();
        const d = ui.duzen;
        if (!d || d.el !== ed) return;
        if (bitir({ bosKalsin: true })) duzenle(d.liste, d.id, 'metin', 'son');
      });
    } else {
      const bitirVeKapat = () => {
        const d = ui.duzen;
        bitir();
        if (d && d.el) d.el.blur();
      };
      ed.addEventListener('beforeinput', e => {
        if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') {
          e.preventDefault();
          bitirVeKapat();
        }
      });
      ed.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.keyCode === 13) {
          e.preventDefault();
          bitirVeKapat();
        }
      });
      ed.addEventListener('input', () => {
        if (/[\r\n]/.test(ed.textContent)) {
          ed.textContent = ed.textContent.replace(/[\r\n]+/g, ' ');
          bitirVeKapat();
        }
      });
      ed.addEventListener('paste', e => {
        e.preventDefault();
        const m = ((e.clipboardData && e.clipboardData.getData('text/plain')) || '').replace(/\s+/g, ' ');
        document.execCommand('insertText', false, m);
      });
    }
  }

  function odakla(ed, tur, konum) {
    try {
      ed.focus({ preventScroll: true });
    } catch (e) {
      ed.focus();
    }
    if (tur === 'metin') {
      const n = ed.value.length;
      const k = konum === 'bas' ? 0 : typeof konum === 'number' ? Math.max(0, Math.min(konum, n)) : n;
      try { ed.setSelectionRange(k, k); } catch (e) { /* olmadı */ }
    } else if (tur === 'saat') {
      ed.select();
    } else {
      const r = document.createRange();
      r.selectNodeContents(ed);
      r.collapse(false);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
    }
    gorunurYap(ed);
  }

  /** Yazılan yer klavyenin altında kalmasın. */
  function gorunurYap(el) {
    requestAnimationFrame(() => {
      if (!el.isConnected) return;
      const a = alan();
      const r = el.getBoundingClientRect();
      const ar = a.getBoundingClientRect();
      const L = satirBoyu();
      if (r.bottom > ar.bottom - 8) a.scrollTop += r.bottom - ar.bottom + L;
      else if (r.top < ar.top + 4) a.scrollTop -= ar.top - r.top + L / 2;
    });
  }

  function boyAyarla(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.max(satirBoyu(), ta.scrollHeight) + 'px';
  }

  /**
   * Yazmayı bitirir: yazılanı plana işler. Boş kalan öğe silinir (bosKalsin verilmediyse).
   * Öğe yerinde kaldıysa true döner.
   */
  function bitir(ayar) {
    const d = ui.duzen;
    if (!d) return false;
    ui.duzen = null;
    const ctx = baglam();
    const o = bul(ctx, d.liste, d.id);
    if (!o) {
      elemaniKaldir(d.liste, d.id);
      return false;
    }
    let silindi = false;
    if (d.alan === 'metin') {
      const deger = d.el.value.replace(/\s*[\r\n]+\s*/g, ' ');
      const ayik = d.liste === 'satirlar' ? DG.satirAyikla(deger) : { saat: null, metin: deger.trim(), not: false };
      silindi = metniUygula(ctx, d.liste, o, ayik, ayar);
    } else if (d.alan === 'saat') {
      const ham = d.el.value.trim();
      const saat = ham ? DG.saatCoz(ham) : null;
      if (ham && !saat) bildir(`“${ham}” saat olarak anlaşılmadı.`);
      else if (saat !== o.saat) {
        ctx.degistir(() => {
          ctx.kopar(o);
          o.saat = saat;
        });
      }
      if (!DG.satirDolu(o) && !(ayar && ayar.bosKalsin)) {
        ctx.degistir(() => ctx.sil(d.liste, d.id));
        silindi = true;
      }
    } else {
      const m = d.el.textContent.replace(/\s+/g, ' ').trim();
      if (m !== (o.istisna || '')) ctx.degistir(() => { o.istisna = m || null; });
    }
    if (silindi) elemaniKaldir(d.liste, d.id);
    else ogeYenile(d.liste, d.id);
    return !silindi;
  }

  /** Yazılan metni öğeye işler; değişmediyse hiçbir şey yapmaz. Silindiyse true. */
  function metniUygula(ctx, liste, o, a, ayar) {
    const bos = liste === 'satirlar' ? !a.metin && !a.saat && !o.saat : !a.metin;
    if (bos && !(ayar && ayar.bosKalsin)) {
      if (ctx.plan[liste].includes(o)) ctx.degistir(() => ctx.sil(liste, o.id));
      return true;
    }
    if (liste === 'satirlar') {
      const saat = a.saat || o.saat;
      let not = !!o.not;
      if (a.not) not = true;
      else if (o.not && String(o.metin).trim().startsWith('//')) not = false;
      if (a.metin !== o.metin || saat !== o.saat || not !== !!o.not) {
        ctx.degistir(() => {
          ctx.kopar(o);
          o.metin = a.metin;
          o.saat = saat;
          o.not = not;
        });
      }
    } else if (a.metin !== o.metin) {
      ctx.degistir(() => {
        ctx.kopar(o);
        o.metin = a.metin;
      });
    }
    return false;
  }

  function metinGirdi(e, ed) {
    if (!/[\r\n]/.test(ed.value)) {
      boyAyarla(ed);
      return;
    }
    const d = ui.duzen;
    if (!d || d.el !== ed) return;
    const yapistirma = e.inputType === 'insertFromPaste' || ed.value.split(/\r?\n/).length > 2;
    satirlaraBol(d, ed.value, yapistirma);
  }

  /** Enter ya da çok satırlı yapıştırma: yazılanı satırlara böler, sonraki satırda yazmaya devam eder. */
  function satirlaraBol(d, deger, yapistirma) {
    const ctx = baglam();
    const o = bul(ctx, d.liste, d.id);
    if (!o) return;
    const saatsiz = d.liste === 'ust';
    const ayir = m => (saatsiz ? { saat: null, metin: m.replace(/\s+/g, ' ').trim(), not: false } : DG.satirAyikla(m));
    let ilk;
    let yeniler;
    if (yapistirma) {
      const hepsi = DG.metniBol(deger, { saatsiz });
      if (!hepsi.length) {
        d.el.value = '';
        d.el.blur();
        return;
      }
      ilk = hepsi[0];
      yeniler = hepsi.slice(1);
    } else {
      const i = deger.search(/\r?\n/);
      const once = deger.slice(0, i);
      const sonra = deger.slice(i).replace(/^\r?\n/, '').replace(/[\r\n]+/g, ' ');
      if (!once.trim() && !sonra.trim() && !(d.liste === 'satirlar' && o.saat)) {
        // Boş satırda Enter: yazmayı bitir.
        d.el.value = '';
        d.el.blur();
        return;
      }
      if (!once.trim() && sonra.trim()) {
        // Satırın başında Enter: üstüne boş satır aç, bu satır yerinde kalsın.
        d.el.value = sonra;
        ui.duzen = null;
        metniUygula(ctx, d.liste, o, ayir(sonra));
        const yeni = ctx.yeni(d.liste, {});
        ctx.degistir(() => ctx.plan[d.liste].splice(ctx.plan[d.liste].indexOf(o), 0, yeni));
        elemanEkle(d.liste, yeni);
        duzenle(d.liste, yeni.id, 'metin', 0);
        ogeYenile(d.liste, d.id);
        return;
      }
      ilk = ayir(once);
      yeniler = [ayir(sonra)];
    }
    ui.duzen = null;
    const L = ctx.plan[d.liste];
    const eskiYer = L.indexOf(o);
    const silindi = metniUygula(ctx, d.liste, o, ilk);
    const yer = silindi ? Math.max(0, eskiYer) : L.indexOf(o) + 1;
    const eklenen = (yeniler.length ? yeniler : [{ saat: null, metin: '', not: false }])
      .map(y => ctx.yeni(d.liste, saatsiz ? { metin: y.metin } : { saat: y.saat, metin: y.metin, not: y.not }));
    ctx.degistir(() => L.splice(yer, 0, ...eklenen));
    eklenen.forEach(y => elemanEkle(d.liste, y));
    // Önce yeni satırda yazmaya geç, sonra eskisini kapat: odak hiç boşa düşmez, klavye kapanıp açılmaz.
    duzenle(d.liste, eklenen[eklenen.length - 1].id, 'metin', yapistirma ? 'son' : 0);
    if (silindi) elemaniKaldir(d.liste, d.id);
    else ogeYenile(d.liste, d.id);
  }

  function metinTus(e, ed) {
    if (!(e.key === 'Backspace' || e.keyCode === 8) || ed.value !== '') return;
    const d = ui.duzen;
    if (!d || d.el !== ed) return;
    const ctx = baglam();
    const o = bul(ctx, d.liste, d.id);
    if (!o || (d.liste === 'satirlar' && o.saat)) return;
    e.preventDefault();
    const L = ctx.plan[d.liste];
    const onceki = L[L.indexOf(o) - 1];
    ui.duzen = null;
    ctx.degistir(() => ctx.sil(d.liste, d.id));
    if (onceki) duzenle(d.liste, onceki.id, 'metin', 'son');
    elemaniKaldir(d.liste, d.id);
    if (!onceki) ed.blur();
  }

  /** Uygulama arka plana geçerken yazılmakta olanı kaybetmemek için. */
  function taslakKaydet() {
    const d = ui.duzen;
    if (!d || d.alan !== 'metin' || !d.el) return;
    const ctx = baglam();
    const o = bul(ctx, d.liste, d.id);
    const v = d.el.value.replace(/[\r\n]+/g, ' ');
    if (o && v.trim() && v !== o.metin) {
      ctx.degistir(() => {
        ctx.kopar(o);
        o.metin = v;
      });
    }
  }

  function yeniOge(liste, alan_) {
    bitir();
    const ctx = baglam();
    const o = ctx.yeni(liste, {});
    ctx.degistir(() => ctx.plan[liste].push(o));
    elemanEkle(liste, o);
    duzenle(liste, o.id, alan_ || 'metin', 0);
  }

  function dokunmaKonumu(e, yaziEl) {
    const m = yaziEl.querySelector('.metin');
    if (!m || !m.firstChild || !document.caretRangeFromPoint) return 'son';
    const r = document.caretRangeFromPoint(e.clientX, e.clientY);
    return r && r.startContainer === m.firstChild ? r.startOffset : 'son';
  }

  // ───────────── İşaretleme ─────────────

  function isaretle(liste, id) {
    const ctx = baglam();
    if (ctx.sablon) return;
    const o = bul(ctx, liste, id);
    if (!o) return;
    ctx.degistir(() => { o.bitti = !o.bitti; });
    const el = ogeEl(liste, id);
    if (el) {
      el.classList.toggle('bitti', o.bitti);
      const k = el.querySelector('button.kutu');
      if (k) k.setAttribute('aria-checked', String(o.bitti));
    }
    if (o.bitti) titret('kisa');
  }

  // ───────────── Katman: yaprak, çekmece, pencere, bildirim ─────────────

  const yigin = [];

  function katmanAc(tur, html, tikla, sinif) {
    const kat = document.getElementById('katman');
    const ortu = document.createElement('div');
    ortu.className = 'ortu';
    const el = document.createElement(tur === 'cekmece' ? 'nav' : 'div');
    el.className = tur + (sinif ? ' ' + sinif : '');
    el.setAttribute('role', 'dialog');
    el.innerHTML = (tur === 'yaprak' ? '<div class="tutamac"></div>' : '') + html;
    const kayit = { tur, el, ortu, kapaninca: null };
    const acilis = performance.now();
    // Açan dokunuşun artığı örtüye düşüp pencereyi hemen kapatmasın.
    ortu.addEventListener('click', () => { if (performance.now() - acilis > 300) katmanKapat(kayit); });
    if (tikla) el.addEventListener('click', e => tikla(e, el, kayit));
    kat.append(ortu, el);
    yigin.push(kayit);
    return kayit;
  }

  function katmanKapat(kayit) {
    const k = kayit || yigin[yigin.length - 1];
    if (!k) return false;
    const i = yigin.indexOf(k);
    if (i < 0) return false;
    yigin.splice(i, 1);
    k.el.classList.add('kapaniyor');
    k.ortu.classList.add('kapaniyor');
    setTimeout(() => {
      k.el.remove();
      k.ortu.remove();
    }, 190);
    if (k.kapaninca) k.kapaninca();
    return true;
  }

  function hepsiniKapat() {
    while (yigin.length) katmanKapat();
  }

  /** Seçenek listesi: [eylem, ikon, yazı, açıklama?, 'kirmizi'?] */
  function secenekler(liste) {
    return liste.map(([e, ikon, yazi, aciklama, sinif]) =>
      `<button class="secenek${sinif ? ' ' + sinif : ''}" data-secim="${e}">${ikon || ''}<span>${kac(yazi)}${aciklama ? `<small>${kac(aciklama)}</small>` : ''}</span></button>`).join('');
  }

  function menuAc(baslik, liste, sec) {
    katmanAc('yaprak', (baslik ? `<h2>${kac(baslik)}</h2>` : '') + secenekler(liste), (e, el, kayit) => {
      const b = e.target.closest('[data-secim]');
      if (!b) return;
      katmanKapat(kayit);
      sec(b.dataset.secim);
    });
  }

  function sor(baslik, metin, evet, tehlikeli) {
    return new Promise(coz => {
      let cevap = false;
      const k = katmanAc('pencere', `<h2>${kac(baslik)}</h2>${metin ? `<p>${kac(metin)}</p>` : ''}<div class="dugmeler"><button class="dugme" data-cevap="0">Vazgeç</button><button class="dugme ${tehlikeli ? 'tehlike' : 'ana'}" data-cevap="1">${kac(evet || 'Tamam')}</button></div>`,
        (e, el, kayit) => {
          const b = e.target.closest('[data-cevap]');
          if (!b) return;
          cevap = b.dataset.cevap === '1';
          katmanKapat(kayit);
        });
      k.kapaninca = () => coz(cevap);
    });
  }

  let bildirimZaman = null;
  function bildir(mesaj, eylem) {
    $$('.bildirim').forEach(b => b.remove());
    clearTimeout(bildirimZaman);
    const b = document.createElement('div');
    b.className = 'bildirim';
    b.setAttribute('role', 'status');
    b.innerHTML = kac(mesaj) + (eylem ? `<button>${kac(eylem.ad)}</button>` : '');
    if (eylem) {
      b.querySelector('button').addEventListener('click', () => {
        b.remove();
        eylem.fn();
      });
    }
    document.getElementById('katman').appendChild(b);
    bildirimZaman = setTimeout(() => {
      b.classList.add('gidiyor');
      setTimeout(() => b.remove(), 260);
    }, eylem ? 4500 : 2600);
  }

  // ───────────── Satır menüsü ─────────────

  function ogeMenusu(liste, id) {
    bitir();
    const ctx = baglam();
    const o = bul(ctx, liste, id);
    if (!o) return;
    const satirMi = liste === 'satirlar';
    const baslik = ((satirMi && o.saat ? o.saat + ' · ' : '') + (o.metin || '')).trim() || (satirMi ? 'Boş satır' : 'Boş iş');
    const sec = [];
    if (satirMi) {
      sec.push(['ustune', IKON.yukari, 'Üstüne satır ekle'], ['altina', IKON.asagi, 'Altına satır ekle']);
      sec.push(o.not ? ['kutulu', IKON.kutu, 'Onay kutulu satır yap'] : ['not', IKON.not, 'Not satırı yap', 'Kutusuz; başlık ya da açıklama için']);
      if (!ctx.sablon && !o.not && o.metin.trim()) sec.push(o.istisna ? ['istisna-sil', IKON.kose, 'İstisnayı sil'] : ['istisna', IKON.kose, 'İstisna yaz']);
      sec.push(['usttasi', IKON.tasi, 'Saatsiz işlere taşı']);
    } else {
      sec.push(['tabloya', IKON.tasi, 'Tabloya taşı', 'Saatli plana, en alta']);
    }
    sec.push(['sil', IKON.cop, satirMi ? 'Satırı sil' : 'İşi sil', '', 'kirmizi']);
    menuAc(baslik.length > 60 ? baslik.slice(0, 58) + '…' : baslik, sec, s => ogeMenusuSecim(liste, id, s));
  }

  function ogeMenusuSecim(liste, id, s) {
    const ctx = baglam();
    const o = bul(ctx, liste, id);
    if (!o) return;
    const L = ctx.plan[liste];
    if (s === 'ustune' || s === 'altina') {
      const yeni = ctx.yeni('satirlar', {});
      ctx.degistir(() => L.splice(L.indexOf(o) + (s === 'altina' ? 1 : 0), 0, yeni));
      yerindeCiz();
      duzenle('satirlar', yeni.id, 'metin', 0);
    } else if (s === 'not' || s === 'kutulu') {
      ctx.degistir(() => {
        ctx.kopar(o);
        o.not = s === 'not';
      });
      ogeYenile(liste, id);
    } else if (s === 'istisna') {
      duzenle(liste, id, 'istisna');
    } else if (s === 'istisna-sil') {
      ctx.degistir(() => { o.istisna = null; });
      ogeYenile(liste, id);
    } else if (s === 'usttasi' || s === 'tabloya') {
      const hedef = s === 'usttasi' ? 'ust' : 'satirlar';
      const yeni = ctx.yeni(hedef, hedef === 'ust' ? { metin: o.metin } : { metin: o.metin });
      if (o.bitti && !ctx.sablon) yeni.bitti = true;
      ctx.degistir(() => {
        ctx.sil(liste, id);
        ctx.plan[hedef].push(yeni);
      });
      yerindeCiz();
      bildir(hedef === 'ust' ? 'Saatsiz işlere taşındı.' : 'Tablonun sonuna taşındı.');
    } else if (s === 'sil') {
      const yer = L.indexOf(o);
      let silinen = null;
      ctx.degistir(() => { silinen = ctx.sil(liste, id); });
      yerindeCiz();
      bildir(liste === 'satirlar' ? 'Satır silindi.' : 'İş silindi.', {
        ad: 'Geri al',
        fn: () => {
          const c = baglam();
          c.degistir(() => {
            c.plan[liste].splice(Math.min(yer, c.plan[liste].length), 0, silinen);
            if (!c.sablon && silinen && silinen.k) c.plan.gizli = c.plan.gizli.filter(x => x !== silinen.k);
          });
          yerindeCiz();
        },
      });
    }
  }

  // ───────────── Gün menüsü ─────────────

  function gunMenusu() {
    bitir();
    const v = gunVerisi();
    const sec = [];
    if (v.rutin) {
      sec.push(['rutin-ac', IKON.rutin, 'Rutini düzenle', DG.rutinAdi(v.rutin) + ' · ' + DG.rutinDonemi(v.rutin, bugun())]);
      sec.push(['rutin-guncelle', IKON.guncelle, 'Rutini bu plana göre güncelle', 'Bu günde yaptığın değişiklikler sonraki günlere de geçer']);
      sec.push(['rutin-bitir', IKON.bayrak, 'Rutin bu günden sonra bitsin']);
    } else {
      sec.push(['rutin-yap', IKON.rutin, 'Bu planı rutin yap', 'Seçtiğin günlerde bu plan kendiliğinden gelsin']);
    }
    sec.push(['sirala', IKON.sirala, 'Saate göre sırala']);
    sec.push(['kopyala', IKON.kopya, 'Başka bir günün planını getir']);
    sec.push(['bosalt', IKON.silgi, 'Bu günü boşalt', v.rutin ? 'Rutin bu güne gelmez' : '', 'kirmizi']);
    const y = DG.tarihYazisi(ui.tarih, bugun());
    menuAc(`${y.gunAy} ${y.haftaGunu}`, sec, gunMenusuSecim);
  }

  async function gunMenusuSecim(s) {
    const t = ui.tarih;
    const v = gunVerisi();
    if (s === 'rutin-ac' && v.rutin) {
      rutinAc(v.rutin.id);
    } else if (s === 'rutin-yap') {
      rutinYaprak({ kaynak: t });
    } else if (s === 'rutin-guncelle' && v.rutin) {
      if (!v.kayitli) {
        bildir('Bu gün zaten rutinle aynı.');
        return;
      }
      if (!await sor('Rutin güncellensin mi?', 'Bu günün planı rutinin yeni hali olur. Bugünden sonraki günler bu planla gelir; o günlerde kendin yaptığın değişiklikler yerinde kalır.', 'Güncelle')) return;
      DG.rutiniGundenGuncelle(durum, t, bugun());
      ui.rutinSurumu++;
      kaydet();
      yerindeCiz();
      bildir('Rutin güncellendi.');
    } else if (s === 'rutin-bitir' && v.rutin) {
      const y = DG.tarihYazisi(t, bugun());
      if (!await sor('Rutin bitsin mi?', `“${DG.rutinAdi(v.rutin)}” ${y.gunAy} ${y.haftaGunu} gününden sonra gelmez. Bu gün ve öncesi olduğu gibi kalır.`, 'Bitir')) return;
      if (!durum.gunler[t]) durum.gunler[t] = v.gun;
      v.rutin.bit = t;
      rutinlerDegisti();
      yerindeCiz();
      bildir('Rutin bitti; sonraki günlere gelmeyecek.');
    } else if (s === 'sirala') {
      const ctx = baglam();
      ctx.degistir(() => saateGoreDiz(ctx));
      yerindeCiz();
    } else if (s === 'kopyala') {
      takvimAc('kopyala');
    } else if (s === 'bosalt') {
      if (!await sor('Bu gün boşaltılsın mı?', v.rutin ? 'Bu günün bütün satırları silinir ve rutin bu güne gelmez.' : 'Bu günün bütün satırları silinir.', 'Boşalt', true)) return;
      const eski = durum.gunler[t] ? JSON.parse(JSON.stringify(durum.gunler[t])) : null;
      const g = DG.bosGun();
      g.rutinsiz = !!v.rutin;
      durum.gunler[t] = g;
      kaydet();
      yerindeCiz();
      bildir('Gün boşaltıldı.', {
        ad: 'Geri al',
        fn: () => {
          if (eski) durum.gunler[t] = eski;
          else delete durum.gunler[t];
          ui.sanal = null;
          kaydet();
          yerindeCiz();
        },
      });
    }
  }

  /** Satırları saate göre dizer. Rutinden gelen satırların birbirine göre sırası değiştiyse o gün için bağları kopar. */
  function saateGoreDiz(ctx) {
    const once = ctx.plan.satirlar.filter(x => x.k).map(x => x.id).join();
    ctx.plan.satirlar = DG.saateGoreSirala(ctx.plan.satirlar);
    const sonra = ctx.plan.satirlar.filter(x => x.k).map(x => x.id).join();
    if (once !== sonra) ctx.plan.satirlar.forEach(x => ctx.kopar(x));
  }

  /** Başka bir günün planını bu güne getirir (işaretsiz, bu güne ait satırlar olarak). */
  async function planiGetir(kaynak) {
    const t = ui.tarih;
    if (kaynak === t) return;
    const k = DG.gunGetir(durum, kaynak).gun;
    if (!k.ust.some(DG.isDolu) && !k.satirlar.some(DG.satirDolu)) {
      bildir('O günde plan yok.');
      return;
    }
    const v = gunVerisi();
    const dolu = v.gun.ust.some(DG.isDolu) || v.gun.satirlar.some(DG.satirDolu);
    let yerine = true;
    if (dolu) {
      const secim = await new Promise(coz => {
        let c = null;
        const kayit = katmanAc('pencere', '<h2>Plan nereye gelsin?</h2><p>Bu günde zaten plan var.</p><div class="dugmeler"><button class="dugme" data-c="sonuna">Sonuna ekle</button><button class="dugme ana" data-c="yerine">Yerine koy</button></div>',
          (e, el, ky) => {
            const b = e.target.closest('[data-c]');
            if (!b) return;
            c = b.dataset.c;
            katmanKapat(ky);
          });
        kayit.kapaninca = () => coz(c);
      });
      if (!secim) return;
      yerine = secim === 'yerine';
    }
    const ust = k.ust.filter(DG.isDolu).map(o => DG.yeniIs({ metin: o.metin }));
    const satirlar = k.satirlar.filter(DG.satirDolu).map(s => DG.yeniSatir({ saat: s.saat, metin: s.metin, not: s.not }));
    if (yerine) {
      const g = DG.bosGun();
      g.rutinsiz = !!v.rutin;
      g.ust = ust;
      g.satirlar = satirlar;
      durum.gunler[t] = g;
      kaydet();
    } else {
      const ctx = baglam();
      ctx.degistir(() => {
        ctx.plan.ust.push(...ust);
        ctx.plan.satirlar.push(...satirlar);
      });
    }
    yerindeCiz();
    const y = DG.tarihYazisi(kaynak, bugun());
    bildir(`${y.gunAy} gününün planı getirildi.`);
  }

  // ───────────── Gün değiştirme ve takvim ─────────────

  function gunGit(t, yon) {
    bitir();
    hepsiniKapat();
    ui.tarih = t;
    ui.sanal = null;
    if (ui.ekran !== 'gun') {
      ui.ekran = 'gun';
      ustCiz();
    }
    alanCiz(yon > 0 ? 'giris-ileri' : yon < 0 ? 'giris-geri' : 'giris');
    alan().scrollTop = 0;
  }

  function takvimAc(amac) {
    bitir();
    ui.takvimAy = ui.tarih.slice(0, 7);
    ui.takvimAmac = amac || 'git';
    const k = katmanAc('yaprak', '<div class="takvim-ic"></div>', (e, el, kayit) => {
      const gun = e.target.closest('[data-tarih]');
      const b = e.target.closest('[data-eylem]');
      if (gun) {
        katmanKapat(kayit);
        if (ui.takvimAmac === 'kopyala') planiGetir(gun.dataset.tarih);
        else gunGit(gun.dataset.tarih, Math.sign(DG.gunFarki(ui.tarih, gun.dataset.tarih)));
      } else if (b && (b.dataset.eylem === 'ay-geri' || b.dataset.eylem === 'ay-ileri')) {
        const [yy, mm] = ui.takvimAy.split('-').map(Number);
        const d = new Date(yy, mm - 1 + (b.dataset.eylem === 'ay-ileri' ? 1 : -1), 1, 12);
        ui.takvimAy = DG.tarihStr(d).slice(0, 7);
        takvimCiz(el);
      } else if (b && b.dataset.eylem === 'takvim-bugun') {
        katmanKapat(kayit);
        if (ui.takvimAmac === 'kopyala') planiGetir(bugun());
        else gunGit(bugun(), Math.sign(DG.gunFarki(ui.tarih, bugun())));
      }
    }, 'takvim');
    takvimCiz(k.el);
  }

  function takvimCiz(el) {
    const [y, m] = ui.takvimAy.split('-').map(Number);
    const ilk = DG.haftaGunu(ui.takvimAy + '-01');
    const n = DG.aydakiGunSayisi(y, m - 1);
    const b = bugun();
    let h = `<div class="takvim-ust"><button class="kucuk-ikon" data-eylem="ay-geri" aria-label="Önceki ay">${IKON.sol}</button><h2>${DG.AYLAR[m - 1]} ${y}</h2><button class="kucuk-ikon" data-eylem="ay-ileri" aria-label="Sonraki ay">${IKON.sag}</button></div>`;
    if (ui.takvimAmac === 'kopyala') h += '<p class="aciklama">Planını bu güne getireceğin günü seç.</p>';
    h += '<div class="takvim-izgara">' + DG.GUN_KISA.map(g => `<div class="hg">${g}</div>`).join('');
    for (let i = 1; i < ilk; i++) h += '<span></span>';
    for (let g = 1; g <= n; g++) {
      const t = ui.takvimAy + '-' + (g < 10 ? '0' : '') + g;
      const oz = DG.gunOzeti(durum, t);
      const c = ['takvim-gun'];
      if (t === b) c.push('bugun');
      if (t === ui.tarih && ui.takvimAmac !== 'kopyala') c.push('secili');
      if (oz.toplam) c.push(oz.biten === oz.toplam ? 'tamam' : 'dolu');
      h += `<button class="${c.join(' ')}" data-tarih="${t}">${g}${oz.toplam ? '<i></i>' : ''}</button>`;
    }
    h += `</div><div class="takvim-alt"><span class="soluk">nokta: plan var · tik: hepsi bitti</span><button class="dugme" data-eylem="takvim-bugun">Bugün</button></div>`;
    el.querySelector('.takvim-ic').innerHTML = h;
  }

  // ───────────── Çekmece ve ekranlar ─────────────

  const yeniSurumVar = () => durum.gorulenSurum !== SURUM;

  function cekmeceAc() {
    bitir();
    const oge = (eylem, ikon, yazi, ek, sinif) => `<button class="cekmece-oge${sinif ? ' ' + sinif : ''}" data-eylem="${eylem}">${ikon}<span>${kac(yazi)}</span>${ek || ''}</button>`;
    const yakinda = '<span class="etiket">yakında</span>';
    const h = '<div class="cekmece-baslik">DoluGün</div><div class="cekmece-bolum">PLANLAR</div>'
      + oge('git-gun', IKON.gun, 'Günlük plan', '', ui.ekran === 'gun' ? 'secili' : '')
      + oge('yakinda', IKON.hafta, 'Haftalık plan', yakinda, 'pasif')
      + oge('yakinda', IKON.ay, 'Aylık plan', yakinda, 'pasif')
      + oge('yakinda', IKON.yil, 'Yıllık plan', yakinda, 'pasif')
      + '<div class="cekmece-bolum"></div>'
      + oge('git-rutinler', IKON.rutin, 'Rutinler', '', ui.ekran === 'rutinler' || ui.ekran === 'rutin' ? 'secili' : '')
      + oge('git-ayarlar', IKON.ayar, 'Ayarlar', '', ui.ekran === 'ayarlar' ? 'secili' : '')
      + oge('git-yenilikler', IKON.yildiz, 'Yenilikler', yeniSurumVar() ? '<i class="yeni-nokta"></i>' : '', ui.ekran === 'yenilikler' ? 'secili' : '')
      + oge('git-yardim', IKON.soru, 'Nasıl kullanılır?', '', ui.ekran === 'yardim' ? 'secili' : '')
      + `<div class="cekmece-alt">Sürüm ${kac(surumAdi())} · SRA Atölye</div>`;
    katmanAc('cekmece', h, (e, el, kayit) => {
      const b = e.target.closest('[data-eylem]');
      if (!b) return;
      const ey = b.dataset.eylem;
      if (ey === 'yakinda') {
        bildir('Haftalık, aylık ve yıllık planlar yakında geliyor.');
        return;
      }
      katmanKapat(kayit);
      if (ey === 'git-gun') ekranAc('gun');
      else ekranAc(ey.slice(4));
    });
  }

  function ekranAc(ekran) {
    bitir();
    hepsiniKapat();
    ui.ekran = ekran;
    if (ekran === 'yenilikler' && yeniSurumVar()) {
      durum.gorulenSurum = SURUM;
      kaydet();
    }
    ciz('giris');
    alan().scrollTop = 0;
  }

  function rutinAc(id) {
    ui.rutinId = id;
    ekranAc('rutin');
  }

  // ───────────── Rutinler ─────────────

  function rutinlerHTML() {
    const b = bugun();
    let h = '';
    if (!durum.rutinler.length) {
      h += '<div class="duz soluk">Henüz rutin yok.</div>'
        + '<div class="duz soluk">Bir günün planını rutin yapmak için o günde ⋯ menüsünden “Bu planı rutin yap”ı seç. Rutin, seçtiğin günlerde kendiliğinden gelir.</div>';
    }
    const sirali = durum.rutinler.slice().sort((x, y) => (x.bit && x.bit < b) - (y.bit && y.bit < b) || (y.olusma || 0) - (x.olusma || 0));
    for (const r of sirali) {
      const bitti = r.bit && r.bit < b;
      const satir = r.plan.satirlar.filter(DG.satirDolu).length + r.plan.ust.filter(DG.isDolu).length;
      h += `<button class="rutin-kart" data-eylem="rutin-ac" data-rutin="${kac(r.id)}"><span><span class="ad">${kac(DG.rutinAdi(r))}${bitti ? ' <span class="soluk">(bitti)</span>' : ''}</span>`
        + `<span class="bilgi">${kac(DG.gunlerYazisi(r.gunler))} · ${kac(DG.rutinDonemi(r, b))} · ${satir} satır</span></span>${IKON.sag}</button>`;
    }
    h += `<div><button class="metin-dugme" data-eylem="rutin-yeni">${IKON.arti}Yeni rutin</button></div>`;
    return h;
  }

  function rutinHTML() {
    const r = DG.rutinBul(durum, ui.rutinId);
    if (!r) return '<div class="duz soluk">Bu rutin silinmiş.</div>';
    const b = bugun();
    let h = `<input class="ad-girdisi" data-alan="rutin-ad" maxlength="60" enterkeyhint="done" placeholder="${kac(DG.gunlerYazisi(r.gunler))} (ad ver)" value="${kac(r.ad)}">`;
    h += '<div class="secim-satiri gunler">' + [1, 2, 3, 4, 5, 6, 7].map(g =>
      `<button class="cip${r.gunler.includes(g) ? ' secili' : ''}" data-eylem="rutin-gun" data-gun="${g}" aria-pressed="${r.gunler.includes(g)}">${DG.GUN_KISA[g - 1]}</button>`).join('') + '</div>';
    h += `<div class="duz soluk">${kac(DG.rutinDonemi(r, b))} · <button class="metin-dugme" data-eylem="rutin-donem">değiştir</button></div>`;
    h += '<div class="duz soluk">Bu plan seçili günlere kendiliğinden gelir.</div>';
    h += planHTML(baglam());
    h += '<div class="bosluk"></div>';
    h += `<div><button class="metin-dugme" data-eylem="rutin-sirala">${IKON.sirala}Saate göre sırala</button></div>`;
    h += `<div><button class="metin-dugme kirmizi" data-eylem="rutin-sil">${IKON.cop}Rutini sil</button></div>`;
    return h;
  }

  /**
   * Rutin kurma / dönem değiştirme yaprağı.
   * ayar: { kaynak?: tarih, rutin?: rutin (dönem değiştirme) }
   */
  function rutinYaprak(ayar) {
    const r = ayar.rutin || null;
    const bas0 = r ? r.bas : ayar.kaynak || bugun();
    const f = {
      ad: '',
      gunler: r ? r.gunler.slice() : [1, 2, 3, 4, 5, 6, 7],
      bas: bas0,
      tur: r && r.bit ? 'tarih' : 'surekli',
      bit: r && r.bit ? r.bit : DG.gunEkle(bas0, 29),
      kez: 30,
    };
    const yeni = !r;
    const bitis = () => (f.tur === 'surekli' ? null : f.tur === 'tarih' ? f.bit : DG.kezdenBitis(f.gunler, f.bas, Math.max(1, f.kez | 0)));
    const ozet = () => {
      if (!f.gunler.length) return 'En az bir gün seç.';
      const bit = bitis();
      if (bit && bit < f.bas) return 'Bitiş, başlangıçtan önce olamaz.';
      let m = `${DG.gunlerYazisi(f.gunler)}, ${DG.rutinDonemi({ bas: f.bas, bit }, bugun())}`;
      if (bit) m += ` (${DG.kezSay(f.gunler, f.bas, bit)} kez)`;
      const cakisan = durum.rutinler.filter(x => x !== r && x.gunler.some(g => f.gunler.includes(g)) && (!x.bit || x.bit >= f.bas) && (!bit || x.bas <= bit));
      if (cakisan.length) m += `. Bazı günler “${DG.rutinAdi(cakisan[0])}” rutininde de var; o günlerde en son başlayan rutin geçerli olur.`;
      return m;
    };
    const gecerli = () => f.gunler.length && !(bitis() && bitis() < f.bas);
    const ciz_ = el => {
      el.querySelector('.form').innerHTML = (yeni ? '<h2>Bu planı rutin yap</h2><p class="aciklama">Seçtiğin günlerde bu plan kendiliğinden gelir. Bir günde yaptığın değişiklik yalnız o günü etkiler.</p>'
        + `<label class="alan-etiketi" for="r-ad">Adı (isteğe bağlı)</label><input class="girdi" id="r-ad" data-f="ad" maxlength="60" placeholder="${kac(DG.gunlerYazisi(f.gunler))}" value="${kac(f.ad)}">`
        + '<span class="alan-etiketi">Günler</span><div class="gun-cipleri">' + [1, 2, 3, 4, 5, 6, 7].map(g => `<button class="cip${f.gunler.includes(g) ? ' secili' : ''}" data-gun="${g}">${DG.GUN_KISA[g - 1]}</button>`).join('') + '</div>'
        + '<div class="hizli"><button data-hizli="7">Her gün</button><button data-hizli="5">Hafta içi</button><button data-hizli="2">Hafta sonu</button></div>'
        : '<h2>Rutinin dönemi</h2>')
        + `<label class="alan-etiketi" for="r-bas">Başlangıç</label><input class="girdi" type="date" id="r-bas" data-f="bas" value="${f.bas}">`
        + '<span class="alan-etiketi">Bitiş</span><div class="bolumlu">'
        + [['surekli', 'Sürekli'], ['tarih', 'Tarihe kadar'], ['kez', 'Kaç kez']].map(([k, a]) => `<button data-tur="${k}" class="${f.tur === k ? 'secili' : ''}">${a}</button>`).join('') + '</div>'
        + (f.tur === 'tarih' ? `<div class="bitis-ayari"><input class="girdi" type="date" data-f="bit" min="${f.bas}" value="${f.bit}"></div>` : '')
        + (f.tur === 'kez' ? `<div class="bitis-ayari"><input class="girdi dar" type="number" inputmode="numeric" min="1" max="999" data-f="kez" value="${f.kez}"><span>kez gelsin</span></div>` : '')
        + `<p class="ozet">${kac(ozet())}</p>`
        + `<div class="dugmeler"><button class="dugme" data-eylem="vazgec">Vazgeç</button><button class="dugme ana" data-eylem="kaydet"${gecerli() ? '' : ' disabled'}>${yeni ? 'Rutin yap' : 'Kaydet'}</button></div>`;
    };
    const k = katmanAc('yaprak', '<div class="form"></div>', (e, el, kayit) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.gun) {
        const g = +b.dataset.gun;
        f.gunler = f.gunler.includes(g) ? f.gunler.filter(x => x !== g) : f.gunler.concat(g).sort();
      } else if (b.dataset.hizli) {
        f.gunler = { 7: [1, 2, 3, 4, 5, 6, 7], 5: [1, 2, 3, 4, 5], 2: [6, 7] }[b.dataset.hizli];
      } else if (b.dataset.tur) {
        f.tur = b.dataset.tur;
      } else if (b.dataset.eylem === 'vazgec') {
        katmanKapat(kayit);
        return;
      } else if (b.dataset.eylem === 'kaydet') {
        if (!gecerli()) return;
        katmanKapat(kayit);
        rutinKaydet(f, bitis(), ayar);
        return;
      } else {
        return;
      }
      ciz_(el);
    });
    k.el.addEventListener('input', e => {
      const a = e.target.dataset.f;
      if (!a) return;
      if (a === 'kez') f.kez = Math.max(1, Math.min(999, parseInt(e.target.value, 10) || 1));
      else if (a === 'bas' || a === 'bit') { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) f[a] = e.target.value; }
      else f[a] = e.target.value;
      const o = k.el.querySelector('.ozet');
      if (o) o.textContent = ozet();
      const kd = k.el.querySelector('[data-eylem="kaydet"]');
      if (kd) kd.disabled = !gecerli();
      if (a === 'bas' && f.tur === 'tarih') {
        const bi = k.el.querySelector('[data-f="bit"]');
        if (bi) bi.min = f.bas;
      }
    });
    ciz_(k.el);
  }

  function rutinKaydet(f, bit, ayar) {
    const b = bugun();
    if (ayar.rutin) {
      const r = ayar.rutin;
      r.bas = f.bas;
      r.bit = bit;
      rutinlerDegisti();
      yerindeCiz();
      bildir('Rutinin dönemi değişti.');
      return;
    }
    const kaynak = ayar.kaynak || null;
    if (kaynak && !durum.gunler[kaynak] && ui.tarih === kaynak) {
      const v = gunVerisi();
      if (v.gun.ust.length || v.gun.satirlar.length) durum.gunler[kaynak] = v.gun;
    }
    const r = DG.rutinKur(durum, { ad: f.ad, gunler: f.gunler, bas: f.bas, bit }, kaynak && durum.gunler[kaynak] ? kaynak : null, b);
    ui.rutinSurumu++;
    kaydet();
    if (!r.plan.satirlar.length && !r.plan.ust.length) {
      rutinAc(r.id);
      bildir('Rutin kuruldu. Planını buraya yaz.');
    } else {
      yerindeCiz();
      bildir(`Rutin kuruldu: ${DG.gunlerYazisi(r.gunler)}.`);
    }
  }

  // ───────────── Ayarlar, yedek, yenilikler, yardım ─────────────

  function ayarlarHTML() {
    const a = durum.ayarlar;
    const cip = (eylem, deger, yazi, secili) => `<button class="cip${secili ? ' secili' : ''}" data-eylem="${eylem}" data-deger="${deger}" aria-pressed="${secili}">${yazi}</button>`;
    return '<div class="ara-baslik">GÖRÜNÜM</div>'
      + `<div class="secim-satiri">${cip('tema', 'acik', 'Açık kâğıt', a.tema === 'acik')}${cip('tema', 'koyu', 'Koyu kâğıt', a.tema === 'koyu')}</div>`
      + '<div class="ara-baslik">YAZI BOYUTU</div>'
      + `<div class="secim-satiri">${[['kucuk', 'Küçük'], ['orta', 'Orta'], ['buyuk', 'Büyük'], ['cokbuyuk', 'Çok büyük']].map(([d, y]) => cip('boyut', d, y, a.boyut === d)).join('')}</div>`
      + '<div class="bosluk"></div><div class="ara-baslik">YEDEK</div>'
      + '<div class="duz soluk">Kayıtlar yalnız bu telefonda durur. Telefon değiştirmeden ya da uygulamayı silmeden önce yedek al.</div>'
      + `<div><button class="metin-dugme" data-eylem="yedek-al">${IKON.indir}Yedek dosyası kaydet</button></div>`
      + `<div><button class="metin-dugme" data-eylem="yedek-yukle">${IKON.yukle}Yedekten geri yükle</button></div>`
      + '<div class="bosluk"></div>'
      + `<div class="duz soluk">DoluGün ${kac(surumAdi())} · SRA Atölye</div>`;
  }

  function yeniliklerHTML() {
    let h = '';
    for (const y of YENILIKLER) {
      h += `<div class="yenilik-surum"><b>${kac(y.surum)}</b><span>${kac(y.tarih)}</span></div>`;
      h += y.maddeler.map(m => `<div class="madde"><span>${kac(m)}</span></div>`).join('');
      h += '<div class="bosluk"></div>';
    }
    return h;
  }

  function yardimHTML() {
    return YARDIM.map(([b, m]) => `<div class="madde"><span><b>${kac(b)}:</b> ${kac(m).replace('[', '<span class="k-yazi">[</span>')}</span></div>`).join('');
  }

  function yedekAl() {
    const metin = DG.yedekYaz(durum, simdi());
    const ad = `DoluGun-yedek-${bugun()}.json`;
    if (android && typeof android.yedekKaydet === 'function') {
      kopru('yedekKaydet', metin, ad);
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([metin], { type: 'application/json' }));
    a.download = ad;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
    bildir('Yedek dosyası indirildi.');
  }

  function yedekYukle() {
    if (android && typeof android.yedekAc === 'function') {
      kopru('yedekAc');
      return;
    }
    const g = document.createElement('input');
    g.type = 'file';
    g.accept = '.json,application/json';
    g.addEventListener('change', () => {
      const f = g.files && g.files[0];
      if (!f) return;
      f.text().then(window.doluGunYedekGeldi);
    });
    g.click();
  }

  window.doluGunYedekSonuc = function (sonuc) {
    const m = {
      kaydedildi: 'Yedek dosyası kaydedildi.',
      hata: 'Yedek dosyası kaydedilemedi.',
      okunamadi: 'Dosya okunamadı.',
      acilamadi: 'Dosya penceresi açılamadı.',
    }[sonuc];
    if (m) bildir(m);
  };

  window.doluGunYedekGeldi = async function (metin) {
    let yeni;
    try {
      yeni = DG.yedekOku(metin);
    } catch (e) {
      bildir(e.message);
      return;
    }
    const gun = Object.keys(yeni.gunler).length;
    if (!await sor('Yedek yüklensin mi?', `Yedekte ${gun} gün ve ${yeni.rutinler.length} rutin var. Şimdiki kayıtların yerine geçer; şimdiki kayıtlar silinir.`, 'Yükle', true)) return;
    yeni.gorulenSurum = durum.gorulenSurum;
    durum = yeni;
    ui.sanal = null;
    ui.rutinSurumu++;
    kaydet();
    gorunumUygula();
    ciz();
    bildir('Yedek yüklendi.');
  };

  // ───────────── Dokunuşlar ─────────────

  // Sürükleme ya da kaydırma bitince hemen ardından gelen tıklama yutulur (yanlışlıkla satır açılmasın).
  // Böyle tıklamalar parmak kalkar kalkmaz gelir; sonraki gerçek dokunuş hiç bu kadar çabuk olmaz.
  let yutSonu = 0;
  function tiklamayiYut() {
    yutSonu = performance.now() + 150;
  }

  function alanTikla(e) {
    if (performance.now() < yutSonu) {
      yutSonu = 0;
      e.preventDefault();
      return;
    }
    if (e.target.closest('.yazac, .i-metin[contenteditable], .ad-girdisi')) return;
    const b = e.target.closest('[data-eylem]');
    if (!b || !alan().contains(b)) {
      if (ui.duzen && !e.target.closest('.yazac')) {
        const el = ui.duzen.el;
        bitir();
        if (el) el.blur();
      }
      return;
    }
    const ey = b.dataset.eylem;
    const og = b.closest('[data-id]');
    const liste = og && og.dataset.liste;
    const id = og && og.dataset.id;
    switch (ey) {
      case 'isaretle': bitir(); isaretle(liste, id); break;
      case 'yaz': if (!e.target.closest('.yazac')) duzenle(liste, id, 'metin', dokunmaKonumu(e, b)); break;
      case 'saat': if (!e.target.closest('.yazac')) duzenle(liste, id, 'saat'); break;
      case 'istisna': if (!e.target.closest('[contenteditable]')) duzenle(liste, id, 'istisna'); break;
      case 'hat': ogeMenusu(liste, id); break;
      case 'ust-ekle': yeniOge('ust'); break;
      case 'satir-ekle': yeniOge('satirlar', e.target.closest('[data-alan="saat"]') ? 'saat' : 'metin'); break;
      case 'takvim': takvimAc(); break;
      case 'onceki': gunGit(DG.gunEkle(ui.tarih, -1), -1); break;
      case 'sonraki': gunGit(DG.gunEkle(ui.tarih, 1), 1); break;
      case 'bugune': gunGit(bugun(), Math.sign(DG.gunFarki(ui.tarih, bugun()))); break;
      case 'gun-menu': gunMenusu(); break;
      case 'rutin-ac': rutinAc(b.dataset.rutin); break;
      case 'rutin-yeni': bitir(); rutinYaprak({ kaynak: null }); break;
      case 'rutin-gun': rutinGunu(+b.dataset.gun); break;
      case 'rutin-donem': bitir(); rutinYaprak({ rutin: DG.rutinBul(durum, ui.rutinId) }); break;
      case 'rutin-sirala': {
        const ctx = baglam();
        ctx.degistir(() => { ctx.plan.satirlar = DG.saateGoreSirala(ctx.plan.satirlar); });
        yerindeCiz();
        break;
      }
      case 'rutin-sil': rutinSilSor(); break;
      case 'tema': durum.ayarlar.tema = b.dataset.deger; gorunumUygula(); kaydet(); yerindeCiz(); break;
      case 'boyut': durum.ayarlar.boyut = b.dataset.deger; gorunumUygula(); kaydet(); yerindeCiz(); break;
      case 'yedek-al': yedekAl(); break;
      case 'yedek-yukle': yedekYukle(); break;
      default: break;
    }
  }

  function rutinGunu(g) {
    const r = DG.rutinBul(durum, ui.rutinId);
    if (!r) return;
    if (r.gunler.includes(g) && r.gunler.length === 1) {
      bildir('En az bir gün seçili kalmalı.');
      return;
    }
    r.gunler = r.gunler.includes(g) ? r.gunler.filter(x => x !== g) : r.gunler.concat(g).sort((a, b) => a - b);
    rutinlerDegisti();
    yerindeCiz();
  }

  async function rutinSilSor() {
    bitir();
    const r = DG.rutinBul(durum, ui.rutinId);
    if (!r) return;
    if (!await sor('Rutin silinsin mi?', `“${DG.rutinAdi(r)}” silinir. Bugünkü plan yerinde kalır; yarından itibaren günlere bu rutin gelmez.`, 'Sil', true)) return;
    DG.rutinSil(durum, r.id, bugun());
    ui.rutinSurumu++;
    kaydet();
    ekranAc('rutinler');
    bildir('Rutin silindi.');
  }

  function ustTikla(e) {
    const b = e.target.closest('[data-eylem]');
    if (!b) return;
    const ey = b.dataset.eylem;
    if (ey === 'cekmece') cekmeceAc();
    else if (ey === 'takvim') takvimAc();
    else if (ey === 'geri') window.doluGunGeri();
  }

  // Basılı tutma (sürükleme, satır menüsü) ve sağa sola kaydırma (gün değiştirme).
  let dokunus = null;

  function basildi(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (dokunus) return;
    const editorde = !!e.target.closest('textarea, input, [contenteditable="plaintext-only"], [contenteditable="true"]');
    // Yazarken başka yere dokunulunca klavye kapanıp açılmasın: odağı koru, geçişi tıklama yapsın.
    if (ui.duzen && !editorde) e.preventDefault();
    const og = e.target.closest('.satir[data-id], .is[data-id]');
    dokunus = { x: e.clientX, y: e.clientY, pid: e.pointerId, hal: 'bekle', dx: 0, dy: 0, oge: null, zaman: null };
    if (og && !editorde && !e.target.closest('.kutu, .kose, .istisna') && (ui.ekran === 'gun' || ui.ekran === 'rutin')) {
      dokunus.oge = og;
      dokunus.zaman = setTimeout(uzunBasma, 430);
    }
  }

  function kipirdadi(e) {
    const d = dokunus;
    if (!d || e.pointerId !== d.pid) return;
    d.dx = e.clientX - d.x;
    d.dy = e.clientY - d.y;
    d.sonY = e.clientY;
    if (d.hal === 'surukle') {
      surukle();
      return;
    }
    if (d.hal === 'bekle' && (Math.abs(d.dx) > 9 || Math.abs(d.dy) > 9)) {
      clearTimeout(d.zaman);
      if (ui.ekran === 'gun' && !yigin.length && Math.abs(d.dx) > Math.abs(d.dy) * 1.6) {
        d.hal = 'kaydir';
        if (ui.duzen) {
          const el = ui.duzen.el;
          bitir();
          if (el) el.blur();
        }
      } else {
        d.hal = 'serbest';
      }
    }
    if (d.hal === 'kaydir') {
      const k = $('#alan > .kagit');
      if (k) {
        k.style.transform = `translateX(${d.dx * 0.4}px)`;
        k.style.opacity = String(1 - Math.min(Math.abs(d.dx) / 700, 0.35));
      }
    }
  }

  function birakildi(e, iptal) {
    const d = dokunus;
    if (!d || e.pointerId !== d.pid) return;
    clearTimeout(d.zaman);
    dokunus = null;
    if (d.hal === 'surukle') {
      surukleBitir(d, iptal);
    } else if (d.hal === 'kaydir') {
      const k = $('#alan > .kagit');
      if (k) {
        k.style.transform = '';
        k.style.opacity = '';
      }
      tiklamayiYut();
      if (!iptal && Math.abs(d.dx) > 70) gunGit(DG.gunEkle(ui.tarih, d.dx < 0 ? 1 : -1), d.dx < 0 ? 1 : -1);
    }
  }

  function uzunBasma() {
    const d = dokunus;
    if (!d || d.hal !== 'bekle' || !d.oge || !d.oge.isConnected) return;
    d.hal = 'surukle';
    titret('uzun');
    if (ui.duzen) bitir();
    const el = d.oge;
    const kap = el.parentElement;
    d.kardesler = $$(':scope > [data-id]', kap);
    d.bas = d.kardesler.indexOf(el);
    d.hedef = d.bas;
    if (d.bas < 0) {
      d.hal = 'serbest';
      return;
    }
    const a = alan();
    d.kaydirma0 = a.scrollTop;
    d.ortalar = d.kardesler.map(k => {
      const r = k.getBoundingClientRect();
      return r.top + r.height / 2 + a.scrollTop;
    });
    d.boy = el.getBoundingClientRect().height;
    d.sonY = d.y;
    kap.classList.add('suruklemede');
    el.classList.add('tasiniyor');
    try { a.setPointerCapture(d.pid); } catch (er) { /* olmadı */ }
    const dongu = () => {
      if (dokunus !== d || d.hal !== 'surukle') return;
      const ar = a.getBoundingClientRect();
      let adim = 0;
      if (d.sonY < ar.top + 56) adim = -Math.ceil((ar.top + 56 - d.sonY) / 6);
      else if (d.sonY > ar.bottom - 56) adim = Math.ceil((d.sonY - (ar.bottom - 56)) / 6);
      if (adim) {
        a.scrollTop += adim;
        surukle();
      }
      requestAnimationFrame(dongu);
    };
    requestAnimationFrame(dongu);
  }

  function surukle() {
    const d = dokunus;
    const a = alan();
    const dy = d.sonY - d.y + (a.scrollTop - d.kaydirma0);
    d.oge.style.transform = `translateY(${dy}px)`;
    const merkez = d.ortalar[d.bas] + dy;
    let h = d.bas;
    for (let i = d.bas + 1; i < d.kardesler.length; i++) if (merkez > d.ortalar[i]) h = i;
    for (let i = d.bas - 1; i >= 0; i--) if (merkez < d.ortalar[i]) h = i;
    d.hedef = h;
    d.kardesler.forEach((k, i) => {
      if (i === d.bas) return;
      let kay = 0;
      if (d.bas < h && i > d.bas && i <= h) kay = -d.boy;
      else if (d.bas > h && i >= h && i < d.bas) kay = d.boy;
      k.style.transform = kay ? `translateY(${kay}px)` : '';
    });
  }

  function surukleBitir(d, iptal) {
    const el = d.oge;
    const kap = el.parentElement;
    if (kap) kap.classList.remove('suruklemede');
    el.classList.remove('tasiniyor');
    d.kardesler.forEach(k => { k.style.transform = ''; });
    tiklamayiYut();
    if (iptal) return;
    const liste = el.dataset.liste;
    const id = el.dataset.id;
    if (d.hedef !== d.bas) {
      const ctx = baglam();
      const L = ctx.plan[liste];
      const o = bul(ctx, liste, id);
      if (!o) return;
      ctx.degistir(() => {
        ctx.kopar(o);
        L.splice(L.indexOf(o), 1);
        L.splice(d.hedef, 0, o);
      });
      yerindeCiz();
    } else if (Math.abs(d.dx) + Math.abs(d.dy) < 12) {
      ogeMenusu(liste, id);
    }
  }

  // ───────────── Telefonla ilgili ─────────────

  window.doluGunGeri = function () {
    if (ui.duzen) {
      const el = ui.duzen.el;
      bitir();
      if (el) el.blur();
      return true;
    }
    if (katmanKapat()) return true;
    if (ui.ekran === 'rutin') {
      ekranAc('rutinler');
      return true;
    }
    if (ui.ekran !== 'gun') {
      ekranAc('gun');
      return true;
    }
    if (ui.tarih !== bugun()) {
      gunGit(bugun(), Math.sign(DG.gunFarki(ui.tarih, bugun())));
      return true;
    }
    return false;
  };

  /** Uygulama öne gelince: gün değiştiyse bugünkü sayfaya geç. */
  window.doluGunOnPlan = function () {
    const b = bugun();
    if (b === ui.sonBugun) return;
    const eski = ui.sonBugun;
    ui.sonBugun = b;
    if (ui.duzen) return;
    if (ui.ekran === 'gun' && ui.tarih === eski) ui.tarih = b;
    ui.sanal = null;
    ciz();
  };

  // ───────────── Başlangıç ─────────────

  function baslat() {
    if (ilkAcilis) {
      const olcek = parseFloat(kopru('yaziOlcegi'));
      if (olcek > 1.28) durum.ayarlar.boyut = 'cokbuyuk';
      else if (olcek > 1.1) durum.ayarlar.boyut = 'buyuk';
      else if (olcek && olcek < 0.92) durum.ayarlar.boyut = 'kucuk';
      durum.gorulenSurum = SURUM;
      kaydet();
    }
    gorunumUygula();
    ciz();

    const a = alan();
    a.addEventListener('click', alanTikla);
    a.addEventListener('pointerdown', basildi);
    a.addEventListener('pointermove', kipirdadi);
    a.addEventListener('pointerup', e => birakildi(e, false));
    a.addEventListener('pointercancel', e => birakildi(e, true));
    a.addEventListener('contextmenu', e => {
      if (!e.target.closest('textarea, input, [contenteditable]')) e.preventDefault();
    });
    a.addEventListener('input', e => {
      if (e.target.dataset.alan === 'rutin-ad') {
        const r = DG.rutinBul(durum, ui.rutinId);
        if (r) {
          r.ad = e.target.value.slice(0, 60);
          kaydet();
        }
      }
    });
    a.addEventListener('keydown', e => {
      if (e.target.dataset.alan === 'rutin-ad' && (e.key === 'Enter' || e.keyCode === 13)) {
        e.preventDefault();
        e.target.blur();
      }
    });
    document.addEventListener('touchmove', e => {
      if (dokunus && (dokunus.hal === 'surukle' || dokunus.hal === 'kaydir')) e.preventDefault();
    }, { passive: false });
    document.getElementById('ust').addEventListener('click', ustTikla);
    window.addEventListener('resize', () => {
      if (ui.duzen && ui.duzen.el) setTimeout(() => ui.duzen && ui.duzen.el && gorunurYap(ui.duzen.el), 60);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) taslakKaydet();
      else window.doluGunOnPlan();
    });
    // Denemeler için
    window.__dolugun = { durum: () => durum, ui, bugun };
  }

  baslat();
})();
