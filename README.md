# DoluGün

Çizgili defter görünümünde sade bir günlük plan uygulaması. SRA Atölye.

Sayfa bir defter sayfası gibidir: solda saatler, saatlerin hemen sağından aşağı inen siyah bir çizgi ve çizginin
sağında onay kutulu işler. Tablonun etrafı kapalı bir kutu değildir; yazılar kâğıdın çizgilerine oturur.

## Nasıl kullanılır

- **Yazmak**: satıra dokun ve yaz. Enter bir alt satır açar. Yazmayı bitirmek için boş bir yere dokun ya da geri tuşuna bas.
  Boş satırda silme tuşu satırı kaldırır.
- **Satır boşluğu**: boş satırda Enter'a basınca o satır boşluk olarak kalır (kutusu ve noktası olmaz, çizgi içinden geçer),
  alttaki satırda yazmaya devam edersin. Satır menüsünde "Altına boşluk bırak" da var. Boşluğu kaldırmak için: içine yaz
  (normal satır olur), basılı tutup menüden "Boşluğu sil" (geri alınabilir), alttaki satırın en başında silme tuşu ya da bir
  satırı sürükleyip boşluğun üstüne bırak (satır boşluğun yerine geçer). Boşluk da basılı tutulup sürüklenerek taşınır.
  Tablonun sonunda kalan boşluklar yazma bitince kendiliğinden silinir.
- **Saat**: soldaki sütuna dokunup saati yaz (`7.30`, `730` ya da `7:30`; hepsi `07:30` olur). Satıra `7.30 Nefes egzersizleri`
  yazarsan saat kendiliğinden soldaki sütuna geçer. Saat yazmak zorunlu değildir; saatsiz satırlar da sıradadır (noktaları küçüktür).
