# DoluGün

Çizgili defter görünümünde sade bir günlük plan uygulaması. SRA Atölye.

Sayfa bir defter sayfası gibidir: solda saatler, saatlerin hemen sağından aşağı inen siyah bir çizgi ve çizginin
sağında onay kutulu işler. Tablonun etrafı kapalı bir kutu değildir; yazılar kâğıdın çizgilerine oturur.

## Ekranlar

- Altta beş sekme: **Gün, Hafta, Ay, Yıl, Zincir**. Açık sekmeye bir daha dokununca bugüne dönülür. Yazarken sekmeler çekilir.
- **Zincir** sekmesinin üstünde "Zincirler | Rutinler": rutinler ve rutinle ilgili her şey buradadır.
- Sol üstteki menü: bu haftanın günleri (dolan gün renklenir), Plan Arşivi, Ayarlar, Yenilikler, Nasıl kullanılır?

## Görünüm

Ayarlar → Görünüm. İki görünüm vardır; ikisi de aynı sayfayı çizer, yalnız kılığı değişir.

- **Doğal** (ilk açılışta): açık defter bir masanın üstünde durur. On iki masa: açık meşe, koyu ceviz, beyaz huş, zeytin ağacı, rahle, maun,
  bahçe, hasır, keten, mermer, traverten, kayrak. Gündüz (pencereden gelen ışık), gece (koyu kâğıt, lamba ışığı) ya da telefona göre.
- **Modern**: lacivert, beyaz ya da telefona göre; sade kartlar, turkuaz vurgu.
- **Sayfa çevirme**: sağa sola kaydırınca sayfa parmakla birlikte çevrilir (Doğal'da kâğıt kıvrılır, Modern'de yan yana kayar). Yeterince
  çekilmeden bırakılırsa geri döner. Menü ve alttan açılan pencereler de sürüklenerek kapanır.
- **Dolu gün**: sayfadaki bütün kutular işaretlenince "Dolu gün" (Dolu hafta, ay, yıl) damgası vurulur.
- Günlük planda vakti gelen işin saati renklenir ve noktası işaretlenir.
- Telefonda animasyonlar kapalıysa (erişilebilirlik ayarı) geçişler animasyonsuz olur.

## Nasıl kullanılır

- **Yazmak**: satıra dokun ve yaz. Enter bir alt satır açar. Yazmayı bitirmek için boş bir yere dokun ya da geri tuşuna bas.
  Boş satırda silme tuşu satırı kaldırır.
- **Satır boşluğu**: boş satırda Enter'a basınca o satır boşluk olarak kalır (kutusu ve noktası olmaz, çizgi içinden geçer),
  alttaki satırda yazmaya devam edersin. Satır menüsünde "Altına boşluk bırak" da var. Boşluğu kaldırmak için: içine yaz
  (normal satır olur), basılı tutup menüden "Boşluğu sil" (geri alınabilir), alttaki satırın en başında silme tuşu ya da bir
  satırı sürükleyip boşluğun üstüne bırak (satır boşluğun yerine geçer). Boşluk da basılı tutulup sürüklenerek taşınır.
  Tablonun sonunda kalan boşluklar yazma bitince kendiliğinden silinir.
- **Saat**: soldaki sütuna dokun ve yaz: `7.45`, `745` ya da `9`. Aralık `9-11`, `9.00 11.00` ya da `09001100`; ayrı saatler `14.00, 20.00`.
  Enter işin yazısına geçer. Silinirse iş saatsiz kalır. Satıra `7.30 Nefes` ya da `9.00-11.00 Ders` yazarsan saat kendiliğinden sola geçer.
  Saat yazmak zorunlu değildir; saatsiz satırlar da sıradadır (noktaları küçüktür).
