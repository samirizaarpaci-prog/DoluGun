/*
 * DoluGün — üyelik: SRA Atölye hesabı (isteğe bağlı).
 * Nefes'teki ve Bilgi Odası'ndaki (src/account.js, memberSync) sistemin aynısı: aynı Firebase projesi, aynı hesaplar. Birinde açılan
 * hesapla ötekilere de girilir. Kütüphane yok, Firebase'in REST adresleri. Uygulama hesapsız da tam çalışır.
 * Planlar, rutinler ve zincirler hiçbir zaman gönderilmez; telefonda kalır, hesaba bağlı değildir.
 * Sunucuda: hesap (ad, e-posta, şifrenin özeti) ve yöneticinin üye listesi için users/{uid} kaydı (uyeKaydi). DoluGün'ün kendine ait
 * bir koleksiyonu yoktur; bu yüzden ortak Firestore kurallarında DoluGün için bir bölüm gerekmez.
 */
(function () {
  'use strict';

  const gunAnahtari = d => window.DG.tarihStr(d || (typeof window.__saat === 'function' ? new Date(window.__saat()) : new Date()));

  const FB = { apiKey: 'AIzaSyBBkKrSm7xFkXMC9lMcPPxJEpLQKNDO-0o', projectId: 'bilgi-odasi' };
  const IT = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  const ST = 'https://securetoken.googleapis.com/v1/token';
  const FS = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(FB.projectId) + '/databases/(default)/documents/';
  const KEY = '?key=' + encodeURIComponent(FB.apiKey);
  const OTURUM_ANAHTARI = 'dolugun.oturum';
  const GIZLILIK_ADRESI = 'https://samirizaarpaci-prog.github.io/dolugun/gizlilik.html';
  const HESAP_SILME_ADRESI = 'https://samirizaarpaci-prog.github.io/dolugun/hesap-silme.html';

  // Oturum (alan adları Bilgi Odası'ndakiyle aynı): { uid, email, name, verified, no, created, idToken, refreshToken, exp }
  let oturum = oturumYukle();
  function oturumYukle() {
    try {
      const o = JSON.parse(localStorage.getItem(OTURUM_ANAHTARI) || 'null');
      return o && typeof o === 'object' && o.uid && o.refreshToken ? o : null;
    } catch (e) { return null; }
  }
  function oturumSakla() {
    try {
      if (oturum) localStorage.setItem(OTURUM_ANAHTARI, JSON.stringify(oturum));
      else localStorage.removeItem(OTURUM_ANAHTARI);
    } catch (e) { /* yer yoksa sessiz geç */ }
  }
  const sorun = (code, status) => ({ code: code, status: status || 0 });

  /* Firestore değer biçimi */
  function fsDeger(v) {
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (typeof v === 'string') return { stringValue: v };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(fsDeger) } };
    if (typeof v === 'object') return { mapValue: { fields: fsAlanlar(v) } };
    return { stringValue: String(v) };
  }
  function fsAlanlar(o) { const f = {}; Object.keys(o).forEach(k => { f[k] = fsDeger(o[k]); }); return f; }
  function fsOku(v) {
    if (!v) return null;
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return +v.integerValue;
    if ('doubleValue' in v) return v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue;
    if ('timestampValue' in v) return v.timestampValue;
    if ('nullValue' in v) return null;
    if ('mapValue' in v) { const o = {}; const f = v.mapValue.fields || {}; Object.keys(f).forEach(k => { o[k] = fsOku(f[k]); }); return o; }
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsOku);
    return null;
  }

  /* İstekler telefonda uygulamanın kabuğundan geçer (MainActivity, Ag): sayfa telefonun içinden açıldığı için tarayıcı kısıtlarına
     takılmaz. Kabuk yalnız Firebase'in üç adresine bağlanır. Tarayıcıda (denemelerde) fetch kullanılır. */
  const kabuk = window.DoluGunAndroid && typeof window.DoluGunAndroid.ag === 'function' ? window.DoluGunAndroid : null;
  const bekleyen = new Map();
  let agNo = 0;
  window.doluGunAg = function (no, durum, govde) {
    const coz = bekleyen.get(no);
    if (!coz) return;
    bekleyen.delete(no);
    coz({ status: durum, govde: govde });
  };
  function gonder(adres, secenek, ms) {
    if (kabuk) {
      return new Promise(coz => {
        const no = ++agNo;
        bekleyen.set(no, coz);
        setTimeout(() => window.doluGunAg(no, 0, ''), ms + 3000);
        kabuk.ag(no, JSON.stringify({ adres: adres, yontem: secenek.method || 'GET', basliklar: secenek.headers || {}, govde: secenek.body || '', ms: ms }));
      });
    }
    const ctl = new AbortController();
    const sayac = setTimeout(() => ctl.abort(), ms);
    return fetch(adres, Object.assign({}, secenek, { signal: ctl.signal }))
      .then(async r => ({ status: r.status, govde: await r.text() }), () => ({ status: 0, govde: '' }))
      .finally(() => clearTimeout(sayac));
  }
  async function istek(adres, secenek, ms) {
    const r = await gonder(adres, secenek, ms || 15000);
    if (!r.status) throw sorun('NETWORK');
    let j = null;
    try { j = JSON.parse(r.govde); } catch (e) { j = null; }
    if (r.status < 200 || r.status >= 300) {
      const h = (j && j.error) || {};
      // Hesap hataları "EMAIL_EXISTS" gibi bir kodla gelir; Firestore hataları durum adıyla ("PERMISSION_DENIED")
      const m = h.message && /^[A-Z_]+(\s|:|$)/.test(h.message) ? h.message : h.status || 'HTTP_' + r.status;
      throw sorun(String(m).split(/[\s:]/)[0], r.status);
    }
    return j || {};
  }
  const post = (yol, govde, basliklar) => istek(IT + yol + KEY, {
    method: 'POST',
    headers: Object.assign({ 'Content-Type': 'application/json' }, basliklar || {}),
    body: JSON.stringify(govde),
  });
  const sureSonu = s => Date.now() + (parseInt(s || '3600', 10) - 120) * 1000;

  /* Üye No: hesabın değişmeyen kimliğinden (uid) üretilir; Bilgi Odası'ndakiyle aynı formül, bu yüzden aynı kişinin bütün
     uygulamalarda aynı numarası olur. SHA-256('bilgi-odasi-uye:' + uid), ilk 40 bit, 8 harf/rakam (I, L, O, U yok), XXXX-XXXX.
     Sunucuya yazılmaz; yönetici de uid'den hesaplar. */
  const NO_ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  async function uyeNo(uid) {
    if (!uid) return '';
    const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('bilgi-odasi-uye:' + uid)));
    let n = 0; for (let i = 0; i < 5; i++) n = n * 256 + b[i]; // ilk 40 bit → 8 harf (40 bit tam sayıya sığar)
    let s = ''; for (let i = 0; i < 8; i++) { s = NO_ABC[n % 32] + s; n = Math.floor(n / 32); }
    return s.slice(0, 4) + '-' + s.slice(4);
  }
  async function noHazirla() {
    if (!oturum || !oturum.uid || oturum.no) return;
    const uid = oturum.uid;
    let n = '';
    try { n = await uyeNo(uid); } catch (e) { return; } // bir dahakine
    if (oturum && oturum.uid === uid) { oturum.no = n; oturumSakla(); }
  }
  function authtan(j, onceki) {
    const ayni = onceki && onceki.uid === (j.localId || onceki.uid);
    return {
      uid: j.localId || (onceki && onceki.uid) || '',
      email: String(j.email || (onceki && onceki.email) || '').toLowerCase(),
      name: j.displayName != null && j.displayName !== '' ? j.displayName : (onceki && onceki.name) || '',
      verified: onceki ? !!onceki.verified : false,
      no: ayni ? onceki.no || '' : '',
      created: ayni ? onceki.created || 0 : 0, // hesabın açıldığı an (lookup'tan; üye listesi için)
      idToken: j.idToken,
      refreshToken: j.refreshToken || (onceki && onceki.refreshToken) || '',
      exp: sureSonu(j.expiresIn),
    };
  }
  async function bak() {
    const j = await post('lookup', { idToken: oturum.idToken });
    const u = (j.users || [])[0];
    if (!u) throw sorun('USER_NOT_FOUND');
    oturum.email = String(u.email || oturum.email).toLowerCase();
    oturum.name = u.displayName || oturum.name || '';
    oturum.verified = !!u.emailVerified;
    if (u.createdAt) oturum.created = Number(u.createdAt) || oturum.created || 0;
  }
  async function yenile() {
    const r = await istek(ST + KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(oturum.refreshToken),
    });
    oturum.idToken = r.id_token;
    oturum.refreshToken = r.refresh_token || oturum.refreshToken;
    oturum.exp = sureSonu(r.expires_in);
  }
  async function anahtar() {
    if (!oturum) throw sorun('NOT_SIGNED_IN');
    if (!oturum.idToken || Date.now() > oturum.exp) { await yenile(); oturumSakla(); }
    return oturum.idToken;
  }
  /* Bu hatalardan biri gelirse hesap artık yoktur ya da oturum geçersizdir (ör. şifre başka uygulamada değişti). */
  const GITTI = ['USER_NOT_FOUND', 'USER_DISABLED', 'TOKEN_EXPIRED', 'INVALID_REFRESH_TOKEN', 'INVALID_ID_TOKEN'];

  const fsAd = yol => 'projects/' + FB.projectId + '/databases/(default)/documents/' + yol;
  function belgeOku(d) {
    if (!d || !d.name) return null;
    const o = fsOku({ mapValue: { fields: d.fields || {} } }) || {};
    o.path = String(d.name).split('/documents/')[1] || '';
    return o;
  }

  const HESAP = {
    /* Arka planda: hesap hâlâ var mı, e-posta doğrulandı mı */
    async kontrol() {
      if (!oturum) return oturum;
      try { await anahtar(); await bak(); oturumSakla(); await noHazirla(); }
      catch (e) { if (GITTI.indexOf(e.code) >= 0) { oturum = null; oturumSakla(); } }
      return oturum;
    },
    async uyeOl(ad, eposta, sifre) {
      const j = await post('signUp', { email: eposta, password: sifre, returnSecureToken: true });
      oturum = authtan(j, null);
      if (ad) {
        try { const u = await post('update', { idToken: oturum.idToken, displayName: ad, returnSecureToken: true }); oturum = authtan(u, oturum); }
        catch (e) { /* ad sonra da yazılabilir */ }
        oturum.name = ad;
      }
      oturumSakla();
      await noHazirla();
      try { await HESAP.dogrulamaGonder(); } catch (e) { /* yeniden gönderilebilir */ }
      return oturum;
    },
    async girisYap(eposta, sifre) {
      const j = await post('signInWithPassword', { email: eposta, password: sifre, returnSecureToken: true });
      oturum = authtan(j, null);
      try { await bak(); } catch (e) { /* bir dahaki kontrolde */ }
      oturumSakla();
      await noHazirla();
      return oturum;
    },
    async dogrulamaGonder() { await post('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: await anahtar() }, { 'X-Firebase-Locale': 'tr' }); },
    async sifreSifirla(eposta) { await post('sendOobCode', { requestType: 'PASSWORD_RESET', email: eposta }, { 'X-Firebase-Locale': 'tr' }); },
    /* "Doğruladım": doğrulandıysa yeni bir anahtar al (Firestore kuralları anahtardaki bilgiye bakar) */
    async dogrulandiMi() {
      await anahtar(); await bak();
      if (oturum.verified) await yenile();
      oturumSakla();
      return oturum.verified;
    },
    cikis() { oturum = null; oturumSakla(); },
    /* Adı değiştir: hesabın adı Firebase'de değişir (öteki uygulamalarda da). Üye No değişmez. */
    async adDegistir(ad) {
      if (!oturum) throw sorun('NOT_SIGNED_IN');
      const u = await post('update', { idToken: await anahtar(), displayName: ad, returnSecureToken: true });
      oturum = Object.assign(authtan(u, oturum), { verified: oturum.verified, name: ad });
      oturumSakla();
      return oturum;
    },
    /* Güvenlik için eski şifre yeniden sorulur; sonra şifre değişir ve oturum yeni anahtarla sürer */
    async sifreDegistir(eski, yeni) {
      if (!oturum) throw sorun('NOT_SIGNED_IN');
      const j = await post('signInWithPassword', { email: oturum.email, password: eski, returnSecureToken: true });
      const u = await post('update', { idToken: j.idToken, password: yeni, returnSecureToken: true });
      oturum = Object.assign(authtan(u, oturum), { verified: oturum.verified });
      oturumSakla();
      return oturum;
    },
    /* Güvenlik için şifre yeniden sorulur; hesap kalıcı olarak silinir. Hesap ortak olduğu için (Bilgi Odası'ndaki gibi)
       üye kaydı, Bilgi Odası'ndaki kullanım istatistiği ve "Ben de istiyorum" kaydı da silinir (yoksa sorun değil). */
    async hesabiSil(sifre) {
      if (!oturum) return;
      const j = await post('signInWithPassword', { email: oturum.email, password: sifre, returnSecureToken: true });
      for (const kol of ['users/', 'stats/', 'interest/']) {
        try { await istek(FS + kol + encodeURIComponent(j.localId) + KEY, { method: 'DELETE', headers: { Authorization: 'Bearer ' + j.idToken } }); } catch (e) { /* */ }
      }
      await post('delete', { idToken: j.idToken });
      oturum = null; oturumSakla();
    },
    /* Firestore: tek belge okuma ve yazma (yalnızca users/{uid} için kullanılır) */
    async fsAl(yol) {
      const t = await anahtar();
      try { return belgeOku(await istek(FS + yol + KEY, { method: 'GET', headers: { Authorization: 'Bearer ' + t } })); }
      catch (e) { if (e.status === 404 && e.code !== 'PERMISSION_DENIED') return null; throw e; }
    },
    async fsYaz(yazilar) {
      const ws = yazilar.map(w => {
        const x = { update: { name: fsAd(w.set), fields: fsAlanlar(w.data || {}) } };
        if (w.now && w.now.length) x.updateTransforms = w.now.map(f => ({ fieldPath: f, setToServerValue: 'REQUEST_TIME' }));
        return x;
      });
      const t = await anahtar();
      return istek(FS.replace(/\/$/, '') + ':commit' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ writes: ws }) }, 30000);
    },
  };

  /* Üye kaydı: her hesap yöneticinin Bilgi Odası'ndaki "Üyeler" listesinde görünür: adı, e-postası, adını değiştirdiyse eski adları
     (en çok 5), hesabı açtığı gün ve uygulamayı son açtığı gün. Bilgi Odası'ndaki memberSync'in aynısı: users/{uid} belgesine
     günde en çok bir kez yazılır (ad değişince ve giriş yapınca hemen); yazmadan önce kendi kaydı okunur, eski ad listeye eklenir.
     Üye No belgeye yazılmaz. İnternet yoksa ya da yazılamazsa yarım saat sonra (açılışta, uygulamaya dönünce) yeniden denenir. */
  const UYE_GUNU_ANAHTARI = 'dolugun.uyeGunu';
  const UYE_YENIDEN = 30 * 60 * 1000;
  const UK = { mesgul: false, tekrar: false, deneme: 0 };
  async function uyeKaydi(zorla) {
    const s = oturum; if (!s || !s.uid || !s.email) return;
    const d = gunAnahtari();
    if (navigator.onLine === false) return; // bağlanınca ('online') yeniden
    if (UK.mesgul) { if (zorla) UK.tekrar = true; return; }
    let son = '';
    try { son = localStorage.getItem(UYE_GUNU_ANAHTARI) || ''; } catch (e) { son = ''; }
    if (!zorla && (son === d + '|' + s.uid || Date.now() - (UK.deneme || 0) < UYE_YENIDEN)) return;
    UK.mesgul = true; UK.deneme = Date.now(); UK.tekrar = false;
    try {
      const yol = 'users/' + s.uid;
      const cur = await HESAP.fsAl(yol);
      const name = String(s.name || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      const was = cur && typeof cur.name === 'string' ? cur.name.trim() : '';
      let names = cur && Array.isArray(cur.names) ? cur.names.filter(x => typeof x === 'string' && x.trim()) : [];
      if (was && was !== name) names = [was].concat(names); // ad değişmiş (bu telefonda ya da başka yerde): eskisi en başa
      names = names.filter((x, i, a) => x !== name && a.indexOf(x) === i).slice(0, 5).map(x => x.slice(0, 40));
      const since = s.created ? gunAnahtari(new Date(s.created)) : (cur && typeof cur.since === 'string' && cur.since) || d;
      await HESAP.fsYaz([{ set: yol, data: { name: name, email: s.email, names: names, since: since, last: d }, now: ['updatedAt'] }]);
      try { localStorage.setItem(UYE_GUNU_ANAHTARI, d + '|' + s.uid); } catch (e) { /* */ }
    } catch (e) { /* kurallar ya da internet: sonra yine denenir */ }
    finally { UK.mesgul = false; }
    if (UK.tekrar) { UK.tekrar = false; setTimeout(() => uyeKaydi(true), 6000); } // yazılırken ad değiştiyse (sunucu belgeyi 5 sn'den sık yazdırmaz)
  }

  function hataYazisi(e) {
    const c = (e && e.code) || '';
    const M = {
      EMAIL_EXISTS: 'Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.',
      INVALID_EMAIL: 'E-posta adresi geçerli değil.',
      WEAK_PASSWORD: 'Şifre çok zayıf. En az 8 karakter kullan.',
      INVALID_LOGIN_CREDENTIALS: 'E-posta ya da şifre yanlış.',
      INVALID_PASSWORD: 'E-posta ya da şifre yanlış.',
      EMAIL_NOT_FOUND: 'E-posta ya da şifre yanlış.',
      USER_DISABLED: 'Bu hesap kapatılmış.',
      TOO_MANY_ATTEMPTS_TRY_LATER: 'Çok fazla deneme yapıldı. Biraz sonra yeniden dene.',
      OPERATION_NOT_ALLOWED: 'Üyelik şu an kapalı.',
      CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Güvenlik için çıkış yapıp yeniden giriş yap.',
      TOKEN_EXPIRED: 'Oturumun sona erdi. Yeniden giriş yap.',
      INVALID_REFRESH_TOKEN: 'Oturumun sona erdi. Yeniden giriş yap.',
      USER_NOT_FOUND: 'Hesap bulunamadı. Yeniden giriş yap.',
      NETWORK: 'İnternet bağlantısı yok. Bağlanıp yeniden dene.',
    };
    // Beklenmeyen hatada kodu da göster: ekran görüntüsünden sorunu bulmak kolaylaşır.
    return M[c] || 'Bir sorun oldu' + (c ? ' (' + c + ')' : '') + '. Biraz sonra yeniden dene.';
  }
  const sifreYanlisMi = e => !!e && (e.code === 'INVALID_LOGIN_CREDENTIALS' || e.code === 'INVALID_PASSWORD');

  window.HS = {
    oturum: () => oturum,
    kontrol: HESAP.kontrol, uyeOl: HESAP.uyeOl, girisYap: HESAP.girisYap, dogrulamaGonder: HESAP.dogrulamaGonder,
    sifreSifirla: HESAP.sifreSifirla, dogrulandiMi: HESAP.dogrulandiMi, cikis: HESAP.cikis, adDegistir: HESAP.adDegistir,
    sifreDegistir: HESAP.sifreDegistir,
    async hesabiSil(sifre) {
      await HESAP.hesabiSil(sifre);
      try { localStorage.removeItem(UYE_GUNU_ANAHTARI); } catch (e) { /* */ }
    },
    noHazirla, uyeKaydi, hataYazisi, sifreYanlisMi, gunAnahtari, GIZLILIK_ADRESI, HESAP_SILME_ADRESI,
  };
})();