- **Yapıldı**: kutuya dokununca tik atılır, işin üstü çizilir ve silikleşir. Bir daha dokununca geri alınır.
- **İstisna**: işin sağındaki kırmızı **[** işaretine dokun ve planın yerine acil çıkan işi yaz. `[İstisna: …]` olarak görünür;
  köşeli parantezler ve "İstisna:" kırmızıdır. Silmek için yazısını temizle.
- **Saatsiz işler**: tablonun üstüne eklenen onay kutuları o gün yapılacak, saati ve sırası olmayan işlerdir.
- **Sıra**: satırı basılı tutup sürükle. Basılı tutup bırakırsan ya da satırın noktasına dokunursan satır menüsü açılır:
  üstüne/altına satır, not satırı, istisna, saatsiz işlere taşıma, silme (silineni geri alabilirsin).
- **Not satırı**: `//` ile başlayan satır kutusuz not satırı olur; başlık ya da açıklama için.
- **Günler**: sağa sola kaydırarak, ‹ › düğmeleriyle ya da takvimden (üstteki takvim simgesi) günler arasında gezilir.
  Takvimde nokta o günde plan olduğunu, tik hepsinin bittiğini gösterir.
- **Gün menüsü** (⋯): bu planı rutin yap, saate göre sırala, başka bir günün planını getir, bu günü boşalt.
- **Yapıştırma**: not uygulamasından kopyalanan plan bir satıra yapıştırılınca satırlara bölünür, saatler sola geçer;
  aradaki boş satırlar satır boşluğu olur.
- **Ayarlar**: açık ya da koyu kâğıt, yazı boyutu (ilk açılışta telefonun yazı boyutuna göre seçilir), yedek dosyası.

## Rutin

Bir günün planı ⋯ menüsünden **Bu planı rutin yap** ile rutin yapılır: hangi günler (her gün, hafta içi, hafta sonu ya da
tek tek), başlangıç ve bitiş (sürekli, bir tarihe kadar ya da kaç kez). Seçilen günlere plan kendiliğinden gelir.

- Bir günde yapılan değişiklik (yazı değiştirme, silme, taşıma, yeni satır) yalnız o günü etkiler.
- Rutin değişirse (Rutinler ekranından ya da bir günde **Rutini bu plana göre güncelle** ile) bugünden sonraki günler yeni hali alır;
  o günlerde kendin yaptığın değişiklikler yerinde kalır. İşaretlenmiş ya da istisna yazılmış satırlar hiçbir zaman silinmez.
- Geçmiş günlere hiç dokunulmaz.
- **Rutin bu günden sonra bitsin**: o gün ve öncesi kalır, sonraki günlere rutin gelmez.
- **Bu günü boşalt**: o günün satırları silinir ve rutin o güne gelmez.
- Aynı güne iki rutin denk gelirse en son başlayan geçerli olur.

## Haftalık plan

Menüden **Haftalık plan**. Hafta pazartesiden başlar.

- **Üst kısım**: günü belirlenmemiş işler (onay kutulu, sırasız).
- **Tablo**: günlük plan gibi; ama sol sütunda saat yerine gün yazılır. Sol sütuna dokununca gün seçici açılır:
  bir güne dokun; aralık için son güne de dokun (Pazartesi–Perşembe). Tek gün tam adıyla (Pazartesi), aralık kısaltmalarla (Pzt–Per) görünür.
- Satıra `Salı-Perşembe Proje` ya da `Cuma: Temizlik` yazınca gün kendiliğinden sola geçer. Tek gün yalnız iki noktayla
  ayrılır; böylece `Cuma namazı` gibi yazılar olduğu gibi kalır.
- Onay kutusu, kırmızı **[** ile istisna, not satırı, sürükleyerek sıralama günlük plandaki gibidir.
- ⋯ menüsü: güne göre sırala, geçen haftanın planını getir (işaretsiz), bu haftayı boşalt.
- ‹ › ya da sağa sola kaydırma: önceki ve sonraki hafta. Takvimden bir güne dokununca o günün haftası açılır.

## Aylık plan

Menüden **Aylık plan**.

- **Takvim**: ayın günleri, her hafta bir çizgi aralığında. Bugün halkalıdır; işi olan günlerin altında nokta,
  o günün bütün işleri bittiyse tik vardır.
- **Tarihsiz işler**: takvimin altında, onay kutulu ve sırasız.
- **Tablo**: günlük plan gibi; sol sütunda ayın günü ya da gün aralığı yazılır (18–24). Sol sütuna dokununca ayın takvimi
  açılır: bir güne dokun; aralık için son güne de dokun. Satıra `18-24 Proje` ya da `5: Fatura` yazınca da sola geçer
  (`3 bardak su` gibi yazılar olduğu gibi kalır).
- Takvimde bir güne dokununca o güne denk gelen işler öne çıkar, ötekiler silikleşir; **Günlük plana git** ile o günün
  günlük planına geçilir, geri tuşu aylık plana döndürür.
- ⋯ menüsü: tarihe göre sırala, geçen ayın planını getir (işaretsiz; yeni ayda olmayan günler ayın son gününe çekilir), bu ayı boşalt.

## Yıllık plan

Menüde "yakında" olarak duruyor; sonraki sürümde gelecek.

## Telefona kurmak

1. Deponun **Releases** sayfasını aç.
2. En üstteki **DoluGun-1.0.N.apk** dosyasını indirip aç.
3. "Bilinmeyen uygulamalar" uyarısı çıkarsa bu kaynağa izin ver ve **Yükle**'ye bas.

Yeni sürüm eskisinin üstüne kurulur; kayıtların silinmez. Kayıtlar yalnız telefonda tutulur; uygulamanın hiçbir izni
(internet izni de) yoktur. Telefon değiştirmeden önce Ayarlar'dan yedek dosyası al.

## Dosyalar

| Dosya | İçinde ne var |
|---|---|
| `app/src/main/assets/index.html` | Uygulamanın sayfası |
| `app/src/main/assets/cekirdek.js` | Kurallar: saat ve gün ayıklama, yapıştırma, rutinler, günlerin rutine bağlanması, haftalık ve aylık plan, yedek |
| `app/src/main/assets/uygulama.js` | Ekranlar ve dokunuşlar; **Yenilikler** listesi bu dosyanın başındadır |
| `app/src/main/assets/stil.css` | Görünüm: çizgili kâğıt, siyah çizgi, onay kutuları, kırmızı istisna |
| `app/src/main/assets/yazi.css` | Gömülü yazı tipleri (DM Sans, Gelasio) |
| `app/src/main/java/…/MainActivity.java` | Android kabuğu: tam ekran, geri tuşu, sistem çubukları, titreşim, yedek dosyası |
| `app/src/main/res/` | Simge ve renkler |
| `araclar/yazi_uret.py` | Yazı tiplerini Türkçe harflere küçültüp `yazi.css` içine gömer |
| `keys/` | Deneme imza anahtarı |
| `test/` | Denemeler |

Yazı tipleri: DM Sans ve Gelasio (SIL Açık Yazı Tipi Lisansı 1.1, `app/src/main/assets/yazi/`).

## Derleme ve denemeler

`main` dalına her yüklemede GitHub, APK'yı kendiliğinden derler ve Releases sayfasına koyar (Actions → Android APK).
Sürüm numarası derleme sırasından gelir (1.0.N). Derleme hata verirse kaydı Issues'a yazılır.

- Kurallar: `node test/cekirdek_test.js`
- Ekranlar: `python3 test/ekran_test.py /tmp/dolugun-ekran` (Playwright ile telefon boyutunda açar; fareyle ve dokunmatik ekran taklidiyle
  yazar, işaretler, sürükler, kaydırır, rutin kurar; ekran görüntüsü alır)

## Sürümler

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
