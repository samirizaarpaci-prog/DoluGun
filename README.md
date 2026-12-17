# DoluGün

Çizgili defter görünümünde sade bir günlük plan uygulaması. SRA Atölye.

Sayfa bir defter sayfası gibidir: solda saatler, saatlerin hemen sağından aşağı inen siyah bir çizgi ve çizginin
sağında onay kutulu işler. Tablonun etrafı kapalı bir kutu değildir; yazılar kâğıdın çizgilerine oturur.

## Nasıl kullanılır

- **Yazmak**: satıra dokun ve yaz. Enter bir alt satır açar; boş satırda Enter yazmayı bitirir. Boş satırda silme tuşu satırı kaldırır.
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
- **Yapıştırma**: not uygulamasından kopyalanan plan bir satıra yapıştırılınca satırlara bölünür, saatler sola geçer.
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

## Haftalık, aylık, yıllık planlar

Menüde "yakında" olarak duruyor; sonraki sürümlerde gelecek.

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
| `app/src/main/assets/cekirdek.js` | Kurallar: saat ayıklama, yapıştırma, rutinler, günlerin rutine bağlanması, yedek |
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

- **1.0.1** (17 Aralık 2026): İlk sürüm. Çizgili defter görünümünde günlük plan; saat sütunu ve siyah çizgi, onay kutuları,
  kırmızı [ ile istisna, saatsiz işler, rutinler, takvim, kaydırarak gün değiştirme, sürükleyerek sıralama, not satırları,
  koyu kâğıt, yazı boyutu, yedek dosyası.