- **Yapıldı**: kutuya dokununca tik atılır, işin üstü çizilir ve silikleşir. Bir daha dokununca geri alınır.
- **İstisna**: işin sağındaki kırmızı **[** işaretine dokun ve planın yerine acil çıkan işi yaz. `[İstisna: …]` olarak görünür;
  köşeli parantezler ve "İstisna:" kırmızıdır. Silmek için yazısını temizle.
- **Bildirim zili**: saati olan işin sağında, **[** işaretinin solunda soluk bir zil durur. Dokununca sallanıp renklenir; bildirim açıktır.
  İşi basılı tutunca menüde "Zamanında", "… dk önce" ve "Bildirimi kapat" çıkar. Ayrıntı aşağıda.
- **Saatsiz işler**: tablonun üstüne eklenen onay kutuları o gün yapılacak, saati ve sırası olmayan işlerdir.
- **Sıra**: satırı basılı tutup sürükle. Basılı tutup bırakırsan ya da satırın noktasına dokunursan satır menüsü açılır:
  üstüne/altına satır, not satırı, istisna, saatsiz işlere taşıma, silme (silineni geri alabilirsin).
- **Not satırı**: `//` ile başlayan satır kutusuz not satırı olur; başlık ya da açıklama için.
- **Günler**: sayfayı parmakla çevirerek, ‹ › düğmeleriyle ya da takvimden (üstteki takvim simgesi) günler arasında gezilir.
  Takvimde nokta o günde plan olduğunu, tik hepsinin bittiğini gösterir.
- **Gün menüsü** (⋯): bu planı rutin yap, saate göre sırala, başka bir günün planını getir, tamamını kopyala, kopyalananı yapıştır, bu günü boşalt.
- **Tamamını kopyala / Kopyalananı yapıştır**: her planın, rutinin ve Plan Arşivi'ndeki planın ⋯ menüsünde. Başka güne, başka tür plana ya da
  rutine yapıştırılır (doluysa sonuna ekle / yerine koy; geri alınır). Yazı olarak telefonun panosuna da geçer; başka uygulamadan kopyalanan
  yazı da yapıştırılabilir. İşaretler ve istisnalar kopyalanmaz.
- **Yapıştırma**: not uygulamasından kopyalanan plan bir satıra yapıştırılınca satırlara bölünür, saatler sola geçer;
  aradaki boş satırlar satır boşluğu olur.
- **Ayarlar**: hesap, görünüm (Doğal, Modern; masa; gündüz, gece), yazı boyutu (ilk açılışta telefonun yazı boyutuna göre seçilir), genel bildirim
  ve saati, taş sesi, widget ekleme, yedek dosyası.

## Sürükleyerek seçmek

Haftanın günleri, ayın günleri ve yılın günleri aynı biçimde seçilir: parmağı ilkinden sonuncusuna sürükleyince aradakilerin
hepsi, tek tek dokununca yalnız dokunulanlar seçilir. Seçili bir güne yeniden dokununca seçimden çıkar. Satırın eski günü
varken yapılan ilk sürükleme onun yerine geçer. Aylık ve yıllık planın takviminde günleri basılı tutup sürükleyince o günlere yeni iş yazılır.

## Plan Arşivi

Sol üstteki menüden açılır. Günlük, haftalık, aylık, yıllık plan ya da günlük, haftalık, aylık rutin burada önceden hazırlanır. **Başlat**'a
dokunup başlangıç tarihi seçilene kadar arşivde bekler: hiçbir plana yazılmaz, bildirimi gelmez, zincir olmaz. Başlayınca arşivden çıkar; plan
seçilen güne (haftaya, aya, yıla) yazılır, rutin Zincir sekmesindeki Rutinler'e geçer. O dönemde plan varsa silinmez, işler birlikte yazılır.

## Rutin

Günlük, haftalık ya da aylık planda ⋯ menüsünden **Bu planı rutin yap**:

- Günlük rutin seçilen günlerde, haftalık rutin her hafta, aylık rutin her ay kendiliğinden gelir. Bitişi: sürekli, bir tarihe kadar ya da
  kaç kez (hafta, ay).
- **Çakışan rutinler**: aynı güne (haftaya, aya) birden çok rutin gelirse hepsinin işleri o planda birlikte yazar; saatliler saat sırasına
  girer. İki rutinde de olan iş (yazısı ve saati aynı) bir kez yazılır. Rutinli bir günde kendi eklediğin satırlardan ⋯ → "Yeni rutin yap"
  ile ayrı bir rutin yapılabilir.
- Bir planda yapılan değişiklik (yazıyı, saati değiştirme, silme, taşıma) yalnız o planı etkiler. İşaretler hiçbir zaman öteki günlere geçmez.
- **Rutini bu plana göre güncelle**: planda o rutine ait olan ve hiçbir rutine ait olmayan satırlar rutinin yeni hali olur.
- **Rutin bu günden (haftadan, aydan) sonra bitsin** ya da Rutinler ekranından dönemini değiştir, düzenle, sil.
- Rutin değişince bugün ve sonraki planlar güncellenir, geçmiş planlara dokunulmaz.

## Haftalık plan

Üstte günü belirlenmemiş işler, altta tablo; sol sütunda günler: `Pazartesi`, `Pzt–Per`, `Pzt, Cum`. Yazıdan da ayıklanır:
`Salı-Perşembe Proje`, `Cuma: Temizlik`, `Pzt, Cum: Spor`.

## Aylık plan

Üstte ayın takvimi, altında tarihsiz işler, onun altında gün aralıklı tablo (`18–24`; `5, 12, 19`). Yazıdan: `18-24 Proje`, `5: Fatura`.
Takvimde bir güne dokununca o güne denk gelen işler öne çıkar; "Günlük plana git" ile o güne geçilir, geri tuşu aylık plana döndürür.

## Yıllık plan

Üstte tarihsiz işler, altında on iki ayın takvimi (hepsi tek ekranda), onun altında tarihli işler: `18 Oca–24 Şub`, `5 Mar`, `Oca–Mar`.
Takvimde ilk günü basılı tutup son güne sürükle; aylar arasında da olur. Yazıdan: `18 Ocak-24 Şubat Proje`, `5 Mart: Sınav`,
`Ocak-Mart Kurs`. Bir aya dokununca o ayın planı açılır.

## Zinciri Kırma

Alttaki Zincir sekmesinden açılır; zincirler liste halinde gelir, üzerine dokununca açılır.

- **Sıra:** listede zincir basılı tutulup sürüklenerek istenen yere bırakılır (arşivdekiler kendi aralarında). Sürüklemeden bırakılırsa
  menüsü açılır: ad değiştirme, arşivleme, silme.
- Her ay için ayrı bir voronoi diyagramı vardır; günler taşlardır. Taşlar her ay başka, doğal bir dağınıklıkla dizilir; sayılar hep sol üstten başlar, sağ altta biter. Her ay tek renkle boyanır: Ocak lacivert, Şubat adaçayı, Mart hardal,
  Nisan erguvan, Mayıs yaprak yeşili, Haziran kiraz, Temmuz turkuaz, Ağustos kavuniçi, Eylül üzüm moru, Ekim kiremit, Kasım kestane,
  Aralık çam yeşili.
- Güne bir dokunuş: işin yarısı (%50 opaklık). İki dokunuş: tamamı (%100) ve üst üste konan iki taşın sesi. Dokunulmayan gün gridir.
- Alttaki **Geri al** son dokunuşları sırayla geri alır. Eski bir günü değiştirmek için taşı basılı tut.
- Sağa sola kaydırınca ay değişir. ⋯ menüsünden ad değiştirilir, zincir arşivlenir ya da silinir.
- **Arşiv:** listede zincirin yanındaki kutu düğmesiyle arşivlenir; listenin altındaki “Arşiv”de günleriyle durur ve aynı yerden geri
  çıkarılır. Arşivdeki rutin zinciri dolmaya devam eder; rutin de planlara gelmeyi sürdürür.
- **Rutinler** kendiliğinden zincir olur: rutinin o günkü bütün işleri işaretlenince taş dolar, biri bile eksikse boş kalır. Haftalık rutin
  haftanın, aylık rutin ayın bütün taşlarını doldurur. Bu zincir silinince rutin kalır; rutinin ekranından yeniden eklenebilir. Rutin
  silinirse dolu günü olan zinciri normal zincir olarak kalır.
- Taş sesi kayıt değildir, uygulama içinde hesapla üretilir (`ses.js`); Ayarlar'dan kapatılabilir.

## Bildirimler

- Zil yalnız günlük planın (ve günlük rutinin) saati olan işlerindedir. Saat aralığında başlangıca göre, ayrı ayrı saatlerde her birine göre
  gelir. İşaretlenen işin bildirimi gelmez, ekrandaysa kalkar. Bildirime dokununca o günün planı açılır.
- Rutinden gelen işin zili o günde değiştirilirse yalnız o gün geçerlidir; çıkan "Rutine de uygula" ile rutine geçer.
- **Genel bildirim**: Ayarlar'dan açılır; her gün seçilen saatte "Gününü kontrol et!".
- İzin ilk zil açılınca istenir. Tam vaktinde gelmesi için telefonun "Alarmlar ve hatırlatıcılar" izni bir kez önerilir; verilmezse birkaç
  dakika gecikebilir. Uygulama açılmasa da 31 günün bildirimleri kuruludur; genel bildirim süresizdir.

## Widget

Ana ekranda bugünün planı: saatler, siyah çizgi, onay kutuları. Kutuya dokununca iş işaretlenir (uygulamaya da geçer), başlığa ya da yazıya
dokununca uygulama açılır. Eklemek için Ayarlar → "Ana ekrana widget ekle". Boyu değiştirilebilir; uygulamada seçilen görünüme ve ışığa uyar.
Sayfa her değişiklikte telefona 31 günlük bir özet verir (`telefonOzeti`); widget ve bildirimler bundan çalışır. Widget'ta atılan tik
bekleme listesine yazılır, sayfa açılınca kayda geçirir (`widgetIsi`).

## Hesap (isteğe bağlı üyelik)

Nefes'teki ve Bilgi Odası'ndaki sistemin aynısı (`hesap.js`): aynı Firebase projesi, aynı hesap, aynı Üye No, yöneticinin Bilgi Odası'ndaki
"Üyeler" listesi için aynı `users/{uid}` kaydı. Uygulama hesapsız da tam çalışır; planlar hesaba gönderilmez, yedek dosyasına hesap girmez.

- **Firestore kuralları:** yalnız `users/{uid}` kullanılır ve kuralı zaten var; Firebase konsoluna bir şey yapıştırmaya gerek yok.
- İstekler uygulamanın kabuğundan geçer (`Ag.java`); yalnız Firebase'in üç adresine bağlanır.
- Gizlilik politikası ve hesap silme sayfası: https://samirizaarpaci-prog.github.io/dolugun/gizlilik.html ve `hesap-silme.html`. Asıl
  kaynakları `site/dolugun/`; değişiklik orada yapılıp samirizaarpaci-prog.github.io deposundaki `dolugun/` klasörüne kopyalanır.

## Telefona kurmak

1. Deponun **Releases** sayfasını aç.
2. En üstteki **DoluGun-1.0.N.apk** dosyasını indirip aç.
3. "Bilinmeyen uygulamalar" uyarısı çıkarsa bu kaynağa izin ver ve **Yükle**'ye bas.

Yeni sürüm eskisinin üstüne kurulur; kayıtların silinmez. Kayıtlar yalnız telefonda tutulur; internet
yalnız isteğe bağlı üyelik için kullanılır. Telefon değiştirmeden önce Ayarlar'dan yedek dosyası al.

## Dosyalar

| Dosya | İçinde ne var |
|---|---|
| `app/src/main/assets/index.html` | Uygulamanın sayfası |
| `app/src/main/assets/cekirdek.js` | Kurallar: saat ve gün ayıklama, yapıştırma, rutinler ve çakışmaları, haftalık, aylık, yıllık plan, zincirler, yedek |
| `app/src/main/assets/mozaik.js` | Zinciri Kırma diyagramı: ayların voronoi deseni ve renkleri |
| `app/src/main/assets/ses.js` | Üst üste konan iki taşın sesi (hesapla üretilir) |
| `app/src/main/assets/hesap.js` | Üyelik: Firebase istekleri, oturum, üye kaydı |
| `app/src/main/assets/uygulama.js` | Ekranlar ve dokunuşlar; **Yenilikler** listesi bu dosyanın başındadır |
| `app/src/main/assets/hareket.js` | Animasyonlar: sayfa çevirme, geçişler, sürükleyip bırakma, görünümün yayılması |
| `app/src/main/assets/stil.css` | Bütün görünümlerde ortak yerleşim |
| `app/src/main/assets/dogal.css`, `modern.css` | Doğal ve Modern görünüm: renkler, yazı tipleri, kâğıt, masa, damga |
| `app/src/main/assets/doku/` | Doğal görünümün resimleri: masalar, kâğıt, gün ışığı, kumaş; ayarlardaki küçük resimler |
| `app/src/main/assets/yazi.css` | Gömülü yazı tipleri (Alegreya, Alegreya Sans, Caveat, DM Sans) |
| `app/src/main/java/…/MainActivity.java` | Android kabuğu: tam ekran, geri tuşu, sistem çubukları, titreşim, yedek dosyası, izinler |
| `…/Hatirlatici.java`, `Alici.java` | Bildirimler ve alarmları |
| `…/PlanWidget.java`, `PlanWidgetServisi.java`, `Renkler.java` | Ana ekran widget'ı ve renkleri |
| `…/Veri.java`, `Ag.java` | Sayfanın verdiği özet; üyelik istekleri |
| `site/dolugun/` | Gizlilik politikası ve hesap silme sayfası |
| `app/src/main/res/` | Simge ve renkler |
| `araclar/yazi_uret.py` | Yazı tiplerini Türkçe harflere küçültüp `yazi.css` içine gömer |
| `keys/` | Deneme imza anahtarı |
| `test/` | Denemeler |

Yazı tipleri: Alegreya, Alegreya Sans, Caveat ve DM Sans (SIL Açık Yazı Tipi Lisansı 1.1, `app/src/main/assets/yazi/`). Doğal görünümün masa
ve kâğıt dokuları SRA Atölye'nin Bilgi Odası uygulamasından alınmıştır.

## Derleme ve denemeler

`main` dalına her yüklemede GitHub, APK'yı kendiliğinden derler ve Releases sayfasına koyar (Actions → Android APK).
Sürüm numarası derleme sırasından gelir (1.0.N). Derleme hata verirse kaydı Issues'a yazılır.

- Kurallar: `node test/cekirdek_test.js`
- Ekranlar: `python3 test/ekran_test.py /tmp/dolugun-ekran` (Playwright ile telefon boyutunda açar; fareyle ve dokunmatik ekran taklidiyle
  yazar, işaretler, sürükler, kaydırır, rutin kurar; ekran görüntüsü alır)

- Android: `deneme` dalına yüklenince GitHub uygulamayı emülatöre kurar; görünümleri, klavyeyi, sayfa çevirmeyi, bildirimleri, widget'ı ve
  üyelik bağlantısını dener
  (`test/emulator.py`). Android 11 ve 16'da dener; ekran görüntüleri `deneme-ekran-30` ve `deneme-ekran-36` dallarına konur. Yükleme iletisinde `[hızlı]` varsa
  yalnız görünüm denenir.

## Sürümler

- **1.0.10** (31 Aralık 2026): Yeni arayüz: Doğal (masanın üstünde açık defter, on iki masa, gündüz ve gece) ve Modern (lacivert, beyaz)
  görünümler; telefonun koyu temasına uyma; altta sekmeler; rutinlerin Zinciri Kırma'nın içine taşınması; parmakla sayfa çevirme ve öteki
  animasyonlar; sürüklenerek kapanan menü ve pencereler; zincirleri sürükleyerek sıralama; "Dolu gün" damgası ve menüde haftanın günleri;
  vakti gelen işin işareti; widget'ın görünüme uyması. Sayfa artık telefonun üst ve alt çubuklarının altına da çizilir.
- **1.0.9** (24 Aralık 2026): Planın, rutinin ve Plan Arşivi'ndeki planın tamamını kopyalama ve yapıştırma.
- **1.0.8** (24 Aralık 2026): Zinciri Kırma'da şekilsiz, doğal voronoi dizilişi; sayılar her ay sol üstten başlar. Saat seçme ekranı yerine saat
  doğrudan sol sütuna yazılır.
- **1.0.7** (24 Aralık 2026): Plan Arşivi (başlatılana kadar bekleyen plan ve rutinler); Zinciri Kırma'da her aya ayrı voronoi dizilişi.
- **1.0.6** (24 Aralık 2026): Bildirim zili (zamanında ya da … dk önce), her gün "Gününü kontrol et!" genel bildirimi, bugünün planını gösteren
  ana ekran widget'ı, isteğe bağlı SRA Atölye üyeliği. Yeni izinler: bildirim, alarmlar ve hatırlatıcılar, açılışta çalışma, internet.
- **1.0.5** (24 Aralık 2026): Zincirler için arşiv: listede arşivleme düğmesi, ⋯ menüsünde “Arşivle”, listenin altında “Arşiv” bölümü.
- **1.0.4** (24 Aralık 2026): Zinciri Kırma (ay ay voronoi diyagramı, ay renkleri, yarım ve tam gün, geri alma, taş sesi, rutinlerin kendiliğinden
  zinciri); yıllık plan; çakışan rutinlerin birlikte yazılması; haftalık ve aylık rutin; saat, gün ve tarihlerin sürükleyerek seçilmesi; saat
  aralığı ve ayrı ayrı günler; aylık ve yıllık takvimde günleri basılı tutup sürükleyerek iş yazma. Kayıt düzeni değişti: eski kayıtlar açılışta
  yeni düzene çevrilir, aslı `dolugun.surum1` anahtarında saklanır.
- **1.0.3** (18 Aralık 2026): Satır boşluğu (boş satırda Enter, menüden "Altına boşluk bırak"); boşluk içine yazarak, menüden
  silerek, alttaki satırın başında silme tuşuyla ya da üstüne satır sürükleyerek kaldırılır; boşluk sürüklenebilir; rutinler,
  haftalık ve aylık planlar boşluğu taşır. Yeni satır açıkken uygulamadan çıkınca kalan boş satır artık kalmaz (eskiden kalmış
  olanlar açılışta temizlenir; görünmez işaretli satırlar da). Yeni satırda önce saate dokununca satırın kaybolması düzeltildi.
- **1.0.2** (17 Aralık 2026): Haftalık plan (üstte günü belirlenmemiş işler, altta gün sütunlu tablo; gün ya da Pazartesi–Perşembe
  gibi aralık) ve aylık plan (üstte takvim, altında tarihsiz işler, altında 18–24 gibi gün aralıklı tablo). Gün seçici, yazıdan gün
  ayıklama, takvimde güne dokununca o günün işleri, günlük plana geçiş, geçen haftanın/ayın planını getirme.
- **1.0.1** (17 Aralık 2026): İlk sürüm. Çizgili defter görünümünde günlük plan; saat sütunu ve siyah çizgi, onay kutuları,
  kırmızı [ ile istisna, saatsiz işler, rutinler, takvim, kaydırarak gün değiştirme, sürükleyerek sıralama, not satırları,
  koyu kâğıt, yazı boyutu, yedek dosyası.
