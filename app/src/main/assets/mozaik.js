/*
 * DoluGün — Zinciri Kırma diyagramı: ayın günleri voronoi hücreleri olarak. Ekrandan bağımsızdır (window.MZ ya da require).
 *
 * Her ayın (yıl ve ay) kendi deseni vardır ve hep aynı kalır: noktalar ayın adından üretilen sayılarla, hiçbir şekle ya da ızgaraya
 * uymadan kâğıda serpilir; taşların irisi ufağı da aydan aya değişir. Sayılar her ay sol üstten başlar, soldan sağa ve yukarıdan
 * aşağıya ilerler, sağ altta biter. Hücre: bir gün noktasına öteki noktalardan daha yakın olan yerler; aralarında kâğıt görünür.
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

  /** Noktaları kâğıda doğal bir dağınıklıkla serper: her yeni nokta, birkaç adaydan ötekilere en uzak düşenidir. */
  function serp(n, r, boy) {
    // Taşların irileşip ufaldığı yerler: yumuşak, rastgele bir dalgalanma.
    const [a, b, c, d] = [r() * 6.3, r() * 6.3, 1 + r() * 1.6, 1 + r() * 1.6];
    const irilik = (x, y) => 1 + 0.2 * Math.sin(a + c * 3.1 * x / EN) + 0.2 * Math.sin(b + d * 3.1 * y / boy);
    let L = [];
    while (L.length < n) {
      let en = null;
      for (let k = 0; k < 14; k++) {
        const p = [4 + r() * (EN - 8), 4 + r() * (boy - 8)];
        let u = 1e9;
        for (const q of L) u = Math.min(u, Math.hypot(p[0] - q[0], p[1] - q[1]));
        u /= irilik(p[0], p[1]);
        if (!en || u > en.u) en = { u, p };
      }
      L.push(en.p);
    }
    // Hücrelerinin ortasına doğru biraz çek: parmakla dokunulamayacak kadar dar taş kalmasın.
    for (let kez = 0; kez < 2; kez++) {
      L = L.map((p, i) => {
        const m = merkez(hucre(L, i, 0, boy));
        return [p[0] + (m[0] - p[0]) * 0.6, p[1] + (m[1] - p[1]) * 0.6];
      });
    }
    return L;
  }

  /**
   * Okuma sırası: bir taş, solundaki ve üstündeki komşularından sonra gelir. Sıra sağdaki komşuya geçerek ilerler; sağda sırası gelmiş
   * komşu kalmayınca en soldaki uygun taştan sürer. Böylece 1 sol üstte, son gün sağ altta olur, sayılar atlamaz.
   * atlama: sağa doğru ilerlerken art arda iki günün en uzak düştüğü yer.
   */
  function numarala(L, boy) {
    const komsu = L.map((p, i) => {
      const c = hucre(L, i, 0, boy);
      const k = new Set();
      c.forEach((a, m) => {
        const b = c[(m + 1) % c.length];
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5) return;
        const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const u = Math.hypot(p[0] - x, p[1] - y);
        L.forEach((q, j) => { if (j !== i && Math.abs(Math.hypot(q[0] - x, q[1] - y) - u) < 1e-6) k.add(j); });
      });
      return k;
    });
    const once = (i, j) => L[i][1] + 0.6 * L[i][0] < L[j][1] + 0.6 * L[j][0]; // komşu iki taştan soldaki (yatayda) ya da üstteki
    const sira = [];
    const kalan = new Set(L.keys());
    let atlama = 0;
    let son = -1;
    while (kalan.size) {
      const uygun = [...kalan].filter(i => ![...komsu[i]].some(j => kalan.has(j) && once(j, i)));
      const sagda = uygun.filter(i => son >= 0 && komsu[son].has(i) && L[i][0] > L[son][0] + 3);
      const aday = sagda.length ? sagda : uygun;
      const i = aday.reduce((en, x) => (sagda.length ? L[x][1] < L[en][1] : L[x][0] < L[en][0]) ? x : en);
      if (son >= 0 && L[i][0] > L[son][0]) atlama = Math.max(atlama, Math.hypot(L[i][0] - L[son][0], L[i][1] - L[son][1]));
      sira.push(L[i]);
      kalan.delete(i);
      son = i;
    }
    return { sira, atlama };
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

  /** Desenin aranması. Her serpilişte bir durur; böylece istenirse parça parça hesaplanır. */
  function* ara(ay, gunSayisi, boy) {
    // Serpilişlerden, sayıları atlamadan akan ve taşlarına rahat dokunulan seçilir.
    let secilen = null;
    for (let deneme = 0; deneme < 90; deneme++) {
      if (deneme) yield;
      const r = uretec(ay + '/' + deneme);
      const { sira: L, atlama } = numarala(serp(gunSayisi, r, boy), boy);
      const enIyi = f => L.reduce((en, p, i) => (f(p) < f(L[en]) ? i : en), 0);
      const ustte = L.map((p, i) => i).filter(i => hucre(L, i, 0, boy).filter(q => q[1] < 0.01).length > 1);
      // Aranan: üst kenar 1, 2, 3... diye tamamlansın (en önemlisi), köşeler yerinde olsun, sayılar atlamasın.
      const akar = 3 * (ustte[ustte.length - 1] === ustte.length - 1) + (atlama < 36)
        + (enIyi(p => Math.hypot(p[0], p[1])) === 0) + (enIyi(p => Math.hypot(EN - p[0], boy - p[1])) === gunSayisi - 1);
      if (secilen && akar < secilen.akar) continue;
      const hucreler = L.map((p, i) => hucre(L, i, ARALIK, boy));
      const merkezler = hucreler.map(merkez);
      const enDar = Math.min(...hucreler.map((c, i) => genislik(c, merkezler[i])));
      if (!secilen || akar > secilen.akar || enDar > secilen.enDar) secilen = { akar, enDar, hucreler, merkezler };
      if (secilen.akar === 6 && secilen.enDar > 5.2) break;
    }
    return {
      en: EN,
      boy,
      enDar: secilen.enDar,
      hucreler: secilen.hucreler.map((c, i) => ({ gun: i + 1, yol: yol(c, 1.5), x: kisa(secilen.merkezler[i][0]), y: kisa(secilen.merkezler[i][1]) })),
    };
  }

  const bellek = {};
  /** Deseni adım adım hesaplayan işlev: her çağrıda bir serpiliş dener, desen hazır olunca true döner. */
  function hazirla(ay, gunSayisi, boy) {
    boy = boy || 122;
    const anahtar = ay + '/' + boy;
    const is = ara(ay, gunSayisi, boy);
    return () => {
      if (!bellek[anahtar]) {
        const s = is.next();
        if (s.done) bellek[anahtar] = s.value;
      }
      return !!bellek[anahtar];
    };
  }

  /** Ayın deseni: { en, boy, hucreler: [{ gun, yol, x, y }] } — x, y: gün sayısının yeri. boy: genişliğin 100 olduğu ölçüde yükseklik. */
  function mozaik(ay, gunSayisi, boy) {
    const adim = hazirla(ay, gunSayisi, boy);
    while (!adim());
    return bellek[ay + '/' + (boy || 122)];
  }

  const MZ = { RENKLER, ayRengi, mozaik, hazirla };
  if (typeof module !== 'undefined' && module.exports) module.exports = MZ;
  else kok.MZ = MZ;
})(typeof window !== 'undefined' ? window : globalThis);
