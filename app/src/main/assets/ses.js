/*
 * DoluGün — iki taşın üst üste konma sesi (window.SES ya da require).
 *
 * Ses kayıt değildir, hesapla üretilir; böylece uygulamaya dosya eklenmez ve her konuş birazcık farklı duyulur. Yassı bir dere taşı
 * ötekinin üstüne konunca duyulanlar taklit edilir: kısa ve tok bir vuruş, taşların çabuk sönen tınısı (birbirinin katı olmayan
 * kipler), yerine otururken art arda küçülen iki üç küçük dokunuş ve belli belirsiz bir sürtünme.
 */
(function (kok) {
  'use strict';

  const SURE = 0.4;
  // [frekans (Hz), sönüm süresi (sn, 1/e), güç]. İlk üçü vuruşun gövdesi, ötekiler taşların tınısı.
  const ALT_TAS = [[310, 0.0085, 0.5], [640, 0.0085, 0.66], [1120, 0.0115, 0.86], [1790, 0.0105, 0.84], [2630, 0.0085, 0.66], [3710, 0.0062, 0.48], [5050, 0.0044, 0.32]];
  const UST_TAS = [[930, 0.0085, 0.4], [1510, 0.011, 0.8], [2370, 0.0095, 0.84], [3480, 0.007, 0.62], [4760, 0.005, 0.42], [6500, 0.0034, 0.26]];

  /** Sesin dalgası. hz: örnekleme hızı; rastgele: 0–1 üreten işlev (denemede sabitlenir). */
  function tasDalgasi(hz, rastgele) {
    const r = rastgele || Math.random;
    const oyna = o => 1 + (r() - 0.5) * 2 * o; // ±o oranında oynat
    const n = Math.round(hz * SURE);
    const c = new Float32Array(n);
    const ton = oyna(0.035);
    // Vuruşlar: [an (sn), güç, üst taşın payı]
    const vuruslar = [[0.002, 1, 0.75], [0.002 + 0.061 * oyna(0.1), 0.3 * oyna(0.15), 1], [0.002 + 0.099 * oyna(0.08), 0.135 * oyna(0.2), 1.15], [0.002 + 0.124 * oyna(0.06), 0.055 * oyna(0.3), 1.2]];
    vuruslar.forEach(([an, guc, ustPay], sira) => {
      const bas = Math.round(an * hz);
      const kipler = ALT_TAS.map(k => [k[0], k[1], k[2]]).concat(UST_TAS.map(k => [k[0], k[1], k[2] * ustPay]));
      for (const [f0, tau, g0] of kipler) {
        // Dokunma noktası her vuruşta biraz değişir: kiplerin gücü ve tonu oynar. Küçük vuruşlar daha tiz ve kısadır.
        const f = f0 * ton * oyna(0.012) * (sira ? 1.04 + 0.02 * sira : 1);
        const g = guc * g0 * oyna(0.22) * (sira && f0 < 700 ? 0.35 : 1);
        const t = tau * (sira ? 0.72 : 1);
        // Sönen titreşim: iki katsayılı yineleme (her örnekte sin/exp hesaplanmaz).
        const w = 2 * Math.PI * f / hz;
        const q = Math.exp(-1 / (t * hz));
        const a1 = 2 * q * Math.cos(w);
        const a2 = -q * q;
        let y1 = 0;
        let y2 = -g * Math.sin(w) / q;
        const son = Math.min(n, bas + Math.round(t * hz * 9));
        for (let i = bas; i < son; i++) {
          const y = a1 * y1 + a2 * y2;
          // İlk 0,2 ms'de yumuşak giriş: taşların değme süresi. Sert tık yerine tok duyulur.
          const giris = Math.min(1, (i - bas) / (0.0002 * hz));
          c[i] += y * giris;
          y2 = y1;
          y1 = y;
        }
      }
      // Değme anındaki pürüz: çok kısa hışırtı
      let onceki = 0;
      const u = Math.round(0.0035 * hz);
      for (let i = 0; i < u && bas + i < n; i++) {
        const b = (r() * 2 - 1) * guc * 0.5 * Math.exp(-i / (0.0009 * hz));
        c[bas + i] += b - onceki * 0.6;
        onceki = b;
      }
    });
    // Yerine otururken hafif sürtünme: 2–6 kHz arası tanecikli fısıltı
    let s1 = 0;
    let s2 = 0;
    const f = 2 * Math.PI * 3400 / hz;
    let tane = 0;
    for (let i = Math.round(0.006 * hz); i < Math.round(0.15 * hz); i++) {
      const x = i / hz;
      if (r() < 160 / hz) tane = 0.4 + r();
      tane *= Math.exp(-1 / (0.0022 * hz));
      const girdi = (r() * 2 - 1) * tane * 0.16 * Math.exp(-x / 0.05);
      const y = girdi + 2 * 0.86 * Math.cos(f) * s1 - 0.74 * s2;
      s2 = s1;
      s1 = y;
      c[i] += y * 0.22;
    }
    // Açık havadaki çok kısa yansıma (taşın durduğu yer)
    for (const [gecikme, guc] of [[0.0113, 0.1], [0.0187, 0.07], [0.0291, 0.045]]) {
      const d = Math.round(gecikme * hz);
      for (let i = n - 1; i >= d; i--) c[i] += c[i - d] * guc;
    }
    let enBuyuk = 0;
    for (let i = 0; i < n; i++) enBuyuk = Math.max(enBuyuk, Math.abs(c[i]));
    const son = Math.round(0.03 * hz);
    for (let i = 0; i < n; i++) c[i] *= 0.82 / enBuyuk * Math.min(1, (n - i) / son);
    return c;
  }

  const HZ = 44100;
  let ctx = null;
  let uykuda = null;
  const dalgalar = [];
  const hazir = [];

  /** Zincir ekranı açılınca: sesler boş zamanda hesaplanır ki ilk dokunuşta bekleme olmasın. */
  function onHazirla() {
    if (dalgalar.length >= 3) return;
    setTimeout(() => {
      dalgalar.push(tasDalgasi(HZ));
      onHazirla();
    }, 90);
  }

  /** Ses aygıtını açar. Tarayıcı buna yalnız dokunuş sırasında izin verir. */
  function hazirla() {
    try {
      if (!ctx) {
        const K = kok.AudioContext || kok.webkitAudioContext;
        if (!K) return false;
        ctx = new K({ latencyHint: 'interactive' });
      }
      if (ctx.state === 'suspended') ctx.resume();
      while (dalgalar.length < 1) dalgalar.push(tasDalgasi(HZ));
      while (hazir.length < dalgalar.length) {
        const d = dalgalar[hazir.length];
        const b = ctx.createBuffer(1, d.length, HZ);
        b.getChannelData(0).set(d);
        hazir.push(b);
      }
      clearTimeout(uykuda);
      uykuda = setTimeout(() => { if (ctx && ctx.state === 'running') ctx.suspend(); }, 20000); // pil harcamasın
      return true;
    } catch (e) {
      return false;
    }
  }

  let sira = 0;
  /** Taş sesini çalar. */
  function tas() {
    if (!hazirla()) return false;
    const k = ctx.createBufferSource();
    k.buffer = hazir[sira++ % hazir.length];
    k.connect(ctx.destination);
    k.start();
    return true;
  }

  const SES = { tasDalgasi, onHazirla, hazirla, tas };
  if (typeof module !== 'undefined' && module.exports) module.exports = SES;
  else kok.SES = SES;
})(typeof window !== 'undefined' ? window : globalThis);
