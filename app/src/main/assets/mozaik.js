/*
 * DoluGün — Zinciri Kırma diyagramı: ayın günleri voronoi hücreleri olarak. Ekrandan bağımsızdır (window.MZ ya da require).
 *
 * On iki ayın on iki ayrı dizilişi vardır (DIZILISLER): petek, eğik sıralar, dalga, çiçek, yelpaze... Yıl değişince aynı diziliş biraz
 * başka yerleşir. Bir ayın deseni hep aynı kalır: noktalar ayın adından üretilen sayılarla oynatılır. Sıralı dizilişlerde günler soldan
 * sağa, yukarıdan aşağıya; halkalı ve sarmal olanlarda ortadan dışa doğru gider. Hücre: bir gün noktasına öteki noktalardan daha yakın
 * olan yerler; aralarında kâğıt görünür.
 */
(function (kok) {
  'use strict';

  /** Ay renkleri (Ocak'tan Aralık'a): açık ve koyu kâğıt için. */
  const RENKLER = [
    { ad: 'lacivert', acik: '#22386f', koyu: '#6d88d4' },
    { ad: 'adaçayı', acik: '#7b9471', koyu: '#9ab38f' },
    { ad: 'hardal', acik: '#c8921a', koyu: '#dcab3a' },
    { ad: 'erguvan', acik: '#ad4a8b', koyu: '#cf7bb1' },
    { ad: 'yaprak yeşili', acik: '#4f8a3a', koyu: '#77b161' },
    { ad: 'kiraz', acik: '#b01f3a', koyu: '#dc5b71' },
    { ad: 'turkuaz', acik: '#17879a', koyu: '#4bb2c3' },
    { ad: 'kavuniçi', acik: '#dd7439', koyu: '#ee9a68' },
    { ad: 'üzüm moru', acik: '#5c3876', koyu: '#a27dbd' },
    { ad: 'kiremit', acik: '#a5482a', koyu: '#d07a56' },
    { ad: 'kestane', acik: '#6a4532', koyu: '#ae8468' },
    { ad: 'çam yeşili', acik: '#1d5445', koyu: '#4f9d86' },
  ];
  const ayRengi = ay => RENKLER[+ay.slice(5, 7) - 1];

  const EN = 100;
  const ARALIK = 2.1; // hücrelerin arasındaki boşluk

  /** Metinden hep aynı sayı dizisini veren üreteç (0–1). */
  function uretec(metin) {
    let h = 2166136261;
    for (const c of metin) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h = (h + 0x6d2b79f5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Çokgenin a·x + b·y ≤ c tarafında kalan parçası. */
  function kirp(cokgen, a, b, c) {
    const sonuc = [];
    for (let i = 0; i < cokgen.length; i++) {
      const p = cokgen[i];
      const q = cokgen[(i + 1) % cokgen.length];
      const dp = a * p[0] + b * p[1] - c;
      const dq = a * q[0] + b * q[1] - c;
      if (dp <= 0) sonuc.push(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        const t = dp / (dp - dq);
        sonuc.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
    return sonuc;
  }

  /** i. noktanın hücresi: öteki noktalarla ortadaki doğrulardan (aralık kadar içeriden) kırpılır. */
  function hucre(noktalar, i, aralik, boy) {
    const [x, y] = noktalar[i];
    let c = [[0, 0], [EN, 0], [EN, boy], [0, boy]];
    noktalar.forEach(([u, v], j) => {
      if (j === i) return;
      const d = Math.hypot(u - x, v - y) || 1e-6;
      const a = (u - x) / d;
      const b = (v - y) / d;
      c = kirp(c, a, b, a * x + b * y + (d - aralik) / 2);
    });
    return c;
  }

  function merkez(c) {
    let alan = 0;
    let x = 0;
    let y = 0;
    c.forEach((p, i) => {
      const q = c[(i + 1) % c.length];
      const k = p[0] * q[1] - q[0] * p[1];
      alan += k;
      x += (p[0] + q[0]) * k;
      y += (p[1] + q[1]) * k;
    });
    return alan ? [x / (3 * alan), y / (3 * alan)] : c[0] || [0, 0];
  }

  /** Merkezin en yakın kenara uzaklığı: hücreye ne kadar rahat dokunulur. */
  function genislik(c, [x, y]) {
    let en = Infinity;
    c.forEach((p, i) => {
      const q = c[(i + 1) % c.length];
      const b = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (b > 1e-6) en = Math.min(en, Math.abs((q[0] - p[0]) * (p[1] - y) - (p[0] - x) * (q[1] - p[1])) / b);
    });
    return en;
  }

  /** n günü sıralara ağırlıklarına göre böler; toplam hep n olur. */
  function dagit(n, agirlik) {
    const toplam = agirlik.reduce((a, b) => a + b, 0);
    let birikim = 0;
    let onceki = 0;
    return agirlik.map(w => {
      birikim += w;
      const simdi = Math.round(birikim * n / toplam);
      const k = simdi - onceki;
      onceki = simdi;
      return k;
    });
  }

  /** Yatay sıralar. bicim(u, v): 0–1 arasındaki yeri kaydırır; yukseklik: sıraların payları (yoksa eşit). */
  function siralar(n, agirlik, bicim, yukseklik) {
    const L = [];
    const pay = yukseklik || agirlik.map(() => 1);
    const toplam = pay.reduce((a, b) => a + b, 0);
    let ust = 0;
    dagit(n, agirlik).forEach((k, i) => {
      const v = (ust + pay[i] / 2) / toplam;
      ust += pay[i];
      for (let j = 0; j < k; j++) L.push(bicim((j + 0.5) / k, v, i, k));
    });
    return L;
  }

  /** İç içe halkalar, ortadan dışa. donus: her halkanın başlangıç açısı. Halkalar dışa doğru kâğıdın dikdörtgenine yaklaşır. */
  function halkalar(n, sayilar, yaricap, donus) {
    const L = [];
    dagit(n, sayilar).forEach((k, i) => {
      for (let j = 0; j < k; j++) {
        const a = -Math.PI / 2 + donus * i + j * 2 * Math.PI / k;
        L.push(kareye(yaricap[i], a, 0.75 * yaricap[i]));
      }
    });
    return L;
  }
  function kareye(f, a, kose) {
    const x = Math.cos(a);
    const y = Math.sin(a);
    const s = f * (1 - kose + kose / Math.max(Math.abs(x), Math.abs(y))) / 2;
    return [0.5 + x * s, 0.5 + y * s];
  }

  /** Bir köşeden açılan yaylar. */
  function yaylar(n, sayilar, yaricap, sagdan) {
    const L = [];
    dagit(n, sayilar).forEach((k, i) => {
      for (let j = 0; j < k; j++) {
        const a = (j + 0.5) / k * Math.PI / 2;
        const s = yaricap[i] * (1 / Math.max(Math.cos(a), Math.sin(a)) * 0.6 + 0.4);
        const x = Math.min(0.95, Math.cos(a) * s);
        const y = Math.min(0.95, Math.sin(a) * s);
        L.push(sagdan ? [1 - x, y] : [x, 1 - y]);
      }
    });
    return L;
  }

  const TAU = 2 * Math.PI;
  /**
   * Ayların dizilişleri (Ocak'tan Aralık'a): koy(n) günlerin 0–1 arasındaki yerleri; oyna: rastgele kayma; cek: hücre ortasına çekme.
   */
  const DIZILISLER = [
    // Ocak: buz peteği
    { ad: 'petek', oyna: 0.012, cek: 0, koy: n => siralar(n, [5, 6, 5, 6, 5, 4], (u, v) => [u, v]) },
    // Şubat: rüzgârla eğilmiş sıralar
    { ad: 'eğik', oyna: 0.02, cek: 0.25, koy: n => siralar(n, [4, 5, 5, 5, 5, 4], (u, v) => [u, v + (u - 0.5) * -0.2 * (1 - Math.abs(v - 0.5))]) },
    // Mart: dalga
    { ad: 'dalga', oyna: 0.015, cek: 0.1, koy: n => siralar(n, [6, 6, 6, 6, 6], (u, v) => [u, v + Math.sin(u * TAU) * 0.055]) },
    // Nisan: çiçek
    { ad: 'çiçek', oyna: 0.008, cek: 0.1, koy: n => halkalar(n, [1, 7, 10, 12], [0, 0.34, 0.64, 0.9], 0.3) },
    // Mayıs: sol alttan açılan yelpaze
    { ad: 'yelpaze', oyna: 0.012, cek: 0.2, koy: n => yaylar(n, [2, 4, 6, 8, 10], [0.13, 0.32, 0.51, 0.7, 0.89]) },
    // Haziran: iri taşlar ortada, küçükler kenarlarda
    { ad: 'göbekli', oyna: 0.012, cek: 0.15, koy: n => siralar(n, [7, 5, 4, 3, 5, 7], (u, v) => [u, v], [0.8, 1, 1.25, 1.25, 1, 0.8]) },
    // Temmuz: ayçiçeği sarmalı
    { ad: 'sarmal', oyna: 0.004, cek: 0.3, koy: n => Array.from({ length: n }, (_, i) => kareye(Math.sqrt((i + 0.5) / n) * 0.98, i * 2.399963, 0.55 * (i / n))) },
    // Ağustos: dikey sütunlar, birbirine geçmeli
    { ad: 'sütun', oyna: 0.012, cek: 0, koy: n => siralar(n, [4, 4, 4, 4, 4, 4, 4, 3], (u, v, i, k) => [u + (i % 2 ? 0.25 : -0.25) / k, v]) },
    // Eylül: aşağı doğru ufalan salkım
    { ad: 'salkım', oyna: 0.015, cek: 0.15, koy: n => siralar(n, [3, 4, 5, 5, 6, 7], (u, v) => [u, v + Math.cos((u - 0.5) * Math.PI) * 0.045], [1.5, 1.25, 1.05, 0.95, 0.85, 0.75]) },
    // Ekim: dağınık yapraklar
    { ad: 'dağınık', oyna: 0.085, cek: 0.55, koy: n => siralar(n, [5, 4, 6, 5, 4, 6], (u, v) => [u, v]) },
    // Kasım: sağ üstten yağan yaylar
    { ad: 'yağmur', oyna: 0.018, cek: 0.25, koy: n => yaylar(n, [1, 3, 5, 6, 7, 8], [0.08, 0.25, 0.42, 0.59, 0.75, 0.91], true) },
    // Aralık: çam; tepeden aşağı genişleyen, dalları sarkan sıralar
    { ad: 'çam', oyna: 0.01, cek: 0.1, koy: n => siralar(n, [2, 4, 5, 6, 6, 7], (u, v) => [u, v + Math.abs(u - 0.5) * 0.2 - 0.05], [1.3, 1.1, 1, 0.95, 0.9, 0.85]) },
  ];

  function noktalariKoy(dizilis, gunSayisi, r, boy) {
    const sinir = v => Math.min(0.97, Math.max(0.03, v));
    let L = dizilis.koy(gunSayisi).map(([u, v]) => [
      sinir(u + (r() - 0.5) * 2 * dizilis.oyna) * EN,
      sinir(v + (r() - 0.5) * 2 * dizilis.oyna) * boy,
    ]);
    // Noktaları hücrelerinin ortasına doğru biraz çek: çok dar hücre kalmaz, diziliş yine belli olur.
    for (let kez = 0; kez < 3; kez++) {
      L = L.map((p, i) => {
        const m = merkez(hucre(L, i, 0, boy));
        return [p[0] + (m[0] - p[0]) * dizilis.cek, p[1] + (m[1] - p[1]) * dizilis.cek];
      });
    }
    return L;
  }

  const kisa = n => +n.toFixed(2);

  /** Köşeleri hafifçe yuvarlatılmış çokgenin SVG yolu. */
  function yol(c, r) {
    const L = c.filter((p, i) => {
      const q = c[(i + 1) % c.length];
      return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.4;
    });
    return L.map((q, i) => {
      const p = L[(i + L.length - 1) % L.length];
      const s = L[(i + 1) % L.length];
      const a = Math.hypot(p[0] - q[0], p[1] - q[1]);
      const b = Math.hypot(s[0] - q[0], s[1] - q[1]);
      const k = Math.min(r, a / 2.1, b / 2.1);
      const g = [q[0] + (p[0] - q[0]) * k / a, q[1] + (p[1] - q[1]) * k / a];
      const h = [q[0] + (s[0] - q[0]) * k / b, q[1] + (s[1] - q[1]) * k / b];
      return `${i ? 'L' : 'M'}${kisa(g[0])} ${kisa(g[1])}Q${kisa(q[0])} ${kisa(q[1])} ${kisa(h[0])} ${kisa(h[1])}`;
    }).join('') + 'Z';
  }

  const bellek = {};
  /** Ayın deseni: { en, boy, hucreler: [{ gun, yol, x, y }] } — x, y: gün sayısının yeri. boy: genişliğin 100 olduğu ölçüde yükseklik. */
  function mozaik(ay, gunSayisi, boy) {
    boy = boy || 122;
    const anahtar = ay + '/' + boy;
    if (bellek[anahtar]) return bellek[anahtar];
    // Birkaç yerleşimden, en dar hücresi en geniş olan seçilir (parmakla rahat dokunulsun).
    let secilen = null;
    for (let deneme = 0; deneme < 14; deneme++) {
      const L = noktalariKoy(DIZILISLER[+ay.slice(5, 7) - 1], gunSayisi, uretec(ay + '/' + deneme), boy);
      const hucreler = L.map((p, i) => hucre(L, i, ARALIK, boy));
      const merkezler = hucreler.map(merkez);
      const enDar = Math.min(...hucreler.map((c, i) => genislik(c, merkezler[i])));
      if (!secilen || enDar > secilen.enDar) secilen = { enDar, hucreler, merkezler };
    }
    bellek[anahtar] = {
      en: EN,
      boy,
      enDar: secilen.enDar,
      hucreler: secilen.hucreler.map((c, i) => ({ gun: i + 1, yol: yol(c, 1.5), x: kisa(secilen.merkezler[i][0]), y: kisa(secilen.merkezler[i][1]) })),
    };
    return bellek[anahtar];
  }

  const MZ = { RENKLER, DIZILISLER, ayRengi, mozaik };
  if (typeof module !== 'undefined' && module.exports) module.exports = MZ;
  else kok.MZ = MZ;
})(typeof window !== 'undefined' ? window : globalThis);
