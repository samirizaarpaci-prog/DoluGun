/*
 * DoluGün — Zinciri Kırma diyagramı: ayın günleri voronoi hücreleri olarak. Ekrandan bağımsızdır (window.MZ ya da require).
 *
 * Her ayın (yıl ve ay) kendi deseni vardır ve hep aynı kalır: tohum noktaları ayın adından üretilen sayılarla yerleşir. Günler soldan
 * sağa, yukarıdan aşağıya sıralıdır. Hücre: bir gün noktasına öteki noktalardan daha yakın olan yerler; aralarında kâğıt görünür.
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
  const SATIRLAR = { 28: [5, 4, 5, 5, 4, 5], 29: [5, 5, 4, 5, 5, 5], 30: [5, 5, 5, 5, 5, 5], 31: [5, 5, 5, 6, 5, 5] };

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

  function noktalariKoy(gunSayisi, r, boy) {
    let L = [];
    const satirlar = SATIRLAR[gunSayisi];
    satirlar.forEach((n, i) => {
      for (let j = 0; j < n; j++) {
        L.push([(j + 0.5 + (r() - 0.5) * 0.62) * EN / n, (i + 0.5 + (r() - 0.5) * 0.62) * boy / satirlar.length]);
      }
    });
    // Noktaları hücrelerinin ortasına doğru biraz çek: hücreler birbirine yakın büyüklükte olur, desen yine doğal kalır.
    L = L.map((p, i) => {
      const m = merkez(hucre(L, i, 0, boy));
      return [p[0] + (m[0] - p[0]) * 0.45, p[1] + (m[1] - p[1]) * 0.45];
    });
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
      const L = noktalariKoy(gunSayisi, uretec(ay + '/' + deneme), boy);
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

  const MZ = { RENKLER, ayRengi, mozaik };
  if (typeof module !== 'undefined' && module.exports) module.exports = MZ;
  else kok.MZ = MZ;
})(typeof window !== 'undefined' ? window : globalThis);
