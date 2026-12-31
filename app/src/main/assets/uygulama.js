/*
 * DoluGün — ekranlar ve dokunuşlar. Kurallar cekirdek.js'tedir (window.DG).
 * Sayfa Android'de bir WebView içinde açılır; telefon işleri window.DoluGunAndroid köprüsüyle yapılır
 * (sürüm, sistem çubuklarının rengi, titreşim, yedek dosyası). Köprü yoksa (tarayıcıda) yerine basit karşılıklar çalışır.
 */
(function () {
  'use strict';

  const DG = window.DG;
  const MZ = window.MZ;
  const SES = window.SES;
  const SURUM = '1.0.10';
  const ANAHTAR = 'dolugun';
  const android = window.DoluGunAndroid || null;

  const YENILIKLER = [
    {
      surum: '1.0.10',
      tarih: '30 Aralık 2026',
      maddeler: [
        'İki görünüm: Doğal ve Modern (Ayarlar → Görünüm). Doğal’da defterin bir masanın üstünde durur; on iki masadan birini, gündüzü ya da geceyi seç. Modern lacivert ya da beyazdır.',
        '“Telefona göre” seçilirse telefonun koyu temaya geçince uygulama da geçer.',
        'Sayfalar parmağınla kitap gibi çevrilir. Menü ve alttan açılan pencereler sürüklenerek kapanır.',
        'Gün, Hafta, Ay, Yıl ve Zincir artık altta. Açık olana bir daha dokununca bugüne dönersin.',
        'Rutinler, Zinciri Kırma’nın içine taşındı: üstteki “Zincirler | Rutinler”den geç.',
        'Zincirlerin sırası değişir: zinciri basılı tutup sürükle.',
        'Bütün işlerin bitince sayfaya “Dolu gün” damgası vurulur. Sol üstteki menüde bu haftanın dolu günleri görünür.',
        'Günlük planda vakti gelen iş işaretlidir.',
        'Widget da seçtiğin görünüme uyar.',
      ],
    },
    {
      surum: '1.0.9',
      tarih: '24 Aralık 2026',
      maddeler: [
        'Tamamını kopyala: planın, rutinin ya da Plan Arşivi’ndeki planın ⋯ menüsünden bütün satırlar bir kerede kopyalanır. Mesajlara ve notlara da yapıştırabilirsin.',
        'Kopyalananı yapıştır: aynı menüden başka bir güne, haftaya, aya, yıla ya da rutine yapıştır. Orada satırlar varsa sonuna mı ekleneceği, yerine mi konacağı sorulur; geri alabilirsin.',
      ],
    },
    {
      surum: '1.0.8',
      tarih: '24 Aralık 2026',
      maddeler: ['Saat doğrudan yazılır: soldaki sütuna dokun, 7.45 ya da 9-11 yaz. Saat seçme ekranı kalktı.', 'Zinciri Kırma: taşlar her ay başka ve doğal akışında dizilir. Sayılar hep sol üstten başlar, sağ altta biter. Boyadığın günler yerinde.'],
    },
    {
      surum: '1.0.7',
      tarih: '24 Aralık 2026',
      maddeler: [
        'Plan Arşivi (sol üstteki menüde): günlük, haftalık, aylık, yıllık plan ya da rutin hazırla. Başlangıç tarihini seçip başlatana kadar orada bekler.',
        'Zinciri Kırma’da her ayın taşları artık başka dizilir.',
      ],
    },
    {
      surum: '1.0.6',
      tarih: '24 Aralık 2026',
      maddeler: [
        'Bildirim zili: günlük planda saati olan her işin sağında, kırmızı [ işaretinin solunda. Dokununca sallanıp renklenir ve o saatte bildirim gelir.',
        'Zil açıkken işi basılı tutunca “Zamanında” ve “… dk önce” seçenekleri çıkar.',
        'Rutinden gelen işin zili yalnız o gün için değişir; “Rutine de uygula” dersen her seferinde geçerli olur.',
        'Genel bildirim: Ayarlar’dan aç, saatini seç; her gün o saatte “Gününü kontrol et!” diye haber verir.',
        'Widget: bugünün planı ana ekranda. İşleri oradan da işaretleyebilirsin. Eklemek için: Ayarlar → Ana ekrana widget ekle.',
        'Üyelik (isteğe bağlı): Ayarlar’ın en üstünden SRA Atölye hesabınla gir ya da üye ol. Bilgi Odası, Hareket ve Nefes ile aynı hesap. Planların yine yalnız bu telefonda durur.',
      ],
    },
    {
      surum: '1.0.5',
      tarih: '24 Aralık 2026',
      maddeler: [
        'Zincirler arşivlenebilir: listede zincirin yanındaki kutu düğmesine dokun ya da zinciri açıp ⋯ menüsünden “Arşivle”yi seç.',
        'Listenin altındaki “Arşiv”de durur; günleri silinmez. Aynı düğmeyle geri çıkar.',
      ],
    },
    {
      surum: '1.0.4',
      tarih: '24 Aralık 2026',
      maddeler: [
        'Zinciri Kırma: menüden açılır. Her alışkanlık için ay ay bir taş diyagramı; her ayın kendi rengi var. Günün taşına bir kez dokununca yarısı, iki kez dokununca tamamı yapılmış olur.',
        'Taş tamamlanınca üst üste konan iki taşın sesi çıkar (Ayarlar’dan kapatılabilir). Son dokunuşlar alttaki “Geri al” ile geri alınır.',
        'Rutinler de kendiliğinden zincir olur: rutinin bütün işleri işaretlenince o günün taşı dolar. Bu zincirler rutin silinmeden silinebilir.',
        'Yıllık plan: üstte tarihsiz işler, on iki ayın takvimi aynı ekranda, altında aylar arası tarihli işler (18 Oca–24 Şub).',
        'Aynı güne birden çok rutin gelince hepsinin işleri o günün planında yazar. İki rutinde de olan iş bir kez yazılır.',
        'Haftalık ve aylık plan da rutin yapılabilir; onlarda da çakışan rutinler birlikte yazar.',
        'Saatler ve günler sürükleyerek seçilir: parmağını sürükleyince aradakilerin hepsi, tek tek dokununca yalnız dokundukların.',
        'Saat aralığı yazılabilir (09.00-11.00 Ders). Haftalıkta “Pzt, Cum: Spor” gibi ayrı günler de olur.',
        'Aylık ve yıllık takvimde günleri basılı tutup sürükleyince o günlere iş yazılır.',
      ],
    },
    {
      surum: '1.0.3',
      tarih: '18 Aralık 2026',
      maddeler: [
        'Satır boşluğu: boş satırda Enter’a basınca araya boşluk kalır, alttaki satırda yazmaya devam edersin. Menüde “Altına boşluk bırak” da var.',
        'Boşluk kaldırılabilir: içine yazınca dolar; basılı tutup menüden “Boşluğu sil”; alttaki satırın başında silme tuşu; bir satırı sürükleyip boşluğun üstüne bırakınca satır boşluğun yerine geçer.',
        'Boşluk da basılı tutulup sürüklenerek taşınır.',
        'Yeni satır açıkken uygulamadan çıkılınca araya kalan boş satır artık kalmaz; daha önce kalmış olanlar da kendiliğinden temizlendi.',
        'Yeni satırda önce saate dokununca satırın kaybolması düzeltildi.',
        'Not uygulamasından yapıştırılan plandaki boş satırlar boşluk olur; görünmez işaretlerden boş satır oluşmaz.',
      ],
    },
    {
      surum: '1.0.2',
      tarih: '17 Aralık 2026',
      maddeler: [
        'Haftalık plan: üstte günü belirlenmemiş işler, altta günlük plan gibi tablo. Sol sütunda gün ya da gün aralığı (Pazartesi, Pzt–Per).',
        'Aylık plan: üstte ayın takvimi, altında tarihsiz işler, onun altında gün aralıklı tablo (ör. 18–24).',
        'Sol sütuna dokununca gün seçici açılır: bir güne dokun; aralık için son güne de dokun.',
        '“Salı-Perşembe Proje” ya da “18-24 Proje” yazınca günler kendiliğinden sola geçer.',
        'Aylık takvimde bir güne dokununca o güne denk gelen işler öne çıkar; oradan o günün günlük planına gidilir.',
        'Haftalık ve aylık planda da onay kutuları, kırmızı [ ile istisna, not satırları ve sürükleyerek sıralama var.',
        'Menüden: güne ya da tarihe göre sırala, geçen haftanın ya da ayın planını getir, boşalt.',
      ],
    },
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
    ['Yazmak', 'Satıra dokun ve yaz. Enter bir alt satır açar. Yazmayı bitirmek için boş bir yere dokun ya da geri tuşuna bas.'],
    ['Saat', 'Soldaki sütuna dokunup saati yaz: 7.45 ya da 745. Aralık için 9-11 ya da 09001100, ayrı saatler için 14.00, 20.00. Silersen iş saatsiz kalır. Satıra “7.30 Nefes” ya da “9.00-11.00 Ders” yazarsan saat kendiliğinden sola geçer. Saat yazmak zorunlu değil; işleri sırayla da yazabilirsin.'],
    ['Yapıldı', 'Kutuya dokun: tik atılır, işin üstü çizilir ve silikleşir. Bir daha dokunursan geri alınır.'],
    ['İstisna', 'İşin sağındaki kırmızı [ işaretine dokun, planın yerine çıkan acil işi yaz. [İstisna: …] olarak görünür. Silmek için yazısını temizle.'],
    ['Saatsiz işler', 'Tablonun üstüne yazdıkların o gün yapılacak, saati ve sırası olmayan işlerdir.'],
    ['Sıra', 'Satırı basılı tutup sürükle. Basılı tutup bırakırsan ya da noktasına dokunursan satır menüsü açılır: araya satır, not satırı, taşıma, silme.'],
    ['Satır boşluğu', 'Boş satırda Enter’a basınca o satır boşluk olarak kalır, alttaki satırda yazmaya devam edersin. Boşluğu kaldırmak için: içine yaz (dolar), basılı tutup menüden “Boşluğu sil”, alttaki satırın başında silme tuşu ya da bir satırı sürükleyip boşluğun üstüne bırak. Boşluk da basılı tutulup sürüklenebilir.'],
    ['Not satırı', '“//” ile başlayan satır kutusuz not satırı olur; başlık ya da açıklama için.'],
    ['Günler', 'Sayfayı parmağınla sola ya da sağa çevir; ‹ › düğmeleri de aynı işi görür. Takvimden istediğin güne gidersin. Alttaki açık sekmeye bir daha dokununca bugüne dönersin.'],
    ['Dolu gün', 'Sayfadaki bütün kutular işaretlenince “Dolu gün” damgası vurulur. Sol üstteki menüde bu haftanın günleri durur; dolan gün renklenir, güne dokununca açılır.'],
    ['Görünüm', 'Ayarlar’dan seçilir. Doğal’da masanı ve gündüzü ya da geceyi, Modern’de laciverti ya da beyazı seçersin. “Telefona göre” dersen telefonun koyu temasına uyar.'],
    ['Sürükleyerek seçmek', 'Gün ve tarih seçerken parmağını ilkinden sonuncusuna sürükle: aradakilerin hepsi seçilir. Tek tek dokunursan yalnız dokundukların seçilir. Seçili bir güne yeniden dokununca seçimden çıkar.'],
    ['Haftalık plan', 'Üste günü belirlenmemiş işleri yaz. Tabloda sol sütuna dokunup günleri seç. “Salı-Perşembe Proje”, “Cuma: Temizlik” ya da “Pzt, Cum: Spor” yazınca gün kendiliğinden sola geçer.'],
    ['Aylık plan', 'Üstte ayın takvimi, altında tarihsiz işler, onun altında gün aralıklı işler. Takvimde günleri basılı tutup sürükleyince o günlere iş yazarsın; sol sütundan da seçebilir ya da “18-24 Proje” yazabilirsin. Bir güne dokununca o günün işleri öne çıkar; “Günlük plana git” ile o güne geçersin, geri tuşu aylık plana döndürür.'],
    ['Yıllık plan', 'Üstte tarihsiz işler, altında on iki ayın takvimi, onun altında tarihli işler. Takvimde ilk günü basılı tutup son güne sürükle; aylar arasında da olur. Ya da “18 Ocak-24 Şubat Proje” yaz. Bir aya dokununca o ayın planı açılır.'],
    ['Bildirim', 'Saati olan işin yanındaki zile dokun; renklenince açıktır, bir daha dokununca kapanır. Kaç dakika önce geleceğini seçmek için işi basılı tut. Saat aralığında başlangıçta gelir. İşaretlenen işin bildirimi gelmez.'],
    ['Genel bildirim', 'Ayarlar’dan açılır: her gün seçtiğin saatte “Gününü kontrol et!” bildirimi gelir.'],
    ['Widget', 'Ayarlar’dan “Ana ekrana widget ekle”ye dokun ya da ana ekranda boş yere basılı tutup widget’lardan DoluGün’ü seç. Bugünün planını gösterir; kutuya dokununca iş işaretlenir. Kenarlarından çekerek büyütebilirsin.'],
    ['Hesabım', 'Üyelik isteğe bağlıdır; uygulama hesapsız da tam çalışır. Planların hesaba gönderilmez.'],
    ['Rutin', 'Günlük, haftalık ya da aylık planda ⋯ menüsünden “Bu planı rutin yap”: plan seçtiğin günlerde, her hafta ya da her ay kendiliğinden gelir. Aynı güne birden çok rutin gelirse hepsinin işleri yazar. Bir planda yaptığın değişiklik yalnız o planı etkiler; rutini değiştirmek için “Rutini bu plana göre güncelle”yi seç ya da Zincir sekmesindeki Rutinler’den düzenle.'],
    ['Zinciri Kırma', 'Alttaki Zincir sekmesinden aç, “Yeni zincir” ile alışkanlığını yaz. Günün taşına bir dokunuş yarısı (soluk renk), iki dokunuş tamamı (tam renk) demektir. Yanlış dokunursan alttaki “Geri al”; eski bir günü değiştirmek için taşı basılı tut. Sağa sola çevirince ay değişir.'],
    ['Zincirlerin sırası', 'Listede zinciri basılı tutup sürükle, istediğin yere bırak. Sürüklemeden bırakırsan adını değiştirme, arşivleme ve silme çıkar.'],
    ['Arşiv', 'Ara verdiğin ya da bitirdiğin zinciri yanındaki kutu düğmesiyle arşive koy. Listenin altındaki “Arşiv”de günleriyle birlikte durur; istediğinde geri çıkarırsın. Rutinin zinciri arşivdeyken rutin planlara gelmeye devam eder.'],
    ['Plan Arşivi', 'Sol üstteki menüden açılır. Plan ya da rutini önceden hazırlayıp sakla. “Başlat”a dokunup başlangıç tarihini seçince planlarına geçer ve arşivden çıkar; o zamana kadar hiçbir güne yazılmaz, bildirimi gelmez. O günde plan varsa silinmez, işler birlikte yazılır.'],
    ['Rutinin zinciri', 'Her rutin için bir zincir kendiliğinden eklenir. Rutinin o günkü bütün işleri işaretlenince taş dolar, biri bile eksikse boş kalır. Haftalık rutin haftanın, aylık rutin ayın bütün taşlarını doldurur. Zinciri ⋯ menüsünden silersen rutin kalır; rutinin ekranından yeniden ekleyebilirsin.'],
    ['Tamamını kopyalama', 'Planın ya da rutinin ⋯ menüsünden “Tamamını kopyala”ya dokun. Sonra istediğin günün, haftanın ya da rutinin ⋯ menüsünden “Kopyalananı yapıştır” de. Mesaj ve not uygulamalarına da yapıştırılır. İşaretler ve istisnalar kopyalanmaz.'],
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
      const o = JSON.parse(ham);
      const d = DG.durumuDuzelt(o);
      if (o && o.surum < 2) {
        // 1.0.4'te kayıt düzeni değişti: eski kaydın aslı bir kenarda dursun. Önceden çakışan rutinlerden yalnız sonuncusu geliyordu;
        // kayıtlı bugüne ve sonraki planlara ötekilerin işleri de eklenir.
        try { localStorage.setItem(ANAHTAR + '.surum1', ham); } catch (e) { /* yer yok */ }
        DG.rutinleriUygula(d, bugun());
      }
      return d;
    } catch (e) {
      try { localStorage.setItem(ANAHTAR + '.bozuk', ham); } catch (e2) { /* yer yok */ }
      return null;
    }
  }

  // Kullanılacak yerlerden önce tanımlı olsun diye burada (gorunumBilgisi kayıtta da kullanılır).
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
        localStorage.setItem(ANAHTAR + '.gorunum', JSON.stringify(gorunumBilgisi()));
      } catch (e) {
        bildir('Kaydedilemedi. Telefonda yer kalmamış olabilir.');
      }
      telefonaGonder();
    });
  }

  // ───────────── Widget ve bildirimler için telefona verilen özet ─────────────

  const simdikiAn = () => {
    const d = simdi();
    const iki = n => (n < 10 ? '0' : '') + n;
    return DG.tarihStr(d) + 'T' + iki(d.getHours()) + ':' + iki(d.getMinutes());
  };
  const OZET_GUNU = 31; // uygulama bu kadar gün açılmasa da widget ve bildirimler sürer

  let gonderZaman = null;
  /** Planı kabuğa verir: widget'ı yeniler, bildirimleri kurar. Art arda değişikliklerde bir kez gönderilir. */
  function telefonaGonder(hemen) {
    if (!android || typeof android.telefonVerisi !== 'function') return;
    clearTimeout(gonderZaman);
    if (!hemen) {
      gonderZaman = setTimeout(() => telefonaGonder(true), 300);
      return;
    }
    gonderZaman = null;
    widgetIsleriniAl();
    kopru('telefonVerisi', JSON.stringify(Object.assign({ surum: 1, tema: gorunumBilgisi().tema, gorunum: durum.ayarlar.gorunum, genel: durum.ayarlar.genel }, DG.telefonOzeti(durum, simdikiAn(), OZET_GUNU))));
  }

  /** Widget'ta atılan tikleri kayda geçirir. Değişen olduysa true. */
  function widgetIsleriniAl() {
    let L = [];
    try { L = JSON.parse(kopru('widgetIsleri') || '[]'); } catch (e) { return false; }
    let degisti = false;
    for (const is of L) degisti = DG.widgetIsi(durum, is) || degisti;
    if (degisti) {
      ui.sanal = null;
      kaydet();
    }
    return degisti;
  }

  const ui = {
    ekran: 'gun',
    tarih: bugun(),
    sonBugun: bugun(),
    duzen: null, // { liste, id, alan: 'metin'|'istisna', el, bosSil } — bosSil: yazısı boş kalırsa (saati, günü olsa da) satır kalkar
    sanal: null, // kayıtlı olmayan planların önbelleği (Map: dönem → plan)
    hafta: DG.haftaBasi(bugun()), // görünen haftanın pazartesisi
    ay: bugun().slice(0, 7), // görünen ay
    yil: bugun().slice(0, 4), // görünen yıl
    aySecili: null, // aylık takvimde seçilen gün
    donusler: [], // geri tuşunun döneceği ekranlar (yıldan aya, aydan güne, zincirden plana gidilince)
    rutinSurumu: 0,
    rutinId: null,
    taslakId: null,
    zincirId: null,
    zincirAy: bugun().slice(0, 7), // zincirde görünen ay
    takvimAy: null,
    takvimAmac: 'gun',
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
    yapistir: cizgi('<path d="M9 5H7a2 2 0 0 0-2 2v11.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3.2" width="6" height="3.8" rx="1.2"/><path d="M12 10.5v6M9.6 14.2 12 16.6l2.4-2.4"/>'),
    bosluk: cizgi('<path d="M4 5.5h16M4 18.5h16M12 8.5v7M9.5 10.5 12 8l2.5 2.5M9.5 13.5 12 16l2.5-2.5"/>'),
    zincir: cizgi('<path d="M10 13.8a4.1 4.1 0 0 0 6 .4l2.7-2.7a4.1 4.1 0 0 0-5.8-5.8l-1.5 1.5"/><path d="M14 10.2a4.1 4.1 0 0 0-6-.4l-2.7 2.7a4.1 4.1 0 0 0 5.8 5.8l1.5-1.5"/>'),
    arsiv: cizgi('<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2"/><path d="M5.2 9v9a2 2 0 0 0 2 2h9.6a2 2 0 0 0 2-2V9M10 13h4"/>'),
    arsivden: cizgi('<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2"/><path d="M5.2 9v9a2 2 0 0 0 2 2h9.6a2 2 0 0 0 2-2V9M12 17v-5M9.8 14.2 12 12l2.2 2.2"/>'),
    gerial: cizgi('<path d="M8.5 5 4.5 9l4 4"/><path d="M4.5 9h9.7a5.3 5.3 0 0 1 0 10.6H9"/>', 2),
    kalem: cizgi('<path d="M4.5 19.5l1-4L16.2 4.8a1.8 1.8 0 0 1 2.5 0l.5.5a1.8 1.8 0 0 1 0 2.5L8.5 18.5z"/><path d="M14 7l3 3"/>'),
    zil: cizgi('<path d="M6 16.8V11a6 6 0 0 1 12 0v5.8l1.4 1.7H4.6zM10.3 20.8a1.9 1.9 0 0 0 3.4 0M12 5V3.4"/>'),
    zilsiz: cizgi('<path d="M8 6.5A6 6 0 0 1 18 11v4M18 18.5H4.6L6 16.8V11c0-.6.1-1.2.3-1.8M10.3 20.8a1.9 1.9 0 0 0 3.4 0M4 4l16 16"/>'),
    saat: cizgi('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2"/>'),
    widget: cizgi('<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M9 3.5v17M12 9h5M12 13h5"/>'),
    kisi: cizgi('<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>'),
    kilit: cizgi('<rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    cikis: cizgi('<path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10M15 8l4 4-4 4M19 12H9.5"/>'),
    goz: cizgi('<path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>'),
    guncelle: cizgi('<path d="M4.5 12a7.5 7.5 0 0 1 12.8-5.3L19.5 9M19.5 4.5V9H15M19.5 12a7.5 7.5 0 0 1-12.8 5.3L4.5 15M4.5 19.5V15H9"/>'),
  };
  const ZIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><g><path class="govde" d="M6 16.8V11a6 6 0 0 1 12 0v5.8l1.4 1.7H4.6zM12 5V3.4"/><path class="dil" d="M10.3 20.8a1.9 1.9 0 0 0 3.4 0"/></g></svg>';
  const TIK = '<svg class="tik" viewBox="0 0 30 30" aria-hidden="true"><path pathLength="1" d="M5.6 19.4c2.1 1.5 3.7 3.3 5 5.6C14.4 17.6 19.6 10.6 27.6 4.6"/></svg>';

  // ───────────── Görünüm ─────────────

  const MASALAR = [
    ['mese', 'Açık Meşe'], ['ceviz', 'Koyu Ceviz'], ['hus', 'Beyaz Huş'], ['zeytin', 'Zeytin Ağacı'], ['rahle', 'Rahle'], ['maun', 'Maun'],
    ['bahce', 'Bahçe'], ['hasir', 'Hasır'], ['keten', 'Keten'], ['mermer', 'Mermer'], ['traverten', 'Traverten'], ['kayrak', 'Kayrak'],
  ];
  const KOYU_MASALAR = ['ceviz', 'rahle', 'maun', 'kayrak']; // gündüz de üstündeki yazı açık renk olur

  /** Telefon koyu temada mı (Telefona göre seçiliyse). */
  function telefonKoyu() {
    const k = kopru('telefonKoyu');
    return typeof k === 'boolean' ? k : matchMedia('(prefers-color-scheme: dark)').matches;
  }

  /** Uygulanan görünüm: { gorunum: 'dogal'|'modern', tema: 'acik'|'koyu', boyut, masa }. Işık iki görünümde ayrı saklanır. */
  function gorunumBilgisi() {
    const a = durum.ayarlar;
    const isik = a.gorunum === 'modern' ? a.modernTema : a.tema;
    return { gorunum: a.gorunum, tema: (isik === 'sistem' ? telefonKoyu() : isik === 'koyu') ? 'koyu' : 'acik', boyut: a.boyut, masa: a.masa };
  }

  function gorunumUygula() {
    const g = gorunumBilgisi();
    const k = document.documentElement;
    Object.assign(k.dataset, g);
    k.classList.toggle('koyu-masa', KOYU_MASALAR.includes(g.masa));
    for (const ad of ['dogal', 'modern']) {
      const s = document.getElementById('stil-' + ad);
      if (s) s.media = g.gorunum === ad ? 'all' : 'not all';
    }
    cubuklar();
  }

  let cubukHali = '';
  /** Telefonun saat ve gezinme çubuğundaki simgeler altındaki zemine göre açık ya da koyu olur; açılışta görünen renk de buradan gider. */
  function cubuklar() {
    const g = gorunumBilgisi();
    const dogal = g.gorunum === 'dogal';
    const ustAcik = g.tema === 'koyu' || (dogal && KOYU_MASALAR.includes(g.masa)); // simgeler açık renk
    const altAcik = g.tema === 'koyu' || (dogal && sekmeSirasi(ui.ekran) >= 0); // sekme şeridi koyu ahşap
    const zemin = { 'dogal/acik': '#f5edda', 'dogal/koyu': '#2b2620', 'modern/acik': '#f4f7fd', 'modern/koyu': '#0b1636' }[g.gorunum + '/' + g.tema];
    const hal = [ustAcik, altAcik, zemin].join();
    if (hal === cubukHali) return;
    cubukHali = hal;
    kopru('cubuklar', ustAcik, altAcik, zemin);
  }

  /** Kabuk söyler: saat şeridinin ve alttaki gezinme çubuğunun boyu (CSS pikseli). Sayfa bunların altına da çizilir. */
  window.doluGunKenar = function (ust, alt) {
    const k = document.documentElement.style;
    k.setProperty('--ust-bosluk', ust + 'px');
    k.setProperty('--alt-bosluk', alt + 'px');
    document.documentElement.classList.toggle('tuslu', alt > 30); // altta kaydırma çizgisi değil, tuşlar var
  };

  /** Telefonun koyu tema ayarı değişti. */
  window.doluGunTema = function () {
    const once = document.documentElement.dataset.tema;
    gorunumUygula();
    if (document.documentElement.dataset.tema !== once) yerindeCiz();
  };

  const satirBoyu = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--satir')) || 40;

  // ───────────── Plan ve bağlam ─────────────

  const PLAN_TURLERI = ['gun', 'hafta', 'ay', 'yil'];
  /** Günlük, haftalık, aylık ya da yıllık plan ekranı mı (üst çubuk, kaydırma ve gezinme bunlarda aynı). */
  const planEkrani = () => PLAN_TURLERI.includes(ui.ekran);
  /** Görünen dönem: gün, haftanın pazartesisi, ay ya da yıl. */
  const donem = tur => (tur === 'gun' ? ui.tarih : ui[tur]);
  const depo = tur => durum[DG.TURLER[tur].depo];

  /** Görünen planın verisi. Kayıtlı değilse rutinlerden hesaplanan kopya önbellekte tutulur (kimlikleri değişmesin), ilk değişiklikte kaydedilir. */
  function planVerisi(tur) {
    const t = donem(tur);
    if (depo(tur)[t]) return DG.planGetir(durum, tur, t);
    const anahtar = tur + t + '/' + ui.rutinSurumu;
    if (!ui.sanal) ui.sanal = new Map();
    if (!ui.sanal.has(anahtar)) {
      if (ui.sanal.size > 8) ui.sanal.delete(ui.sanal.keys().next().value);
      ui.sanal.set(anahtar, DG.planGetir(durum, tur, t));
    }
    return ui.sanal.get(anahtar);
  }

  const birlestirVe = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' ve ' + L[L.length - 1]);
  const kopyala = v => (v ? v.map(x => x.slice()) : null);

  /**
   * Soldaki sütun her plan türünde başka şey tutar: günlükte saat, haftalıkta haftanın günleri, aylıkta ayın günleri, yıllıkta yılın
   * günleri. Hepsi seçiciyle (sürükleyerek) seçilir, yazıdan da ayıklanır. Ekran kodunun geri kalanı bu farkı bilmez.
   * t: planın dönemi; rutin planında null.
   */
  const SOL = {
    gun: () => ({
      ipucu: 'saat',
      ustIpucu: 'saatsiz iş ekle',
      ustAdi: 'Saatsiz işler',
      yazi: s => DG.saatYazisi(s.saat),
      sik: s => !!s.saat && s.saat.length > 5,
      deger: s => s.saat || null,
      ata: (s, v) => { s.saat = v || null; },
      ayikla: m => {
        const a = DG.satirAyikla(m);
        return { sol: a.saat, metin: a.metin, not: a.not };
      },
    }),
    hafta: () => ({
      ipucu: 'gün',
      ustIpucu: 'günü belirlenmemiş iş ekle',
      ustAdi: 'Günü belirlenmemiş işler',
      yazi: s => DG.gunEtiketi(s.sol),
      sik: s => DG.gunEtiketi(s.sol).length > 10,
      deger: s => s.sol || null,
      ata: (s, v) => { s.sol = kopyala(v); },
      ayikla: m => DG.haftaSatirAyikla(m),
    }),
    ay: t => ({
      ipucu: 'gün',
      ustIpucu: 'tarihsiz iş ekle',
      ustAdi: 'Tarihsiz işler',
      yazi: s => DG.aralikEtiketi(s.sol),
      sik: s => DG.aralikEtiketi(s.sol).length > 5,
      deger: s => s.sol || null,
      ata: (s, v) => { s.sol = kopyala(v); },
      ayikla: m => DG.aySatirAyikla(m, t ? DG.ayinGunSayisi(t) : 31),
    }),
    yil: t => ({
      ipucu: 'tarih',
      ustIpucu: 'tarihsiz iş ekle',
      ustAdi: 'Tarihsiz işler',
      yazi: s => DG.yilEtiketi(s.sol, t),
      sik: s => DG.yilEtiketi(s.sol, t).length > 6,
      deger: s => s.sol || null,
      ata: (s, v) => { s.sol = kopyala(v); },
      ayikla: m => DG.yilSatirAyikla(m, t),
    }),
  };
  const solEsit = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
  /** Satır boş mu: ne yazısı ne sol sütunu var. */
  const doluMu = (o, ctx) => !!((o.metin && o.metin.trim()) || ctx.sol.deger(o));

  /** Düzenlenen planın bağlamı: günlük, haftalık, aylık, yıllık plan; rutinin ya da arşivdeki taslağın planı (sablon). */
  const ARTIK_YIL = '2028'; // yılı belli olmayan taslakta 29 Şubat da seçilebilsin; başlatılınca o yıla uydurulur
  /** Ekranda düzenlenen rutin ya da Plan Arşivi'ndeki taslak. */
  const sablonum = () => (ui.ekran === 'rutin' ? DG.rutinBul(durum, ui.rutinId) : ui.ekran === 'taslak' ? DG.taslakBul(durum, ui.taslakId) : null);
  function baglam() {
    if (ui.ekran === 'rutin' || ui.ekran === 'taslak') {
      const taslak = ui.ekran === 'taslak';
      const r = sablonum();
      const plan = r ? r.plan : { ust: [], satirlar: [] };
      const tur = r ? r.tur : 'gun';
      return {
        tur,
        donem: null,
        sablon: true,
        plan,
        rutinler: r && !taslak ? [r] : [],
        sol: SOL[tur](tur === 'yil' ? ARTIK_YIL : null),
        degistir(fn) {
          fn();
          if (taslak) kaydet();
          else rutinlerDegisti();
        },
        kopar() {},
        sil(liste, id) {
          const i = plan[liste].findIndex(o => o.id === id);
          return i >= 0 ? plan[liste].splice(i, 1)[0] : null;
        },
        yeni(liste, o) {
          o = o || {};
          if (liste === 'ust') return { id: DG.yeniId(), metin: o.metin || '' };
          return Object.assign({ id: DG.yeniId(), metin: o.metin || '', not: !!o.not, bosluk: !!o.bosluk }, tur === 'gun' ? { saat: o.sol || null } : { sol: kopyala(o.sol) });
        },
      };
    }
    const tur = planEkrani() ? ui.ekran : 'gun';
    const t = donem(tur);
    const v = planVerisi(tur);
    const plan = v.plan;
    return {
      tur,
      donem: t,
      sablon: false,
      plan,
      rutinler: v.rutinler,
      sol: SOL[tur](t),
      degistir(fn) {
        if (!depo(tur)[t]) depo(tur)[t] = plan;
        fn();
        kaydet();
        queueMicrotask(basYenile);
        // Aylık ve yıllık planda satır değişince üstteki takvimin işaretleri de değişsin (satırın kendisi yerinde güncellenir).
        if (tur === 'ay' || tur === 'yil') queueMicrotask(takvimIsaretleriniYenile);
      },
      kopar(o) { DG.bagiKopar(plan, o); },
      sil(liste, id) { return DG.ogeSil(plan, liste, id); },
      yeni(liste, o) {
        o = o || {};
        if (liste === 'ust') return DG.yeniIs({ metin: o.metin || '' });
        const x = { metin: o.metin || '', not: !!o.not, bosluk: !!o.bosluk };
        return tur === 'gun' ? DG.yeniSatir(Object.assign(x, { saat: o.sol || null })) : DG.yeniPlanSatiri(Object.assign(x, { sol: kopyala(o.sol) }));
      },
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

  /** Alttaki sekmeler: [ekran, ikon, ad]. Rutinler, Zinciri Kırma'nın içinde ayrı bir bölümdür; sekmesi aynıdır. */
  const SEKMELER = [['gun', 'gun', 'Gün'], ['hafta', 'hafta', 'Hafta'], ['ay', 'ay', 'Ay'], ['yil', 'yil', 'Yıl'], ['zincirler', 'zincir', 'Zincir']];
  const sekmeSirasi = ekran => SEKMELER.findIndex(s => s[0] === (ekran === 'rutinler' ? 'zincirler' : ekran));
  /** Ekranın derinliği: 0 sekmeler, 1 menüden açılanlar, 2 bir kartın içi. Geçişin yönü buradan bulunur. */
  const derinlik = ekran => (sekmeSirasi(ekran) >= 0 ? 0 : ['arsiv', 'ayarlar', 'yenilikler', 'yardim'].includes(ekran) ? 1 : 2);

  function sekmeCiz() {
    const el = document.getElementById('sekme');
    const i = sekmeSirasi(ui.ekran);
    if (!el.firstChild) {
      el.innerHTML = '<div class="sekme-ic"><i class="sekme-isaret"></i>' + SEKMELER.map(([e, ikon, ad]) => `<button class="sekme-dugme" data-ekran="${e}">${IKON[ikon]}<span>${ad}</span></button>`).join('') + '</div>';
    }
    document.body.classList.toggle('sekmesiz', i < 0); // içerideki ekranlarda sekmeler aşağı iner, yer sayfaya kalır
    cubuklar();
    el.inert = i < 0;
    if (i < 0) return;
    el.style.setProperty('--sira', i);
    $$('.sekme-dugme', el).forEach((b, j) => {
      if (j === i) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
  }

  const BASLIKLAR = {
    rutinler: 'Rutinler', rutin: 'Rutin', arsiv: 'Plan Arşivi', taslak: 'Plan Arşivi', zincirler: 'Zinciri Kırma', zincir: 'Zinciri Kırma', ayarlar: 'Ayarlar', yenilikler: 'Yenilikler', yardim: 'Nasıl kullanılır?', hesap: 'Hesabım',
  };

  /** gecis: { tur: 'sayfa' | 'derin' | 'belir', yon } — verilmezse sayfa hareketsiz değişir. */
  function ciz(gecis) {
    bitir();
    ustCiz();
    sekmeCiz();
    alanCiz(gecis);
  }

  /** Üst çubuk: sekmelerde menü ve takvim, içeride geri. Sayfa kayınca ortadaki adın yerini sayfanın kısa başlığı alır. */
  function ustCiz() {
    const el = document.getElementById('ust');
    const kok = derinlik(ui.ekran) === 0;
    const sag = planEkrani() ? `<button class="ikon" data-eylem="takvim" aria-label="Takvim">${IKON.takvim}</button>`
      : ui.ekran === 'zincir' ? `<button class="ikon" data-eylem="zincir-menu" aria-label="Menü">${IKON.daha}</button>`
      : ui.ekran === 'rutin' || ui.ekran === 'taslak' ? `<button class="ikon" data-eylem="sablon-menu" aria-label="Menü">${IKON.daha}</button>` : '<span></span>';
    el.innerHTML = (kok ? `<button class="ikon" data-eylem="cekmece" aria-label="Menü">${IKON.menu}${yeniSurumVar() ? '<i class="yeni-nokta"></i>' : ''}</button>`
      : `<button class="ikon" data-eylem="geri" aria-label="Geri">${IKON.geri}</button>`)
      + '<h1><span class="marka">DoluGün</span><span class="kisa-ad"></span></h1>' + sag;
  }

  /** Görünen ekranın sayfası (çizilmeden). */
  function sayfaHTML() {
    const ekranlar = {
      gun: gunHTML, hafta: haftaHTML, ay: ayHTML, yil: yilHTML, rutinler: rutinlerHTML, rutin: rutinHTML, arsiv: arsivHTML, taslak: taslakHTML,
      zincirler: zincirlerHTML, zincir: zincirHTML, ayarlar: ayarlarHTML, yenilikler: yeniliklerHTML, yardim: yardimHTML, hesap: hesapHTML,
    };
    const r = sablonum();
    const tur = r ? r.tur : ui.ekran;
    const sinif = ['hafta', 'ay', 'yil'].includes(tur) ? ' tur-' + tur : tur === 'zincir' || tur === 'hesap' ? ' duz-kagit' : '';
    // Doğal'da çizgiler başlığın altından başlar: başlık iki ya da üç satırdır.
    const uc = planEkrani() || !!r || (ui.ekran === 'arsiv' && durum.arsiv.length);
    return `<div class="kagit e-${ui.ekran}${sinif}${uc ? ' bas-3' : ''}">${(ekranlar[ui.ekran] || gunHTML)()}</div>`;
  }

  /** Sayfanın çubukta görünen kısa başlığı: "Bugün · 29 Aralık" */
  function kisaAd() {
    const b = bugun();
    const iki = (yakin, ad) => (yakin ? yakin + ' · ' + ad : ad);
    if (ui.ekran === 'gun') {
      const y = DG.tarihYazisi(ui.tarih, b);
      return iki(y.yakin || y.haftaGunu, y.gunAy);
    }
    if (ui.ekran === 'hafta') return DG.haftaYazisi(ui.hafta, b).aralik;
    if (ui.ekran === 'ay') return DG.ayYazisi(ui.ay, b).ad;
    if (ui.ekran === 'yil') return DG.yilYazisi(ui.yil, b).ad;
    if (ui.ekran === 'zincir') return DG.zincirBul(durum, ui.zincirId) ? DG.zincirAdi(durum, DG.zincirBul(durum, ui.zincirId)) : '';
    return BASLIKLAR[ui.ekran] || '';
  }

  function alanCiz(gecis) {
    const a = alan();
    const eski = gecis ? HR.al(a) : null;
    if (eski) eski.sayfa.remove();
    document.body.dataset.ekran = ui.ekran;
    a.innerHTML = sayfaHTML();
    tabloSiniflari();
    const r = sablonum();
    if (r) rutinGunleriniBagla(r);
    $('#ust .kisa-ad').textContent = kisaAd();
    if (gecis) a.scrollTop = 0;
    kaydi();
    if (ui.ekran === 'zincir' && gecis) {
      HR.oynat($('.mozaik', a), 'diziliyor', 900);
      mozaikHazirla([-1, 1].map(n => DG.ayEkle(ui.zincirAy, n)));
    }
    HR.gec(a, eski, gecis && gecis.tur, gecis && gecis.yon, sonDokunus);
  }

  /** Sayfa yukarıdan ayrıldıysa üst çubuk gölgelenir, başlık görünmez olduysa kısa başlık çubuğa geçer. */
  function kaydi() {
    const a = alan();
    const y = a.scrollTop;
    const bas = $('.tarih-satiri', a);
    document.body.classList.toggle('kaydi', y > 3);
    document.body.classList.toggle('baslik-gecti', !!bas && y > bas.offsetTop + bas.offsetHeight * 0.62);
  }

  /** Kaydırma yerini koruyarak sayfayı yeniden çizer. */
  function yerindeCiz() {
    const a = alan();
    const y = a.scrollTop;
    bitir();
    alanCiz();
    a.scrollTop = y;
    kaydi();
  }

  const ogeAnahtari = e => (e.dataset.id ? e.dataset.liste + '/' + e.dataset.id : 'zincir/' + (e.dataset.zincir || e.dataset.eylem));
  /** Satırları yerinde yeniden çizer: yeri değişen satır eski yerinden kayarak gelir, yeni satır belirir. */
  const akiciCiz = () => HR.yerlestir(alan(), '.satir[data-id], .is[data-id], .zincir-satiri, .arsiv-baslik', ogeAnahtari, yerindeCiz);

  /**
   * Sayfanın başı. Planlarda: tarih (ya da hafta, ay, yıl), kaç işin bittiği, şimdikine dönüş, önceki/sonraki ve menü.
   * o: { yaprak?: [ay, gün, haftanın günü], yakin: 'Bugün', ana: '29 Aralık', ek: 'Salı', rutin, uzakta, birim }
   */
  function tarihSatiri(o) {
    const y = o.yaprak;
    const alt = [o.yakin || o.ek ? o.ana : '', o.yakin ? o.ek : ''].filter(Boolean);
    const s = planSayisi();
    return `<div class="tarih-satiri plan-basi${y ? ' yaprakli' : ''}${s.toplam && s.biten === s.toplam ? ' dolu' : ''}" style="--oran:${oran(s)}">
      ${y ? `<button class="tarih-yaprak" data-eylem="takvim" aria-label="${kac([o.ana, o.ek].join(' '))}, takvim"><i>${kac(y[0])}</i><b>${kac(y[1])}</b><span>${kac(y[2])}</span></button>` : ''}
      <button class="tarih-dugme" data-eylem="takvim"><b>${kac(o.yakin || o.ek || o.ana)}</b><span class="tarih-alt"><span class="tarih-ad">${kac((alt[0] || '').replace(/ (?!–)/g, '\u00a0').replace(/–\u00a0/g, '– '))}</span>${alt[1] ? ` <span class="gun">${kac(alt[1])}</span>` : ''}${o.rutin ? `<span class="rutin-isaret" role="img" aria-label="Rutin">${IKON.rutin}</span>` : ''}</span></button>
      <span class="tarih-dugmeler">
      <button class="kucuk-ikon" data-eylem="onceki" aria-label="Önceki ${o.birim}">${IKON.sol}</button>
      <button class="kucuk-ikon" data-eylem="sonraki" aria-label="Sonraki ${o.birim}">${IKON.sag}</button>
      <button class="kucuk-ikon" data-eylem="gun-menu" aria-label="Menü">${IKON.daha}</button></span>
      <span class="bas-alt"><span class="is-sayisi">${isSayisi(s)}</span><span class="damga">${DAMGA[o.birim]}</span>${o.uzakta ? '<button class="bugun-dugme" data-eylem="bugune">Bugün</button>' : ''}</span>
      <i class="gun-cubugu"></i>
    </div>`;
  }

  /** Plan olmayan ekranların başı: büyük başlık ve altındaki açıklama. */
  const sayfaBasi = (ad, alt) => `<div class="tarih-satiri"><h2 class="sayfa-adi">${kac(ad)}</h2>${alt ? `<p class="sayfa-alt">${kac(alt)}</p>` : ''}</div>`;

  const DAMGA = { gün: 'Dolu gün', hafta: 'Dolu hafta', ay: 'Dolu ay', yıl: 'Dolu yıl' };

  /** Görünen planın iş sayısı: { toplam, biten } */
  function planSayisi() {
    const p = baglam().plan;
    const L = p.ust.filter(DG.isDolu).concat(p.satirlar.filter(DG.yapilacak));
    return { toplam: L.length, biten: L.filter(o => o.bitti).length };
  }
  const oran = s => (s.toplam ? s.biten / s.toplam : 0).toFixed(3);
  const isSayisi = s => (!s.toplam ? 'henüz boş' : s.biten ? `${s.biten} / ${s.toplam} iş bitti` : `${s.toplam} iş`);

  /** Sayfanın başındaki sayıyı, ilerleme çizgisini ve damgayı yeniler. Son iş şimdi bittiyse damga vurulur. */
  function basYenile() {
    const el = $('#alan .plan-basi');
    if (!el || !planEkrani()) return;
    const s = planSayisi();
    const dolu = s.toplam > 0 && s.biten === s.toplam;
    const vuruldu = dolu && !el.classList.contains('dolu');
    el.style.setProperty('--oran', oran(s));
    el.querySelector('.is-sayisi').textContent = isSayisi(s);
    el.classList.toggle('dolu', dolu);
    if (vuruldu) {
      HR.oynat(el, 'vuruluyor', 900);
      setTimeout(() => titret('uzun'), HR.kapali() ? 0 : 190); // damga kâğıda değdiği an
    }
  }

  function gunHTML() {
    const ctx = baglam();
    const b = bugun();
    const y = DG.tarihYazisi(ui.tarih, b);
    const d = DG.tarihten(ui.tarih);
    return tarihSatiri({ yaprak: [DG.AYLAR[d.getMonth()], String(d.getDate()), y.haftaGunu], yakin: y.yakin, ana: y.gunAy, ek: y.haftaGunu, rutin: !!ctx.rutinler.length, uzakta: ui.tarih !== b, birim: 'gün' })
      + planHTML(ctx);
  }

  function haftaHTML() {
    const ctx = baglam();
    const b = bugun();
    const y = DG.haftaYazisi(ui.hafta, b);
    return tarihSatiri({ yakin: y.yakin, ana: y.aralik, rutin: !!ctx.rutinler.length, uzakta: ui.hafta !== DG.haftaBasi(b), birim: 'hafta' })
      + planHTML(ctx);
  }

  const ayinGunleri = ay => DG.sayilara([[1, DG.ayinGunSayisi(ay)]]);
  const gunTarihi = (ay, g) => ay + '-' + (g < 10 ? '0' : '') + g;

  function ayHTML() {
    const b = bugun();
    const y = DG.ayYazisi(ui.ay, b);
    const ctx = baglam();
    const n = DG.ayinGunSayisi(ui.ay);
    if (ui.aySecili > n) ui.aySecili = null;
    const oz = DG.gunOzetleri(ctx.plan, ayinGunleri(ui.ay));
    let h = tarihSatiri({ yakin: y.yakin, ana: y.ad, rutin: !!ctx.rutinler.length, uzakta: ui.ay !== b.slice(0, 7), birim: 'ay' });
    // Takvim: her hafta bir satır, çizgilerin arasında
    h += '<div class="ay-takvim"><div class="ay-satir hg">' + DG.GUN_KISA.map(g => `<span>${g}</span>`).join('') + '</div><div class="ay-satir">';
    let hucre = 0;
    for (let i = 1; i < DG.haftaGunu(ui.ay + '-01'); i++, hucre++) h += '<span></span>';
    for (let d = 1; d <= n; d++, hucre++) {
      if (hucre && hucre % 7 === 0) h += '</div><div class="ay-satir">';
      const c = ['ay-gun'];
      if (gunTarihi(ui.ay, d) === b) c.push('bugun');
      if (ui.aySecili === d) c.push('secili');
      if (oz[d].toplam) c.push(oz[d].biten === oz[d].toplam ? 'tamam' : 'dolu');
      h += `<button class="${c.join(' ')}" data-eylem="ay-gun" data-gun="${d}" data-sira="${d}" aria-label="${d} ${kac(y.ad)}${oz[d].toplam ? ', ' + oz[d].toplam + ' iş' : ''}">${d}${oz[d].toplam ? '<i></i>' : ''}</button>`;
    }
    for (; hucre % 7; hucre++) h += '<span></span>';
    h += '</div></div>';
    if (ui.aySecili) {
      const ty = DG.tarihYazisi(gunTarihi(ui.ay, ui.aySecili), b);
      const say = oz[ui.aySecili].toplam;
      h += `<div class="ay-secim"><span>${kac(ty.gunAy)} ${kac(ty.haftaGunu)} · ${say ? say + ' iş' : 'iş yok'}</span>`
        + `<button class="metin-dugme" data-eylem="ay-gune-git">Günlük plana git ›</button></div>`;
    } else {
      h += '<div class="bosluk"></div>';
    }
    return h + planHTML(ctx);
  }

  /**
   * Yılın on iki ayı bir arada. Hücreler yılın kaçıncı günü olduğunu taşır (data-sira). isaret(gün): hücrenin sınıfları;
   * ad(ay): ay adının düğmesi. Yıllık planda ve yıllık planın tarih seçicisinde kullanılır.
   */
  function yilIzgarasi(yil, isaret, ayDugme, yilsiz) {
    const gunler = DG.yilinGunleri(yil);
    let sira = 0;
    let h = '<div class="yil-izgara">';
    for (let a = 1; a <= 12; a++) {
      const ay = yil + '-' + (a < 10 ? '0' : '') + a;
      h += `<div class="yil-ay"${ayDugme ? ` data-eylem="yil-ay" data-ay="${ay}"` : ''}><b>${DG.AYLAR[a - 1]}</b><div class="yil-gunler">`;
      for (let i = 1; !yilsiz && i < DG.haftaGunu(ay + '-01'); i++) h += '<span></span>';
      for (; sira < gunler.length && Math.floor(gunler[sira] / 100) === a; sira++) {
        h += `<i class="yil-gun ${isaret(sira, gunler[sira])}" data-sira="${sira}">${gunler[sira] % 100}</i>`;
      }
      h += '</div></div>';
    }
    return h + '</div>';
  }

  /** Yıllık takvimde günün sınıfları: işi varsa boyalı (şeridin uçları yuvarlak), hepsi bittiyse soluk; bugün çerçeveli. */
  function yilGunSiniflari(plan, yil) {
    const gunler = DG.yilinGunleri(yil);
    const oz = DG.gunOzetleri(plan, gunler);
    const b = bugun();
    const bugunku = b.slice(0, 4) === yil ? +b.slice(5, 7) * 100 + +b.slice(8, 10) : 0;
    const ayni = (i, j) => gunler[j] && oz[gunler[j]].toplam && Math.floor(gunler[i] / 100) === Math.floor(gunler[j] / 100);
    return i => {
      const o = oz[gunler[i]];
      const c = [];
      if (gunler[i] === bugunku) c.push('bugun');
      if (o.toplam) c.push(o.biten === o.toplam ? 'tamam' : 'dolu', ayni(i, i - 1) ? '' : 'bas', ayni(i, i + 1) ? '' : 'son');
      return c.filter(Boolean).join(' ');
    };
  }

  function yilHTML() {
    const b = bugun();
    const y = DG.yilYazisi(ui.yil, b);
    const ctx = baglam();
    return tarihSatiri({ yakin: y.yakin, ana: y.ad, uzakta: ui.yil !== b.slice(0, 4), birim: 'yıl' })
      + planHTML(ctx, `<div class="yil-takvim" style="--bant:${yilBandi()}">` + yilIzgarasi(ui.yil, yilGunSiniflari(ctx.plan, ui.yil), true) + '</div>');
  }

  // Bu genişlikte görülen en uzun hal: klavye açılınca kısalan ekrana göre çizilmesin.
  const ekranBoyu = { en: 0, boy: 0 };
  function sayfaBoyu(ekran) {
    const a = alan();
    if (ekranBoyu.en !== a.clientWidth) Object.assign(ekranBoyu, { en: a.clientWidth, boy: 0 });
    ekranBoyu.boy = Math.max(ekranBoyu.boy, a.clientHeight);
    return ekranBoyu.boy - (derinlik(ekran || ui.ekran) ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--alt-bosluk')) || 0 : document.getElementById('sekme').offsetHeight);
  }

  /** Bir ayın kaç çizgi aralığı tuttuğu: on iki ay, üstündeki bir iki işle birlikte tek ekrana sığar. Toplam, çizgi aralığının katıdır. */
  function yilBandi() {
    const L = satirBoyu();
    const ustu = gorunumBilgisi().gorunum === 'modern' ? 109 + 1.72 * L : 8 + 4 * L; // başlık, bir iş satırı ve takvimin üst boşluğu
    const enAz = Math.ceil(4 * 86 / L); // gün sayıları bundan sık dizilmez; çok kısa ekranda takvim kayar
    return Math.max(enAz, Math.min(14, Math.floor((sayfaBoyu() - ustu - L / 4 - 5) / L))) / 4;
  }

  /** Aylık ve yıllık takvimdeki işaretleri (iş var, hepsi bitti) yeniden hesaplar. */
  function takvimIsaretleriniYenile() {
    if (ui.ekran === 'yil') {
      const sinif = yilGunSiniflari(baglam().plan, ui.yil);
      for (const g of $$('.yil-takvim .yil-gun')) g.className = 'yil-gun ' + sinif(+g.dataset.sira);
      return;
    }
    if (ui.ekran !== 'ay') return;
    const oz = DG.gunOzetleri(baglam().plan, ayinGunleri(ui.ay));
    for (const b of $$('.ay-gun')) {
      const o = oz[+b.dataset.gun];
      if (!o) continue;
      b.classList.toggle('dolu', o.toplam > 0 && o.biten < o.toplam);
      b.classList.toggle('tamam', o.toplam > 0 && o.biten === o.toplam);
      const i = b.querySelector('i');
      if (o.toplam && !i) b.insertAdjacentHTML('beforeend', '<i></i>');
      if (!o.toplam && i) i.remove();
    }
    const sec = $('.ay-secim span');
    if (sec && ui.aySecili && oz[ui.aySecili]) {
      const say = oz[ui.aySecili].toplam;
      sec.textContent = sec.textContent.replace(/·.*$/, '· ' + (say ? say + ' iş' : 'iş yok'));
    }
  }

  const IPUCLARI = {
    gun: ['Saat yazmak zorunlu değil.', '“7.30 Nefes” yazınca saat sola geçer.', 'Kırmızı [ ile plan yerine çıkan işi yaz.', 'Boş satırda Enter araya boşluk bırakır.'],
    hafta: ['Sol sütuna dokun, günlerin üzerinde parmağını sürükle.', '“Salı-Perşembe Proje” yazınca günler sola geçer.', 'Kırmızı [ ile plan yerine çıkan işi yaz.'],
    ay: ['Takvimde günleri basılı tutup sürükle: o günlere iş yaz.', '“18-24 Proje” yazınca aralık sola geçer.', 'Bir güne dokun: o günün işleri öne çıkar.'],
    yil: ['Takvimde günleri basılı tutup sürükle: o günlere iş yaz.', '“18 Ocak-24 Şubat Proje” yazınca tarih sola geçer.', 'Bir aya dokun: aylık planı açılır.'],
  };

  /** Planın tablosu ve üstündeki işler. ara: ikisinin arasına giren bölüm (yıllık planın takvimi). */
  function planHTML(ctx, ara) {
    const p = ctx.plan;
    let h = '<div class="ust-liste" data-kap="ust">';
    for (const o of p.ust) h += isHTML(o, ctx);
    h += `<div class="is ekle" data-eylem="ust-ekle" onclick="void 0"><span class="arti ipucu">+</span><div class="yazi ipucu">${kac(ctx.sol.ustIpucu)}</div></div>`;
    h += `</div>${ara || '<div class="bosluk"></div>'}<div class="tablo${ui.ekran === 'ay' && ui.aySecili ? ' gun-secili' : ''}" data-kap="satirlar">`;
    for (const s of p.satirlar) h += satirHTML(s, ctx);
    h += `<div class="satir ekle son" data-eylem="satir-ekle" onclick="void 0"><div class="saat ipucu" data-alan="sol">${kac(ctx.sol.ipucu)}</div><div class="hat"><i class="nokta bos"></i></div>`
      + '<span class="arti ipucu">+</span><div class="yazi ipucu">yeni satır</div></div></div>';
    if (!ctx.sablon) {
      h += '<div class="ipuclari"' + (p.satirlar.length ? ' hidden' : '') + '>'
        + IPUCLARI[ctx.tur].map(m => `<div class="ipucu-satiri">${kac(m).replace('[', '<span class="k-yazi">[</span>')}</div>`).join('') + '</div>';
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
    if (s.bosluk) c.push('bosluk-satir');
    if (!ctx.sol.deger(s)) c.push('saatsiz');
    if (s.bitti && !ctx.sablon && !s.not) c.push('bitti');
    const d = duzenBu('satirlar', s.id);
    if (d && d.alan === 'sol') c.push('saat-yaziliyor');
    if (ui.ekran === 'ay' && ui.aySecili && s.sol && s.sol.some(([a, b]) => a <= ui.aySecili && ui.aySecili <= b)) c.push('kapsar');
    return c.join(' ');
  }

  // Not: yazı, saat ve çizgi hücrelerindeki boş onclick bilerek konmuştur. Dokunmatik ekranda tarayıcı, dokunuşu yakındaki
  // tıklanabilir öğeye (onay kutusu) kaydırır; bu hücreler de tıklanabilir sayılınca yazının başına dokunmak işi işaretlemez.
  function satirHTML(s, ctx) {
    return `<div class="${satirSiniflari(s, ctx)}" data-liste="satirlar" data-id="${kac(s.id)}"><div class="saat" data-eylem="sol" onclick="void 0">${solIc(s, ctx)}</div>`
      + `<div class="hat" data-eylem="hat" onclick="void 0"><i class="nokta"></i></div>${s.not || s.bosluk ? '' : kutuHTML(s, ctx)}<div class="yazi" data-eylem="yaz" onclick="void 0">${yaziIc(s, 'satirlar', ctx)}</div></div>`;
  }

  /** Sol sütun hücresi. Uzun olanlar (saat aralığı, birkaç gün, aylar arası tarih) aynı satıra iki üç küçük satır olarak sığar. */
  function solIc(s, ctx) {
    const d = duzenBu('satirlar', s.id);
    if (d && d.alan === 'sol') {
      return `<input class="yazac saat-yazac" type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" maxlength="40" aria-label="Saat" placeholder="7.45" value="${kac(ctx.sol.yazi(s))}">`;
    }
    const y = kac(ctx.sol.yazi(s));
    if (!y || !ctx.sol.sik(s)) return y;
    // Gün ile ayın adı ("18 Oca") birbirinden ayrılmaz, satır çizgiden sonra bölünür.
    return `<span class="sik"><span>${y.replace(/(\d) (?=\D)/g, '$1&nbsp;').replace(/–/g, '–<wbr>')}</span></span>`;
  }

  function yaziIc(o, liste, ctx) {
    const d = duzenBu(liste, o.id);
    if (d && d.alan === 'metin') return yazacHTML(o.metin, liste === 'ust' ? 'Saatsiz iş' : o.bosluk ? 'boş satır' : 'Ne yapacaksın?');
    let h = `<span class="metin" onclick="void 0">${kac(o.metin)}</span>`;
    const zil = liste === 'satirlar' ? zilHTML(o, ctx) : '';
    if (liste !== 'satirlar' || ctx.sablon || o.not) return h + zil;
    if (d && d.alan === 'istisna') {
      h += zil + ` <span class="istisna duzende"><span class="k">[İstisna:</span> <span class="i-metin" contenteditable="plaintext-only" spellcheck="true">${kac(o.istisna || '')}</span><span class="k">]</span></span>`;
    } else if (o.istisna) {
      h += zil + ` <span class="istisna" data-eylem="istisna"><span class="k">[İstisna:</span> <span class="i-metin">${kac(o.istisna)}</span><span class="k">]</span></span>`;
    } else if (o.metin.trim()) {
      h += `<span class="uc">${zil}<span class="kose" data-eylem="istisna" role="button" aria-label="İstisna ekle">[</span></span>`;
    }
    return h;
  }

  /** Bildirim zili: günlük planın (ve günlük rutinin) saati olan işlerinde. Geçmiş günlerde görünmez. */
  function zilHTML(o, ctx) {
    if (ctx.tur !== 'gun' || !DG.zilOlur(o) || (!ctx.sablon && ctx.donem < bugun())) return '';
    const acik = o.zil != null;
    return `<button class="zil${acik ? ' acik' : ''}" data-eylem="zil" aria-pressed="${acik}" aria-label="Bildirim${acik ? ': ' + DG.zilYazisi(o.zil) : ''}">${ZIL}${o.zil ? `<small>${o.zil} dk</small>` : ''}</button>`;
  }

  // ───────────── Bildirim zili ─────────────

  function zilDokun(liste, id) {
    const o = bul(baglam(), liste, id);
    if (o) zilYaz(liste, id, o.zil == null ? 0 : null);
  }

  /** İşin bildirimini açar, kapatır ya da kaç dakika önce geleceğini değiştirir. dk: null kapalı, 0 zamanında. */
  function zilYaz(liste, id, dk) {
    const ctx = baglam();
    const o = bul(ctx, liste, id);
    if (!o || o.zil === dk) return;
    const kapaliydi = o.zil == null;
    ctx.degistir(() => {
      o.zil = dk;
      if (!ctx.sablon && o.k) o.zilOzel = true;
    });
    ogeYenile(liste, id);
    titret('kisa');
    if (dk != null && kapaliydi) {
      const z = $('.zil', ogeEl(liste, id));
      if (z) z.classList.add('caliyor');
    }
    const an = simdikiAn();
    const gecti = dk != null && !ctx.sablon && DG.satirBildirimleri(ctx.donem, o).every(b => b.zaman <= an);
    if (!ctx.sablon && o.k) {
      bildir(gecti ? 'Bugünkü saati geçti; bugün bildirim gelmez.' : dk == null ? 'Bildirim yalnız bu gün için kapandı.' : 'Bildirim yalnız bu gün için.', {
        ad: 'Rutine de uygula',
        fn: () => {
          for (const r of durum.rutinler) for (const x of r.plan.satirlar) if (o.k && o.k.includes(x.id)) x.zil = dk;
          o.zilOzel = false;
          rutinlerDegisti();
          yerindeCiz();
          bildir('Rutine de uygulandı.');
        },
      });
    } else if (gecti) bildir('Bu saat geçti; bildirim gelmez.');
    if (dk != null) izinleriSor();
  }

  /** İşin menüsündeki “… dk önce”: dakika yazılır ya da hazır olanlardan seçilir. */
  function dakikaSor(simdiki) {
    return new Promise(coz => {
      let sonuc = null;
      const k = katmanAc('pencere', '<h2>Kaç dakika önce?</h2>'
        + `<div class="dakika-hazir">${[5, 10, 15, 30, 60].map(d => `<button class="cip${simdiki === d ? ' secili' : ''}" data-dk="${d}">${d}</button>`).join('')}</div>`
        + `<div class="bitis-ayari"><input class="girdi dar" type="number" inputmode="numeric" min="1" max="1440" enterkeyhint="done" aria-label="Dakika" placeholder="…" value="${simdiki || ''}"><span>dk önce</span></div>`
        + '<div class="dugmeler"><button class="dugme" data-cevap="0">Vazgeç</button><button class="dugme ana" data-cevap="1">Tamam</button></div>',
      (e, el, kayit) => {
        const b = e.target.closest('[data-dk], [data-cevap]');
        if (!b) return;
        if (b.dataset.dk) sonuc = +b.dataset.dk;
        else if (b.dataset.cevap === '1') sonuc = deger();
        katmanKapat(kayit);
      });
      const g = k.el.querySelector('input');
      const d = k.el.querySelector('[data-cevap="1"]');
      const deger = () => {
        const n = Math.round(+g.value);
        return n >= 1 && n <= 1440 ? n : null;
      };
      const denetle = () => { d.disabled = deger() == null; };
      g.addEventListener('input', denetle);
      g.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.keyCode === 13) && !d.disabled) {
          e.preventDefault();
          d.click();
        }
      });
      denetle();
      k.kapaninca = () => coz(sonuc);
    });
  }

  /** Bildirim izni ve “tam vaktinde” izni: { izin, kesin }. Kabuk yoksa (tarayıcı) ikisi de var sayılır. */
  function izinDurumu() {
    try { return JSON.parse(kopru('izinDurumu')) || {}; } catch (e) { return { izin: true, kesin: true }; }
  }

  const izinleriSor = () => {
    if (!izinDurumu().izin) kopru('izinIste');
    else kesinSor();
  };

  /** Tam vaktinde gelmesi için telefonun ayarı bir kez sorulur; sonra Ayarlar’dan açılabilir. */
  async function kesinSor() {
    if (izinDurumu().kesin !== false) return;
    try {
      if (localStorage.getItem(ANAHTAR + '.kesinSoruldu')) return;
      localStorage.setItem(ANAHTAR + '.kesinSoruldu', '1');
    } catch (e) { /* yer yok */ }
    if (await sor('Tam vaktinde gelsin mi?', 'Telefon, izin vermezsen bildirimi birkaç dakika geciktirebilir. Açılan sayfada DoluGün’ün “Alarmlar ve hatırlatıcılar” iznini aç.', 'Ayarı aç')) kopru('kesinAyari');
  }

  window.doluGunIzin = function (verildi) {
    if (ui.ekran === 'ayarlar') yerindeCiz();
    if (verildi) {
      telefonaGonder(true);
      kesinSor();
    } else {
      bildir('Bildirim izni kapalı; bildirim gelmez.', { ad: 'İzin ver', fn: () => kopru('izinIste') });
    }
  };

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
      el.querySelector('.saat').innerHTML = solIc(o, ctx);
      const kutu = el.querySelector('.kutu');
      const kutusuz = o.not || o.bosluk;
      if (kutusuz && kutu) kutu.remove();
      if (!kutusuz && !kutu) el.querySelector('.hat').insertAdjacentHTML('afterend', kutuHTML(o, ctx));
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

  /** Siyah çizginin başı (ilk satır), ipuçlarının görünmesi ve şimdiki iş. kok: verilmezse ekrandaki sayfa. */
  function tabloSiniflari(kok) {
    const k = kok || alan();
    const kap = $('[data-kap="satirlar"]', k);
    if (!kap) return;
    const satirlar = $$(':scope > .satir', kap);
    // Baştaki satır boşluklarında çizgi yoktur; çizgi ilk dolu satırın noktasından başlar.
    const ilk = satirlar.findIndex(s => !s.classList.contains('bosluk-satir'));
    satirlar.forEach((s, i) => {
      s.classList.toggle('ilk', i === ilk);
      s.classList.toggle('onde-bosluk', i < ilk);
    });
    const ip = $('.ipuclari', k);
    if (ip) ip.hidden = satirlar.length > 1;
    simdiYenile(k);
  }

  /** Bugünün planında şu anki iş: saati gelmiş son satır. Aralığının sonu geçtiyse ya da işaretlendiyse yoktur. */
  function simdikiSatir(ctx) {
    if (ctx.tur !== 'gun' || ctx.sablon || ctx.donem !== bugun()) return null;
    const an = simdi();
    const dk = an.getHours() * 60 + an.getMinutes();
    let son = null;
    for (const s of ctx.plan.satirlar) {
      if (!s.saat || !DG.yapilacak(s)) continue;
      for (const [a, b] of DG.saatAraliklari(s.saat)) {
        if (a > dk || (son && a < son.a)) continue;
        son = { s, a, b: b > a ? b : null };
      }
    }
    return son && !son.s.bitti && (son.b == null || dk < son.b) ? son.s : null;
  }

  function simdiYenile(kok) {
    const k = kok || alan();
    const s = planEkrani() ? simdikiSatir(baglam()) : null;
    for (const e of $$('.tablo > .satir[data-id]', k)) e.classList.toggle('simdi', !!s && e.dataset.id === s.id);
  }

  // ───────────── Yazma ─────────────

  function duzenle(liste, id, alan_, konum) {
    if (duzenBu(liste, id) && ui.duzen.alan === alan_) return;
    // Aynı satırın başka yerine geçiliyorsa (yazıdan saate) satır boş diye silinmez.
    bitir(duzenBu(liste, id) ? { bosKalsin: true } : undefined);
    const ctx = baglam();
    const o = bul(ctx, liste, id);
    if (!o) return;
    if (alan_ === 'istisna' && (ctx.sablon || o.not || o.bitti)) return;
    if (alan_ === 'sol') {
      if (liste !== 'satirlar') return;
      if (ctx.tur !== 'gun') {
        solSecici(id);
        return;
      }
    }
    ui.duzen = { liste, id, alan: alan_, el: null };
    ogeYenile(liste, id);
    const el = ogeEl(liste, id);
    const ed = !el ? null : el.querySelector({ istisna: '.i-metin', sol: '.saat .yazac' }[alan_] || '.yazi .yazac');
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
    } else if (tur === 'sol') {
      // Uzun yazıda (aralık, birkaç saat) kutu sağa doğru büyür.
      const genislet = () => { ed.style.width = `max(100%, ${ed.value.length * 0.58 + 0.5}em)`; };
      ed.addEventListener('input', genislet);
      ed.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.keyCode !== 13) return;
        e.preventDefault();
        // Saatten sonra işin yazısına geçilir; yazı zaten varsa yazma biter.
        const { liste, id } = ui.duzen || {};
        const o = id && bul(baglam(), liste, id);
        if (o && !o.metin.trim()) duzenle(liste, id, 'metin', 'son');
        else ed.blur();
      });
      genislet();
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
    } else if (tur === 'sol') {
      ed.select(); // yazınca eski saatin yerine geçer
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
    const L0 = ctx.plan[d.liste];
    const sonMu = d.liste === 'satirlar' && L0[L0.length - 1] === o;
    if (d.alan === 'metin') {
      const deger = d.el.value.replace(/\s*[\r\n]+\s*/g, ' ');
      const ayik = d.liste === 'satirlar' ? ctx.sol.ayikla(deger) : { sol: null, metin: deger.trim(), not: false };
      if (d.bosSil && !ayik.metin) {
        ctx.degistir(() => ctx.sil(d.liste, d.id));
        silindi = true;
      } else {
        silindi = metniUygula(ctx, d.liste, o, ayik, ayar);
      }
    } else if (d.alan === 'sol') {
      const a = DG.saatSutunuCoz(d.el.value);
      if (!a.gecerli) {
        bildir('Saat anlaşılmadı. 7.45 ya da 9-11 gibi yaz.');
      } else if (!solEsit(a.saat, ctx.sol.deger(o))) {
        ctx.degistir(() => {
          ctx.kopar(o);
          ctx.sol.ata(o, a.saat);
          if (a.saat) o.bosluk = false;
        });
      }
      if (!doluMu(o, ctx) && !o.bosluk && !(ayar && ayar.bosKalsin)) {
        ctx.degistir(() => ctx.sil(d.liste, d.id));
        silindi = true;
      }
    } else {
      const m = d.el.textContent.replace(/\s+/g, ' ').trim();
      if (m !== (o.istisna || '')) ctx.degistir(() => { o.istisna = m || null; });
    }
    if (silindi) elemaniKaldir(d.liste, d.id);
    else ogeYenile(d.liste, d.id);
    if (silindi && sonMu) sondakiBosluklariSil(ctx);
    return !silindi;
  }

  /**
   * Tablonun sonunda kalan satır boşlukları silinir: son satırda art arda Enter'a basıp yazmayı bırakınca boşluk kalmasın.
   * Rutinden gelen boşluklara dokunulmaz.
   */
  function sondakiBosluklariSil(ctx) {
    const L = ctx.plan.satirlar;
    const silinecek = [];
    for (let i = L.length - 1; i >= 0 && L[i].bosluk && !L[i].k; i--) silinecek.push(L[i].id);
    if (!silinecek.length) return;
    ctx.degistir(() => silinecek.forEach(id => ctx.sil('satirlar', id)));
    silinecek.forEach(id => elemaniKaldir('satirlar', id));
  }

  /** Yazılan metni öğeye işler; değişmediyse hiçbir şey yapmaz. Silindiyse true. */
  function metniUygula(ctx, liste, o, a, ayar) {
    const mevcut = liste === 'satirlar' ? ctx.sol.deger(o) : null;
    const bos = liste === 'satirlar' ? !a.metin && !a.sol && !mevcut : !a.metin;
    if (bos && liste === 'satirlar' && o.bosluk) return false; // satır boşluğu boş kalabilir
    if (bos && !(ayar && ayar.bosKalsin)) {
      if (ctx.plan[liste].includes(o)) ctx.degistir(() => ctx.sil(liste, o.id));
      return true;
    }
    if (liste === 'satirlar') {
      const sol = a.sol || mevcut;
      let not = !!o.not;
      if (a.not) not = true;
      else if (o.not && String(o.metin).trim().startsWith('//')) not = false;
      if (a.metin !== o.metin || !solEsit(sol, mevcut) || not !== !!o.not) {
        ctx.degistir(() => {
          ctx.kopar(o);
          o.metin = a.metin;
          ctx.sol.ata(o, sol);
          o.not = not;
          o.bosluk = false;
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
    const ayir = m => (saatsiz ? { sol: null, metin: m.replace(/\s+/g, ' ').trim(), not: false } : ctx.sol.ayikla(m));
    let ilk;
    let yeniler;
    if (yapistirma) {
      const hepsi = DG.metniBol(deger, { saatsiz, ayikla: ctx.sol.ayikla, bosluklu: !saatsiz });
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
      if (!once.trim() && !sonra.trim() && !(d.liste === 'satirlar' && ctx.sol.deger(o))) {
        if (d.liste === 'satirlar') {
          // Boş satırda Enter: bu satır boşluk olarak kalır, altında yeni satır açılır (araya boşluk bırakıp devam etmek için).
          ui.duzen = null;
          if (!o.bosluk || o.not || o.metin) {
            ctx.degistir(() => {
              ctx.kopar(o);
              o.bosluk = true;
              o.not = false;
              o.metin = '';
            });
          }
          const L = ctx.plan.satirlar;
          const yeni = ctx.yeni('satirlar', {});
          ctx.degistir(() => L.splice(L.indexOf(o) + 1, 0, yeni));
          elemanEkle('satirlar', yeni);
          duzenle('satirlar', yeni.id, 'metin', 0);
          ogeYenile('satirlar', o.id);
          return;
        }
        // Saatsiz işlerde boş satırda Enter: yazmayı bitir.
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
    const eklenen = (yeniler.length ? yeniler : [{ sol: null, metin: '', not: false }])
      .map(y => ctx.yeni(d.liste, saatsiz ? { metin: y.metin } : { sol: y.sol, metin: y.metin, not: y.not, bosluk: !!y.bosluk }));
    ctx.degistir(() => L.splice(yer, 0, ...eklenen));
    eklenen.forEach(y => elemanEkle(d.liste, y));
    // Önce yeni satırda yazmaya geç, sonra eskisini kapat: odak hiç boşa düşmez, klavye kapanıp açılmaz.
    duzenle(d.liste, eklenen[eklenen.length - 1].id, 'metin', yapistirma ? 'son' : 0);
    if (silindi) elemaniKaldir(d.liste, d.id);
    else ogeYenile(d.liste, d.id);
  }

  function metinTus(e, ed) {
    if (!(e.key === 'Backspace' || e.keyCode === 8)) return;
    const d = ui.duzen;
    if (!d || d.el !== ed) return;
    const ctx = baglam();
    const o = bul(ctx, d.liste, d.id);
    if (!o) return;
    const L = ctx.plan[d.liste];
    if (ed.value !== '') {
      // Satırın en başında silme tuşu: üstteki satır boşluğuysa boşluk kalkar (yazı editöründe boş satırı silmek gibi).
      const ust = L[L.indexOf(o) - 1];
      if (d.liste === 'satirlar' && ed.selectionStart === 0 && ed.selectionEnd === 0 && ust && ust.bosluk) {
        e.preventDefault();
        ctx.degistir(() => ctx.sil('satirlar', ust.id));
        elemaniKaldir('satirlar', ust.id);
      }
      return;
    }
    if (d.liste === 'satirlar' && ctx.sol.deger(o)) return;
    // Boş satırda (ya da boşlukta) silme tuşu: satır kalkar, üstteki satırda yazmaya devam edilir.
    e.preventDefault();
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
        o.bosluk = false;
      });
    }
  }

  // ───────────── Sürükleyerek seçim ─────────────

  /**
   * Hücreler üzerinde sürükleyerek seçim. Parmak bir hücreden ötekine sürüklenince aradakilerin hepsi seçilir; tek tek dokununca yalnız
   * dokunulanlar (bir daha dokununca çıkar). Seçili olmayan hücreden başlayan sürükleme seçime eklenir, seçili hücreden başlayan
   * seçimi baştan yapar; satırın eski değeri (eski) duruyorsa ilk sürükleme onun yerine geçer. Hücreler data-sira ile numaralıdır;
   * ardışık numaralar yan yana sayılır.
   * ayar: { sec: Set (yerinde değişir), eski, degisti(dokunulanlar, surer), balon?(bas, son): parmağın üstünde görünen yazı,
   *         saat: true ise eski değerin üstüne ya da bir aralığın içine dokunmak seçimi o hücreye taşır }
   */
  function surukleSecim(kap, ayar) {
    let d = null;
    kap.classList.add('surukle-sec');
    const koy = (yeni, dokunulan, surer) => {
      ayar.sec.clear();
      yeni.forEach(x => ayar.sec.add(x));
      ayar.degisti(dokunulan, surer);
    };
    const arasi = (a, b) => DG.sayilara([[Math.min(a, b), Math.max(a, b)]]);
    kap.addEventListener('pointerdown', e => {
      if (d || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const h = e.target.closest('[data-sira]');
      if (!h) return;
      const sira = +h.dataset.sira;
      d = { pid: e.pointerId, x: e.clientX, y: e.clientY, bas: sira, son: sira, once: new Set(ayar.sec), suruklendi: false };
      try { kap.setPointerCapture(e.pointerId); } catch (er) { /* olmadı */ }
      if (ayar.balon) balonGoster(e, ayar.balon(sira, sira));
    });
    kap.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.pid) return;
      if (!d.suruklendi && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
      const sira = enYakinHucre(kap, e.clientX, e.clientY);
      if (ayar.balon) balonGoster(e, ayar.balon(d.bas, sira));
      if (sira === d.son) return;
      d.son = sira;
      d.suruklendi = true;
      const L = arasi(d.bas, sira);
      koy(new Set((ayar.eski || d.once.has(d.bas) ? [] : Array.from(d.once)).concat(L)), L, true);
    });
    const birak = iptal => e => {
      if (!d || e.pointerId !== d.pid) return;
      const b = d;
      d = null;
      balonGoster(null);
      if (iptal) {
        koy(b.once, [], false);
        return;
      }
      if (!b.suruklendi) dokun(b.bas);
      ayar.eski = false;
      if (b.suruklendi) ayar.degisti([], false);
    };
    const dokun = sira => {
      const yeni = new Set(ayar.sec);
      const varMi = yeni.delete(sira);
      if (!varMi) yeni.add(sira);
      koy(yeni, [sira], false);
    };
    kap.addEventListener('pointerup', birak(false));
    kap.addEventListener('pointercancel', birak(true));
    // Ekran okuyucu ya da klavye: işaretçi olmadan gelen tıklama
    kap.addEventListener('click', e => {
      const h = e.detail === 0 && e.target.closest('[data-sira]');
      if (h) dokun(+h.dataset.sira);
    });
  }

  /** Noktanın üstünde durduğu, yoksa en yakınındaki hücrenin numarası. Yerler her seferinde yeniden ölçülür (yaprak açılırken, sayfa kayarken değişir). */
  function enYakinHucre(kap, x, y) {
    let en = Infinity;
    let sira = null;
    for (const h of $$('[data-sira]', kap)) {
      const r = h.getBoundingClientRect();
      const u = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (u < en) {
        en = u;
        sira = +h.dataset.sira;
        if (!u) break;
      }
    }
    return sira;
  }

  /** Küçük hücrelerde parmağın altında kalan gün, parmağın üstündeki balonda yazar. */
  function balonGoster(e, metin) {
    let b = $('.balon');
    if (!e) {
      if (b) b.remove();
      return;
    }
    if (!b) {
      b = document.createElement('div');
      b.className = 'balon';
      document.getElementById('katman').appendChild(b);
    }
    b.textContent = metin;
    const g = b.offsetWidth / 2 + 8;
    b.style.left = Math.max(g, Math.min(window.innerWidth - g, e.clientX)) + 'px';
    b.style.top = Math.max(8, e.clientY - 84) + 'px';
  }

  /** Seçimi hücrelere boyar: tek duran dolu, aralığın uçları dolu, arası açık. */
  function secimiBoya(kap, sec) {
    for (const h of $$('[data-sira]', kap)) {
      const s = +h.dataset.sira;
      const var_ = sec.has(s);
      const ic = var_ && sec.has(s - 1) && sec.has(s + 1);
      h.classList.toggle('secili', var_ && !ic);
      h.classList.toggle('aralikta', ic);
      h.classList.toggle('sol-uc', var_ && !ic && sec.has(s + 1));
      h.classList.toggle('sag-uc', var_ && !ic && sec.has(s - 1));
      if (h.hasAttribute('aria-pressed')) h.setAttribute('aria-pressed', String(var_));
    }
  }

  // ───────────── Sol sütunun seçicisi ─────────────

  const aralikYazisi = (L, ad) => birlestirVe(L.map(([a, b]) => (a === b ? ad(a) : ad(a) + ' – ' + ad(b))));
  const gunSayisiEki = n => (n > 1 ? ` (${n} gün)` : '');

  /**
   * Plan türünün seçicisi: { baslik, aciklama, html, oku(deger) → Set, yaz(Set) → deger, ozet(Set), balon? }.
   * Hücre numaraları: haftada 1–7, ayda 1–31, yılda yılın kaçıncı günü olduğu.
   */
  function gunSecici(ctx) {
    const t = ctx.donem;
    const aciklama = 'Aralık için parmağını günlerin üzerinde sürükle. Ayrı ayrı günler için tek tek dokun.';
    if (ctx.tur === 'hafta') {
      return {
        baslik: 'Hangi günler?',
        aciklama,
        html: '<div class="secici-izgara hafta">' + DG.GUN_KISA.map((ad, i) => `<button class="secici-gun" data-sira="${i + 1}" aria-pressed="false"><b>${ad}</b>${t ? `<span>${DG.tarihten(DG.gunEkle(t, i)).getDate()}</span>` : ''}</button>`).join('') + '</div>',
        oku: v => new Set(DG.sayilara(v)),
        yaz: sec => DG.araliklara(Array.from(sec)),
        ozet: sec => aralikYazisi(DG.araliklara(Array.from(sec)), g => DG.GUNLER[g - 1]) + gunSayisiEki(sec.size),
      };
    }
    if (ctx.tur === 'ay') {
      const n = t ? DG.ayinGunSayisi(t) : 31;
      const ad = t ? ' ' + DG.AYLAR[+t.slice(5, 7) - 1] : '';
      let h = '<div class="takvim-izgara secici-ay">';
      if (t) h += DG.GUN_KISA.map(g => `<div class="hg">${g}</div>`).join('') + '<span></span>'.repeat(DG.haftaGunu(t + '-01') - 1);
      for (let g = 1; g <= n; g++) h += `<button class="takvim-gun" data-sira="${g}" aria-pressed="false">${g}</button>`;
      return {
        baslik: t ? 'Hangi günler?' : 'Ayın hangi günleri?',
        aciklama,
        html: h + '</div>',
        oku: v => new Set(DG.sayilara(v)),
        yaz: sec => DG.araliklara(Array.from(sec)),
        ozet: sec => aralikYazisi(DG.araliklara(Array.from(sec)), String) + ad + gunSayisiEki(sec.size),
      };
    }
    const yil = t || ARTIK_YIL;
    const gunler = DG.yilinGunleri(yil);
    const yaz = sec => DG.araliklara(Array.from(sec)).map(([a, b]) => [gunler[a], gunler[b]]);
    const ad = i => gunler[i] % 100 + ' ' + DG.AYLAR[Math.floor(gunler[i] / 100) - 1];
    return {
      baslik: 'Hangi tarihler?',
      aciklama: 'Parmağını ilk günden son güne sürükle; aylar arasında da olur. Ayrı ayrı günler için tek tek dokun.',
      html: yilIzgarasi(yil, () => '', false, !t),
      oku: v => new Set((v || []).flatMap(([a, b]) => gunler.map((g, i) => (g >= a && g <= b ? i : -1)).filter(i => i >= 0))),
      yaz,
      ozet: sec => birlestirVe(yaz(sec).map(x => DG.yilEtiketi([x], yil, true))) + gunSayisiEki(sec.size),
      balon: (a, b) => (a === b ? ad(a) : ad(Math.min(a, b)) + ' – ' + ad(Math.max(a, b))),
    };
  }

  /**
   * Sol sütunu seçtiren yaprak. Yeni (boş) satırda seçim yapılmazsa satır kalkar; seçim yapılınca yazısına geçilir.
   */
  function solSecici(id) {
    bitir();
    const ctx = baglam();
    const o = bul(ctx, 'satirlar', id);
    if (!o) return;
    const S = gunSecici(ctx);
    const eskiDeger = ctx.sol.deger(o);
    let bitti = false;
    let deger = () => null; // seçimin şimdiki değeri
    let temizle = () => {};
    const uygula = v => {
      const c = baglam();
      const x = bul(c, 'satirlar', id);
      if (!x) return;
      if (!solEsit(v, c.sol.deger(x))) {
        c.degistir(() => {
          c.kopar(x);
          c.sol.ata(x, v);
          if (v) x.bosluk = false;
        });
      }
      if (!doluMu(x, c) && !x.bosluk) {
        c.degistir(() => c.sil('satirlar', id));
        elemaniKaldir('satirlar', id);
        return;
      }
      ogeYenile('satirlar', id);
      if (!x.metin.trim()) duzenle('satirlar', id, 'metin', 'son');
    };
    const k = katmanAc('yaprak', `<h2>${S.baslik}</h2>`
      + `<p class="aciklama">${S.aciklama}</p>`
      + S.html
      + '<div class="ozet-satiri"><p class="ozet" aria-live="polite"></p><button class="metin-dugme" data-eylem="sec-temizle">Temizle</button></div>'
      + '<div class="dugmeler"><button class="dugme" data-eylem="sec-vazgec">Vazgeç</button><button class="dugme ana" data-eylem="sec-tamam">Tamam</button></div>', (e, el, kayit) => {
      const b = e.target.closest('[data-eylem]');
      if (!b) return;
      if (b.dataset.eylem === 'sec-tamam') {
        bitti = true;
        katmanKapat(kayit);
        uygula(deger());
      } else if (b.dataset.eylem === 'sec-temizle') {
        temizle();
      } else if (b.dataset.eylem === 'sec-vazgec') {
        katmanKapat(kayit);
      }
    }, 'secici-yaprak' + (ctx.tur === 'yil' ? ' genis' : ''));
    k.kapaninca = () => {
      balonGoster(null);
      if (bitti) return;
      const c = baglam();
      const x = bul(c, 'satirlar', id);
      if (x && !doluMu(x, c) && !x.bosluk) {
        c.degistir(() => c.sil('satirlar', id));
        elemaniKaldir('satirlar', id);
      }
    };
    // Seçim boşken Tamam: satırın eski saati (günü) varsa kalkar; yeni satırda bir şey seçmek gerekir.
    const yenile = (ozet, dolu, gecerli) => {
      k.el.querySelector('.ozet').textContent = ozet;
      k.el.querySelector('[data-eylem="sec-tamam"]').disabled = !gecerli || !(dolu || eskiDeger);
      k.el.querySelector('[data-eylem="sec-temizle"]').hidden = !dolu;
    };
    const izgara = k.el.querySelector('.secici-izgara, .takvim-izgara, .yil-izgara');
    const sec = S.oku(eskiDeger);
    deger = () => (sec.size ? S.yaz(sec) : null);
    const goster = () => {
      secimiBoya(izgara, sec);
      yenile(sec.size ? S.ozet(sec) : 'Gün seçilmedi.', sec.size > 0, true);
    };
    temizle = () => {
      sec.clear();
      goster();
    };
    surukleSecim(izgara, { sec, eski: !!eskiDeger, degisti: goster, balon: S.balon });
    goster();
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
    simdiYenile();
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
    if (tur !== 'pencere') HR.cekipKapat(el, ortu, tur === 'cekmece' ? 'x' : 'y', () => katmanKapat(kayit));
    return kayit;
  }

  function katmanKapat(kayit) {
    const k = kayit || yigin[yigin.length - 1];
    if (!k) return false;
    const i = yigin.indexOf(k);
    if (i < 0) return false;
    yigin.splice(i, 1);
    k.el.style.animation = ''; // parmakla çekildiyse kaldığı yerden iner
    k.el.classList.add('kapaniyor');
    k.ortu.classList.add('kapaniyor');
    setTimeout(() => {
      k.el.remove();
      k.ortu.remove();
    }, 220);
    if (k.kapaninca) k.kapaninca();
    return true;
  }

  function hepsiniKapat() {
    while (yigin.length) katmanKapat();
  }

  /** Seçenek listesi: [eylem, ikon, yazı, açıklama?, 'kirmizi'?] */
  function secenekler(liste) {
    return liste.map(([e, ikon, yazi, aciklama, sinif]) =>
      `<button class="secenek${sinif ? ' ' + sinif : ''}" data-secim="${e}">${ikon || ''}<span>${kac(yazi)}${aciklama ? `<small>${kac(aciklama)}</small>` : ''}</span>${sinif === 'secili' ? TIK : ''}</button>`).join('');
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
    const etiket = satirMi ? ctx.sol.yazi(o) : '';
    const baslik = ((etiket ? etiket + ' · ' : '') + (o.metin || '')).trim() || (satirMi ? 'Boş satır' : 'Boş iş');
    const sec = [];
    if (satirMi && o.bosluk) {
      sec.push(['ustune', IKON.yukari, 'Üstüne satır ekle'], ['altina', IKON.asagi, 'Altına satır ekle']);
      sec.push(['sil', IKON.cop, 'Boşluğu sil', 'Alttaki satırlar yukarı kayar', 'kirmizi']);
      menuAc('Satır boşluğu', sec, s => ogeMenusuSecim(liste, id, s));
      return;
    }
    if (satirMi && ctx.tur === 'gun' && o.zil != null && zilHTML(o, ctx)) {
      sec.push(['zil-0', IKON.zil, 'Zamanında', '', o.zil ? '' : 'secili'], ['zil-dk', IKON.saat, (o.zil || '…') + ' dk önce', '', o.zil ? 'secili' : ''], ['zil-kapat', IKON.zilsiz, 'Bildirimi kapat']);
    }
    if (satirMi) {
      sec.push(['ustune', IKON.yukari, 'Üstüne satır ekle'], ['altina', IKON.asagi, 'Altına satır ekle']);
      sec.push(['bosluk-ekle', IKON.bosluk, 'Altına boşluk bırak', 'Araya boş bir satır']);
      sec.push(o.not ? ['kutulu', IKON.kutu, 'Onay kutulu satır yap'] : ['not', IKON.not, 'Not satırı yap', 'Kutusuz; başlık ya da açıklama için']);
      if (!ctx.sablon && !o.not && o.metin.trim()) sec.push(o.istisna ? ['istisna-sil', IKON.kose, 'İstisnayı sil'] : ['istisna', IKON.kose, 'İstisna yaz']);
      sec.push(['usttasi', IKON.tasi, ctx.sol.ustAdi.replace(/ler$/, 'lere').replace(/lar$/, 'lara') + ' taşı']);
    } else {
      sec.push(['tabloya', IKON.tasi, 'Tabloya taşı', 'Plana, en alta']);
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
      akiciCiz();
      duzenle('satirlar', yeni.id, 'metin', 0);
    } else if (s === 'zil-0' || s === 'zil-kapat') {
      zilYaz(liste, id, s === 'zil-0' ? 0 : null);
    } else if (s === 'zil-dk') {
      dakikaSor(o.zil).then(dk => { if (dk) zilYaz(liste, id, dk); });
    } else if (s === 'bosluk-ekle') {
      const yeni = ctx.yeni('satirlar', { bosluk: true });
      ctx.degistir(() => L.splice(L.indexOf(o) + 1, 0, yeni));
      akiciCiz();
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
      if (o.r) yeni.r = o.r; // rutinin işi olarak sayılmaya devam etsin (zincir)
      ctx.degistir(() => {
        ctx.sil(liste, id);
        ctx.plan[hedef].push(yeni);
      });
      akiciCiz();
      bildir(hedef === 'ust' ? ctx.sol.ustAdi.replace(/ler$/, 'lere').replace(/lar$/, 'lara') + ' taşındı.' : 'Tablonun sonuna taşındı.');
    } else if (s === 'sil') {
      const yer = L.indexOf(o);
      let silinen = null;
      ctx.degistir(() => { silinen = ctx.sil(liste, id); });
      akiciCiz();
      bildir(liste !== 'satirlar' ? 'İş silindi.' : silinen && silinen.bosluk ? 'Boşluk silindi.' : 'Satır silindi.', {
        ad: 'Geri al',
        fn: () => {
          const c = baglam();
          c.degistir(() => DG.ogeGeriKoy(c.plan, liste, yer, silinen));
          akiciCiz();
        },
      });
    }
  }

  // ───────────── Plan menüsü ─────────────

  /** Plan türüne göre değişen sözler. */
  const SOZ = {
    gun: {
      rutinYap: 'Seçtiğin günlerde bu plan kendiliğinden gelsin', rutinBitsin: 'Rutin bu günden sonra bitsin', sonraki: 'günlere', sirala: 'Saate göre sırala',
      bosalt: 'Bu günü boşalt', bosaltSor: 'Bu gün boşaltılsın mı?', bosaltildi: 'Gün boşaltıldı.', gelmez: 'Rutin bu güne gelmez', dolu: 'Bu günde zaten plan var.',
    },
    hafta: {
      rutinYap: 'Her hafta bu plan kendiliğinden gelsin', rutinBitsin: 'Rutin bu haftadan sonra bitsin', sonraki: 'haftalara', sirala: 'Güne göre sırala',
      bosalt: 'Bu haftayı boşalt', bosaltSor: 'Bu hafta boşaltılsın mı?', bosaltildi: 'Hafta boşaltıldı.', gelmez: 'Rutin bu haftaya gelmez', dolu: 'Bu haftada zaten plan var.',
      getir: 'Geçen haftanın planını getir', getirildi: 'Geçen haftanın planı getirildi.', yok: 'Geçen hafta plan yok.', onceki: t => DG.gunEkle(t, -7),
    },
    ay: {
      rutinYap: 'Her ay bu plan kendiliğinden gelsin', rutinBitsin: 'Rutin bu aydan sonra bitsin', sonraki: 'aylara', sirala: 'Tarihe göre sırala',
      bosalt: 'Bu ayı boşalt', bosaltSor: 'Bu ay boşaltılsın mı?', bosaltildi: 'Ay boşaltıldı.', gelmez: 'Rutin bu aya gelmez', dolu: 'Bu ayda zaten plan var.',
      getir: 'Geçen ayın planını getir', getirildi: 'Geçen ayın planı getirildi.', yok: 'Geçen ay plan yok.', onceki: t => DG.ayEkle(t, -1),
    },
    yil: {
      sirala: 'Tarihe göre sırala', bosalt: 'Bu yılı boşalt', bosaltSor: 'Bu yıl boşaltılsın mı?', bosaltildi: 'Yıl boşaltıldı.', dolu: 'Bu yılda zaten plan var.',
      getir: 'Geçen yılın planını getir', getirildi: 'Geçen yılın planı getirildi.', yok: 'Geçen yıl plan yok.', onceki: t => String(+t - 1),
    },
  };

  /** Dönemin adı: "24 Aralık Perşembe", "21–27 Aralık", "Aralık 2026", "2026" */
  function donemAdi(tur, t) {
    const b = bugun();
    if (tur === 'gun') {
      const y = DG.tarihYazisi(t, b);
      return `${y.gunAy} ${y.haftaGunu}`;
    }
    return tur === 'hafta' ? DG.haftaYazisi(t, b).aralik : tur === 'ay' ? DG.ayYazisi(t, b).ad : DG.yilYazisi(t, b).ad;
  }

  const rutinSecenekleri = r => [
    ['rutin-ac/' + r.id, IKON.rutin, 'Rutini düzenle', DG.rutinAdi(r) + ' · ' + DG.rutinDonemi(r, bugun())],
    ['rutin-guncelle/' + r.id, IKON.guncelle, 'Rutini bu plana göre güncelle', `Burada yaptığın değişiklikler sonraki ${SOZ[r.tur].sonraki} da geçer`],
    ['rutin-bitir/' + r.id, IKON.bayrak, SOZ[r.tur].rutinBitsin],
  ];

  function planMenusu() {
    bitir();
    const tur = ui.ekran;
    const soz = SOZ[tur];
    const v = planVerisi(tur);
    const L = v.rutinler;
    const sec = [];
    if (L.length === 1) sec.push(...rutinSecenekleri(L[0]));
    else for (const r of L) sec.push(['rutin-menu/' + r.id, IKON.rutin, DG.rutinAdi(r), 'Rutin: düzenle, güncelle, bitir']);
    if (tur !== 'yil') {
      const kendi = v.plan.ust.concat(v.plan.satirlar).some(o => DG.satirDolu(o) && !DG.rutindenMi(durum, o));
      if (!L.length) sec.push(['rutin-yap', IKON.rutin, 'Bu planı rutin yap', soz.rutinYap]);
      else if (kendi) sec.push(['rutin-yap', IKON.arti, 'Yeni rutin yap', 'Rutinde olmayan satırlar ayrı bir rutin olur']);
    }
    sec.push(['sirala', IKON.sirala, soz.sirala]);
    sec.push(tur === 'gun' ? ['kopyala', IKON.kopya, 'Başka bir günün planını getir'] : ['onceki-getir', IKON.kopya, soz.getir, 'İşaretsiz olarak']);
    sec.push(...PANO_SECENEKLERI);
    sec.push(['bosalt', IKON.silgi, soz.bosalt, L.length ? soz.gelmez : '', 'kirmizi']);
    menuAc(donemAdi(tur, donem(tur)), sec, planMenusuSecim);
  }

  async function planMenusuSecim(secim) {
    if (panoSecim(secim)) return;
    const [s, rid] = secim.split('/');
    const tur = ui.ekran;
    const soz = SOZ[tur];
    const t = donem(tur);
    const v = planVerisi(tur);
    const r = DG.rutinBul(durum, rid);
    if (rid && !r) return;
    if (s === 'rutin-menu') {
      menuAc(DG.rutinAdi(r), rutinSecenekleri(r), planMenusuSecim);
    } else if (s === 'rutin-ac') {
      rutinAc(r.id);
    } else if (s === 'rutin-yap') {
      rutinYaprak({ tur, kaynak: t });
    } else if (s === 'rutin-guncelle') {
      if (!v.kayitli) {
        bildir('Bu plan zaten rutinle aynı.');
        return;
      }
      if (!await sor('Rutin güncellensin mi?', `“${DG.rutinAdi(r)}” bu plandaki haline gelir ve sonraki ${soz.sonraki} böyle gelir; oralarda kendin yaptığın değişiklikler yerinde kalır.`, 'Güncelle')) return;
      DG.rutiniPlandanGuncelle(durum, tur, t, r.id, bugun());
      ui.rutinSurumu++;
      kaydet();
      yerindeCiz();
      bildir('Rutin güncellendi.');
    } else if (s === 'rutin-bitir') {
      if (!await sor('Rutin bitsin mi?', `“${DG.rutinAdi(r)}” ${donemAdi(tur, t)} planından sonra gelmez. Bu plan ve öncekiler olduğu gibi kalır.`, 'Bitir')) return;
      if (!depo(tur)[t]) depo(tur)[t] = v.plan;
      r.bit = t;
      rutinlerDegisti();
      yerindeCiz();
      bildir('Rutin bitti; bundan sonra gelmeyecek.');
    } else if (s === 'sirala') {
      const ctx = baglam();
      ctx.degistir(() => satirlariDiz(ctx));
      akiciCiz();
    } else if (s === 'kopyala') {
      takvimAc('kopyala');
    } else if (s === 'onceki-getir') {
      planiGetir(soz.onceki(t));
    } else if (s === 'bosalt') {
      if (!await sor(soz.bosaltSor, 'Bütün satırlar silinir.' + (v.rutinler.length ? ' ' + soz.gelmez + '.' : ''), 'Boşalt', true)) return;
      const eski = depo(tur)[t] ? JSON.parse(JSON.stringify(depo(tur)[t])) : null;
      depo(tur)[t] = Object.assign(DG.bosPlan(), { rutinsiz: v.rutinler.length > 0 });
      kaydet();
      yerindeCiz();
      bildir(soz.bosaltildi, {
        ad: 'Geri al',
        fn: () => {
          if (eski) depo(tur)[t] = eski;
          else delete depo(tur)[t];
          ui.sanal = null;
          kaydet();
          yerindeCiz();
        },
      });
    }
  }

  /** Satırları saate (güne) göre dizer. Rutinden gelen satırların birbirine göre sırası değiştiyse o plan için bağları kopar. */
  function satirlariDiz(ctx) {
    const sira = () => ctx.plan.satirlar.filter(x => x.k).map(x => x.id).join();
    const once = sira();
    ctx.plan.satirlar = DG.sirala(ctx.tur, ctx.plan.satirlar);
    if (once !== sira()) ctx.plan.satirlar.forEach(x => ctx.kopar(x));
  }

  /** Başka bir günün (geçen haftanın, ayın, yılın) planını bu plana getirir: işaretsiz, bu plana ait satırlar olarak. */
  async function planiGetir(kaynak) {
    const tur = ui.ekran;
    const soz = SOZ[tur];
    const t = donem(tur);
    if (kaynak === t) return;
    const k = DG.planGetir(durum, tur, kaynak).plan;
    if (!DG.planDolu(k)) {
      bildir(soz.yok || 'O günde plan yok.');
      return;
    }
    const v = planVerisi(tur);
    let yerine = true;
    if (DG.planDolu(v.plan)) {
      const secim = await yerSor(soz.dolu);
      if (!secim) return;
      yerine = secim === 'yerine';
    }
    const yeni = DG.planKopyasi(k, tur, t);
    if (yerine) {
      depo(tur)[t] = Object.assign(DG.bosPlan(), yeni, { rutinsiz: v.rutinler.length > 0 });
      kaydet();
    } else {
      const ctx = baglam();
      ctx.degistir(() => {
        ctx.plan.ust.push(...yeni.ust);
        ctx.plan.satirlar.push(...yeni.satirlar);
      });
    }
    yerindeCiz();
    bildir(soz.getirildi || `${DG.tarihYazisi(kaynak, bugun()).gunAy} gününün planı getirildi.`);
  }

  // ───────────── Tamamını kopyala, yapıştır ─────────────

  const PANO_SECENEKLERI = [
    ['pano-kopyala', IKON.kopya, 'Tamamını kopyala'],
    ['pano-yapistir', IKON.yapistir, 'Kopyalananı yapıştır'],
  ];

  function panoSecim(s) {
    if (s === 'pano-kopyala') tamaminiKopyala();
    else if (s === 'pano-yapistir') kopyalananiYapistir();
    else return false;
    return true;
  }

  async function panoyaYaz(metin) {
    if (kopru('kopyala', metin) === true) return true;
    try {
      await navigator.clipboard.writeText(metin);
      return true;
    } catch (e) {
      return false;
    }
  }

  async function panodanOku() {
    const m = kopru('panoOku');
    if (typeof m === 'string') return m;
    try {
      return await navigator.clipboard.readText();
    } catch (e) {
      return null;
    }
  }

  /** Son kopyalanan plan; uygulama kapanıp açılınca da yapıştırılabilsin diye saklanır. */
  function panoKaydi() {
    if (ui.pano) return ui.pano;
    try {
      const p = JSON.parse(localStorage.getItem(ANAHTAR + '.pano'));
      return p && PLAN_TURLERI.includes(p.tur) && typeof p.metin === 'string' && Array.isArray(p.ust) && Array.isArray(p.satirlar) ? p : null;
    } catch (e) {
      return null;
    }
  }

  async function tamaminiKopyala() {
    bitir();
    const ctx = baglam();
    if (!DG.planDolu(ctx.plan)) {
      bildir('Kopyalanacak satır yok.');
      return;
    }
    ui.pano = DG.planPanosu(ctx.plan, ctx.tur, ctx.donem || (ctx.tur === 'yil' ? ARTIK_YIL : null));
    try { localStorage.setItem(ANAHTAR + '.pano', JSON.stringify(ui.pano)); } catch (e) { /* yer yok */ }
    await panoyaYaz(ui.pano.metin);
    bildir('Tamamı kopyalandı.');
  }

  /** Kopyalanan planı (ya da başka uygulamadan kopyalanan yazıyı) ekrandaki plana, rutine ya da taslağa koyar. */
  async function kopyalananiYapistir() {
    bitir();
    const okunan = await panodanOku();
    const ctx = baglam();
    const gelen = DG.panodanPlan(panoKaydi(), okunan, ctx.tur, ctx.donem);
    if (!gelen.ust.length && !gelen.satirlar.length) {
      bildir('Önce bir planı ya da rutini kopyala.');
      return;
    }
    let yerine = false;
    if (DG.planDolu(ctx.plan)) {
      const c = await yerSor('Burada zaten satırlar var. Kopyalanan satırlar sona mı eklensin, bunların yerine mi geçsin?');
      if (!c) return;
      yerine = c === 'yerine';
    }
    const ekran = ui.ekran;
    const r = sablonum();
    const t = ctx.donem;
    const kopya = o => JSON.parse(JSON.stringify(o));
    // Rutin değişince planlar da değişir; geri alınca planlardaki işaretler de eskisi gibi olsun.
    const eski = ekran === 'rutin' ? kopya([durum.rutinler, durum.gunler, durum.haftalar, durum.aylar]) : kopya((r ? r.plan : depo(ctx.tur)[t]) || null);
    const ust = gelen.ust.map(metin => ctx.yeni('ust', { metin }));
    const satirlar = gelen.satirlar.map(s => Object.assign(ctx.yeni('satirlar', s), s.zil == null ? {} : { zil: s.zil }));
    if (yerine && !r) {
      depo(ctx.tur)[t] = Object.assign(DG.bosPlan(), { ust, satirlar, rutinsiz: ctx.rutinler.length > 0 });
      kaydet();
    } else {
      ctx.degistir(() => {
        if (yerine) ctx.plan.ust = ctx.plan.satirlar = [];
        ctx.plan.ust = ctx.plan.ust.concat(ust);
        ctx.plan.satirlar = ctx.plan.satirlar.concat(satirlar);
      });
    }
    yerindeCiz();
    bildir('Yapıştırıldı.', {
      ad: 'Geri al',
      fn: () => {
        bitir();
        if (ekran === 'rutin') [durum.rutinler, durum.gunler, durum.haftalar, durum.aylar] = eski;
        else if (r) r.plan = eski;
        else if (eski) depo(ctx.tur)[t] = eski;
        else delete depo(ctx.tur)[t];
        ui.sanal = null;
        ui.rutinSurumu++;
        kaydet();
        yerindeCiz();
      },
    });
  }

  /** Getirilen plan nereye gelsin: 'sonuna' | 'yerine' | null (vazgeçildi). */
  function yerSor(metin) {
    return new Promise(coz => {
      let c = null;
      const kayit = katmanAc('pencere', `<h2>Plan nereye gelsin?</h2><p>${kac(metin)}</p><div class="dugmeler"><button class="dugme" data-c="sonuna">Sonuna ekle</button><button class="dugme ana" data-c="yerine">Yerine koy</button></div>`,
        (e, el, ky) => {
          const b = e.target.closest('[data-c]');
          if (!b) return;
          c = b.dataset.c;
          katmanKapat(ky);
        });
      kayit.kapaninca = () => coz(c);
    });
  }

  // ───────────── Gezinme ve takvim ─────────────

  /** İki ekran arasındaki geçiş: sekmeler yan yana, içeri girince ileri, geri dönünce geri. */
  function ekranGecisi(eski, yeni) {
    const a = derinlik(eski);
    const b = derinlik(yeni);
    if (a !== b) return { tur: 'derin', yon: b > a ? 1 : -1 };
    if (a) return { tur: 'derin', yon: 1 };
    const fark = sekmeSirasi(yeni) - sekmeSirasi(eski);
    return fark ? { tur: 'sayfa', yon: Math.sign(fark) } : { tur: 'belir', yon: 0 };
  }

  /** Başka bir plana geçer: gün, hafta, ay ya da yıl. yon: önceki -1, sonraki 1; 0 ise içeri girilir (yıldan aya, aydan güne). hazir: sayfa parmakla çevrildi. */
  function planaGit(tur, t, yon, hazir) {
    bitir();
    hepsiniKapat();
    if (tur === 'gun') ui.tarih = t;
    else ui[tur] = t;
    ui.aySecili = null;
    ui.sanal = null;
    const gecis = hazir ? null : yon ? { tur: 'sayfa', yon } : ui.ekran === tur ? { tur: 'belir', yon: 0 } : { tur: 'derin', yon: 1 };
    if (ui.ekran !== tur) {
      ui.ekran = tur;
      ustCiz();
      sekmeCiz();
    }
    alanCiz(gecis);
    if (hazir) alan().scrollTop = 0;
    kaydi();
  }

  const donemEkle = (tur, t, n) => (tur === 'gun' ? DG.gunEkle(t, n) : tur === 'hafta' ? DG.gunEkle(t, 7 * n) : tur === 'ay' ? DG.ayEkle(t, n) : String(+t + n));

  /** ‹ › düğmeleri ve sağa sola kaydırma: önceki ya da sonraki gün, hafta, ay, yıl; zincirde ay. */
  function ilerle(yon, hazir) {
    if (ui.ekran === 'zincir') zincirAyinaGit(DG.ayEkle(ui.zincirAy, yon), yon, hazir);
    else planaGit(ui.ekran, donemEkle(ui.ekran, donem(ui.ekran), yon), yon, hazir);
  }

  /** Parmakla çevrilirken altta (ya da yanda) görünecek komşu sayfa. Görünen dönem değişmez. */
  function komsuSayfa(yon) {
    const { tarih, hafta, ay, yil, aySecili, zincirAy } = ui;
    if (ui.ekran === 'zincir') ui.zincirAy = DG.ayEkle(zincirAy, yon);
    else ui[ui.ekran === 'gun' ? 'tarih' : ui.ekran] = donemEkle(ui.ekran, donem(ui.ekran), yon);
    ui.aySecili = null;
    const k = document.createElement('div');
    k.innerHTML = sayfaHTML();
    tabloSiniflari(k);
    Object.assign(ui, { tarih, hafta, ay, yil, aySecili, zincirAy });
    return k.firstElementChild;
  }

  /** Uygulama açılınca ve görünüm değişince, boşta kalındığında sayfa çevirme bir kez görünmeden çizilir; ilk çeviriş takılmaz (HR.isit). */
  function cevirmeyeHazirlan() {
    const dene = () => {
      if (dokunus || yigin.length || HR.suruyor() || document.hidden || document.body.classList.contains('yaziyor')) setTimeout(dene, 700);
      else HR.isit(alan(), planEkrani() ? komsuSayfa : () => alan().firstElementChild.cloneNode(true));
    };
    setTimeout(dene, 700);
  }

  /** Tarihin bulunduğu plana git (bugün düğmesi ve takvim). Dönem adları sıralı yazıldığı için yön, yazı karşılaştırmasıyla bulunur. */
  function tarihinPlani(tur, t) {
    const hedef = DG.TURLER[tur].donem(t);
    const simdiki = donem(tur);
    planaGit(tur, hedef, hedef > simdiki ? 1 : hedef < simdiki ? -1 : 0);
  }

  function simdiyeDon() {
    if (ui.ekran === 'zincir') {
      const ay = bugun().slice(0, 7);
      zincirAyinaGit(ay, ay > ui.zincirAy ? 1 : -1);
    } else {
      tarihinPlani(ui.ekran, bugun());
    }
  }

  function takvimAc(amac) {
    bitir();
    ui.takvimAmac = amac || ui.ekran;
    const t = donem(ui.ekran);
    ui.takvimAy = ui.ekran === 'yil' ? t + bugun().slice(4, 7) : t.slice(0, 7);
    const sec = t2 => (ui.takvimAmac === 'kopyala' ? planiGetir(t2) : tarihinPlani(ui.takvimAmac, t2));
    const k = katmanAc('yaprak', '<div class="takvim-ic"></div>', (e, el, kayit) => {
      const gun = e.target.closest('[data-tarih]');
      const b = e.target.closest('[data-eylem]');
      if (gun) {
        katmanKapat(kayit);
        sec(gun.dataset.tarih);
      } else if (b && (b.dataset.eylem === 'ay-geri' || b.dataset.eylem === 'ay-ileri')) {
        const yon = b.dataset.eylem === 'ay-ileri' ? 1 : -1;
        ui.takvimAy = DG.ayEkle(ui.takvimAy, yon);
        takvimCiz(el, yon);
      } else if (b && b.dataset.eylem === 'takvim-bugun') {
        katmanKapat(kayit);
        sec(bugun());
      }
    }, 'takvim');
    takvimCiz(k.el);
  }

  function takvimCiz(el, yon) {
    const [y, m] = ui.takvimAy.split('-').map(Number);
    const b = bugun();
    const amac = ui.takvimAmac;
    let h = `<div class="takvim-ust"><button class="kucuk-ikon" data-eylem="ay-geri" aria-label="Önceki ay">${IKON.sol}</button><h2>${DG.AYLAR[m - 1]} ${y}</h2><button class="kucuk-ikon" data-eylem="ay-ileri" aria-label="Sonraki ay">${IKON.sag}</button></div>`;
    if (amac === 'kopyala') h += '<p class="aciklama">Planını bu güne getireceğin günü seç.</p>';
    h += `<div class="takvim-izgara${yon ? (yon > 0 ? ' ileri' : ' geri') : ''}">` + DG.GUN_KISA.map(g => `<div class="hg">${g}</div>`).join('') + '<span></span>'.repeat(DG.haftaGunu(ui.takvimAy + '-01') - 1);
    for (const g of ayinGunleri(ui.takvimAy)) {
      const t = gunTarihi(ui.takvimAy, g);
      const oz = DG.gunOzeti(durum, t);
      const c = ['takvim-gun'];
      if (t === b) c.push('bugun');
      if (amac === 'gun' && t === ui.tarih) c.push('secili');
      if ((amac === 'hafta' || amac === 'ay') && DG.TURLER[amac].donem(t) === ui[amac]) c.push('hafta-ici');
      if (oz.toplam) c.push(oz.biten === oz.toplam ? 'tamam' : 'dolu');
      h += `<button class="${c.join(' ')}" data-tarih="${t}">${g}${oz.toplam ? '<i></i>' : ''}</button>`;
    }
    h += `</div><div class="takvim-alt"><span class="soluk">nokta: plan var · tik: hepsi bitti</span><button class="dugme" data-eylem="takvim-bugun">Bugün</button></div>`;
    el.querySelector('.takvim-ic').innerHTML = h;
  }

  /** Takvimde basılı tutulup sürüklenen günlere iş: yeni satır açılır, yazısına geçilir. Yazı boş bırakılırsa satır kalkar. */
  function gunlereIsYaz(sol) {
    bitir();
    const ctx = baglam();
    const o = ctx.yeni('satirlar', { sol });
    ctx.degistir(() => ctx.plan.satirlar.push(o));
    elemanEkle('satirlar', o);
    duzenle('satirlar', o.id, 'metin', 0);
    if (ui.duzen) ui.duzen.bosSil = true;
  }

  // ───────────── Çekmece ve ekranlar ─────────────

  const yeniSurumVar = () => durum.gorulenSurum !== SURUM;

  /** Çekmecenin başındaki hafta: işlerinin hepsi biten gün dolu görünür; dokununca o gün açılır. */
  function haftaOzeti() {
    const b = bugun();
    const pzt = DG.haftaBasi(b);
    let dolu = 0;
    const gunler = DG.GUN_KISA.map((ad, i) => {
      const t = DG.gunEkle(pzt, i);
      const o = DG.gunOzeti(durum, t);
      const tam = o.toplam > 0 && o.biten === o.toplam;
      if (tam) dolu++;
      return `<button class="ho-gun${t === b ? ' bugun' : ''}${tam ? ' tam' : ''}" data-gun="${t}" style="--oran:${oran(o)}" aria-label="${kac(DG.kisaTarih(t, b))}${o.toplam ? `, ${o.toplam} işin ${o.biten} tanesi bitti` : ''}"><small>${ad}</small><i>${tam ? TIK : `<span>${+t.slice(8)}</span>`}</i></button>`;
    }).join('');
    return `<div class="hafta-ozeti"><div class="ho-gunler">${gunler}</div><p>${dolu ? `Bu hafta ${dolu} dolu gün` : 'Bütün işleri biten gün burada dolar.'}</p></div>`;
  }

  function cekmeceAc() {
    bitir();
    const oge = (ekran, ikon, yazi, ek) => `<button class="cekmece-oge" data-ekran="${ekran}">${ikon}<span>${kac(yazi)}</span>${ek || ''}</button>`;
    const h = '<div class="cekmece-baslik">DoluGün</div>' + haftaOzeti() + '<div class="cekmece-liste">'
      + oge('arsiv', IKON.arsiv, 'Plan Arşivi')
      + oge('ayarlar', IKON.ayar, 'Ayarlar')
      + oge('yenilikler', IKON.yildiz, 'Yenilikler', yeniSurumVar() ? '<i class="yeni-nokta"></i>' : '')
      + oge('yardim', IKON.soru, 'Nasıl kullanılır?')
      + `</div><div class="cekmece-alt">Sürüm ${kac(surumAdi())} · SRA Atölye</div>`;
    katmanAc('cekmece', h, (e, el, kayit) => {
      const g = e.target.closest('[data-gun]');
      const b = e.target.closest('[data-ekran]');
      if (!b && !g) return;
      katmanKapat(kayit);
      if (g) {
        ui.donusler = [];
        const ayni = ui.ekran === 'gun';
        const yon = ayni ? Math.sign(DG.gunFarki(ui.tarih, g.dataset.gun)) : 0;
        if (!ayni || yon) planaGit('gun', g.dataset.gun, yon);
        return;
      }
      // Menüden açılan ekrandan geri dönünce bakılan plana (ya da Zinciri Kırma'ya) gelinir.
      ui.donusler = [];
      donusEkle(b.dataset.ekran);
      ekranAc(b.dataset.ekran);
    });
  }

  /** Bakılan dönemden bir gün: son bakılan gün içindeyse o, değilse dönemin ilk günü. */
  function bakilanTarih() {
    if (!planEkrani() || DG.TURLER[ui.ekran].donem(ui.tarih) === donem(ui.ekran)) return ui.tarih;
    return (donem(ui.ekran) + '-01-01').slice(0, 10);
  }

  /** gecis verilmezse iki ekranın yerinden bulunur. */
  function ekranAc(ekran, gecis) {
    bitir();
    hepsiniKapat();
    const g = gecis || ekranGecisi(ui.ekran, ekran);
    ui.ekran = ekran;
    if (ekran === 'yenilikler' && yeniSurumVar()) {
      durum.gorulenSurum = SURUM;
      kaydet();
    }
    ciz(g);
    if (ekran.startsWith('zincir') && durum.ayarlar.ses) setTimeout(SES.onHazirla, 900); // geçiş bitince
  }

  /** Başka ekrana (hedef) giderken geri tuşunun döneceği yer saklanır: yıldan aya, aydan güne, zincirden plana ya da rutine. */
  function donusEkle(hedef) {
    const { ekran, hafta, ay, yil, tarih, aySecili, zincirId, zincirAy } = ui;
    ui.donusler.push({ hedef, yer: { ekran, hafta, ay, yil, tarih, aySecili, zincirId, zincirAy } });
    if (ui.donusler.length > 10) ui.donusler.shift();
  }

  function rutinAc(id) {
    ui.rutinId = id;
    ekranAc('rutin');
  }

  // ───────────── Rutinler ─────────────

  /** Yan yana seçenekler; seçili olanın zemini kayarak yer değiştirir. ad: düğmenin data- özelliği (sayfada data-eylem ve data-deger olur). */
  const bolumlu = (ad, L, secili, sayfada) => `<div class="bolumlu" style="--n:${L.length};--i:${Math.max(0, L.findIndex(x => x[0] === secili))}">`
    + L.map(([k, a]) => `<button type="button" ${sayfada ? `data-eylem="${ad}" data-deger="${k}"` : `data-${ad}="${k}"`} class="${secili === k ? 'secili' : ''}" aria-pressed="${secili === k}">${a}</button>`).join('') + '</div>';
  /** Seçimi sayfayı yeniden çizmeden gösterir (zemin kayarak gelsin). */
  function bolumSec(b) {
    const kap = b.closest('.bolumlu');
    const L = $$('button', kap);
    kap.style.setProperty('--i', L.indexOf(b));
    L.forEach(x => {
      x.classList.toggle('secili', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
  }

  /** Zinciri Kırma'nın iki bölümü: zincirler ve rutinler. */
  const zincirBasi = secili => sayfaBasi('Zinciri Kırma') + '<div class="bolum-secimi">'
    + bolumlu('bolum', [['zincirler', 'Zincirler'], ['rutinler', 'Rutinler']], secili, true) + '</div>';

  function rutinlerHTML() {
    const b = bugun();
    let h = zincirBasi('rutinler');
    if (!durum.rutinler.length) {
      h += '<div class="duz soluk">Henüz rutin yok.</div>'
        + '<div class="duz soluk">Bir planı rutin yapmak için günlük, haftalık ya da aylık planda ⋯ menüsünden “Bu planı rutin yap”ı seç.</div>';
    }
    const bittiMi = r => !!r.bit && r.bit < DG.TURLER[r.tur].donem(b);
    const sirali = durum.rutinler.slice().sort((x, y) => bittiMi(x) - bittiMi(y) || (y.olusma || 0) - (x.olusma || 0));
    for (const r of sirali) {
      const satir = r.plan.satirlar.filter(DG.satirDolu).length + r.plan.ust.filter(DG.isDolu).length;
      h += `<button class="rutin-kart" data-eylem="rutin-ac" data-rutin="${kac(r.id)}"><span><span class="ad">${kac(DG.rutinAdi(r))}${bittiMi(r) ? ' <span class="soluk">(bitti)</span>' : ''}</span>`
        + `<span class="bilgi">${kac(DG.rutinSikligi(r))} · ${kac(DG.rutinDonemi(r, b))} · ${satir} satır</span></span>${IKON.sag}</button>`;
    }
    h += `<div><button class="metin-dugme" data-eylem="rutin-yeni">${IKON.arti}Yeni rutin</button></div>`;
    return h;
  }

  const gunCipleri = () => DG.GUN_KISA.map((ad, i) => `<button class="cip" data-sira="${i + 1}" aria-pressed="false">${ad}</button>`).join('');

  function rutinHTML() {
    const r = DG.rutinBul(durum, ui.rutinId);
    if (!r) return '<div class="duz soluk">Bu rutin silinmiş.</div>';
    let h = `<div class="tarih-satiri"><input class="ad-girdisi" data-alan="rutin-ad" maxlength="60" enterkeyhint="done" aria-label="Rutinin adı" placeholder="${kac(DG.rutinAdi(Object.assign({}, r, { ad: '' })))} (ad ver)" value="${kac(r.ad)}"><p class="sayfa-alt">${kac(DG.rutinDonemi(r, bugun()))} · <button class="metin-dugme" data-eylem="rutin-donem">değiştir</button></p></div>`;
    if (r.tur === 'gun') h += `<div class="secim-satiri gunler">${gunCipleri()}</div>`;
    h += `<div class="duz soluk">Bu plan ${{ gun: 'seçili günlere', hafta: 'her haftaya', ay: 'her aya' }[r.tur]} kendiliğinden gelir.</div>`;
    h += planHTML(baglam());
    h += '<div class="bosluk"></div>';
    h += `<div><button class="metin-dugme" data-eylem="rutin-sirala">${IKON.sirala}${SOZ[r.tur].sirala}</button></div>`;
    if (r.zincirsiz) h += `<div><button class="metin-dugme" data-eylem="rutin-zincir">${IKON.zincir}Zinciri Kırma’ya ekle</button></div>`;
    h += `<div><button class="metin-dugme kirmizi" data-eylem="rutin-sil">${IKON.cop}Rutini sil</button></div>`;
    return h;
  }

  /** Rutin ekranındaki gün düğmeleri: sürükleyerek ya da tek tek seçilir; parmak kalkınca rutin değişir. */
  function rutinGunleriniBagla(r) {
    const kap = $('.secim-satiri.gunler');
    if (!kap) return;
    const sec = new Set(r.gunler);
    secimiBoya(kap, sec);
    surukleSecim(kap, {
      sec,
      degisti: (d, surer) => {
        secimiBoya(kap, sec);
        if (surer) return;
        const gunler = Array.from(sec).sort((a, b) => a - b);
        if (!gunler.length) bildir('En az bir gün seçili kalmalı.');
        else if (gunler.join() !== r.gunler.join()) {
          r.gunler = gunler;
          if (ui.ekran === 'taslak') kaydet();
          else rutinlerDegisti();
        }
        yerindeCiz();
      },
    });
  }

  /**
   * Rutin kurma / dönem değiştirme yaprağı.
   * ayar: { tur, kaynak?: planın dönemi, rutin?: rutin (dönem değiştirme) } — kaynak yoksa boş rutin kurulur, türü burada seçilir.
   */
  function rutinYaprak(ayar) {
    const r = ayar.rutin || null;
    const taslaktan = ayar.taslak || null;
    const gune = t => (t + '-01').slice(0, 10); // dönemin ilk günü (tarih kutusu için)
    const f = {
      ad: taslaktan ? taslaktan.ad : '',
      tur: (r || taslaktan || ayar).tur || 'gun',
      gunler: new Set(r || taslaktan ? (r || taslaktan).gunler : [1, 2, 3, 4, 5, 6, 7]),
      bas: gune(r ? r.bas : ayar.kaynak || bugun()),
      bitis: r && r.bit ? 'tarih' : 'surekli',
      bit: null,
      kez: null,
    };
    f.bit = r && r.bit ? gune(r.bit) : DG.gunEkle(f.bas, f.tur === 'gun' ? 29 : 90);
    const yeni = !r;
    const don = t => DG.TURLER[f.tur].donem(t);
    const gunler = () => Array.from(f.gunler).sort((a, b) => a - b);
    const kezSayisi = () => Math.max(1, f.kez || { gun: 30, hafta: 4, ay: 3 }[f.tur]);
    const bitis = () => (f.bitis === 'surekli' ? null : f.bitis === 'tarih' ? don(f.bit) : DG.kezdenBitis(gunler(), don(f.bas), kezSayisi(), f.tur));
    const taslak = () => ({ tur: f.tur, ad: f.ad, gunler: gunler(), bas: don(f.bas), bit: bitis() });
    const gecerli = () => (f.tur !== 'gun' || f.gunler.size > 0) && !(bitis() && bitis() < don(f.bas));
    const ozet = () => {
      if (f.tur === 'gun' && !f.gunler.size) return 'En az bir gün seç.';
      const t = taslak();
      if (t.bit && t.bit < t.bas) return 'Bitiş, başlangıçtan önce olamaz.';
      let m = `${DG.rutinSikligi(t)}, ${DG.rutinDonemi(t, bugun())}`;
      if (t.bit) m += ` (${DG.kezSay(t.gunler, t.bas, t.bit, t.tur)} ${{ gun: 'kez', hafta: 'hafta', ay: 'ay' }[t.tur]})`;
      const cakisan = durum.rutinler.filter(x => x !== r && x.tur === t.tur && (t.tur !== 'gun' || x.gunler.some(g => f.gunler.has(g))) && (!x.bit || x.bit >= t.bas) && (!t.bit || x.bas <= t.bit));
      if (cakisan.length) {
        m += `. ${birlestirVe(cakisan.slice(0, 3).map(x => '“' + DG.rutinAdi(x) + '”'))} rutiniyle aynı ${{ gun: 'güne', hafta: 'haftaya', ay: 'aya' }[t.tur]} gelince işleri birlikte yazılır.`;
      }
      return m;
    };
    const basla = { gun: 'Başlangıç', hafta: 'Hangi haftadan başlasın?', ay: 'Hangi aydan başlasın?' };
    const ciz_ = el => {
      const kaynakli = yeni && ayar.kaynak;
      el.querySelector('.form').innerHTML = (taslaktan ? `<h2>Ne zaman başlasın?</h2><p class="aciklama">“${kac(DG.taslakAdi(taslaktan))}” başlayınca Plan Arşivi’nden Rutinler’e geçer.</p>` : yeni
        ? `<h2>${kaynakli ? 'Bu planı rutin yap' : 'Yeni rutin'}</h2><p class="aciklama">${{ gun: 'Seçtiğin günlerde', hafta: 'Her hafta', ay: 'Her ay' }[f.tur]} bu plan kendiliğinden gelir. Bir planda yaptığın değişiklik yalnız o planı etkiler.</p>`
          + (kaynakli ? '' : bolumlu('rtur', [['gun', 'Günlük'], ['hafta', 'Haftalık'], ['ay', 'Aylık']], f.tur))
          + `<label class="alan-etiketi" for="r-ad">Adı (isteğe bağlı)</label><input class="girdi" id="r-ad" data-f="ad" maxlength="60" placeholder="${kac(DG.rutinAdi(Object.assign(taslak(), { ad: '' })))}" value="${kac(f.ad)}">`
          + (f.tur === 'gun' ? `<span class="alan-etiketi">Günler</span><div class="gun-cipleri">${gunCipleri()}</div>`
            + '<div class="hizli"><button data-hizli="7">Her gün</button><button data-hizli="5">Hafta içi</button><button data-hizli="2">Hafta sonu</button></div>' : '')
        : '<h2>Rutinin dönemi</h2>')
        + `<label class="alan-etiketi" for="r-bas">${basla[f.tur]}</label><input class="girdi" type="date" id="r-bas" data-f="bas" value="${f.bas}">`
        + '<span class="alan-etiketi">Bitiş</span>'
        + bolumlu('bitis', [['surekli', 'Sürekli'], ['tarih', 'Tarihe kadar'], ['kez', { gun: 'Kaç kez', hafta: 'Kaç hafta', ay: 'Kaç ay' }[f.tur]]], f.bitis)
        + (f.bitis === 'tarih' ? `<div class="bitis-ayari"><input class="girdi" type="date" data-f="bit" min="${f.bas}" value="${f.bit}"></div>` : '')
        + (f.bitis === 'kez' ? `<div class="bitis-ayari"><input class="girdi dar" type="number" inputmode="numeric" min="1" max="999" data-f="kez" value="${kezSayisi()}"><span>${{ gun: 'kez', hafta: 'hafta', ay: 'ay' }[f.tur]} gelsin</span></div>` : '')
        + '<p class="ozet"></p>'
        + `<div class="dugmeler"><button class="dugme" data-eylem="vazgec">Vazgeç</button><button class="dugme ana" data-eylem="kaydet">${taslaktan ? 'Başlat' : yeni ? 'Rutin yap' : 'Kaydet'}</button></div>`;
      const cipler = el.querySelector('.gun-cipleri');
      if (cipler) {
        surukleSecim(cipler, { sec: f.gunler, degisti: () => yenile(el) });
      }
      yenile(el);
    };
    const yenile = el => {
      const cipler = el.querySelector('.gun-cipleri');
      if (cipler) secimiBoya(cipler, f.gunler);
      el.querySelector('.ozet').textContent = ozet();
      el.querySelector('[data-eylem="kaydet"]').disabled = !gecerli();
      const ad = el.querySelector('[data-f="ad"]');
      if (ad) ad.placeholder = DG.rutinAdi(Object.assign(taslak(), { ad: '' }));
    };
    const k = katmanAc('yaprak', '<div class="form"></div>', (e, el, kayit) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.hizli) {
        f.gunler.clear();
        ({ 7: [1, 2, 3, 4, 5, 6, 7], 5: [1, 2, 3, 4, 5], 2: [6, 7] })[b.dataset.hizli].forEach(g => f.gunler.add(g));
        yenile(el);
      } else if (b.dataset.rtur) {
        f.tur = b.dataset.rtur;
        f.kez = null;
        ciz_(el);
      } else if (b.dataset.bitis) {
        f.bitis = b.dataset.bitis;
        ciz_(el);
      } else if (b.dataset.eylem === 'vazgec') {
        katmanKapat(kayit);
      } else if (b.dataset.eylem === 'kaydet' && gecerli()) {
        katmanKapat(kayit);
        rutinKaydet(taslak(), ayar);
      }
    });
    k.el.addEventListener('input', e => {
      const a = e.target.dataset.f;
      if (!a) return;
      if (a === 'kez') f.kez = Math.max(1, Math.min(999, parseInt(e.target.value, 10) || 1));
      else if (a === 'bas' || a === 'bit') { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) f[a] = e.target.value; }
      else f[a] = e.target.value;
      yenile(k.el);
      const bi = k.el.querySelector('[data-f="bit"]');
      if (a === 'bas' && bi) bi.min = f.bas;
    });
    ciz_(k.el);
  }

  function rutinKaydet(t, ayar) {
    if (ayar.taslak) {
      taslakBasladi(ayar.taslak, t.bas, t.bit);
      return;
    }
    if (ayar.rutin) {
      Object.assign(ayar.rutin, { bas: t.bas, bit: t.bit });
      rutinlerDegisti();
      yerindeCiz();
      bildir('Rutinin dönemi değişti.');
      return;
    }
    const kaynak = ayar.kaynak || null;
    if (kaynak && !depo(t.tur)[kaynak] && ui.ekran === t.tur && donem(t.tur) === kaynak) {
      const v = planVerisi(t.tur);
      if (DG.planDolu(v.plan)) depo(t.tur)[kaynak] = v.plan;
    }
    const r = DG.rutinKur(durum, t, kaynak && depo(t.tur)[kaynak] ? kaynak : null, bugun());
    ui.rutinSurumu++;
    kaydet();
    if (!r.plan.satirlar.length && !r.plan.ust.length) {
      rutinAc(r.id);
      bildir('Rutin kuruldu. Planını buraya yaz.');
    } else {
      yerindeCiz();
      bildir(`Rutin kuruldu: ${DG.rutinSikligi(r)}. Zinciri Kırma’ya da eklendi.`);
    }
  }

  async function rutinSilSor() {
    bitir();
    const r = DG.rutinBul(durum, ui.rutinId);
    if (!r) return;
    const simdiki = { gun: 'Bugünkü', hafta: 'Bu haftaki', ay: 'Bu ayki' }[r.tur];
    if (!await sor('Rutin silinsin mi?', `“${DG.rutinAdi(r)}” silinir. ${simdiki} plan yerinde kalır; sonrakilere bu rutin gelmez. Zincirinde dolu gün varsa zincir kalır.`, 'Sil', true)) return;
    DG.rutinSil(durum, r.id, bugun());
    ui.rutinSurumu++;
    kaydet();
    ekranAc('rutinler');
    bildir('Rutin silindi.');
  }

  // ───────────── Plan Arşivi ─────────────

  function arsivHTML() {
    let h = sayfaBasi('Plan Arşivi', durum.arsiv.length ? 'Başlatınca planlarına geçer' : '');
    if (!durum.arsiv.length) {
      h += '<div class="duz soluk">Arşivin boş.</div>'
        + '<div class="duz soluk">Planını ya da rutinini önceden hazırla, burada dursun. Başlangıç tarihini seçip başlatınca planlarına geçer.</div>';
    }
    for (const a of durum.arsiv.slice().sort((x, y) => y.olusma - x.olusma)) {
      const satir = a.plan.satirlar.filter(DG.satirDolu).length + a.plan.ust.filter(DG.isDolu).length;
      const bilgi = [DG.taslakTuru(a), a.rutin && a.tur === 'gun' ? DG.gunlerYazisi(a.gunler) : '', satir ? satir + ' satır' : 'henüz boş'].filter(Boolean).join(' · ');
      h += `<button class="rutin-kart" data-eylem="taslak-ac" data-taslak="${kac(a.id)}"><span><span class="ad">${kac(DG.taslakAdi(a))}</span><span class="bilgi">${kac(bilgi)}</span></span>${IKON.sag}</button>`;
    }
    return h + `<div><button class="metin-dugme" data-eylem="taslak-yeni">${IKON.arti}Yeni plan ya da rutin</button></div>`;
  }

  function taslakAc(id) {
    ui.taslakId = id;
    ekranAc('taslak');
  }

  function taslakYeni() {
    menuAc('Ne hazırlayalım?', [
      ['gun', IKON.gun, 'Günlük plan'], ['hafta', IKON.hafta, 'Haftalık plan'], ['ay', IKON.ay, 'Aylık plan'], ['yil', IKON.yil, 'Yıllık plan'],
      ['gun/rutin', IKON.rutin, 'Günlük rutin', 'Seçtiğin günlerde gelir'], ['hafta/rutin', IKON.rutin, 'Haftalık rutin', 'Her hafta gelir'], ['ay/rutin', IKON.rutin, 'Aylık rutin', 'Her ay gelir'],
    ], s => {
      const [tur, rutin] = s.split('/');
      const a = DG.yeniTaslak({ tur, rutin: !!rutin });
      durum.arsiv.push(a);
      kaydet();
      taslakAc(a.id);
    });
  }

  function taslakHTML() {
    const a = sablonum();
    if (!a) return '<div class="duz soluk">Bu plan artık arşivde değil.</div>';
    let h = `<div class="tarih-satiri"><input class="ad-girdisi" data-alan="rutin-ad" maxlength="60" enterkeyhint="done" aria-label="Planın adı" placeholder="${kac(DG.taslakTuru(a))} (ad ver)" value="${kac(a.ad)}"><p class="sayfa-alt">${DG.taslakTuru(a)} · henüz başlamadı</p></div>`;
    if (a.rutin && a.tur === 'gun') h += `<div class="secim-satiri gunler">${gunCipleri()}</div>`;
    h += planHTML(baglam());
    h += '<div class="bosluk"></div>'
      + '<button class="dugme ana genis" data-eylem="taslak-baslat">Başlat</button>'
      + '<div class="bosluk"></div>'
      + `<div><button class="metin-dugme" data-eylem="rutin-sirala">${IKON.sirala}${SOZ[a.tur].sirala}</button></div>`
      + `<div><button class="metin-dugme kirmizi" data-eylem="taslak-sil">${IKON.cop}Arşivden sil</button></div>`;
    return h;
  }

  function taslakBaslatSor() {
    bitir();
    const a = sablonum();
    if (!a) return;
    if (!DG.planDolu(a.plan)) {
      bildir('Önce planını yaz.');
      return;
    }
    if (a.rutin) {
      rutinYaprak({ taslak: a });
      return;
    }
    const b = bugun();
    let tarih = b;
    const soru = { gun: 'Hangi gün başlasın?', hafta: 'Hangi hafta başlasın?', ay: 'Hangi ay başlasın?', yil: 'Hangi yıl başlasın?' }[a.tur];
    const t = () => DG.TURLER[a.tur].donem(tarih);
    // Yılda gün aranmasın diye bu yıldan başlayarak birkaç yıl düğme olarak gelir.
    const yillar = Array.from({ length: 4 }, (_, i) => String(+b.slice(0, 4) + i));
    const k = katmanAc('yaprak', `<h2>${soru}</h2><p class="aciklama">“${kac(DG.taslakAdi(a))}” başlayınca Plan Arşivi’nden çıkar, planlarına geçer.</p>`
      + (a.tur === 'yil' ? `<div class="dakika-hazir">${yillar.map(y => `<button class="cip" data-yil="${y}">${y}</button>`).join('')}</div>`
        : `<input class="girdi" type="date" aria-label="Başlangıç tarihi" min="${b}" value="${b}">`)
      + '<p class="ozet"></p><div class="dugmeler"><button class="dugme" data-eylem="vazgec">Vazgeç</button><button class="dugme ana" data-eylem="baslat">Başlat</button></div>', (e, el, kayit) => {
      const d = e.target.closest('button');
      if (!d) return;
      if (d.dataset.yil) {
        tarih = d.dataset.yil === b.slice(0, 4) ? b : d.dataset.yil + '-01-01';
        yenile();
      } else {
        katmanKapat(kayit);
        if (d.dataset.eylem === 'baslat') taslakBasladi(a, t(), null);
      }
    });
    const yenile = () => {
      const dolu = DG.planDolu(DG.planGetir(durum, a.tur, t()).plan);
      k.el.querySelector('.ozet').textContent = `${donemAdi(a.tur, t())} planına yazılır.` + (dolu ? ' Orada plan var; silinmez, işler birlikte yazılır.' : '');
      for (const d of k.el.querySelectorAll('[data-yil]')) d.classList.toggle('secili', d.dataset.yil === t());
    };
    k.el.addEventListener('input', e => {
      const gecerli = /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) && e.target.value >= b;
      k.el.querySelector('[data-eylem="baslat"]').disabled = !gecerli;
      if (gecerli) {
        tarih = e.target.value;
        yenile();
      } else k.el.querySelector('.ozet').textContent = 'Bugünü ya da sonraki bir günü seç.';
    });
    yenile();
  }

  function taslakBasladi(a, bas, bit) {
    const s = DG.taslakBaslat(durum, a.id, { bas, bit }, bugun());
    if (!s) return;
    ui.rutinSurumu++;
    ui.sanal = null;
    ui.donusler = [];
    kaydet();
    if (s.rutin) {
      rutinAc(s.rutin.id);
      bildir(`Rutin başlatıldı: ${DG.rutinDonemi(s.rutin, bugun())}. Zinciri Kırma’ya da eklendi.`);
      return;
    }
    ui[a.tur === 'gun' ? 'tarih' : a.tur] = bas;
    ui.aySecili = null;
    ekranAc(a.tur);
    bildir('Plan başlatıldı.');
  }

  async function taslakSilSor() {
    bitir();
    const a = sablonum();
    if (!a) return;
    if (DG.planDolu(a.plan) && !await sor('Arşivden silinsin mi?', `“${DG.taslakAdi(a)}” silinir.`, 'Sil', true)) return;
    DG.taslakSil(durum, a.id);
    kaydet();
    ekranAc('arsiv');
    bildir('Silindi.', { ad: 'Geri al', fn: () => { durum.arsiv.push(a); kaydet(); yerindeCiz(); } });
  }

  // ───────────── Zinciri Kırma ─────────────

  const ayRengi = ay => MZ.ayRengi(ay)[gorunumBilgisi().tema];
  const HAL_ADI = ['boş', 'yarısı yapıldı', 'tamamı yapıldı'];

  const tasSinifi = (x, b) => 'tas' + (x.hal === 2 ? ' tam' : x.hal === 1 ? ' yarim' : x.disi ? ' disi' : '') + (x.tarih === b ? ' bugun' : '');

  /** Diyagramın boyu ekrana göre uzar: uzun telefonlarda taşlar büyür, altta boşluk kalmaz. */
  function mozaikBoyu() {
    return Math.max(112, Math.min(142, Math.round(100 * (sayfaBoyu('zincir') - 205) / (Math.min(560, ekranBoyu.en) - 24))));
  }

  /** Ayların diyagramları, telefon boştayken önceden hesaplanır: zincir açılırken ve ay çevrilirken beklenmez. */
  function mozaikHazirla(aylar) {
    const isler = [];
    for (const ay of aylar) {
      const n = DG.ayinGunSayisi(ay);
      isler.push(MZ.hazirla(ay, n), MZ.hazirla(ay, n, mozaikBoyu()));
    }
    const bosta = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 4000 }) : f => setTimeout(f, 60);
    const yap = () => bosta(() => {
      const bitis = performance.now() + 7;
      while (isler.length && !dokunus && !HR.suruyor() && performance.now() < bitis) if (isler[0]()) isler.shift();
      if (isler.length) setTimeout(yap, 50);
    });
    setTimeout(yap, 700);
  }

  // Doğal görünümde taşın kendisi: sol üstü ışık alan, sağ altı gölgede kalan kenar ve ince taş dokusu.
  const TAS_ISIGI = '<defs><linearGradient id="tas-isik" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".38" stop-color="#fff" stop-opacity=".08"/><stop offset=".6" stop-color="#1c0e02" stop-opacity=".1"/><stop offset="1" stop-color="#1c0e02" stop-opacity=".58"/></linearGradient>'
    + '<pattern id="tas-gren" width="46" height="46" patternUnits="userSpaceOnUse"><image href="doku/kagit.webp" width="46" height="46"/></pattern></defs>';

  /** Ayın diyagramı. kucuk: listedeki sayısız, dokunulmaz küçük resim. */
  function mozaikSVG(ay, L, kucuk) {
    const m = MZ.mozaik(ay, L.length, kucuk ? 0 : mozaikBoyu());
    const b = bugun();
    return `<svg class="mozaik${kucuk ? ' kucuk' : ''}" viewBox="-1 -1 ${m.en + 2} ${m.boy + 2}" style="--ay-renk:${ayRengi(ay)}"${kucuk ? ' aria-hidden="true"' : ' role="group"'}>${kucuk ? '' : TAS_ISIGI}`
      + m.hucreler.map((h, i) => {
        const x = L[i];
        if (kucuk) return `<path class="${tasSinifi(x)}" d="${h.yol}"/>`;
        return `<g class="${tasSinifi(x, b)}" style="--sira:${i}" data-eylem="tas" data-tarih="${x.tarih}" role="button" aria-label="${kac(DG.kisaTarih(x.tarih, b))}: ${HAL_ADI[x.hal]}"><path d="${h.yol}"/><path class="gren" d="${h.yol}"/><path class="isik" d="${h.yol}"/><text x="${h.x}" y="${h.y}" dy=".35em">${h.gun}</text></g>`;
      }).join('') + '</svg>';
  }

  const zincirOzeti = L => {
    const tam = L.filter(x => x.hal === 2).length;
    const yarim = L.filter(x => x.hal === 1).length;
    return tam || yarim ? [tam ? tam + ' gün tamam' : '', yarim ? yarim + (tam ? '' : ' gün') + ' yarım' : ''].filter(Boolean).join(', ') : 'henüz boş';
  };

  /** Listedeki bir zincir: dokununca açılır, yanındaki düğme arşive koyar ya da arşivden çıkarır. */
  function zincirSatiri(z, ay) {
    const L = DG.zincirAyi(durum, z, ay);
    const ad = DG.zincirAdi(durum, z);
    return `<div class="zincir-satiri" data-zincir="${kac(z.id)}"><button class="zincir-kart" data-eylem="zincir-ac" data-zincir="${kac(z.id)}">${mozaikSVG(ay, L, true)}<span><span class="ad">${kac(ad)}</span>`
      + `<span class="bilgi">${z.rutin ? IKON.rutin + 'Rutin · ' : ''}${DG.AYLAR[+ay.slice(5) - 1]}: ${zincirOzeti(L)}</span></span></button>`
      + `<button class="kucuk-ikon" data-eylem="${z.arsiv ? 'zincir-cikar' : 'zincir-arsivle'}" data-zincir="${kac(z.id)}" aria-label="${kac(ad)}: ${z.arsiv ? 'arşivden çıkar' : 'arşivle'}">${z.arsiv ? IKON.arsivden : IKON.arsiv}</button></div>`;
  }

  function zincirlerHTML() {
    const ay = bugun().slice(0, 7);
    const acik = durum.zincirler.filter(z => !z.arsiv);
    const arsivde = durum.zincirler.filter(z => z.arsiv);
    let h = zincirBasi('zincirler');
    if (!durum.zincirler.length) {
      h += '<div class="duz soluk">Henüz zincir yok.</div>'
        + '<div class="duz soluk">Her gün yapmak istediğin bir alışkanlık için zincir oluştur. Yaptığın günün taşına dokun; taşlar doldukça zincir uzar.</div>';
    } else if (!acik.length) {
      h += '<div class="duz soluk">Bütün zincirler arşivde.</div>';
    }
    h += `<div class="zincir-listesi">${acik.map(z => zincirSatiri(z, ay)).join('')}</div>`;
    if (acik.length > 1) h += '<div class="duz ipucu kucuk-ipucu">Sırayı değiştirmek için basılı tutup sürükle.</div>';
    h += `<div><button class="metin-dugme" data-eylem="zincir-yeni">${IKON.arti}Yeni zincir</button></div>`;
    h += `<button class="arsiv-baslik" data-eylem="arsiv-ac" aria-expanded="${ui.arsivAcik ? 'true' : 'false'}">${IKON.arsiv}<span>Arşiv${arsivde.length ? ' (' + arsivde.length + ')' : ''}</span>${IKON.sag}</button>`;
    if (ui.arsivAcik) h += arsivde.length ? `<div class="arsiv zincir-listesi">${arsivde.map(z => zincirSatiri(z, ay)).join('')}</div>` : '<div class="duz soluk">Arşivde zincir yok.</div>';
    return h;
  }

  /** Arşive koyar ya da arşivden çıkarır; bildirimden geri alınır. ciz: değişiklikten sonra ekranı yenileyen iş. */
  function arsivle(id, arsivde, ciz) {
    if (!DG.zincirArsivle(durum, id, arsivde)) return;
    kaydet();
    titret('kisa');
    ciz();
    bildir(arsivde ? 'Zincir arşivlendi.' : 'Zincir arşivden çıkarıldı.', {
      ad: 'Geri al',
      fn: () => {
        DG.zincirArsivle(durum, id, !arsivde);
        kaydet();
        akiciCiz();
      },
    });
  }

  function zincirHTML() {
    const z = DG.zincirBul(durum, ui.zincirId);
    if (!z) return '<div class="duz soluk">Bu zincir silinmiş.</div>';
    const ay = ui.zincirAy;
    const L = DG.zincirAyi(durum, z, ay);
    const r = DG.rutinBul(durum, z.rutin);
    const not = r ? { gun: 'Rutinin o günkü bütün işleri işaretlenince günün taşı dolar.', hafta: 'Rutinin o haftaki bütün işleri işaretlenince haftanın taşları dolar.', ay: 'Rutinin o ayki bütün işleri işaretlenince ayın taşları dolar.' }[r.tur]
      : 'Bir dokunuş: yarısı yapıldı. İki dokunuş: tamamı yapıldı.';
    return `<div class="zincir" style="--ay-renk:${ayRengi(ay)}">
      <h2 class="zincir-ad">${kac(DG.zincirAdi(durum, z))}</h2>
      <div class="zincir-ay"><button class="kucuk-ikon" data-eylem="onceki" aria-label="Önceki ay">${IKON.sol}</button>
        <span class="ay-adi"><span><b>${DG.AYLAR[+ay.slice(5) - 1]}</b> ${ay.slice(0, 4)}</span>${ay === bugun().slice(0, 7) ? '' : '<button class="bugun-dugme" data-eylem="bugune">Bugün</button>'}</span>
        <button class="kucuk-ikon" data-eylem="sonraki" aria-label="Sonraki ay">${IKON.sag}</button></div>
      <div class="mozaik-kap">${mozaikSVG(ay, L)}</div>
      <div class="zincir-alt"><p><span class="zincir-ozet">${zincirOzeti(L)}</span><small>${z.arsiv ? 'Arşivde. ' : ''}${not}</small></p>
        ${r ? `<button class="dugme geri-al" data-eylem="zincir-rutin">${IKON.rutin}Rutini aç</button>` : `<button class="dugme geri-al" data-eylem="zincir-geri"${z.gecmis.length ? '' : ' disabled'}>${IKON.gerial}Geri al</button>`}</div>
    </div>`;
  }

  function zincirAc(id) {
    ui.zincirId = id;
    ui.zincirAy = bugun().slice(0, 7);
    ekranAc('zincir');
  }

  function zincirAyinaGit(ay, yon, hazir) {
    ui.zincirAy = ay;
    alanCiz(!hazir && yon ? { tur: 'sayfa', yon } : null);
  }

  /** Değişen günün taşını ve alttaki özeti yerinde günceller (boyanma canlandırması kesilmesin). */
  function tasiYenile(z, t) {
    const L = DG.zincirAyi(durum, z, ui.zincirAy);
    const x = L.find(y => y.tarih === t);
    const g = $(`.mozaik [data-tarih="${t}"]`);
    if (x && g) {
      g.setAttribute('class', tasSinifi(x, bugun()));
      g.setAttribute('aria-label', `${DG.kisaTarih(t, bugun())}: ${HAL_ADI[x.hal]}`);
    }
    const o = $('.zincir-ozet');
    if (o) o.textContent = zincirOzeti(L);
    const geri = $('[data-eylem="zincir-geri"]');
    if (geri) geri.disabled = !z.gecmis.length;
    return g;
  }

  /** Güne dokunuldu: bir dokunuş yarısı, iki dokunuş tamamı. Tamam olunca iki taşın üst üste konma sesi çıkar. */
  function tasaDokun(t) {
    const z = DG.zincirBul(durum, ui.zincirId);
    if (!z) return;
    if (z.rutin) {
      rutinTasi(z, t);
      return;
    }
    const hal = DG.zincirDokun(z, t);
    if (!hal) {
      bildir('Bu gün tamam. Değiştirmek için taşı basılı tut.');
      return;
    }
    tasKondu(z, t, hal);
  }

  function tasKondu(z, t, hal) {
    kaydet();
    const g = tasiYenile(z, t);
    if (hal === 2) {
      if (durum.ayarlar.ses) SES.tas();
      if (g) {
        // Taş yukarıdan iner, yerine otururken hafifçe sıçrar. Ay tamamlandıysa bütün taşlar sırayla kıpırdar.
        g.parentNode.appendChild(g);
        HR.oynat(g, 'kondu', 460);
        const m = g.closest('.mozaik');
        if (m && !m.querySelector('.tas:not(.tam)')) setTimeout(() => HR.oynat(m, 'tamamlandi', 1300), HR.kapali() ? 0 : 260);
      }
    }
    titret('kisa');
  }

  /** Rutinin zincirinde taşlar elle boyanmaz; dokununca o günün durumu yazar ve planına gidilir. */
  function rutinTasi(z, t) {
    const r = DG.rutinBul(durum, z.rutin);
    const d = DG.TURLER[r.tur].donem(t);
    if (DG.zincirGunu(durum, z, t) !== 2 && !DG.rutinGecerli(r, d)) {
      bildir(`Bu rutin ${donemAdi(r.tur, d)} planında yok.`);
      return;
    }
    const plan = DG.planGetir(durum, r.tur, d).plan;
    const L = plan.ust.filter(DG.isDolu).concat(plan.satirlar.filter(DG.yapilacak)).filter(o => o.r && o.r.includes(r.id));
    bildir(`${donemAdi(r.tur, d)}: ${L.length} işin ${L.filter(o => o.bitti).length} tanesi işaretli.`, {
      ad: 'Plana git',
      fn: () => {
        donusEkle(r.tur);
        planaGit(r.tur, d, 0);
      },
    });
  }

  function zincirGeri() {
    const z = DG.zincirBul(durum, ui.zincirId);
    const s = z && DG.zincirGeriAl(z);
    if (!s) return;
    kaydet();
    titret('kisa');
    const ay = s.tarih.slice(0, 7);
    if (ay !== ui.zincirAy) zincirAyinaGit(ay, ay > ui.zincirAy ? 1 : -1);
    else tasiYenile(z, s.tarih);
  }

  /** Taş basılı tutulunca: hali doğrudan seçilir. */
  function tasMenusu(t) {
    const z = DG.zincirBul(durum, ui.zincirId);
    if (!z || z.rutin) return;
    const simdiki = z.gunler[t] || 0;
    const kutucuk = h => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5 10.5 4l8 1.5L20.5 14 15 20l-9-1.5L3.5 13z" fill="${h ? ayRengi(t.slice(0, 7)) : 'var(--tas)'}" fill-opacity="${h === 1 ? 0.5 : 1}"/></svg>`;
    const sec = [[2, 'Tamamı yapıldı'], [1, 'Yarısı yapıldı'], [0, 'Boş']].filter(([h]) => h !== simdiki).map(([h, ad]) => [String(h), kutucuk(h), ad]);
    menuAc(DG.kisaTarih(t, bugun()) + ' ' + DG.GUNLER[DG.haftaGunu(t) - 1], sec, h => {
      if (DG.zincirYaz(z, t, +h)) tasKondu(z, t, +h);
    });
  }

  function zincirMenusu(id) {
    const z = DG.zincirBul(durum, id);
    if (!z) return;
    const r = DG.rutinBul(durum, z.rutin);
    menuAc(DG.zincirAdi(durum, z), [
      r ? ['rutin', IKON.rutin, 'Rutini aç'] : ['ad', IKON.kalem, 'Adını değiştir'],
      z.arsiv ? ['cikar', IKON.arsivden, 'Arşivden çıkar'] : ['arsivle', IKON.arsiv, 'Arşivle'],
      ['sil', IKON.cop, 'Zinciri sil', r ? 'Rutin silinmez' : '', 'kirmizi'],
    ], async s => {
      if (s === 'rutin') {
        rutinAc(r.id);
      } else if (s === 'arsivle') {
        arsivle(z.id, true, () => ekranAc('zincirler'));
      } else if (s === 'cikar') {
        arsivle(z.id, false, yerindeCiz);
      } else if (s === 'ad') {
        const ad = await metinSor('Alışkanlığın adı', z.ad, 'Kaydet');
        if (!ad) return;
        z.ad = ad;
        kaydet();
        yerindeCiz();
      } else if (await sor('Zincir silinsin mi?', r ? `“${DG.zincirAdi(durum, z)}” zincirler listesinden kalkar. Rutin ve planlar yerinde kalır.` : `“${DG.zincirAdi(durum, z)}” bütün günleriyle silinir.`, 'Sil', true)) {
        const yer = durum.zincirler.indexOf(z);
        DG.zincirSil(durum, z.id);
        kaydet();
        ekranAc('zincirler');
        bildir('Zincir silindi.', {
          ad: 'Geri al',
          fn: () => {
            durum.zincirler.splice(yer, 0, z);
            if (r) r.zincirsiz = false;
            kaydet();
            yerindeCiz();
          },
        });
      }
    });
  }

  async function yeniZincir() {
    const ad = await metinSor('Hangi alışkanlık için?', '', 'Oluştur', 'örn. Kitap okuma');
    if (!ad) return;
    const z = DG.yeniZincir({ ad });
    durum.zincirler.push(z);
    kaydet();
    zincirAc(z.id);
  }

  /** Tek satırlık yazı sorar; vazgeçilirse null. */
  function metinSor(baslik, deger, evet, ipucu) {
    return new Promise(coz => {
      let sonuc = null;
      const k = katmanAc('pencere', `<h2>${kac(baslik)}</h2><input class="girdi" maxlength="60" enterkeyhint="done" autocapitalize="sentences" placeholder="${kac(ipucu || '')}" value="${kac(deger)}"><div class="dugmeler"><button class="dugme" data-cevap="0">Vazgeç</button><button class="dugme ana" data-cevap="1">${kac(evet)}</button></div>`,
        (e, el, kayit) => {
          const b = e.target.closest('[data-cevap]');
          if (!b) return;
          if (b.dataset.cevap === '1') sonuc = g.value.trim();
          katmanKapat(kayit);
        });
      const g = k.el.querySelector('input');
      const d = k.el.querySelector('[data-cevap="1"]');
      const denetle = () => { d.disabled = !DG.gorunurMu(g.value); };
      g.addEventListener('input', denetle);
      g.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.keyCode === 13) && !d.disabled) {
          e.preventDefault();
          d.click();
        }
      });
      denetle();
      g.focus();
      g.setSelectionRange(g.value.length, g.value.length);
      k.kapaninca = () => coz(sonuc || null);
    });
  }

  // ───────────── Hesabım (isteğe bağlı üyelik; istekler hesap.js'te) ─────────────

  let F = null; // form
  function formSifirla() {
    F = { sekme: 'giris', ad: '', eposta: '', sifre: '', ay: '', yil: '', yas: '', veli: false, mesgul: false, hata: '', mesaj: '' };
  }
  formSifirla();
  const EPOSTA_BICIMI = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  // Yaş sorusu (Google Play Aileler politikası, KVKK): cevap yalnız o anda telefonda kullanılır; saklanmaz, gönderilmez.
  const YETISKIN_YASI = 18;

  function hesapAc() {
    formSifirla();
    donusEkle('hesap');
    ekranAc('hesap');
    HS.kontrol().then(() => HS.noHazirla()).then(() => {
      if (ui.ekran === 'hesap' && HS.oturum() && !F.mesgul) yerindeCiz();
    });
  }

  const sifreAlani = (ad, deger, otomatik, h) => `<span class="sifre-kap"><input class="girdi" id="f-${ad}" ${h ? `data-h="${ad}"` : `data-f="${ad}"`} type="password" autocomplete="${otomatik}" maxlength="100" value="${kac(deger)}">`
    + `<button type="button" data-eylem="h-goz" aria-label="Şifreyi göster">${IKON.goz}</button></span>`;

  function sifreGoster(b) {
    const g = b.parentElement.querySelector('input');
    const gizli = g.type === 'password';
    g.type = gizli ? 'text' : 'password';
    b.classList.toggle('acik', gizli);
    b.setAttribute('aria-label', gizli ? 'Şifreyi gizle' : 'Şifreyi göster');
  }

  const hesapNotlari = o => (o.hata ? `<p class="form-hata" role="alert">${kac(o.hata)}</p>` : '') + (o.mesaj ? `<p class="form-bilgi" role="status">${kac(o.mesaj)}</p>` : '');

  function hesapHTML() {
    const s = HS.oturum();
    const kapali = F.mesgul ? ' disabled' : '';
    if (s) {
      const sira = (ey, ikon, ad, aciklama, sinif) => `<button class="secenek${sinif || ''}" data-eylem="${ey}">${ikon}<span>${ad}<small>${aciklama}</small></span></button>`;
      return `<div class="hesap"><h2>${kac(s.name || 'Adsız')}</h2><p class="eposta">${kac(s.email)}${s.verified ? ' · doğrulandı' : ''}</p>`
        + (s.verified ? '' : `<div class="dogrula"><b>E-postanı doğrula</b><p>${kac(s.email)} adresine bir bağlantı gönderdik. Ona dokunduktan sonra buraya dönüp “Doğruladım”a bas.</p>`
          + `<div class="dugmeler"><button class="dugme" data-eylem="h-yeniden"${kapali}>Yeniden gönder</button><button class="dugme ana" data-eylem="h-dogruladim"${kapali}>Doğruladım</button></div></div>`)
        + hesapNotlari(F)
        + '<p class="aciklama">Planların, rutinlerin ve zincirlerin yalnız bu telefonda. Hesabında sadece adın ve e-postan tutulur.</p>'
        + sira('h-ad', IKON.kalem, 'Adımı değiştir', 'SRA Atölye uygulamalarında görünen adın')
        + sira('h-sifre', IKON.kilit, 'Şifremi değiştir', 'Eski şifreni yazıp yenisini seçersin')
        + sira('h-cikis', IKON.cikis, 'Çıkış yap', 'Planların bu telefonda kalır')
        + sira('h-sil', IKON.cop, 'Hesabımı sil', 'Hesabın kalıcı olarak silinir; planların bu telefonda kalır', ' kirmizi')
        + '<p class="aciklama">Bu hesap SRA Atölye’nin uygulamalarında ortak: Bilgi Odası, Hareket ve Nefes’e de aynı e-posta ve şifreyle girersin.</p>'
        + `<p class="aciklama"><a href="${HS.GIZLILIK_ADRESI}">Gizlilik Politikası</a></p>`
        + (s.no ? `<button class="uye-no" data-eylem="h-no" aria-label="Üye No ${kac(s.no)}, kopyalamak için dokun">Üye No: ${kac(s.no)}</button>` : '') + '</div>';
    }
    const uye = F.sekme === 'uye';
    let h = sayfaBasi('Hesabım') + `<div class="hesap">${bolumlu('h-sekme', [['giris', 'Giriş yap'], ['uye', 'Üye ol']], F.sekme, true)}`;
    if (uye && !F.yas) {
      const y = +bugun().slice(0, 4);
      const secim = (ad, etiket, L) => `<div><label class="alan-etiketi" for="f-${ad}">${etiket}</label><select class="girdi" id="f-${ad}" data-h="${ad}"><option value="">Seç</option>`
        + L.map(([d, m]) => `<option value="${d}"${String(F[ad]) === String(d) ? ' selected' : ''}>${m}</option>`).join('') + '</select></div>';
      return h + '<p class="aciklama">Önce doğum tarihini seç.</p><div class="ikili">'
        + secim('ay', 'Doğum ayın', DG.AYLAR.map((a, i) => [i + 1, a])) + secim('yil', 'Doğum yılın', Array.from({ length: 101 }, (_, i) => [y - i, y - i])) + '</div>'
        + hesapNotlari(F) + '<button class="dugme ana genis" data-eylem="h-yas">Devam</button>'
        + '<p class="aciklama">Doğum tarihin yalnız bu telefonda kullanılır, hiçbir yere gönderilmez.</p></div>';
    }
    h += '<form novalidate>'
      + (uye ? `<label class="alan-etiketi" for="f-ad">Adın</label><input class="girdi" id="f-ad" data-h="ad" autocomplete="name" maxlength="40" value="${kac(F.ad)}">` : '')
      + `<label class="alan-etiketi" for="f-eposta">E-posta</label><input class="girdi" id="f-eposta" data-h="eposta" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120" value="${kac(F.eposta)}">`
      + `<label class="alan-etiketi" for="f-sifre">Şifre${uye ? ' (en az 8 karakter)' : ''}</label>${sifreAlani('sifre', F.sifre, uye ? 'new-password' : 'current-password', true)}`
      + (uye && F.yas === 'kucuk' ? `<label class="veli"><input type="checkbox" data-h="veli"${F.veli ? ' checked' : ''}><span><b>Velim izin verdi</b><small>Annem, babam ya da vasim üye olmama izin verdi.</small></span></label>` : '')
      + hesapNotlari(F)
      + `<button class="dugme ana genis" type="submit"${kapali}>${F.mesgul ? 'Bekle…' : uye ? 'Üye ol' : 'Giriş yap'}</button>`
      + (uye ? '' : `<button class="metin-dugme" type="button" data-eylem="h-unuttum"${kapali}>Şifremi unuttum</button>`) + '</form>';
    return h + '<p class="aciklama">Üyelik isteğe bağlı; uygulama hesapsız da tam çalışır. Planların her durumda yalnız bu telefonda kalır, hesabında sadece adın ve e-postan tutulur (Google Firebase).</p>'
      + '<p class="aciklama">Bilgi Odası, Hareket ya da Nefes hesabın varsa aynı e-posta ve şifreyle gir. Burada açtığın hesap da onlarda geçer.</p>'
      + `<p class="aciklama"><a href="${HS.GIZLILIK_ADRESI}">Gizlilik Politikası</a></p></div>`;
  }

  const hesapCiz = () => { if (ui.ekran === 'hesap') yerindeCiz(); };

  function hesapHata(m) {
    F.hata = m;
    F.mesaj = '';
    hesapCiz();
  }

  async function hesapIs(fn) {
    if (F.mesgul) return;
    const f = F;
    Object.assign(f, { mesgul: true, hata: '', mesaj: '' });
    hesapCiz();
    try { await fn(); } catch (e) { f.hata = HS.hataYazisi(e); }
    f.mesgul = false;
    hesapCiz();
  }

  function yasDevam() {
    const yil = +F.yil;
    const ay = +F.ay;
    if (!yil || !ay) {
      hesapHata('Doğum ayını ve yılını seç.');
      return;
    }
    const b = bugun();
    const yas = +b.slice(0, 4) - yil - (+b.slice(5, 7) <= ay ? 1 : 0); // ay içinde doğum günü geçmemiş sayılır
    F.hata = '';
    F.yas = yas < YETISKIN_YASI ? 'kucuk' : 'yetiskin';
    hesapCiz();
  }

  function hesapGonder() {
    const uye = F.sekme === 'uye';
    const ad = F.ad.trim().replace(/\s+/g, ' ').slice(0, 40);
    const eposta = F.eposta.trim();
    if (uye && F.yas === 'kucuk' && !F.veli) return hesapHata('Üye olmak için velinin izni gerekiyor.');
    if (uye && !ad) return hesapHata('Adını yaz.');
    if (!EPOSTA_BICIMI.test(eposta)) return hesapHata('E-posta adresini kontrol et.');
    if (uye && F.sifre.length < 8) return hesapHata('Şifre en az 8 karakter olmalı.');
    if (!F.sifre) return hesapHata('Şifreni yaz.');
    return hesapIs(async () => {
      if (uye) await HS.uyeOl(ad, eposta, F.sifre);
      else await HS.girisYap(eposta, F.sifre);
      F.sifre = '';
      bildir(uye ? 'Hesabın oluşturuldu. E-postanı doğrula.' : 'Giriş yapıldı.');
      HS.uyeKaydi(true); // yöneticinin üye listesi
    });
  }

  function sifremiUnuttum() {
    const eposta = F.eposta.trim();
    if (!EPOSTA_BICIMI.test(eposta)) return hesapHata('Önce e-posta adresini yaz.');
    return hesapIs(async () => {
      await HS.sifreSifirla(eposta);
      F.mesaj = `Bu e-postayla bir hesap varsa şifre yenileme bağlantısını ${eposta} adresine gönderdik.`;
    });
  }

  async function uyeNoKopyala() {
    const no = HS.oturum() && HS.oturum().no;
    if (!no) return;
    const tamam = await panoyaYaz(no);
    bildir(tamam ? 'Üye No kopyalandı.' : 'Kopyalanamadı. Üye No: ' + no);
  }

  /** Alanlı pencere (ad, şifre, hesap silme). alanlar: [[ad, etiket, 'yazi' ya da autocomplete değeri, ilk değer]]; is(v) hata yazısı dönerse pencere açık kalır. */
  function formPenceresi(baslik, metin, alanlar, evet, tehlikeli, is, ek) {
    const h = { hata: '', mesaj: '', mesgul: false };
    const v = {};
    const ciz_ = () => {
      const kapali = h.mesgul ? ' disabled' : '';
      k.el.innerHTML = `<h2>${kac(baslik)}</h2><p>${kac(metin)}</p>`
        + alanlar.map(([ad, etiket, tur]) => `<label class="alan-etiketi" for="f-${ad}">${etiket}</label>` + (tur === 'yazi'
          ? `<input class="girdi" id="f-${ad}" data-f="${ad}" maxlength="40" autocomplete="name" value="${kac(v[ad])}">` : sifreAlani(ad, v[ad], tur))).join('')
        + hesapNotlari(h) + (ek ? `<button class="metin-dugme" data-is="ek"${kapali}>${ek[0]}</button>` : '')
        + `<div class="dugmeler"><button class="dugme" data-is="vazgec"${kapali}>Vazgeç</button><button class="dugme ${tehlikeli ? 'tehlike' : 'ana'}" data-is="evet"${kapali}>${h.mesgul ? 'Bekle…' : evet}</button></div>`;
    };
    const yap = async (fn, kapat) => {
      Object.assign(h, { mesgul: true, hata: '', mesaj: '' });
      ciz_();
      let hata = null;
      try { hata = await fn(v, h); } catch (e) { hata = HS.hataYazisi(e); }
      h.mesgul = false;
      if (!hata && kapat) {
        katmanKapat(k);
        return;
      }
      h.hata = hata || '';
      ciz_();
    };
    for (const [ad, , , ilk] of alanlar) v[ad] = ilk || '';
    const k = katmanAc('pencere', '', (e, el, kayit) => {
      const goz = e.target.closest('[data-eylem="h-goz"]');
      if (goz) sifreGoster(goz);
      const b = e.target.closest('[data-is]');
      if (!b || h.mesgul) return;
      if (b.dataset.is === 'vazgec') katmanKapat(kayit);
      else if (b.dataset.is === 'ek') yap(ek[1], false);
      else yap(is, true);
    });
    k.el.addEventListener('input', e => { if (e.target.dataset.f) v[e.target.dataset.f] = e.target.value; });
    ciz_();
  }

  function adDegistir() {
    formPenceresi('Adını değiştir', 'SRA Atölye’nin bütün uygulamalarında görünen adın. Üye numaran değişmez.', [['ad', 'Adın', 'yazi', HS.oturum().name]], 'Kaydet', false, async v => {
      const ad = v.ad.trim().replace(/\s+/g, ' ').slice(0, 40);
      if (!ad) return 'Adını yaz.';
      if (ad === HS.oturum().name) return null;
      await HS.adDegistir(ad);
      hesapCiz();
      bildir('Adın değişti.');
      HS.uyeKaydi(true);
      return null;
    });
  }

  function sifreDegistir() {
    const eposta = HS.oturum().email;
    formPenceresi('Şifreni değiştir', 'Güvenlik için önce eski şifreni yaz. Yeni şifre en az 8 karakter olmalı.',
      [['eski', 'Eski şifre', 'current-password'], ['yeni', 'Yeni şifre', 'new-password'], ['yeni2', 'Yeni şifre (tekrar)', 'new-password']], 'Değiştir', false, async v => {
        if (!v.eski) return 'Eski şifreni yaz.';
        if (v.yeni.length < 8) return 'Yeni şifre en az 8 karakter olmalı.';
        if (v.yeni === v.eski) return 'Yeni şifre eskisinden farklı olmalı.';
        if (v.yeni !== v.yeni2) return 'Yeni şifreler aynı değil.';
        try { await HS.sifreDegistir(v.eski, v.yeni); } catch (e) {
          if (HS.sifreYanlisMi(e)) return 'Eski şifre yanlış.';
          throw e;
        }
        bildir('Şifren değişti.');
        return null;
      }, ['Eski şifremi hatırlamıyorum', async (v, h) => {
        await HS.sifreSifirla(eposta);
        h.mesaj = `Şifre yenileme bağlantısını ${eposta} adresine gönderdik.`;
      }]);
  }

  function hesapSil() {
    formPenceresi('Hesabın silinsin mi?', 'Hesabın (ad, e-posta, üye kaydın) kalıcı olarak silinir, geri alınamaz. Hesap ortak olduğu için Bilgi Odası, Hareket ve Nefes’te de silinir. '
      + 'Planların bu telefonda kalır. Bilgi Odası’nda bir sınıfın varsa ya da bir sınıfa katıldıysan hesabını oradan sil.',
    [['sifre', 'Onaylamak için şifreni yaz', 'current-password']], 'Hesabı sil', true, async v => {
      if (!v.sifre) return 'Onay için şifreni yaz.';
      try { await HS.hesabiSil(v.sifre); } catch (e) {
        if (HS.sifreYanlisMi(e)) return 'Şifre yanlış.';
        throw e;
      }
      formSifirla();
      hesapCiz();
      bildir('Hesabın silindi. Planların bu telefonda duruyor.');
      return null;
    });
  }

  // ───────────── Ayarlar, yedek, yenilikler, yardım ─────────────

  /** Açma kapama anahtarı; data-deger, dokununca geçeceği hal. */
  const anahtar = (eylem, acik, ad, alt) => `<button class="anahtar" role="switch" aria-checked="${!!acik}" data-eylem="${eylem}" data-deger="${acik ? 'kapali' : 'acik'}"><span>${kac(ad)}${alt ? `<small>${kac(alt)}</small>` : ''}</span><i></i></button>`;
  function anahtarCevir(b) {
    const acik = b.dataset.deger === 'acik';
    b.setAttribute('aria-checked', String(acik));
    b.dataset.deger = acik ? 'kapali' : 'acik';
    titret('kisa');
    return acik;
  }

  const isikSecenekleri = gorunum => (gorunum === 'modern' ? [['koyu', 'Lacivert'], ['acik', 'Beyaz'], ['sistem', 'Telefona göre']] : [['acik', 'Gündüz'], ['koyu', 'Gece'], ['sistem', 'Telefona göre']]);

  function ayarlarHTML() {
    const a = durum.ayarlar;
    const o = HS.oturum();
    const izin = izinDurumu();
    const bildirimVar = a.genel.acik || durum.rutinler.some(r => r.plan.satirlar.some(s => s.zil != null)) || Object.values(durum.gunler).some(p => p.satirlar.some(s => s.zil != null));
    const modern = a.gorunum === 'modern';
    const bolum = (ad, ic) => `<section class="ayar-bolumu"><h3 class="ara-baslik">${ad}</h3>${ic}</section>`;
    const temaKarti = (g, ad, alt) => `<button class="tema-karti" data-eylem="gorunum" data-deger="${g}" aria-pressed="${a.gorunum === g}"><img src="doku/tema-${g}.webp" alt=""><b>${ad}</b><small>${alt}</small></button>`;
    const dugme = (eylem, ikon, yazi, sinif) => `<div><button class="metin-dugme${sinif || ''}" data-eylem="${eylem}">${ikon}${yazi}</button></div>`;
    return sayfaBasi('Ayarlar')
      + `<button class="rutin-kart" data-eylem="hesap-ac"><span><span class="ad">${kac(o ? o.name || o.email : 'Giriş yap ya da üye ol')}</span><span class="bilgi">${o ? kac(o.name ? o.email : 'SRA Atölye hesabın') : 'İsteğe bağlı SRA Atölye hesabı'}</span></span>${IKON.sag}</button>`
      + bolum('Görünüm', `<div class="tema-secimi">${temaKarti('dogal', 'Doğal', 'Masanın üstünde defter')}${temaKarti('modern', 'Modern', 'Lacivert, sade')}</div>`
        + bolumlu('isik', isikSecenekleri(a.gorunum), modern ? a.modernTema : a.tema, true)
        + (modern ? '' : `<div class="masalar" role="group" aria-label="Masa">${MASALAR.map(([k, ad], i) => `<button class="masa-karti" data-eylem="masa" data-deger="${k}" aria-pressed="${a.masa === k}"><i style="--y:${(i * 100 / 11).toFixed(3)}%"></i><span>${ad}</span></button>`).join('')}</div>`))
      + bolum('Yazı boyutu', bolumlu('boyut', [['kucuk', 'Küçük'], ['orta', 'Orta'], ['buyuk', 'Büyük'], ['cokbuyuk', 'En büyük']], a.boyut, true))
      + bolum('Bildirim', anahtar('genel', a.genel.acik, 'Gününü kontrol et!', 'Her gün seçtiğin saatte hatırlatır')
        + `<div class="genel-ek"${a.genel.acik ? '' : ' hidden'}><label class="saat-secimi"><span>Saati</span><input class="girdi saat-girdisi" type="time" data-alan="genel-saat" aria-label="Genel bildirimin saati" value="${a.genel.saat}"></label></div>`
        + (bildirimVar && izin.izin === false ? dugme('izin-iste', IKON.zil, 'Bildirim izni kapalı. İzin ver', ' kirmizi') : '')
        + (bildirimVar && izin.izin !== false && izin.kesin === false ? dugme('kesin-ayari', IKON.saat, 'Bildirimler tam vaktinde gelsin') : ''))
      + bolum('Ses', anahtar('ses', a.ses, 'Taş sesi', 'Zincirde gün tamamlanınca'))
      + bolum('Ana ekran', dugme('widget-ekle', IKON.widget, 'Ana ekrana widget ekle'))
      + bolum('Yedek', '<p class="duz soluk">Kayıtlar yalnız bu telefonda durur. Telefon değiştirmeden ya da uygulamayı silmeden önce yedek al.</p>'
        + dugme('yedek-al', IKON.indir, 'Yedek dosyası kaydet') + dugme('yedek-yukle', IKON.yukle, 'Yedekten geri yükle'))
      + `<p class="duz soluk surum-yazisi">DoluGün ${kac(surumAdi())} · SRA Atölye</p>`;
  }

  /** Görünüm, ışık ya da masa seçildi: yenisi dokunulan yerden yayılır. */
  function gorunumSec(ne, deger) {
    const a = durum.ayarlar;
    const alanAdi = ne === 'isik' ? (a.gorunum === 'modern' ? 'modernTema' : 'tema') : ne;
    if (a[alanAdi] === deger) return;
    const uygula = () => {
      a[alanAdi] = deger;
      gorunumUygula();
      kaydet();
      yerindeCiz();
    };
    titret('kisa');
    if (ne !== 'masa') {
      HR.yay(sonDokunus, uygula);
      if (ne === 'gorunum') cevirmeyeHazirlan();
      return;
    }
    // Masanın dokusu önce hazırlansın: yayılırken boş zemin görünmesin.
    const r = new Image();
    r.onload = r.onerror = () => HR.yay(sonDokunus, uygula);
    r.src = `doku/${deger}.webp`;
  }

  function yeniliklerHTML() {
    let h = sayfaBasi('Yenilikler');
    for (const y of YENILIKLER) {
      h += `<div class="yenilik-surum"><b>${kac(y.surum)}</b><span>${kac(y.tarih)}</span></div>`;
      h += y.maddeler.map(m => `<div class="madde"><span>${kac(m)}</span></div>`).join('');
      h += '<div class="bosluk"></div>';
    }
    return h;
  }

  function yardimHTML() {
    return sayfaBasi('Nasıl kullanılır?') + YARDIM.map(([b, m]) => `<div class="madde"><span><b>${kac(b)}:</b> ${kac(m).replace('[', '<span class="k-yazi">[</span>')}</span></div>`).join('');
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
    const say = (d, ad) => (Object.keys(d).length ? [`${Object.keys(d).length} ${ad}`] : []);
    const planlar = say(yeni.gunler, 'gün').concat(say(yeni.haftalar, 'hafta'), say(yeni.aylar, 'ay'), say(yeni.yillar, 'yıl')).join(', ') || 'boş';
    if (!await sor('Yedek yüklensin mi?', `Yedekte ${planlar} planı, ${yeni.rutinler.length} rutin, ${yeni.zincirler.length} zincir${yeni.arsiv.length ? ` ve arşivde ${yeni.arsiv.length} plan` : ''} var. Şimdiki kayıtların yerine geçer; şimdiki kayıtlar silinir.`, 'Yükle', true)) return;
    yeni.gorulenSurum = durum.gorulenSurum;
    durum = yeni;
    ui.sanal = null;
    ui.donusler = [];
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
      case 'sol': duzenle(liste, id, 'sol'); break;
      case 'zil': bitir(); zilDokun(liste, id); break;
      case 'istisna': if (!e.target.closest('[contenteditable]')) duzenle(liste, id, 'istisna'); break;
      case 'hat': ogeMenusu(liste, id); break;
      case 'ust-ekle': yeniOge('ust'); break;
      case 'satir-ekle': yeniOge('satirlar', e.target.closest('[data-alan="sol"]') ? 'sol' : 'metin'); break;
      case 'takvim': takvimAc(); break;
      case 'onceki': ilerle(-1); break;
      case 'sonraki': ilerle(1); break;
      case 'bugune': simdiyeDon(); break;
      case 'gun-menu': planMenusu(); break;
      case 'ay-gun': {
        const g = +b.dataset.gun;
        bitir();
        ui.aySecili = ui.aySecili === g ? null : g;
        yerindeCiz();
        break;
      }
      case 'ay-gune-git': {
        const t = gunTarihi(ui.ay, ui.aySecili);
        donusEkle('gun');
        planaGit('gun', t, 0);
        break;
      }
      case 'yil-ay': donusEkle('ay'); planaGit('ay', b.dataset.ay, 0); break;
      case 'tas': tasaDokun(b.dataset.tarih); break;
      case 'zincir-ac': zincirAc(b.dataset.zincir); break;
      case 'zincir-yeni': yeniZincir(); break;
      case 'zincir-arsivle': arsivle(b.dataset.zincir, true, akiciCiz); break;
      case 'zincir-cikar': arsivle(b.dataset.zincir, false, akiciCiz); break;
      case 'arsiv-ac': ui.arsivAcik = !ui.arsivAcik; akiciCiz(); break;
      case 'zincir-geri': zincirGeri(); break;
      case 'zincir-rutin': {
        const z = DG.zincirBul(durum, ui.zincirId);
        if (z) {
          donusEkle('rutin');
          rutinAc(z.rutin);
        }
        break;
      }
      case 'rutin-ac': rutinAc(b.dataset.rutin); break;
      case 'rutin-yeni': bitir(); rutinYaprak({}); break;
      case 'rutin-donem': bitir(); rutinYaprak({ rutin: DG.rutinBul(durum, ui.rutinId) }); break;
      case 'rutin-zincir': {
        DG.rutinZinciri(durum, DG.rutinBul(durum, ui.rutinId));
        kaydet();
        yerindeCiz();
        bildir('Rutin, Zinciri Kırma’ya eklendi.');
        break;
      }
      case 'rutin-sirala': {
        const ctx = baglam();
        ctx.degistir(() => { ctx.plan.satirlar = DG.sirala(ctx.tur, ctx.plan.satirlar); });
        akiciCiz();
        break;
      }
      case 'rutin-sil': rutinSilSor(); break;
      case 'taslak-ac': taslakAc(b.dataset.taslak); break;
      case 'taslak-yeni': taslakYeni(); break;
      case 'taslak-baslat': taslakBaslatSor(); break;
      case 'taslak-sil': taslakSilSor(); break;
      case 'gorunum': case 'isik': case 'masa': gorunumSec(ey, b.dataset.deger); break;
      case 'boyut': bolumSec(b); durum.ayarlar.boyut = b.dataset.deger; gorunumUygula(); kaydet(); break;
      case 'ses': {
        durum.ayarlar.ses = anahtarCevir(b);
        if (durum.ayarlar.ses) SES.tas();
        kaydet();
        break;
      }
      case 'genel': {
        durum.ayarlar.genel.acik = anahtarCevir(b);
        $('.genel-ek').hidden = !durum.ayarlar.genel.acik;
        kaydet();
        if (durum.ayarlar.genel.acik) izinleriSor();
        break;
      }
      case 'bolum': bolumSec(b); ekranAc(b.dataset.deger); break;
      case 'h-sekme': bolumSec(b); F.sekme = b.dataset.deger; F.hata = F.mesaj = ''; yerindeCiz(); break;
      case 'izin-iste': kopru('izinIste'); break;
      case 'kesin-ayari': kopru('kesinAyari'); break;
      case 'widget-ekle': {
        telefonaGonder(true);
        if (!kopru('widgetEkle')) bildir('Ana ekranda boş bir yere basılı tut, widget’lardan DoluGün’ü seç.');
        break;
      }
      case 'hesap-ac': hesapAc(); break;
      case 'h-yas': yasDevam(); break;
      case 'h-goz': sifreGoster(b); break;
      case 'h-unuttum': sifremiUnuttum(); break;
      case 'h-dogruladim': hesapIs(async () => { F.mesaj = await HS.dogrulandiMi() ? 'E-postan doğrulandı.' : 'Henüz doğrulanmamış görünüyor. E-postadaki bağlantıya dokunduktan sonra yeniden dene.'; }); break;
      case 'h-yeniden': hesapIs(async () => { await HS.dogrulamaGonder(); F.mesaj = 'Bağlantıyı yeniden gönderdik. Gereksiz klasörüne de bak.'; }); break;
      case 'h-ad': adDegistir(); break;
      case 'h-sifre': sifreDegistir(); break;
      case 'h-cikis': HS.cikis(); formSifirla(); yerindeCiz(); bildir('Çıkış yapıldı. Planların bu telefonda duruyor.'); break;
      case 'h-sil': hesapSil(); break;
      case 'h-no': uyeNoKopyala(); break;
      case 'yedek-al': yedekAl(); break;
      case 'yedek-yukle': yedekYukle(); break;
      default: break;
    }
  }

  function sekmeTikla(e) {
    const b = e.target.closest('[data-ekran]');
    if (!b) return;
    const ekran = b.dataset.ekran;
    ui.donusler = [];
    if (b.hasAttribute('aria-current')) {
      // Açık sekmeye bir daha dokunmak başa döndürür: başka günden bugüne, rutinlerden zincirlere, aşağıdan sayfanın başına.
      if (ui.ekran === 'rutinler') ekranAc('zincirler');
      else if (planEkrani() && DG.TURLER[ui.ekran].donem(bugun()) !== donem(ui.ekran)) simdiyeDon();
      else {
        bitir();
        alan().scrollTo({ top: 0, behavior: HR.kapali() ? 'auto' : 'smooth' });
      }
      return;
    }
    if (['hafta', 'ay', 'yil'].includes(ekran)) {
      ui[ekran] = DG.TURLER[ekran].donem(bakilanTarih());
      ui.aySecili = null;
    }
    ekranAc(ekran);
  }

  function ustTikla(e) {
    const b = e.target.closest('[data-eylem]');
    if (!b) return;
    const ey = b.dataset.eylem;
    if (ey === 'cekmece') cekmeceAc();
    else if (ey === 'takvim') takvimAc();
    else if (ey === 'zincir-menu') zincirMenusu(ui.zincirId);
    else if (ey === 'sablon-menu') menuAc(ui.ekran === 'rutin' ? 'Rutin' : 'Plan Arşivi', PANO_SECENEKLERI, panoSecim);
    else if (ey === 'geri') window.doluGunGeri();
  }

  let sonDokunus = null; // { x, y } — açılan sayfa ve yayılan görünüm buradan büyür

  // Basılı tutma (satır sürükleme ve menüsü, takvimde gün seçme, taş ve zincir menüsü) ve sağa sola kaydırma (gün değiştirme).
  let dokunus = null;

  function basildi(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (dokunus) return;
    const editorde = !!e.target.closest('textarea, input, [contenteditable="plaintext-only"], [contenteditable="true"]');
    // Yazarken başka yere dokunulunca klavye kapanıp açılmasın: odağı koru, geçişi tıklama yapsın.
    if (ui.duzen && !editorde) e.preventDefault();
    dokunus = { x: e.clientX, y: e.clientY, sonX: e.clientX, sonY: e.clientY, pid: e.pointerId, hal: 'bekle', dx: 0, dy: 0, oge: null, zaman: null };
    const d = dokunus;
    const bekle = (fn, ms) => { d.zaman = setTimeout(() => { if (dokunus === d && d.hal === 'bekle') fn(d); }, ms); };
    const og = e.target.closest('.satir[data-id], .is[data-id]');
    const gun = e.target.closest('.ay-takvim .ay-gun, .yil-takvim .yil-gun');
    const tas = e.target.closest('[data-eylem="tas"]');
    const kart = e.target.closest('.zincir-satiri');
    if (og && !editorde && !e.target.closest('.kutu, .istisna')) {
      d.oge = og;
      bekle(uzunBasma, 430);
    } else if (gun) {
      bekle(x => gunSecmeyeBasla(x, gun), 300);
    } else if (kart) {
      d.oge = kart;
      bekle(uzunBasma, 430);
    } else if (tas) {
      if (durum.ayarlar.ses) SES.hazirla(); // ses aygıtı şimdiden açılsın, taş konunca gecikme olmasın
      bekle(x => {
        x.hal = 'basili';
        titret('uzun');
        tasMenusu(tas.dataset.tarih);
      }, 430);
    }
  }

  function kipirdadi(e) {
    const d = dokunus;
    if (!d || e.pointerId !== d.pid) return;
    d.dx = e.clientX - d.x;
    d.dy = e.clientY - d.y;
    d.sonX = e.clientX;
    d.sonY = e.clientY;
    if (d.hal === 'surukle') {
      surukle();
      return;
    }
    if (d.hal === 'gunsec') {
      gunSec(d);
      return;
    }
    if (d.hal === 'bekle' && (Math.abs(d.dx) > 9 || Math.abs(d.dy) > 9)) {
      clearTimeout(d.zaman);
      if ((planEkrani() || ui.ekran === 'zincir') && !yigin.length && Math.abs(d.dx) > Math.abs(d.dy) * 1.6) {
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
      const an = performance.now();
      if (d.sonAn && an > d.sonAn) d.hiz = 0.6 * (d.hiz || 0) + 0.4 * ((d.dx - d.sonDx) / (an - d.sonAn));
      d.sonAn = an;
      d.sonDx = d.dx;
      // Sayfa parmakla birlikte çevrilir (animasyonlar kapalıysa bırakınca değişir).
      if (d.sayfa === undefined) d.sayfa = HR.parmak(alan(), komsuSayfa);
      if (d.sayfa) d.sayfa.kay(d.dx, d.dy);
    }
  }

  function birakildi(e, iptal) {
    const d = dokunus;
    if (!d || e.pointerId !== d.pid) return;
    clearTimeout(d.zaman);
    dokunus = null;
    if (!iptal && d.hal === 'kaydir') {
      // Telefon yavaşsa son hareketler gelmeden parmak kalkmış olabilir: bırakılan yer esas alınır.
      d.dx = e.clientX - d.x;
      d.dy = e.clientY - d.y;
      if (d.sayfa) d.sayfa.kay(d.dx, d.dy);
    }
    if (d.hal === 'surukle') {
      surukleBitir(d, iptal);
    } else if (d.hal === 'gunsec') {
      gunSecmeBitti(d, iptal);
    } else if (d.hal === 'basili') {
      tiklamayiYut();
    } else if (d.hal === 'kaydir') {
      tiklamayiYut();
      const yon = d.sayfa ? d.sayfa.birak(iptal ? 0 : d.dx, d.hiz || 0) : !iptal && Math.abs(d.dx) > 70 ? (d.dx < 0 ? 1 : -1) : 0;
      if (yon) ilerle(yon, true);
    }
  }

  /** Parmak kenara yaklaşınca sayfa kendiliğinden kayar; her kaymada fn çağrılır. */
  function kenardaKaydir(d, fn) {
    const a = alan();
    const hal = d.hal;
    const dongu = () => {
      if (dokunus !== d || d.hal !== hal) return;
      const ar = a.getBoundingClientRect();
      let adim = 0;
      if (d.sonY < ar.top + 56) adim = -Math.ceil((ar.top + 56 - d.sonY) / 6);
      else if (d.sonY > ar.bottom - 56) adim = Math.ceil((d.sonY - (ar.bottom - 56)) / 6);
      if (adim) {
        a.scrollTop += adim;
        fn();
      }
      requestAnimationFrame(dongu);
    };
    requestAnimationFrame(dongu);
  }

  // Aylık ve yıllık planın takvimi: bir günü basılı tutup son güne sürükleyince o günlere yeni iş yazılır.

  function gunSecmeyeBasla(d, gun) {
    d.hal = 'gunsec';
    titret('uzun');
    bitir();
    const kap = gun.closest('.ay-takvim, .yil-takvim');
    d.kap = kap;
    d.bas = d.son = +gun.dataset.sira;
    kap.classList.add('taraniyor');
    try { alan().setPointerCapture(d.pid); } catch (er) { /* olmadı */ }
    gunSec(d);
    kenardaKaydir(d, () => gunSec(d));
  }

  const taramaAraligi = d => [Math.min(d.bas, d.son), Math.max(d.bas, d.son)];
  /** Takvimdeki sıra numaralarından sol sütunun değeri. */
  const siradanSol = ([a, b]) => {
    if (ui.ekran === 'ay') return [[a, b]];
    const g = DG.yilinGunleri(ui.yil);
    return [[g[a], g[b]]];
  };

  function gunSec(d) {
    d.son = enYakinHucre(d.kap, d.sonX, d.sonY);
    const L = taramaAraligi(d);
    secimiBoya(d.kap, new Set(DG.sayilara([L])));
    const sol = siradanSol(L);
    balonGoster({ clientX: d.sonX, clientY: d.sonY }, ui.ekran === 'yil' ? DG.yilEtiketi(sol, ui.yil, true) : DG.aralikEtiketi(sol) + ' ' + DG.AYLAR[+ui.ay.slice(5) - 1]);
  }

  function gunSecmeBitti(d, iptal) {
    tiklamayiYut();
    balonGoster(null);
    d.kap.classList.remove('taraniyor');
    secimiBoya(d.kap, new Set(ui.ekran === 'ay' && ui.aySecili ? [ui.aySecili] : []));
    if (!iptal) gunlereIsYaz(siradanSol(taramaAraligi(d)));
  }

  function uzunBasma() {
    const d = dokunus;
    if (!d.oge.isConnected) return;
    d.hal = 'surukle';
    titret('uzun');
    if (ui.duzen) bitir();
    const el = d.oge;
    const kap = el.parentElement;
    d.kardesler = $$(':scope > [data-id], :scope > .zincir-satiri', kap);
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
    // Ötekiler, taşınanın boyu ve aradaki boşluk kadar kayar: bırakınca hiçbiri yerinden oynamaz.
    const kendi = el.getBoundingClientRect();
    const alt = d.kardesler[d.bas + 1];
    const ust = d.kardesler[d.bas - 1];
    const ara = alt ? alt.getBoundingClientRect().top - kendi.bottom : ust ? kendi.top - ust.getBoundingClientRect().bottom : 0;
    d.boy = kendi.height + Math.max(0, ara);
    d.yarilar = d.kardesler.map(k => k.getBoundingClientRect().height / 2);
    d.doldur = -1;
    d.sonY = d.y;
    kap.classList.add('suruklemede');
    el.classList.add('tasiniyor');
    try { a.setPointerCapture(d.pid); } catch (er) { /* olmadı */ }
    kenardaKaydir(d, surukle);
  }

  function surukle() {
    const d = dokunus;
    const a = alan();
    const dy = d.sonY - d.y + (a.scrollTop - d.kaydirma0);
    d.oge.style.transform = `translateY(${dy}px) scale(1.015)`;
    const merkez = d.ortalar[d.bas] + dy;
    // Bir satır boşluğunun tam üstüne gelindiyse satırlar kaymaz, boşluk belirir; bırakınca satır boşluğun yerine geçer.
    d.doldur = -1;
    if (d.oge.dataset.liste === 'satirlar') {
      for (let i = 0; i < d.kardesler.length; i++) {
        if (i !== d.bas && d.kardesler[i].classList.contains('bosluk-satir') && Math.abs(merkez - d.ortalar[i]) < d.yarilar[i]) {
          d.doldur = i;
          break;
        }
      }
    }
    let h = d.bas;
    if (d.doldur < 0) {
      for (let i = d.bas + 1; i < d.kardesler.length; i++) if (merkez > d.ortalar[i]) h = i;
      for (let i = d.bas - 1; i >= 0; i--) if (merkez < d.ortalar[i]) h = i;
    }
    d.hedef = h;
    d.kardesler.forEach((k, i) => {
      if (i === d.bas) return;
      let kay = 0;
      if (d.doldur < 0 && d.bas < h && i > d.bas && i <= h) kay = -d.boy;
      else if (d.doldur < 0 && d.bas > h && i >= h && i < d.bas) kay = d.boy;
      k.style.transform = kay ? `translateY(${kay}px)` : '';
      k.classList.toggle('doldurulacak', i === d.doldur);
    });
  }

  function surukleBitir(d, iptal) {
    const el = d.oge;
    const kap = el.parentElement;
    const ustu = el.getBoundingClientRect().top; // bırakıldığı yer: oradan yerine oturur
    if (kap) kap.classList.remove('suruklemede');
    el.classList.remove('tasiniyor');
    d.kardesler.forEach(k => {
      k.style.transform = '';
      k.classList.remove('doldurulacak');
    });
    tiklamayiYut();
    const oynadi = Math.abs(d.dx) + Math.abs(d.dy) >= 12;
    if (iptal) {
      HR.otur(el, ustu);
      return;
    }
    if (el.dataset.zincir) {
      if (d.hedef !== d.bas) {
        DG.zincirTasi(durum, el.dataset.zincir, d.kardesler[d.hedef].dataset.zincir);
        kaydet();
        titret('kisa');
        yerindeCiz();
        HR.otur($(`.zincir-satiri[data-zincir="${CSS.escape(el.dataset.zincir)}"]`), ustu);
      } else if (oynadi) HR.otur(el, ustu);
      else zincirMenusu(el.dataset.zincir);
      return;
    }
    const liste = el.dataset.liste;
    const id = el.dataset.id;
    if (d.doldur >= 0) {
      // Satır boşluğun üstüne bırakıldı: boşluk kalkar, satır onun yerine geçer.
      const ctx = baglam();
      const L = ctx.plan[liste];
      const o = bul(ctx, liste, id);
      const bosluk = bul(ctx, liste, d.kardesler[d.doldur].dataset.id);
      if (!o || !bosluk) return;
      ctx.degistir(() => {
        ctx.kopar(o);
        L.splice(L.indexOf(o), 1);
        const j = L.indexOf(bosluk);
        ctx.sil(liste, bosluk.id);
        L.splice(j, 0, o);
      });
      akiciCiz();
      HR.otur(ogeEl(liste, id), ustu);
    } else if (d.hedef !== d.bas) {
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
      HR.otur(ogeEl(liste, id), ustu);
      titret('kisa');
    } else if (!oynadi) {
      ogeMenusu(liste, id);
    } else HR.otur(el, ustu);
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
    const d = ui.donusler[ui.donusler.length - 1];
    if (d && d.hedef === ui.ekran) {
      // Aydan güne, yıldan aya, zincirden plana ya da rutine gidildiyse geldiği yere dön.
      ui.donusler.pop();
      Object.assign(ui, d.yer);
      ui.sanal = null;
      ekranAc(d.yer.ekran, { tur: 'derin', yon: -1 });
      return true;
    }
    if (ui.ekran === 'rutin' || ui.ekran === 'zincir') {
      ekranAc(ui.ekran + 'ler');
      return true;
    }
    if (ui.ekran === 'taslak') {
      ekranAc('arsiv');
      return true;
    }
    if (ui.ekran !== 'gun') {
      ekranAc('gun');
      return true;
    }
    if (ui.tarih !== bugun()) {
      tarihinPlani('gun', bugun());
      return true;
    }
    return false;
  };

  /** Uygulama öne gelince: gün değiştiyse bugünkü sayfaya geç. */
  window.doluGunOnPlan = function () {
    const tikli = widgetIsleriniAl();
    telefonaGonder();
    HS.uyeKaydi();
    const b = bugun();
    // Bildirime ya da widget'a dokunulup gelindiyse o günün planı açılır.
    const acilacak = kopru('acilisGunu');
    if (acilacak) {
      ui.sonBugun = b;
      ui.sanal = null;
      ui.donusler = [];
      ui.tarih = acilacak;
      ekranAc('gun');
      return;
    }
    if (b === ui.sonBugun) {
      if ((tikli && !ui.duzen) || ui.ekran === 'ayarlar') yerindeCiz();
      else if (!ui.duzen) simdiYenile();
      return;
    }
    const eski = ui.sonBugun;
    ui.sonBugun = b;
    if (ui.duzen) return;
    if (ui.ekran === 'gun' && ui.tarih === eski) ui.tarih = b;
    ui.sanal = null;
    ciz();
  };

  /** Uygulama arka plana geçerken: yazılmakta olan kaydedilir, widget ve bildirimler hemen güncellenir. */
  window.doluGunArkaPlan = function () {
    if (ui.duzen && ui.duzen.alan === 'sol') bitir();
    taslakKaydet();
    telefonaGonder(true);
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
    try {
      const k = JSON.parse(kopru('kenarlar'));
      window.doluGunKenar(k.ust, k.alt);
    } catch (e) { /* kabuk yok (tarayıcı) */ }
    gorunumUygula();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', window.doluGunTema);
    widgetIsleriniAl();
    ui.tarih = kopru('acilisGunu') || ui.tarih;
    ciz();
    telefonaGonder();
    HS.kontrol().then(() => HS.uyeKaydi());
    mozaikHazirla([bugun().slice(0, 7)]);
    cevirmeyeHazirlan();

    const a = alan();
    // Basılı tutma ve sürüklemenin ardından gelen tıklama yutulur; o anda parmağın altında açılan pencereye de gitmez.
    document.addEventListener('click', e => {
      if (performance.now() >= yutSonu) return;
      yutSonu = 0;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    a.addEventListener('click', alanTikla);
    document.addEventListener('pointerdown', e => { sonDokunus = { x: e.clientX, y: e.clientY }; }, { capture: true, passive: true });
    a.addEventListener('scroll', kaydi, { passive: true });
    // Yazarken sekmeler aşağı iner; klavyenin üstünde yer kaplamaz.
    const yaziliyor = () => {
      const o = document.activeElement;
      document.body.classList.toggle('yaziyor', !!o && o !== document.body && o.matches('textarea, select, [contenteditable="plaintext-only"], input:not([type="checkbox"])'));
    };
    document.addEventListener('focusin', yaziliyor);
    document.addEventListener('focusout', () => setTimeout(yaziliyor, 60));
    setInterval(() => { if (!document.hidden && !HR.suruyor()) simdiYenile(); }, 30000);
    a.addEventListener('pointerdown', basildi);
    a.addEventListener('pointermove', kipirdadi);
    a.addEventListener('pointerup', e => birakildi(e, false));
    a.addEventListener('pointercancel', e => birakildi(e, true));
    a.addEventListener('contextmenu', e => {
      if (!e.target.closest('textarea, input, [contenteditable]')) e.preventDefault();
    });
    a.addEventListener('input', e => {
      if (e.target.dataset.alan === 'rutin-ad') {
        const r = sablonum();
        if (r) {
          r.ad = e.target.value.slice(0, 60);
          kaydet();
        }
      } else if (e.target.dataset.alan === 'genel-saat') {
        if (/^\d{2}:\d{2}$/.test(e.target.value)) {
          durum.ayarlar.genel.saat = e.target.value;
          kaydet();
        }
      } else if (e.target.dataset.h) {
        F[e.target.dataset.h] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      }
    });
    a.addEventListener('submit', e => {
      e.preventDefault();
      hesapGonder();
    });
    a.addEventListener('keydown', e => {
      if (e.target.dataset.alan === 'rutin-ad' && (e.key === 'Enter' || e.keyCode === 13)) {
        e.preventDefault();
        e.target.blur();
      }
    });
    document.addEventListener('touchmove', e => {
      if (dokunus && ['surukle', 'kaydir', 'gunsec', 'basili'].includes(dokunus.hal)) e.preventDefault();
    }, { passive: false });
    document.getElementById('ust').addEventListener('click', ustTikla);
    document.getElementById('sekme').addEventListener('click', sekmeTikla);
    window.addEventListener('resize', () => {
      if (ui.duzen && ui.duzen.el) setTimeout(() => ui.duzen && ui.duzen.el && gorunurYap(ui.duzen.el), 60);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) window.doluGunArkaPlan();
      else window.doluGunOnPlan();
    });
    window.addEventListener('online', () => HS.uyeKaydi());
    // Denemeler için
    window.__dolugun = { durum: () => durum, ui, bugun };
  }

  baslat();
})();
