/*
 * DoluGün — hareketler (window.HR). Yalnız öğeleri oynatır; planı, kaydı bilmez.
 *
 * Temel kural: sayfanın kendisi (#alan) hep hemen değişir, hareket üstteki geçici bir katmanda (.gecis) kopyalarla oynanır. Böylece hareket
 * sürerken de dokunulabilir, yarıda kesilirse ekranda doğru sayfa kalır. Telefonda animasyonlar kapalıysa hiçbiri çalışmaz.
 *
 * Sayfa çevirme (Doğal): kâğıt, kaldırılan kenarın ilk yeri ile parmağın yeri arasındaki orta dikmeden katlanır. Katın sağında kalan kısım
 * kesilir, arkası katın soluna yansıtılır. Hepsi yalnız "transform"dur: her karede yeniden boyama olmaz.
 */
(function () {
  'use strict';

  const azalt = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const kapali = () => azalt.matches || !!window.__hareketsiz || typeof Element.prototype.animate !== 'function';
  const modern = () => document.documentElement.dataset.gorunum === 'modern';
  const yumusak = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // yavaş kalkar, yavaş oturur
  const yavasla = t => 1 - Math.pow(1 - t, 3); // hızlı başlar, yumuşak durur
  const EGRI_GEL = 'cubic-bezier(0.05, 0.7, 0.1, 1)';
  const EGRI_YER = 'cubic-bezier(0.2, 0, 0, 1)';

  const yap = (sinif, ust) => {
    const e = document.createElement('div');
    e.className = sinif;
    if (ust) ust.appendChild(e);
    return e;
  };

  // ───────────── Sayfa geçişi ─────────────

  let suren = null; // oynayan ya da parmakla sürülen geçiş

  /** Geçişin katmanı: #alan'ın tam üstünde, dokunuş almaz. Hareket bitene kadar asıl sayfa saydamdır (dokunuşlar ona gider). */
  function katman(alan) {
    bitir();
    const g = yap('gecis');
    g.setAttribute('aria-hidden', 'true');
    alan.after(g);
    alan.classList.add('gecis-altinda');
    return g;
  }

  /** Sayfanın hareketsiz kopyasını katmana koyar. kayma: sayfanın ne kadar kaydırılmış göründüğü. */
  function koy(g, sayfa, kayma, sinif) {
    const k = yap('gecis-sayfa' + (sinif ? ' ' + sinif : ''), g);
    const ic = yap('gecis-ic', k);
    ic.style.transform = `translateY(${-(kayma || 0)}px)`;
    ic.appendChild(sayfa);
    return k;
  }

  /** Süren geçişi hemen bitirir. */
  function bitir() {
    if (!suren) return;
    const s = suren;
    suren = null;
    cancelAnimationFrame(s.kare);
    (s.canlar || []).forEach(a => a.cancel());
    s.g.remove();
    s.alan.classList.remove('gecis-altinda');
  }

  /**
   * Çevrilen yaprak. alttaki: altta görünen sayfa, cevrilen: katlanan sayfa ({ sayfa, kayma }).
   * Döndürülen ciz(x, y): kaldırılan kenarın yeri; x sağ kenardan (en) cildin öbür yanına (-en) gider, y kenarın yukarı kayması.
   */
  function yaprak(g, alttaki, cevrilen) {
    const boy = g.clientHeight;
    koy(g, alttaki.sayfa, alttaki.kayma, 'alttaki');
    const alt = g.lastChild.querySelector('.kagit');
    const en = alt.offsetLeft + alt.offsetWidth; // kâğıdın sağ kenarı
    const ust = Math.max(0, alt.offsetTop);
    // Kesen kutu: sağ kenarı kat çizgisidir, dönse de sayfanın katın solunda kalanını örter.
    const yari = Math.ceil(Math.hypot(en, boy));
    const uzat = 2 * yari / 160; // gölgeler 160 piksellik kısa şeritlerdir, boyuna uzatılır (büyük resim boyanmasın)
    const golge = yap('kat-altgolge', g);
    const kat = yap('kat', g);
    kat.style.width = yari + 'px';
    kat.style.height = 2 * yari + 'px';
    const on = koy(kat, cevrilen.sayfa, cevrilen.kayma, 'cevrilen');
    on.style.width = g.clientWidth + 'px';
    on.style.height = boy + 'px';
    const arka = yap('arka', kat);
    arka.style.width = en + 'px';
    arka.style.height = boy + 'px';
    const arkaIc = yap('arka-ic', arka);
    arkaIc.style.top = Math.max(0, ust - (cevrilen.kayma || 0)) + 'px';
    yap('arka-golge', arka);
    const katGolge = yap('kat-golge', kat);
    const y0 = boy * 0.78;
    return {
      en,
      ciz(x, kalkis) {
        const dx = Math.min(-0.01, x - en);
        // Cilde bağlı kenar kıpırdamaz: kat, sayfa döndükçe dikleşir.
        const dy = Math.max(-Math.abs(dx) * 0.2, Math.min(Math.abs(dx) * 0.2, -(kalkis || 0))) * Math.max(0, (x + en) / (2 * en));
        const mx = en + dx / 2;
        const my = y0 + dy / 2;
        const aci = Math.atan2(-dy, -dx) * 180 / Math.PI;
        const M = new DOMMatrix().translate(mx, my).rotate(aci).translate(-yari, -yari);
        const T = M.inverse();
        kat.style.transform = M.toString();
        on.style.transform = T.toString();
        // arkası: sayfanın kat çizgisine göre yansıması
        const Y = new DOMMatrix().translate(mx, my).rotate(aci).scale(-1, 1).rotate(-aci).translate(-mx, -my);
        arka.style.transform = T.multiply(Y).toString();
        golge.style.transform = new DOMMatrix().translate(mx, my).rotate(aci).translate(-1.5, -yari).scale(1, uzat).toString();
        katGolge.style.transform = `scale(${Math.min(1, -dx / 2 / 96)}, ${uzat})`; // kat inceyken gölgesi de ince
        const oran = Math.min(1, -dx / en);
        golge.style.opacity = String(Math.min(1, oran * 3) * Math.min(1, Math.max(0, (mx + 30) / 60)));
      },
    };
  }

  /** Yan yana iki sayfa (Modern): biri giderken öteki gelir. */
  function yanyana(g, eski, yeni, yon) {
    const a = koy(g, eski.sayfa, eski.kayma);
    const b = koy(g, yeni.sayfa, yeni.kayma);
    const en = g.clientWidth;
    return {
      en,
      ciz(oran) { // 0: eski sayfa yerinde, 1: yeni sayfa yerinde
        a.style.transform = `translateX(${-yon * oran * en}px)`;
        b.style.transform = `translateX(${yon * (1 - oran) * en}px)`;
        a.style.opacity = String(1 - oran * 0.7);
        b.style.opacity = String(0.3 + oran * 0.7);
      },
    };
  }

  /** t'yi bir değerden ötekine götürür; her karede ciz(t). */
  function yurut(s, bas, son, sure, egri, ciz, bitince) {
    let t0 = 0;
    const kare = an => {
      if (suren !== s) return;
      if (!t0) t0 = an;
      const o = Math.min(1, (an - t0) / sure);
      ciz(bas + (son - bas) * egri(o));
      if (o < 1) {
        s.kare = requestAnimationFrame(kare);
        return;
      }
      bitir();
      if (bitince) bitince();
    };
    ciz(bas);
    s.kare = requestAnimationFrame(kare);
  }

  /** Geçişin çizeri: t 0 iken eski sayfa, 1 iken yeni sayfa görünür. kalkis(t): kâğıdın kenarının ne kadar kalktığı. */
  function hazirla(g, eski, yeni, yon) {
    if (modern()) return yanyana(g, eski, yeni, yon);
    const c = yon > 0 ? yaprak(g, yeni, eski) : yaprak(g, eski, yeni);
    return {
      en: c.en,
      ciz(t, kalkis) {
        const k = yon > 0 ? t : 1 - t;
        c.ciz(c.en - 2 * c.en * k, kalkis == null ? Math.sin(Math.PI * k) * 74 : kalkis);
      },
    };
  }

  const kopya = (alan, sayfa) => ({ sayfa: (sayfa || alan.firstElementChild).cloneNode(true), kayma: sayfa ? 0 : alan.scrollTop });

  /** Ekrandaki sayfayı değişmeden önce alır (gec için). */
  function al(alan) {
    if (kapali() || !alan.firstElementChild) return null;
    return { sayfa: alan.firstElementChild, kayma: alan.scrollTop };
  }

  /**
   * Yeni sayfa yerine konduktan sonra çağrılır. eski: al()'dan gelen. tur: 'sayfa' (önceki/sonraki, sekmeler), 'derin' (içeri girme, geri dönme),
   * 'belir'. yon: 1 ileri, -1 geri. nokta: içeri girerken dokunulan yer.
   */
  function gec(alan, eski, tur, yon, nokta) {
    if (!eski || kapali()) return;
    const g = katman(alan);
    const s = suren = { g, alan, canlar: [] };
    const yeni = kopya(alan);
    if (tur === 'sayfa' || (tur === 'derin' && !modern())) {
      const c = hazirla(g, eski, yeni, yon);
      yurut(s, 0, 1, modern() ? 320 : 560, modern() ? yavasla : yumusak, t => c.ciz(t));
      return;
    }
    // Modern'de içeri girme: yeni sayfa dokunulan yerden büyüyerek gelir, eskisi geride söner.
    const a = koy(g, eski.sayfa, eski.kayma);
    const b = koy(g, yeni.sayfa, yeni.kayma);
    const r = alan.getBoundingClientRect();
    const o = nokta ? `${nokta.x - r.left}px ${nokta.y - r.top}px` : '50% 40%';
    a.style.transformOrigin = b.style.transformOrigin = o;
    const buyuk = tur === 'belir' ? 1 : yon > 0 ? 1.08 : 0.92;
    const kucuk = tur === 'belir' ? 1 : yon > 0 ? 0.88 : 1.08;
    const secenek = { duration: tur === 'belir' ? 200 : 320, easing: EGRI_GEL, fill: 'both' };
    s.canlar.push(a.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `scale(${buyuk})` }], Object.assign({}, secenek, { duration: secenek.duration * 0.55, easing: 'linear' })));
    const son = b.animate([{ opacity: 0, transform: `scale(${kucuk})` }, { opacity: 1, transform: 'none' }], secenek);
    s.canlar.push(son);
    son.onfinish = () => { if (suren === s) bitir(); };
  }

  /**
   * Telefonun ekran kartı, bir çizim türünü ilk görüşünde kısa bir süre duraklar. İlk sayfa çevirirken duraklamasın diye kıvrılma, uygulama
   * açılıp boşta kalınca bir kez, göz görmeyecek kadar saydam çizilip kaldırılır. komsu: parmak()'taki gibi.
   */
  let isinan = '';
  function isit(alan, komsu) {
    const g0 = document.documentElement.dataset.gorunum;
    if (isinan === g0 || kapali() || suren || !alan.firstElementChild) return;
    isinan = g0;
    const g = yap('gecis isinma');
    g.setAttribute('aria-hidden', 'true');
    alan.after(g);
    const c = hazirla(g, kopya(alan), { sayfa: komsu(1), kayma: 0 }, 1);
    // Parçalar kare kare eklenir ki tek karede uzun durmasın.
    const parcalar = Array.from(g.querySelectorAll('.gecis-sayfa, .arka, .kat-golge, .kat-altgolge'));
    parcalar.forEach(p => { p.style.display = 'none'; });
    let son = 2;
    const kare = () => {
      const p = parcalar.shift();
      if (p) p.style.display = '';
      else if (!son--) return g.remove();
      c.ciz(0.3 + son * 0.1, 24);
      requestAnimationFrame(kare);
    };
    kare();
  }

  /**
   * Parmakla sayfa çevirme başlar. komsu(yon): o yandaki sayfanın öğesi (kaydırılmamış). Döndürülen: { kay(dx, dy), birak(hiz) → yon | 0 }.
   * birak yön döndürürse çağıran sayfayı hemen değiştirir; hareket kendi başına tamamlanır.
   */
  function parmak(alan, komsu) {
    if (kapali()) return null;
    const eski = kopya(alan);
    let yon = 0;
    let c = null;
    let s = null;
    let t = 0;
    let kalkis = 0;
    const kur = y => {
      const g = katman(alan);
      yon = y;
      s = suren = { g, alan };
      c = hazirla(g, { sayfa: eski.sayfa.cloneNode(true), kayma: eski.kayma }, { sayfa: komsu(y), kayma: 0 }, y);
    };
    return {
      kay(dx, dy) {
        const y = dx < 0 ? 1 : -1;
        if (y !== yon && Math.abs(dx) > 2) kur(y);
        if (!c || suren !== s) return;
        const yol = Math.abs(dx) / c.en;
        t = modern() ? Math.min(1, yol) : Math.min(1, yol * 0.62);
        kalkis = Math.max(-90, Math.min(90, -dy * 0.5 + 34 * Math.min(1, yol * 4)));
        c.ciz(t, kalkis);
      },
      birak(dx, hiz) {
        if (!c || suren !== s) return 0;
        const ileri = Math.abs(dx) > 64 || (Math.abs(dx) > 18 && Math.abs(hiz) > 0.45 && (hiz < 0) === (yon > 0));
        const kalan = ileri ? 1 - t : t;
        const k0 = kalkis;
        const t0 = t;
        const hedef = ileri ? 1 : 0;
        const sure = Math.max(170, Math.min(modern() ? 300 : 440, (modern() ? 320 : 520) * kalan + 90));
        yurut(s, t0, hedef, sure, yavasla, x => {
          const p = hedef === t0 ? 1 : (x - t0) / (hedef - t0);
          c.ciz(x, k0 * (1 - p));
        });
        return ileri ? yon : 0;
      },
    };
  }

  // ───────────── Satırlar ─────────────

  /**
   * fn sayfayı değiştirirken yeri değişen öğeleri eski yerinden yeni yerine kaydırır, yeni gelenleri belirtir.
   * secici: izlenecek öğeler; kimlik(el): öğenin değişmeyen adı.
   */
  function yerlestir(kap, secici, kimlik, fn, ayar) {
    if (kapali()) return fn();
    const olc = () => new Map(Array.from(kap.querySelectorAll(secici)).map((e, sira) => [kimlik(e), { e, sira, y: e.getBoundingClientRect().top }]));
    const once = olc();
    const sonuc = fn();
    const sonra = olc();
    const boy = window.innerHeight;
    const atlayanlar = []; // en az iki satırın üstünden geçenler
    for (const [ad, { e, y, sira }] of sonra) {
      const o = once.get(ad);
      if (o) {
        const d = o.y - y;
        if (Math.abs(d) > 0.5 && (y < boy + 200 || o.y < boy + 200)) {
          const a = e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 280, easing: EGRI_YER, fill: 'backwards' });
          if (Math.abs(o.sira - sira) > 1) atlayanlar.push([e, a]);
        }
      } else if (y < boy && !(ayar && ayar.yeniBelirmesin)) {
        e.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EGRI_GEL, fill: 'backwards' });
      }
    }
    // Tek bir satır uzağa gidiyorsa kaldırılmış kâğıt gibi ötekilerin üstünden geçer; yazılar iç içe girmez.
    if (atlayanlar.length === 1) {
      const [e, a] = atlayanlar[0];
      e.classList.add('oturuyor');
      a.onfinish = a.oncancel = () => e.classList.remove('oturuyor');
    }
    return sonuc;
  }

  /** Bırakılan öğe, parmağın bıraktığı yerden yerine oturur. ustu: bırakıldığı anda ekrandaki üst kenarı. */
  function otur(el, ustu) {
    if (!el || kapali()) return;
    const d = ustu - el.getBoundingClientRect().top;
    el.classList.add('oturuyor');
    const a = el.animate([{ transform: `translateY(${d}px) scale(1.015)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)', fill: 'backwards' });
    a.onfinish = a.oncancel = () => el.classList.remove('oturuyor');
  }

  // ───────────── Pencereler ─────────────

  /** Alttan açılan yaprak ya da yandan açılan çekmece parmakla geri çekilince kapanır. eksen: 'y' aşağı, 'x' sola. */
  function cekipKapat(el, ortu, eksen, kapat) {
    let d = null;
    const al_ = (t, e) => (eksen === 'y' ? Math.max(0, t.clientY - e.y) : Math.max(0, e.x - t.clientX));
    el.addEventListener('touchstart', e => {
      if (e.touches.length > 1 || e.target.closest('input, textarea, select, .surukle-sec, [contenteditable]')) {
        d = null;
        return;
      }
      const t = e.touches[0];
      d = { x: t.clientX, y: t.clientY, an: performance.now(), hal: '', son: 0, sonAn: performance.now(), hiz: 0 };
    }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (!d || d.hal === 'birak') return;
      const t = e.touches[0];
      const dx = t.clientX - d.x;
      const dy = t.clientY - d.y;
      if (!d.hal) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        const uygun = eksen === 'y' ? dy > 0 && dy > Math.abs(dx) && el.scrollTop <= 0 : dx < 0 && -dx > Math.abs(dy) * 1.2;
        d.hal = uygun ? 'cek' : 'birak';
        if (uygun) el.style.animation = 'none';
      }
      if (d.hal !== 'cek') return;
      if (e.cancelable) e.preventDefault();
      const yol = al_(t, d);
      const an = performance.now();
      if (an > d.sonAn) d.hiz = 0.6 * d.hiz + 0.4 * ((yol - d.son) / (an - d.sonAn));
      d.son = yol;
      d.sonAn = an;
      el.style.transform = eksen === 'y' ? `translateY(${yol}px)` : `translateX(${-yol}px)`;
      const tam = eksen === 'y' ? el.offsetHeight : el.offsetWidth;
      ortu.style.opacity = String(Math.max(0, 1 - yol / tam));
    }, { passive: false });
    const son = () => {
      if (!d || d.hal !== 'cek') {
        d = null;
        return;
      }
      const tam = eksen === 'y' ? el.offsetHeight : el.offsetWidth;
      const yol = d.son;
      const hizli = d.hiz > 0.5;
      d = null;
      if (yol > Math.min(150, tam * 0.35) || (hizli && yol > 16)) {
        kapat(yol);
        return;
      }
      el.style.transform = '';
      ortu.style.opacity = '';
      if (!kapali()) el.animate([{ transform: eksen === 'y' ? `translateY(${yol}px)` : `translateX(${-yol}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' });
    };
    el.addEventListener('touchend', son);
    el.addEventListener('touchcancel', son);
  }

  /** Yeni görünüm dokunulan yerden yuvarlak büyüyerek yayılır (tarayıcı desteklemiyorsa hemen değişir). */
  function yay(nokta, fn) {
    if (kapali() || typeof document.startViewTransition !== 'function') {
      fn();
      return;
    }
    const x = nokta ? nokta.x : innerWidth / 2;
    const y = nokta ? nokta.y : innerHeight / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.classList.add('tema-yayiliyor');
    const v = document.startViewTransition(fn);
    v.ready.then(() => {
      document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 520, easing: EGRI_YER, pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
    v.finished.catch(() => {}).then(() => document.documentElement.classList.remove('tema-yayiliyor'));
  }

  /** Öğeye kısa bir hareket sınıfı verir; bitince kaldırır. */
  function oynat(el, sinif, sure) {
    if (!el) return;
    el.classList.remove(sinif);
    void el.getBoundingClientRect();
    el.classList.add(sinif);
    setTimeout(() => el.classList.remove(sinif), sure || 700);
  }

  window.HR = { al, gec, parmak, isit, bitir, yerlestir, otur, cekipKapat, yay, oynat, kapali, suruyor: () => !!suren };
})();
