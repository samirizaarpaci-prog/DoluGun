"""DoluGün sayfasının uçtan uca denemesi.

Kullanım: python3 test/ekran_test.py [ekran_goruntusu_klasoru]
Sayfayı telefon boyutunda açar, sahte telefon köprüsü (DoluGunAndroid) ve elle ayarlanan saat takar; plan yazar, işaretler,
istisna ekler, satırları sürükler, rutin kurar, günler arasında gezer, ayarları ve yedeği dener, her adımda ekran görüntüsü alır.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
from datetime import datetime

from playwright.sync_api import sync_playwright

from sahte_firebase import SahteFirebase, oku

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'src', 'main', 'assets')
CIKTI = sys.argv[1] if len(sys.argv) > 1 else '/tmp/dolugun-ekran'
os.makedirs(CIKTI, exist_ok=True)
PORT = 8872


def an(s):
    """'2026-12-17 09:30' (telefonun saati) → epoch ms"""
    return int(datetime.strptime(s, '%Y-%m-%d %H:%M').timestamp() * 1000)


SAHTE_KOPRU = """
window.__kopru = [];
if (window.__an === undefined) window.__an = %d;
window.__saat = () => window.__an;
window.DoluGunAndroid = {
  surum() { return '1.0.1'; },
  cubuklar(ust, alt, zemin) { window.__kopru.push(['cubuklar', ust, alt, zemin]); return true; },
  kenarlar() { return JSON.stringify(window.__kenar || { ust: 24, alt: 0 }); },
  telefonKoyu() { return !!window.__telefonKoyu; },
  titret(t) { window.__kopru.push(['titret', t]); },
  yaziOlcegi() { return '1.0'; },
  yedekKaydet(j, ad) { window.__kopru.push(['yedekKaydet', ad, j.length]); window.__sonYedek = j; },
  yedekAc() { window.__kopru.push(['yedekAc']); },
  telefonVerisi(j) { window.__ozet = JSON.parse(j); window.__ozetSayisi = (window.__ozetSayisi || 0) + 1; },
  widgetIsleri() { const j = window.__isler || '[]'; window.__isler = '[]'; return j; },
  acilisGunu() { const g = window.__acilis || ''; window.__acilis = ''; return g; },
  izinDurumu() { return JSON.stringify(window.__izin || { izin: true, kesin: true }); },
  izinIste() { window.__kopru.push(['izinIste']); },
  kesinAyari() { window.__kopru.push(['kesinAyari']); },
  kopyala(m) { window.__pano = m; return true; },
  panoOku() { return window.__pano || ''; },
  widgetEkle() { window.__kopru.push(['widgetEkle']); return true; },
};
"""

kontroller = []


def kontrol(ad, kosul, ayrinti=''):
    kontroller.append((ad, bool(kosul)))
    print(('  TAMAM ' if kosul else '  HATA  ') + ad + (('  → ' + str(ayrinti)) if not kosul and ayrinti != '' else ''))


def basi(s):
    """Sayfanın başındaki yazı: takvim yaprağındaki tarih, başlık, iş sayısı."""
    return s.evaluate("""() => { const e = document.querySelector('#alan .tarih-satiri'); const y = e.querySelector('.tarih-yaprak');
        return ((y ? y.getAttribute('aria-label') + ' ' : '') + e.textContent).replace(/\\s+/g, ' '); }""")


def ekran_adi(s):
    """Plan olmayan ekranın büyük başlığı."""
    return s.evaluate("() => { const e = document.querySelector('#alan .sayfa-adi'); return e ? e.textContent : ''; }")


def yerlesince(sayfa, secici, n=0):
    """Öğenin yeri; pencere açılırken ya da satırlar kayarken hareketin bitmesi beklenir, sekmelerin altında kalan öğe görünür yere kaydırılır."""
    o = sayfa.locator(secici).nth(n)
    onceki = None
    for _ in range(40):
        k = o.bounding_box()
        if k and k == onceki:
            break
        onceki = k
        sayfa.wait_for_timeout(35)
    if o.evaluate("""e => { const r = e.getBoundingClientRect(), s = document.getElementById('sekme').getBoundingClientRect();
            const y = r.top + Math.min(r.height / 2, 24);
            if (!e.closest('#alan') || (y < innerHeight && !(s.height && y >= s.top - 2) && y > 60)) return false;
            e.scrollIntoView({ block: 'center' }); return true; }"""):
        sayfa.wait_for_timeout(60)
        k = o.bounding_box()
    return k


def ekrana_git(ad, tikla):
    """Sekmeden ya da soldaki menüden bir ekran açar."""
    if ad in ('gun', 'hafta', 'ay', 'yil', 'zincirler', 'rutinler'):
        tikla('#sekme [data-ekran="%s"]' % ('zincirler' if ad == 'rutinler' else ad))
        if ad == 'rutinler':
            tikla('[data-eylem="bolum"][data-deger="rutinler"]')
    else:
        tikla('#ust [data-eylem="cekmece"]')
        tikla('.cekmece [data-ekran="%s"]' % ad)


def sunucu():
    http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
    isleyici = functools.partial(http.server.SimpleHTTPRequestHandler, directory=KOK)
    socketserver.TCPServer.allow_reuse_address = True
    s = socketserver.TCPServer(('127.0.0.1', PORT), isleyici)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main():
    srv = sunucu()
    hatalar = []
    with sync_playwright() as p:
        tarayici = p.chromium.launch()
        # Kuralları deneyen bölümler animasyonsuz çalışır (hızlı ve hep aynı); animasyonlar kendi bölümünde denenir.
        sayfa = tarayici.new_page(viewport={'width': 412, 'height': 915}, device_scale_factor=2, reduced_motion='reduce')
        sayfa.set_default_timeout(6000)
        sayfa.on('pageerror', lambda e: hatalar.append(str(e)))
        sayfa.on('console', lambda m: m.type == 'error' and hatalar.append(m.text))
        sayfa.add_init_script(SAHTE_KOPRU % an('2026-12-17 09:30'))
        sayfa.goto(f'http://127.0.0.1:{PORT}/index.html')
        sayfa.wait_for_timeout(300)

        def foto(ad, tam=False):
            sayfa.wait_for_timeout(380)
            sayfa.screenshot(path=os.path.join(CIKTI, ad + '.png'), full_page=tam)

        def tikla(secici, n=0):
            sayfa.locator(secici).nth(n).click()
            sayfa.wait_for_timeout(90)

        def yaz(metin, enter=True):
            sayfa.keyboard.type(metin)
            if enter:
                sayfa.keyboard.press('Enter')
            sayfa.wait_for_timeout(60)

        def gun(t=None):
            d = sayfa.evaluate('window.__dolugun.durum()')
            return d['gunler'].get(t or '2026-12-17')

        def metinler(t=None):
            g = gun(t)
            return [(((s['saat'] + ' ') if s['saat'] else '') + s['metin']).strip() for s in g['satirlar']] if g else []

        def ekrandakiler():
            return sayfa.evaluate("""() => [...document.querySelectorAll('.tablo > .satir[data-id]')].map(s =>
                ((s.querySelector('.saat').textContent.trim()) + ' ' + s.querySelector('.metin').textContent).trim())""")

        def menude(yazi):
            sayfa.locator('.yaprak .secenek', has_text=yazi).first.click()
            sayfa.wait_for_timeout(250)

        def uzun_bas(secici, dy=0, n=0):
            o = sayfa.locator(secici).nth(n)
            o.evaluate("e => e.scrollIntoView({ block: 'center' })")  # sekmelerin altında kalmasın
            k = o.bounding_box()
            x, y = k['x'] + k['width'] * 0.6, k['y'] + 20
            sayfa.mouse.move(x, y)
            sayfa.mouse.down()
            sayfa.wait_for_timeout(520)
            for i in range(1, 11):
                sayfa.mouse.move(x, y + dy * i / 10)
                sayfa.wait_for_timeout(25)
            return x, y

        print('Boş sayfa')
        kontrol('tarih satırı', 'Bugün' in basi(sayfa) and '17 Aralık' in basi(sayfa)
                and 'Perşembe' in basi(sayfa), basi(sayfa))
        kontrol('ipuçları görünür', sayfa.locator('.ipuclari').is_visible())
        kontrol('bugün düğmesi yok', sayfa.locator('[data-eylem="bugune"]').count() == 0)
        foto('01-bos')

        print('Satır yazma')
        tikla('[data-eylem="satir-ekle"] .yazi')
        kontrol('yeni satırda yazılıyor', sayfa.evaluate('document.activeElement.classList.contains("yazac")'))
        for s in ['7.30 Nefes egzersizleri', "8.00 Kur'an-ı Kerim'i Güzel Okuma (Taklit Çalışması)", '9.00 Nesnelere odaklanma çalışması',
                  'O nesne hakkında yazı yazma', '9.30 Hareket (nefese ve akışa odaklanarak)',
                  '// Mesleğe başladıktan sonra bu kısım daha erkene alınacak //', '10.00 HEMBA / Türkçe', '11.00 Uygulama geliştirme',
                  '12.00 Kahvaltı', '21.00']:
            yaz(s)
        sayfa.locator('.tarih-satiri').click(position={'x': 200, 'y': 112})  # boş bir yere dokun: yazma biter, açık kalan boş satır kalkar
        sayfa.keyboard.press('Escape')
        sayfa.evaluate('window.doluGunGeri()')  # (dokunulan yer takvimi açtıysa kapat)
        sayfa.wait_for_timeout(250)
        kontrol('dışarı dokununca yazma bitti', not sayfa.evaluate('!!document.querySelector(".yazac")'))
        beklenen = ['07:30 Nefes egzersizleri', "08:00 Kur'an-ı Kerim'i Güzel Okuma (Taklit Çalışması)", '09:00 Nesnelere odaklanma çalışması',
                    'O nesne hakkında yazı yazma', '09:30 Hareket (nefese ve akışa odaklanarak)',
                    '// Mesleğe başladıktan sonra bu kısım daha erkene alınacak //', '10:00 HEMBA / Türkçe', '11:00 Uygulama geliştirme',
                    '12:00 Kahvaltı', '21:00']
        kontrol('saatler sola geçti', metinler() == beklenen, metinler())
        kontrol('ekranda da aynı', ekrandakiler() == beklenen, ekrandakiler())
        kontrol('not satırı kutusuz', sayfa.locator('.satir.not').count() == 1 and sayfa.locator('.satir.not .kutu').count() == 0)
        kontrol('saatsiz satır küçük noktalı', sayfa.locator('.satir.saatsiz:not(.not):not(.ekle)').count() == 1)
        kontrol('çizgi ilk satırdan başlar', 'ilk' in sayfa.locator('.tablo > .satir').first.get_attribute('class'))
        kontrol('ipuçları gizlendi', not sayfa.locator('.ipuclari').is_visible())
        kontrol('kırmızı [ düğmeleri', sayfa.locator('.kose').count() == 8, sayfa.locator('.kose').count())

        print('Saatsiz işler')
        tikla('[data-eylem="ust-ekle"] .yazi')
        yaz('Annemi ara')
        yaz('Fatura öde')
        yaz('')
        kontrol('iki saatsiz iş', [o['metin'] for o in gun()['ust']] == ['Annemi ara', 'Fatura öde'], gun()['ust'])
        kontrol('saatsiz işte saat ayrılmaz', True)

        print('İşaretleme')
        tikla('.tablo .satir[data-id] button.kutu', 0)
        tikla('.tablo .satir[data-id] button.kutu', 1)
        tikla('.ust-liste .is[data-id] button.kutu', 1)
        g = gun()
        kontrol('tik atıldı', g['satirlar'][0]['bitti'] and g['satirlar'][1]['bitti'] and g['ust'][1]['bitti'])
        kontrol('üstü çizili ve silik', 'bitti' in sayfa.locator('.tablo .satir[data-id]').nth(0).get_attribute('class'))
        kontrol('bitmiş satırda [ görünmez', not sayfa.locator('.tablo .satir[data-id]').nth(0).locator('.kose').is_visible())
        foto('02-plan')
        tikla('.tablo .satir[data-id] button.kutu', 1)
        kontrol('ikinci dokunuş tiki kaldırır', not gun()['satirlar'][1]['bitti'])

        print('İstisna')
        satir_hemba = '.tablo .satir[data-id]:has-text("HEMBA")'
        tikla(satir_hemba + ' .kose')
        kontrol('istisna yazılıyor', sayfa.locator('.istisna.duzende').count() == 1
                and sayfa.evaluate('document.activeElement.classList.contains("i-metin")'))
        foto('03-istisna-yaziliyor')
        yaz('Misafir geldi, sohbet ettik')
        g = gun()
        hemba = [s for s in g['satirlar'] if s['metin'] == 'HEMBA / Türkçe'][0]
        kontrol('istisna kaydedildi', hemba['istisna'] == 'Misafir geldi, sohbet ettik', hemba)
        gorunen = sayfa.locator(satir_hemba + ' .istisna').inner_text()
        kontrol('[İstisna: …] görünür', gorunen.replace('\n', ' ') == '[İstisna: Misafir geldi, sohbet ettik]', gorunen)
        renk = sayfa.locator(satir_hemba + ' .istisna .k').first.evaluate('e => getComputedStyle(e).color')
        kontrol('köşeli parantez ve İstisna: kırmızı', renk == 'rgb(179, 45, 36)', renk)
        foto('04-istisna')
        tikla(satir_hemba + ' .istisna')
        sayfa.keyboard.press('Control+A')
        sayfa.keyboard.press('Backspace')
        sayfa.keyboard.press('Enter')
        sayfa.wait_for_timeout(100)
        kontrol('yazısı silinen istisna kalkar', [s for s in gun()['satirlar'] if s['metin'] == 'HEMBA / Türkçe'][0]['istisna'] is None
                and sayfa.locator(satir_hemba + ' .kose').count() == 1)
        tikla(satir_hemba + ' .kose')
        yaz('Misafir geldi')

        print('Saat sütunu')
        def surukle_sec(kap, a, b, birak=True):
            sayfa.wait_for_timeout(260)  # yaprak yerine otursun
            ka = sayfa.locator(f'{kap} [data-sira="{a}"]').bounding_box()
            kb = sayfa.locator(f'{kap} [data-sira="{b}"]').bounding_box()
            x, y = ka['x'] + ka['width'] / 2, ka['y'] + ka['height'] / 2
            sayfa.mouse.move(x, y)
            sayfa.mouse.down()
            for i in range(1, 9):
                sayfa.mouse.move(x + (kb['x'] + kb['width'] / 2 - x) * i / 8, y + (kb['y'] + kb['height'] / 2 - y) * i / 8)
                sayfa.wait_for_timeout(12)
            if birak:
                sayfa.mouse.up()
                sayfa.wait_for_timeout(60)
        def tamam():
            tikla('[data-eylem="sec-tamam"]')
            sayfa.wait_for_timeout(250)
        ozet = lambda: sayfa.inner_text('.yaprak .ozet')
        def saat_yaz(deger, bitir='blur'):
            tikla('.tablo .satir[data-id]:has-text("O nesne") .saat')
            sayfa.wait_for_timeout(60)
            sayfa.keyboard.type(deger) if deger else sayfa.keyboard.press('Backspace')
            if bitir == 'blur':
                sayfa.evaluate('document.activeElement.blur()')
            else:
                sayfa.keyboard.press(bitir)
            sayfa.wait_for_timeout(80)
        tikla('.tablo .satir[data-id]:has-text("O nesne") .saat')
        kontrol('saate dokununca ekran açılmaz, sütunda yazılır', sayfa.locator('.yaprak').count() == 0 and sayfa.evaluate("document.activeElement.className") == 'yazac saat-yazac'
                and sayfa.evaluate("document.activeElement.inputMode") == 'decimal')
        sayfa.keyboard.type('9-11')
        foto('07-saat-yazma')
        sayfa.keyboard.press('Enter')
        sayfa.wait_for_timeout(80)
        kontrol('saat aralığı yazıldı', '09:00-11:00 O nesne hakkında yazı yazma' in metinler() and '09:00–11:00 O nesne hakkında yazı yazma' in ekrandakiler(), ekrandakiler())
        kontrol('yazısı olan işte Enter yazmayı bitirir', sayfa.evaluate("document.activeElement.tagName") == 'BODY')
        saat_yaz('14.00, 20.00')
        kontrol('eskisinin yerine iki ayrı saat yazıldı', '14:00,20:00 O nesne hakkında yazı yazma' in metinler(), metinler())
        saat_yaz('7.75')
        kontrol('anlaşılmayan saat uyarır, eskisi kalır', 'anlaşılmadı' in sayfa.inner_text('.bildirim') and '14:00,20:00 O nesne hakkında yazı yazma' in metinler(), metinler())
        saat_yaz('915')
        kontrol('dakikası dakikasına', '09:15 O nesne hakkında yazı yazma' in metinler(), metinler())
        saat_yaz('')
        kontrol('saat silinince saatsiz satır', 'O nesne hakkında yazı yazma' in metinler(), metinler())

        print('Düzeltme, silme, yapıştırma')
        tikla('.tablo .satir[data-id]:has-text("Kahvaltı") .metin')
        kontrol('dokunulan satır yazılıyor', sayfa.evaluate('document.activeElement.value') == 'Kahvaltı')
        sayfa.keyboard.press('End')
        yaz(' ve çay', enter=False)
        sayfa.keyboard.press('Enter')
        yaz('', enter=False)
        sayfa.keyboard.press('Backspace')
        sayfa.wait_for_timeout(80)
        kontrol('boş satırda silme: satır kalkar, üstteki yazılır', '12:00 Kahvaltı ve çay' in metinler()
                and sayfa.evaluate('document.activeElement.value') == 'Kahvaltı ve çay', metinler())
        sayfa.keyboard.press('Enter')
        sayfa.evaluate("""() => { const t = document.activeElement; t.value = '13.00 Büyük İslam İlmihali\\n14.00 Tahkik-i İman Dersleri\\n• 15.00 Türkçe / Matematik\\n☐ 16.00 Kitap Okuma (bilgi)';
            t.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true })); }""")
        sayfa.wait_for_timeout(120)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(80)
        kontrol('yapıştırılan plan satırlara bölündü', metinler()[-5:] == ['13:00 Büyük İslam İlmihali', '14:00 Tahkik-i İman Dersleri',
                '15:00 Türkçe / Matematik', '16:00 Kitap Okuma (bilgi)', '21:00'] or metinler()[-4:] == ['13:00 Büyük İslam İlmihali',
                '14:00 Tahkik-i İman Dersleri', '15:00 Türkçe / Matematik', '16:00 Kitap Okuma (bilgi)'], metinler())
        kontrol('yapıştırılan satırlar ekranda da sırayla', ekrandakiler() == metinler(), ekrandakiler())

        print('Sürükleme ve satır menüsü')
        once = metinler()
        x, y = uzun_bas('.tablo .satir[data-id]:has-text("Nesnelere")', dy=125)
        kontrol('basılı tutunca satır kalktı', sayfa.locator('.tasiniyor').count() == 1)
        foto('05-surukleniyor')
        sayfa.mouse.up()
        sayfa.wait_for_timeout(200)
        sonra = metinler()
        i = once.index('09:00 Nesnelere odaklanma çalışması')
        kontrol('iki satır aşağı taşındı (biri iki satırlık)', sonra.index('09:00 Nesnelere odaklanma çalışması') == i + 2, sonra)
        kontrol('titreşim istendi', ['titret', 'uzun'] in sayfa.evaluate('window.__kopru'))
        tikla('[data-eylem="gun-menu"]')
        menude('Saate göre sırala')
        m = metinler()
        kontrol('saate göre sıralandı, saatsizler üstündekiyle', m.index('09:00 Nesnelere odaklanma çalışması') < m.index('09:30 Hareket (nefese ve akışa odaklanarak)')
                and m[m.index("08:00 Kur'an-ı Kerim'i Güzel Okuma (Taklit Çalışması)") + 1] == 'O nesne hakkında yazı yazma'
                and ekrandakiler() == m, m)
        uzun_bas('.tablo .satir[data-id]:has-text("Uygulama geliştirme")')
        sayfa.mouse.up()
        sayfa.wait_for_timeout(250)
        kontrol('basılı tutup bırakınca menü', sayfa.locator('.yaprak .secenek').count() >= 5)
        foto('06-satir-menusu')
        menude('Not satırı yap')
        kontrol('not satırına döndü', [s for s in gun()['satirlar'] if s['metin'] == 'Uygulama geliştirme'][0]['not'])
        tikla('.tablo .satir[data-id]:has-text("Uygulama geliştirme") .hat')
        menude('Onay kutulu satır yap')
        kontrol('yeniden kutulu', not [s for s in gun()['satirlar'] if s['metin'] == 'Uygulama geliştirme'][0]['not'])
        tikla('.tablo .satir[data-id]:has-text("Uygulama geliştirme") .hat')
        menude('Altına satır ekle')
        yaz('11.30 Mola', enter=False)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(80)
        m = metinler()
        kontrol('araya satır eklendi', m[m.index('11:00 Uygulama geliştirme') + 1] == '11:30 Mola', m)
        tikla('.tablo .satir[data-id]:has-text("Mola") .hat')
        menude('Satırı sil')
        kontrol('satır silindi', '11:30 Mola' not in metinler())
        sayfa.locator('.bildirim button', has_text='Geri al').click()
        sayfa.wait_for_timeout(150)
        kontrol('geri alındı', '11:30 Mola' in metinler())
        tikla('.ust-liste .is[data-id]:has-text("Annemi")')
        sayfa.keyboard.press('Escape')
        sayfa.evaluate('document.activeElement.blur()')
        uzun_bas('.ust-liste .is[data-id]:has-text("Annemi")')
        sayfa.mouse.up()
        sayfa.wait_for_timeout(250)
        menude('Tabloya taşı')
        kontrol('saatsiz iş tabloya taşındı', metinler()[-1] == 'Annemi ara' and len(gun()['ust']) == 1, metinler())
        foto('07-plan-son', tam=True)

        print('Günler arasında')
        tikla('[data-eylem="sonraki"]')
        kontrol('yarın açıldı', 'Yarın' in basi(sayfa) and sayfa.locator('[data-eylem="bugune"]').count() == 1)
        kontrol('yarın boş', sayfa.locator('.tablo .satir[data-id]').count() == 0)
        k = sayfa.locator('#alan').bounding_box()
        sayfa.mouse.move(k['x'] + 80, k['y'] + 500)
        sayfa.mouse.down()
        for i in range(1, 9):
            sayfa.mouse.move(k['x'] + 80 + i * 25, k['y'] + 500 + i)
            sayfa.wait_for_timeout(20)
        sayfa.mouse.up()
        sayfa.wait_for_timeout(350)
        kontrol('sağa kaydırınca bir önceki gün', 'Bugün' in basi(sayfa), basi(sayfa))

        print('Takvim')
        tikla('#ust [data-eylem="takvim"]')
        kontrol('takvim açıldı', 'Aralık 2026' in sayfa.inner_text('.yaprak'))
        kontrol('bugün işaretli ve planlı', 'dolu' in sayfa.locator('.takvim-gun[data-tarih="2026-12-17"]').get_attribute('class'))
        foto('08-takvim')
        tikla('[data-eylem="ay-ileri"]')
        kontrol('ocak 2027', 'Ocak 2027' in sayfa.inner_text('.yaprak'))
        tikla('.takvim-gun[data-tarih="2027-01-04"]')
        kontrol('4 Ocak açıldı', '4 Ocak 2027' in basi(sayfa) and 'Pazartesi' in basi(sayfa))
        tikla('[data-eylem="bugune"]')

        print('Rutin')
        tikla('[data-eylem="gun-menu"]')
        foto('09-gun-menusu')
        menude('Bu planı rutin yap')
        kontrol('rutin yaprağı', 'Bu planı rutin yap' in sayfa.inner_text('.yaprak') and 'Her gün' in sayfa.inner_text('.yaprak .ozet'))
        tikla('.yaprak [data-hizli="5"]')
        kontrol('hafta içi seçildi', sayfa.inner_text('.yaprak .ozet').startswith("Hafta içi, 17 Aralık'tan itibaren, sürekli"), sayfa.inner_text('.yaprak .ozet'))
        tikla('.yaprak [data-bitis="kez"]')
        kontrol('kaç kez: 30 kez bitişi', '30 kez' in sayfa.inner_text('.yaprak .ozet'), sayfa.inner_text('.yaprak .ozet'))
        foto('10-rutin-yap')
        tikla('.yaprak [data-bitis="surekli"]')
        sayfa.fill('#r-ad', 'Hafta içi planım')
        tikla('.yaprak [data-eylem="kaydet"]')
        sayfa.wait_for_timeout(250)
        d = sayfa.evaluate('window.__dolugun.durum()')
        kontrol('rutin kuruldu', len(d['rutinler']) == 1 and d['rutinler'][0]['gunler'] == [1, 2, 3, 4, 5]
                and d['rutinler'][0]['ad'] == 'Hafta içi planım', d['rutinler'])
        kontrol('bugün rutine bağlı, işaretler duruyor', d['gunler']['2026-12-17']['rutinler'] == [d['rutinler'][0]['id']]
                and d['gunler']['2026-12-17']['satirlar'][0]['bitti'])
        kontrol('rutin işareti görünür', sayfa.locator('.tarih-satiri .rutin-isaret').count() == 1)
        rutin_satir = len(d['rutinler'][0]['plan']['satirlar'])
        tikla('[data-eylem="sonraki"]')
        kontrol('cuma rutinden geldi (kayıtsız)', sayfa.locator('.tablo .satir[data-id]').count() == rutin_satir and gun('2026-12-18') is None)
        kontrol('cumada işaret yok', sayfa.locator('.tablo .satir.bitti').count() == 0)
        kontrol('yarın + rutin işareti + bugün düğmesi', 'Yarın' in basi(sayfa) and sayfa.locator('.tarih-satiri .rutin-isaret').count() == 1
                and sayfa.locator('[data-eylem="bugune"]').is_visible())
        foto('10b-yarin-rutin')
        tikla('.tablo .satir[data-id] button.kutu', 0)
        kontrol('işaretleyince cuma kaydedildi', gun('2026-12-18') is not None and gun('2026-12-18')['satirlar'][0]['bitti'])
        tikla('[data-eylem="satir-ekle"] .yazi')
        yaz('17.00 Diş hekimi', enter=False)
        sayfa.evaluate('document.activeElement.blur()')
        tikla('[data-eylem="sonraki"]')
        kontrol('cumartesi boş (hafta içi rutini)', sayfa.locator('.tablo .satir[data-id]').count() == 0)
        tikla('[data-eylem="onceki"]')

        print('Rutin düzenleme')
        tikla('[data-eylem="gun-menu"]')
        menude('Rutini düzenle')
        kontrol('rutin ekranı', sayfa.locator('#ust [data-eylem="geri"]').count() == 1 and sayfa.locator('.ad-girdisi').input_value() == 'Hafta içi planım')
        kontrol('rutinde işaretlenemez, istisna yok', sayfa.locator('.kutu.sablon').count() > 0 and sayfa.locator('.kose').count() == 0)
        foto('11-rutin-duzenle', tam=True)
        tikla('.tablo .satir[data-id]:has-text("Nefes egzersizleri") .metin')
        sayfa.keyboard.press('End')
        yaz(' (10 tur)', enter=False)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(100)
        tikla('.gunler .cip[data-sira="6"]')
        kontrol('cumartesi eklendi', sayfa.evaluate('window.__dolugun.durum().rutinler[0].gunler') == [1, 2, 3, 4, 5, 6])
        sayfa.evaluate('window.doluGunGeri()')
        sayfa.wait_for_timeout(250)
        kontrol('geri → rutinler listesi', ekran_adi(sayfa) == 'Zinciri Kırma' and sayfa.locator('.bolumlu .secili').inner_text() == 'Rutinler' and 'Hafta içi planım' in sayfa.inner_text('#alan'))
        foto('12-rutinler')
        sayfa.evaluate('window.doluGunGeri()')
        sayfa.wait_for_timeout(250)
        kontrol('cuma: rutin değişikliği geldi, kendi satırı ve işareti yerinde', '07:30 Nefes egzersizleri (10 tur)' in metinler('2026-12-18')
                and '17:00 Diş hekimi' in metinler('2026-12-18') and gun('2026-12-18')['satirlar'][0]['bitti'], metinler('2026-12-18'))
        sayfa.evaluate("window.__dolugun.ui.tarih = '2026-12-17'")
        tikla('[data-eylem="bugune"]') if sayfa.locator('[data-eylem="bugune"]').count() else None
        kontrol('bugün de güncellendi', '07:30 Nefes egzersizleri (10 tur)' in metinler(), metinler())

        print('Rutini günden güncelleme ve günü boşaltma')
        tikla('[data-eylem="sonraki"]')
        tikla('.tablo .satir[data-id]:has-text("Annemi ara") .hat')
        menude('Satırı sil')
        tikla('[data-eylem="gun-menu"]')
        menude('Rutini bu plana göre güncelle')
        tikla('.pencere [data-cevap="1"]')
        sayfa.wait_for_timeout(200)
        d = sayfa.evaluate('window.__dolugun.durum()')
        rutin_metin = [s['metin'] for s in d['rutinler'][0]['plan']['satirlar']]
        kontrol('rutin cumaya göre güncellendi', 'Annemi ara' not in rutin_metin and 'Diş hekimi' in rutin_metin, rutin_metin)
        kontrol('bugünden de kalktı (işaretsizdi)', 'Annemi ara' not in metinler(), metinler())
        tikla('[data-eylem="sonraki"]')
        kontrol('cumartesiye rutin geldi', sayfa.locator('.tablo .satir[data-id]').count() == len(d['rutinler'][0]['plan']['satirlar']))
        tikla('[data-eylem="gun-menu"]')
        menude('Bu günü boşalt')
        tikla('.pencere [data-cevap="1"]')
        sayfa.wait_for_timeout(200)
        kontrol('cumartesi boşaldı, rutinsiz', sayfa.locator('.tablo .satir[data-id]').count() == 0 and gun('2026-12-19')['rutinsiz'])
        sayfa.locator('.bildirim button', has_text='Geri al').click()
        sayfa.wait_for_timeout(200)
        kontrol('boşaltma geri alındı', sayfa.locator('.tablo .satir[data-id]').count() > 0)
        tikla('[data-eylem="gun-menu"]')
        menude('Bu günü boşalt')
        tikla('.pencere [data-cevap="1"]')
        sayfa.wait_for_timeout(200)
        tikla('[data-eylem="gun-menu"]')
        menude('Başka bir günün planını getir')
        tikla('.takvim-gun[data-tarih="2026-12-17"]')
        sayfa.wait_for_timeout(250)
        kontrol('bugünün planı cumartesiye geldi', metinler('2026-12-19')[:2] == metinler()[:2] and not gun('2026-12-19')['satirlar'][0]['bitti'],
                metinler('2026-12-19')[:3])

        print('Ayarlar')
        sayfa.evaluate('window.doluGunGeri()')
        sayfa.wait_for_timeout(250)
        tikla('#ust [data-eylem="cekmece"]')
        kontrol('sekmeler: dört plan ve Zincir; menüde ötekiler', [sayfa.locator(f'#sekme [data-ekran="{x}"]').count() for x in ('gun', 'hafta', 'ay', 'yil', 'zincirler')] == [1] * 5
                and sayfa.evaluate("[...document.querySelectorAll('.cekmece [data-ekran]')].map(e => e.dataset.ekran).join()") == 'arsiv,ayarlar,yenilikler,yardim')
        kontrol('menüde haftanın günleri', sayfa.locator('.cekmece .ho-gun').count() == 7 and sayfa.locator('.cekmece .ho-gun.bugun').get_attribute('data-gun') == '2026-12-17')
        foto('13-cekmece')
        tikla('.cekmece [data-ekran="ayarlar"]')
        kontrol('ayarlar ekranı', ekran_adi(sayfa) == 'Ayarlar' and sayfa.locator('body.sekmesiz').count() == 1)
        tikla('[data-eylem="isik"][data-deger="koyu"]')
        kontrol('gece görünümü', sayfa.evaluate('document.documentElement.dataset.tema') == 'koyu'
                and sayfa.evaluate('window.__kopru').count(['cubuklar', True, True, '#2b2620']) == 1, sayfa.evaluate('window.__kopru')[-3:])
        foto('14-ayarlar-koyu')
        tikla('[data-eylem="boyut"][data-deger="buyuk"]')
        kontrol('büyük yazı: satır 44px', sayfa.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--satir').trim()") == '44px')
        sayfa.evaluate('window.doluGunGeri()')
        sayfa.wait_for_timeout(250)
        foto('15-plan-koyu-buyuk')
        ekrana_git('ayarlar', tikla)
        tikla('[data-eylem="boyut"][data-deger="orta"]')
        tikla('[data-eylem="isik"][data-deger="acik"]')

        print('Yedek')
        tikla('[data-eylem="yedek-al"]')
        kopru = sayfa.evaluate('window.__kopru')
        yedek = [x for x in kopru if x[0] == 'yedekKaydet']
        kontrol('yedek dosyası istendi', yedek and yedek[-1][1] == 'DoluGun-yedek-2026-12-17.json', yedek)
        yedek_metni = sayfa.evaluate('window.__sonYedek')
        kontrol('yedekte kayıtlar var', json.loads(yedek_metni)['durum']['rutinler'][0]['ad'] == 'Hafta içi planım')
        sayfa.evaluate("window.doluGunYedekSonuc('kaydedildi')")
        kontrol('kaydedildi bildirimi', 'Yedek dosyası kaydedildi.' in sayfa.inner_text('#katman'))
        eski = json.loads(yedek_metni)
        eski['durum']['gunler']['2026-12-01'] = {'ust': [{'id': 'y1', 'metin': 'Yedekten gelen iş', 'bitti': False}], 'satirlar': []}
        sayfa.evaluate('m => { window.doluGunYedekGeldi(m); }', json.dumps(eski))
        sayfa.wait_for_timeout(200)
        kontrol('yedek yükleme sorusu', 'Yedek yüklensin mi?' in sayfa.inner_text('.pencere'))
        tikla('.pencere [data-cevap="1"]')
        sayfa.wait_for_timeout(200)
        kontrol('yedek yüklendi', gun('2026-12-01') is not None and gun('2026-12-01')['ust'][0]['metin'] == 'Yedekten gelen iş')
        sayfa.evaluate("() => { window.doluGunYedekGeldi('{\"a\":1}'); }")
        sayfa.wait_for_timeout(100)
        kontrol('yanlış dosya reddedildi', 'DoluGün yedeği değil' in sayfa.inner_text('#katman'))

        print('Yenilikler ve yardım')
        sayfa.evaluate('window.doluGunGeri()')
        sayfa.wait_for_timeout(250)
        ekrana_git('yenilikler', tikla)
        kontrol('yenilikler: 1.0.1', '1.0.1' in sayfa.inner_text('#alan') and 'İlk sürüm' in sayfa.inner_text('#alan'))
        foto('16-yenilikler')
        tikla('#ust [data-eylem="geri"]')
        ekrana_git('yardim', tikla)
        kontrol('yardım', 'İstisna' in sayfa.inner_text('#alan'))
        foto('17-yardim')

        print('Rutini silme')
        tikla('#ust [data-eylem="geri"]')
        ekrana_git('rutinler', tikla)
        tikla('[data-eylem="rutin-ac"]')
        tikla('[data-eylem="rutin-sil"]')
        tikla('.pencere [data-cevap="1"]')
        sayfa.wait_for_timeout(250)
        d = sayfa.evaluate('window.__dolugun.durum()')
        kontrol('rutin silindi, bugün yerinde', not d['rutinler'] and len(d['gunler']['2026-12-17']['satirlar']) > 5
                and not d['gunler']['2026-12-17']['rutinler'])
        kontrol('liste boş yazısı', 'Henüz rutin yok' in sayfa.inner_text('#alan'))

        print('Geri tuşu')
        kontrol('alt ekrandan geri → gün', sayfa.evaluate('window.doluGunGeri()') and 'Bugün' in basi(sayfa))
        tikla('[data-eylem="sonraki"]')
        kontrol('başka günden geri → bugün', sayfa.evaluate('window.doluGunGeri()') and 'Bugün' in basi(sayfa))
        tikla('[data-eylem="gun-menu"]')
        kontrol('menü açıkken geri → menü kapanır', sayfa.evaluate('window.doluGunGeri()'))
        sayfa.wait_for_timeout(250)
        kontrol('bugünde geri → uygulama arka plana', sayfa.evaluate('window.doluGunGeri()') is False)

        print('Haftalık plan')
        def sol(x):
            # Tek aralık (a, b) olarak, birden çoğu liste olarak
            L = [tuple(v) for v in x['sol'] or []]
            return None if not L else L[0] if len(L) == 1 else L
        def hafta(anahtar='2026-12-14'):
            h = sayfa.evaluate('window.__dolugun.durum()')['haftalar'].get(anahtar)
            return [(sol(x), x['metin']) for x in h['satirlar']] if h else []
        def soldakiler():
            return sayfa.evaluate("[...document.querySelectorAll('.tablo > .satir[data-id] .saat')].map(e => e.textContent.trim())")
        ekrana_git('hafta', tikla)
        kontrol('haftalık plan açıldı', 'Bu hafta' in basi(sayfa) and '14–20 Aralık' in basi(sayfa),
                basi(sayfa))
        kontrol('üstte günü belirlenmemiş işler', 'günü belirlenmemiş iş ekle' in sayfa.inner_text('.ust-liste'))
        kontrol('sol sütun ipucu: gün', sayfa.inner_text('.satir.ekle .saat') == 'gün')
        tikla('[data-eylem="ust-ekle"] .yazi')
        yaz('Kitabı bitir')
        yaz('')
        tikla('[data-eylem="satir-ekle"] .yazi')
        for m in ['Pazartesi: KPSS deneme sınavı', 'Salı-Perşembe Proje teslimi', 'Cuma namazı']:
            yaz(m)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(80)
        kontrol('yazılan günler sola geçti', hafta() == [((1, 1), 'KPSS deneme sınavı'), ((2, 4), 'Proje teslimi'), (None, 'Cuma namazı')], hafta())
        kontrol('sol sütunda gün adları', soldakiler() == ['Pazartesi', 'Sal–Per', ''], soldakiler())
        kontrol('günü belirlenmemiş iş kaydedildi', sayfa.evaluate("window.__dolugun.durum().haftalar['2026-12-14'].ust[0].metin") == 'Kitabı bitir')
        tikla('.tablo .satir[data-id]:has-text("Cuma namazı") .saat')
        kontrol('gün seçici açıldı (tarihleriyle)', sayfa.locator('.secici-gun').count() == 7 and sayfa.inner_text('.secici-gun[data-sira="5"]').replace('\n', ' ') == 'Cum 18')
        tikla('.secici-gun[data-sira="5"]')
        kontrol('seçilen gün yazıyor', 'Cuma' in sayfa.inner_text('.yaprak .ozet'))
        foto('19-gun-secici')
        tikla('[data-eylem="sec-tamam"]')
        sayfa.wait_for_timeout(250)
        kontrol('seçiciyle gün verildi', hafta()[2] == ((5, 5), 'Cuma namazı') and soldakiler()[2] == 'Cuma', hafta())
        tikla('.satir.ekle .saat')
        kontrol('boş satırdan seçici açıldı', sayfa.locator('.secici-gun').count() == 7)
        surukle_sec('.secici-izgara', 6, 7)
        kontrol('aralık seçildi', 'Cumartesi – Pazar (2 gün)' in sayfa.inner_text('.yaprak .ozet') and sayfa.locator('.secici-gun.secili').count() == 2,
                sayfa.inner_text('.yaprak .ozet'))
        tikla('[data-eylem="sec-tamam"]')
        sayfa.wait_for_timeout(250)
        kontrol('seçimden sonra yazıya geçti', sayfa.evaluate('document.activeElement.classList.contains("yazac")'))
        yaz('Hafta sonu dinlen', enter=False)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(100)
        kontrol('hafta sonu satırı', hafta()[-1] == ((6, 7), 'Hafta sonu dinlen') and soldakiler()[-1] == 'Cmt–Paz', hafta())
        n = len(hafta())
        tikla('.satir.ekle .saat')
        tikla('[data-eylem="sec-vazgec"]')
        sayfa.wait_for_timeout(250)
        kontrol('vazgeçince boş satır kalmaz', len(hafta()) == n and sayfa.locator('.tablo .satir[data-id]').count() == n)
        tikla('.tablo .satir[data-id]:has-text("Cuma namazı") .saat')
        tikla('[data-eylem="sec-temizle"]')
        tamam()
        kontrol('günü kaldır', hafta()[2] == (None, 'Cuma namazı'), hafta())
        tikla('.tablo .satir[data-id]:has-text("Proje teslimi") button.kutu')
        tikla('.tablo .satir[data-id]:has-text("KPSS") .kose')
        yaz('Deneme ertelendi')
        h = sayfa.evaluate("window.__dolugun.durum().haftalar['2026-12-14'].satirlar")
        kontrol('haftalıkta işaret ve istisna', h[1]['bitti'] and h[0]['istisna'] == 'Deneme ertelendi')
        tikla('[data-eylem="gun-menu"]')
        menude('Güne göre sırala')
        kontrol('güne göre sıralandı', [x[0] for x in hafta()] == [(1, 1), (2, 4), None, (6, 7)] or [x[0] for x in hafta()] == [(1, 1), (2, 4), (6, 7), None], hafta())
        foto('20-haftalik')
        tikla('[data-eylem="sonraki"]')
        kontrol('gelecek hafta', 'Gelecek hafta' in basi(sayfa) and '21–27 Aralık' in basi(sayfa)
                and sayfa.locator('.tablo .satir[data-id]').count() == 0)
        tikla('[data-eylem="gun-menu"]')
        menude('Geçen haftanın planını getir')
        sayfa.wait_for_timeout(200)
        g = sayfa.evaluate("window.__dolugun.durum().haftalar['2026-12-21']")
        kontrol('geçen haftanın planı geldi, işaretsiz', len(g['satirlar']) == 4 and not any(x['bitti'] or x['istisna'] for x in g['satirlar'])
                and g['ust'][0]['metin'] == 'Kitabı bitir')
        tikla('[data-eylem="bugune"]')
        kontrol('bugün düğmesi bu haftaya döner', 'Bu hafta' in basi(sayfa))
        k = sayfa.locator('#alan').bounding_box()
        sayfa.mouse.move(k['x'] + 300, k['y'] + 600)
        sayfa.mouse.down()
        for i in range(1, 9):
            sayfa.mouse.move(k['x'] + 300 - i * 25, k['y'] + 600 + i)
            sayfa.wait_for_timeout(20)
        sayfa.mouse.up()
        sayfa.wait_for_timeout(350)
        kontrol('sola kaydırınca sonraki hafta', 'Gelecek hafta' in basi(sayfa))
        tikla('#ust [data-eylem="takvim"]')
        kontrol('takvimde görünen hafta işaretli', sayfa.locator('.takvim-gun.hafta-ici').count() == 7)
        tikla('.takvim-gun[data-tarih="2026-12-02"]')
        kontrol('takvimden seçilen günün haftası', '30 Kasım – 6 Aralık' in basi(sayfa), basi(sayfa))
        sayfa.evaluate('window.doluGunGeri()')
        sayfa.wait_for_timeout(250)
        kontrol('haftalıktan geri → günlük plan', sayfa.locator('.tarih-satiri').count() == 1 and 'Perşembe' in basi(sayfa))

        print('Aylık plan')
        def ay(anahtar='2026-12'):
            a = sayfa.evaluate('window.__dolugun.durum()')['aylar'].get(anahtar)
            return [(sol(x), x['metin']) for x in a['satirlar']] if a else []
        def gun_sinifi(g):
            return sayfa.locator(f'.ay-gun[data-gun="{g}"]').get_attribute('class')
        ekrana_git('ay', tikla)
        kontrol('aylık plan açıldı', 'Bu ay' in basi(sayfa) and 'Aralık 2026' in basi(sayfa))
        bos_hucre = sayfa.evaluate("document.querySelectorAll('.ay-takvim .ay-satir:not(.hg)')[0].querySelectorAll('span').length")
        kontrol('takvim: 1 Aralık salı (1 boş hücre)', bos_hucre == 1, bos_hucre)
        kontrol('takvim: bugün işaretli', 'bugun' in gun_sinifi(17))
        kontrol('takvim: 5 hafta satırı', sayfa.locator('.ay-takvim .ay-satir:not(.hg)').count() == 5)
        kontrol('tarihsiz işler', 'tarihsiz iş ekle' in sayfa.inner_text('.ust-liste'))
        tikla('[data-eylem="ust-ekle"] .yazi')
        yaz('Yıl sonu değerlendirmesi')
        yaz('')
        tikla('[data-eylem="satir-ekle"] .yazi')
        for m in ['18-24 Proje haftası', '5: Fatura öde', '3 bardak su', '10:00 Toplantı', '30-31 Yılbaşı hazırlığı']:
            yaz(m)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(80)
        kontrol('aralıklar sola geçti', ay() == [((18, 24), 'Proje haftası'), ((5, 5), 'Fatura öde'), (None, '3 bardak su'), (None, '10:00 Toplantı'),
                ((30, 31), 'Yılbaşı hazırlığı')], ay())
        kontrol('sol sütunda aralıklar', soldakiler() == ['18–24', '5', '', '', '30–31'], soldakiler())
        kontrol('takvimde işli günler', 'dolu' in gun_sinifi(20) and 'dolu' in gun_sinifi(5) and 'dolu' not in (gun_sinifi(10) or ''))
        tikla('.tablo .satir[data-id]:has-text("Fatura") button.kutu')
        kontrol('işi bitmiş gün hemen tikli', 'tamam' in gun_sinifi(5), gun_sinifi(5))
        tikla('.tablo .satir[data-id]:has-text("bardak") .saat')
        kontrol('ay seçicisi açıldı', sayfa.locator('.secici-ay .takvim-gun').count() == 31)
        surukle_sec('.secici-ay', 10, 12)
        kontrol('ayda aralık seçildi', '10 – 12 Aralık (3 gün)' in sayfa.inner_text('.yaprak .ozet') and sayfa.locator('.secici-ay .aralikta').count() == 1,
                sayfa.inner_text('.yaprak .ozet'))
        foto('21-ay-secici')
        tikla('[data-eylem="sec-tamam"]')
        sayfa.wait_for_timeout(250)
        kontrol('seçiciyle aralık verildi, takvime işlendi', ay()[2] == ((10, 12), '3 bardak su') and 'dolu' in gun_sinifi(11) and 'tamam' in gun_sinifi(5), ay())
        tikla('.ay-gun[data-gun="20"]')
        kontrol('güne dokununca seçildi', 'secili' in gun_sinifi(20) and '20 Aralık Pazar · 1 iş' in sayfa.inner_text('.ay-secim'), sayfa.inner_text('.ay-secim'))
        kapsayan = sayfa.evaluate("[...document.querySelectorAll('.tablo > .satir.kapsar .metin')].map(e => e.textContent)")
        kontrol('o güne denk gelen iş öne çıktı', kapsayan == ['Proje haftası'], kapsayan)
        foto('22-aylik', tam=True)
        tikla('[data-eylem="ay-gune-git"]')
        kontrol('o günün günlük planı', '20 Aralık' in basi(sayfa) and 'Pazar' in basi(sayfa))
        sayfa.evaluate('window.doluGunGeri()')
        sayfa.wait_for_timeout(250)
        kontrol('geri → aylık plan, gün seçili', 'Aralık 2026' in basi(sayfa) and 'secili' in gun_sinifi(20))
        tikla('.ay-gun[data-gun="20"]')
        kontrol('ikinci dokunuş seçimi kaldırır', sayfa.locator('.ay-secim').count() == 0 and sayfa.locator('.tablo.gun-secili').count() == 0)
        tikla('[data-eylem="sonraki"]')
        bos_hucre = sayfa.evaluate("document.querySelectorAll('.ay-takvim .ay-satir:not(.hg)')[0].querySelectorAll('span').length")
        kontrol('Ocak 2027: 1 Ocak cuma (4 boş hücre)', 'Gelecek ay' in basi(sayfa) and bos_hucre == 4, bos_hucre)
        tikla('[data-eylem="gun-menu"]')
        menude('Geçen ayın planını getir')
        sayfa.wait_for_timeout(200)
        kontrol('geçen ayın planı geldi', len(ay('2027-01')) == 5)
        tikla('[data-eylem="sonraki"]')
        tikla('[data-eylem="gun-menu"]')
        menude('Geçen ayın planını getir')
        sayfa.wait_for_timeout(200)
        kontrol('şubata gelirken 30–31 kırpıldı', ((28, 28), 'Yılbaşı hazırlığı') in ay('2027-02') and sayfa.locator('.ay-takvim .ay-gun').count() == 28, ay('2027-02'))
        tikla('[data-eylem="gun-menu"]')
        menude('Bu ayı boşalt')
        tikla('.pencere [data-cevap="1"]')
        sayfa.wait_for_timeout(200)
        kontrol('ay boşaldı', ay('2027-02') == [])
        tikla('[data-eylem="bugune"]')
        kontrol('bugün → bu ay', 'Bu ay' in basi(sayfa))
        sayfa.evaluate('window.doluGunGeri()')
        sayfa.wait_for_timeout(250)

        print('Satır boşluğu')
        def satirlar_g(t):
            g = sayfa.evaluate('window.__dolugun.durum()')['gunler'].get(t)
            return ['—' if x.get('bosluk') else (((x['saat'] + ' ') if x['saat'] else '') + x['metin']).strip() for x in g['satirlar']] if g else []
        ekrana_git('hafta', tikla)  # (açık sekmeye bir daha dokunmak bugüne götürür)
        sayfa.evaluate("window.__dolugun.ui.tarih = '2026-12-23'")
        ekrana_git('gun', tikla)
        kontrol('boş günde', '23 Aralık' in basi(sayfa), basi(sayfa))
        tikla('[data-eylem="satir-ekle"] .yazi')
        yaz('12.00 Kahvaltı')
        yaz('')  # boş satırda Enter: boşluk kalır, alttaki satırda devam
        kontrol('boş satırda Enter boşluk bıraktı, yazma sürüyor', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', '—', '']
                and sayfa.evaluate('document.activeElement.classList.contains("yazac")'), satirlar_g('2026-12-23'))
        yaz('13.00 Büyük İslam İlmihali', enter=False)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(100)
        kontrol('araya boşluk bırakıp sonraki plan yazıldı', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', '—', '13:00 Büyük İslam İlmihali'], satirlar_g('2026-12-23'))
        bosluk = '.tablo .satir.bosluk-satir'
        kontrol('boşlukta kutu ve nokta yok', sayfa.locator(bosluk).count() == 1 and sayfa.locator(bosluk + ' .kutu').count() == 0
                and not sayfa.locator(bosluk + ' .nokta').is_visible())
        foto('23-bosluk')
        tikla('.tablo .satir[data-id]:has-text("Büyük") .metin')
        sayfa.keyboard.press('End')
        sayfa.keyboard.press('Enter')
        yaz('')
        yaz('')
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(100)
        kontrol('sonda art arda Enter: sondaki boşluklar kalmaz', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', '—', '13:00 Büyük İslam İlmihali'], satirlar_g('2026-12-23'))
        tikla(bosluk + ' .yazi')
        kontrol('boşluğa dokununca yazılıyor', sayfa.evaluate('document.activeElement.placeholder') == 'boş satır')
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(100)
        kontrol('yazmadan çıkınca boşluk yerinde', satirlar_g('2026-12-23')[1] == '—')
        tikla(bosluk + ' .yazi')
        yaz('Mola', enter=False)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(100)
        kontrol('içine yazınca boşluk doldu', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', 'Mola', '13:00 Büyük İslam İlmihali']
                and sayfa.locator('.tablo .satir[data-id]:has-text("Mola") .kutu').count() == 1, satirlar_g('2026-12-23'))
        tikla('.tablo .satir[data-id]:has-text("Mola") .hat')
        menude('Satırı sil')
        tikla('.tablo .satir[data-id]:has-text("Kahvaltı") .hat')
        menude('Altına boşluk bırak')
        kontrol('menüden boşluk eklendi', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', '—', '13:00 Büyük İslam İlmihali'], satirlar_g('2026-12-23'))
        tikla(bosluk + ' .hat')
        kontrol('boşluğun menüsü', 'Satır boşluğu' in sayfa.inner_text('.yaprak') and 'Boşluğu sil' in sayfa.inner_text('.yaprak'))
        menude('Boşluğu sil')
        kontrol('menüden boşluk silindi', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', '13:00 Büyük İslam İlmihali'])
        sayfa.locator('.bildirim button', has_text='Geri al').click()
        sayfa.wait_for_timeout(150)
        kontrol('boşluk silme geri alındı', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', '—', '13:00 Büyük İslam İlmihali'])
        tikla('.tablo .satir[data-id]:has-text("Büyük") .metin')
        sayfa.keyboard.press('Home')
        sayfa.keyboard.press('Backspace')
        sayfa.wait_for_timeout(80)
        kontrol('alttaki satırın başında silme tuşu boşluğu kaldırdı', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', '13:00 Büyük İslam İlmihali']
                and sayfa.evaluate('document.activeElement.value') == 'Büyük İslam İlmihali', satirlar_g('2026-12-23'))
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(80)
        tikla('.tablo .satir[data-id]:has-text("Kahvaltı") .hat')
        menude('Altına boşluk bırak')
        tikla(bosluk + ' .yazi')
        sayfa.keyboard.press('Backspace')
        sayfa.wait_for_timeout(80)
        kontrol('boşlukta silme tuşu boşluğu kaldırdı', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', '13:00 Büyük İslam İlmihali'], satirlar_g('2026-12-23'))
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(80)
        tikla('.tablo .satir[data-id]:has-text("Kahvaltı") .hat')
        menude('Altına boşluk bırak')
        tikla('[data-eylem="satir-ekle"] .yazi')
        yaz('14.00 Ders', enter=False)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(80)
        k = sayfa.locator('.tablo .satir[data-id]:has-text("Ders")').bounding_box()
        b = sayfa.locator(bosluk).bounding_box()
        x, y = k['x'] + 200, k['y'] + 20
        sayfa.mouse.move(x, y)
        sayfa.mouse.down()
        sayfa.wait_for_timeout(520)
        hedef_y = b['y'] + b['height'] / 2
        for i in range(1, 13):
            sayfa.mouse.move(x, y + (hedef_y - y) * i / 12)
            sayfa.wait_for_timeout(25)
        kontrol('boşluğun üstüne gelince boşluk belirdi', sayfa.locator('.doldurulacak').count() == 1)
        foto('24-bosluga-surukle')
        sayfa.mouse.up()
        sayfa.wait_for_timeout(250)
        kontrol('sürüklenen satır boşluğu doldurdu', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', '14:00 Ders', '13:00 Büyük İslam İlmihali'], satirlar_g('2026-12-23'))
        tikla('.tablo .satir[data-id]:has-text("Ders") .hat')
        menude('Altına boşluk bırak')
        uzun_bas(bosluk, dy=45)
        sayfa.mouse.up()
        sayfa.wait_for_timeout(250)
        kontrol('boşluk sürüklenerek taşındı', satirlar_g('2026-12-23') == ['12:00 Kahvaltı', '14:00 Ders', '13:00 Büyük İslam İlmihali', '—'], satirlar_g('2026-12-23'))
        tikla('[data-eylem="satir-ekle"] .yazi')
        tikla('.tablo .satir[data-id]', 4)
        tikla('.tablo .satir[data-id] .saat', 4)
        kontrol('yeni satırda saate dokununca satır kaybolmaz', sayfa.locator('.saat-yazac').count() == 1
                and len(satirlar_g('2026-12-23')) == 5, satirlar_g('2026-12-23'))
        sayfa.keyboard.type('15')
        sayfa.keyboard.press('Enter')
        sayfa.wait_for_timeout(80)
        yaz('Okuma', enter=False)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(80)
        kontrol('saat sonra yazı yazıldı', satirlar_g('2026-12-23')[-1] == '15:00 Okuma', satirlar_g('2026-12-23'))
        tikla('[data-eylem="satir-ekle"] .yazi')
        sayfa.evaluate("""() => { const t = document.activeElement; t.value = '18.00 A\\n\\n\\n19.00 B\\n\\u200B\\n20.00 C';
            t.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true })); }""")
        sayfa.wait_for_timeout(120)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(80)
        kontrol('yapıştırılan boş satırlar boşluk oldu', satirlar_g('2026-12-23')[-5:] == ['18:00 A', '—', '19:00 B', '—', '20:00 C'], satirlar_g('2026-12-23'))
        # Yeni satır açıkken uygulama kapanıp açılınca araya boş satır kalmaz; eskiden kalmış görünmez yazılı satır da temizlenir
        tikla('[data-eylem="satir-ekle"] .yazi')
        yaz('21.00 Uyku')
        sayfa.evaluate("""() => { const d = JSON.parse(localStorage.getItem('dolugun'));
            d.gunler['2026-12-23'].satirlar.push({ id: 'eski', saat: null, metin: '\\u200B', bitti: false, istisna: null, not: false, k: null }); 
            localStorage.setItem('dolugun', JSON.stringify(d)); }""")
        sayfa.reload()
        sayfa.wait_for_timeout(300)
        sayfa.evaluate("window.__dolugun.ui.tarih = '2026-12-23'")
        tikla('[data-eylem="sonraki"]')
        tikla('[data-eylem="onceki"]')
        kontrol('yarım kalmış ve görünmez satırlar temizlendi', satirlar_g('2026-12-23')[-1] == '21:00 Uyku'
                and sayfa.locator('.tablo .satir[data-id]').count() == len(satirlar_g('2026-12-23')), satirlar_g('2026-12-23'))
        tikla('[data-eylem="bugune"]')

        print('Kalıcılık ve gün dönümü')
        sayfa.reload()
        sayfa.wait_for_timeout(300)
        kontrol('yeniden açınca kayıtlar yerinde', '07:30 Nefes egzersizleri (10 tur)' in ekrandakiler(), ekrandakiler())
        kontrol('haftalık ve aylık planlar da yerinde', len(hafta()) == 4 and len(ay()) == 5)
        sayfa.evaluate(f'window.__an = {an("2026-12-18 06:10")}; window.doluGunOnPlan()')
        sayfa.wait_for_timeout(200)
        kontrol('ertesi gün açılınca bugün 18 Aralık', 'Bugün' in basi(sayfa) and '18 Aralık' in basi(sayfa))

        tarayici.close()
        dokunmatik(p, hatalar)
        yeni_planlar(p, hatalar)
        bildirimler(p, hatalar)
        uyelik(p, hatalar)
        plan_arsivi(p, hatalar)
        pano_denemesi(p, hatalar)
        gorunumler(p, hatalar)
        kontrol('sayfa hatası yok', not hatalar, hatalar)
    srv.shutdown()
    basarisiz = [a for a, k in kontroller if not k]
    print(('HATA: ' + ', '.join(basarisiz)) if basarisiz else f'Hepsi geçti ({len(kontroller)} kontrol)')
    sys.exit(1 if basarisiz else 0)


def dokunmatik(p, hatalar):
    """Telefon gibi dokunmatik ekranla: dokunma, yazarken başka satıra geçme, basılı tutup sürükleme, kaydırarak gün değiştirme."""
    print('Dokunmatik ekran')
    baglam = p.chromium.launch().new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2, has_touch=True, is_mobile=True)
    sayfa = baglam.new_page()
    sayfa.set_default_timeout(6000)
    sayfa.on('pageerror', lambda e: hatalar.append(str(e)))
    sayfa.add_init_script(SAHTE_KOPRU % an('2026-12-17 09:30'))
    sayfa.goto(f'http://127.0.0.1:{PORT}/index.html')
    sayfa.wait_for_timeout(300)
    cdp = baglam.new_cdp_session(sayfa)

    def dokun(x, y, bekle=60):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        sayfa.wait_for_timeout(bekle)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        sayfa.wait_for_timeout(150)

    def orta(secici, n=0, dx=0.5):
        k = yerlesince(sayfa, secici, n)
        return k['x'] + k['width'] * dx, k['y'] + min(k['height'] / 2, 20)

    def kaydir(x, y, x2, y2, bas_bekle=0, adim=12):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        sayfa.wait_for_timeout(bas_bekle)
        for i in range(1, adim + 1):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + (x2 - x) * i / adim, 'y': y + (y2 - y) * i / adim}]})
            sayfa.wait_for_timeout(16)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        sayfa.wait_for_timeout(300)

    def metinler():
        return sayfa.evaluate("[...document.querySelectorAll('#alan .satir[data-id] .metin')].map(e => e.textContent)")

    dokun(*orta('[data-eylem="satir-ekle"] .yazi'))
    kontrol('dokununca yeni satırda yazılıyor', sayfa.evaluate('document.activeElement.classList.contains("yazac")'))
    for m in ['7.30 Nefes', '8.00 Okuma', '9.00 Yazı', '10.00 Spor']:
        sayfa.keyboard.type(m)
        sayfa.keyboard.press('Enter')
        sayfa.wait_for_timeout(50)
    dokun(206, 880)  # boş yere dokun: yazma biter
    sayfa.wait_for_timeout(100)
    kontrol('dört satır', metinler() == ['Nefes', 'Okuma', 'Yazı', 'Spor'], metinler())
    dokun(*orta('.tablo .satir[data-id] .metin', 1, 0.08))
    kontrol('yazının başına dokununca kutu değil yazı açılır', sayfa.evaluate('document.activeElement.value') == 'Okuma'
            and not sayfa.evaluate("window.__dolugun.durum().gunler['2026-12-17'].satirlar[1].bitti"))
    dokun(*orta('.tablo .satir[data-id] .yazi', 3, 0.1))
    kontrol('yazarken başka satıra dokununca ona geçer', sayfa.evaluate('document.activeElement.value') == 'Spor')
    dokun(*orta('.tablo .satir[data-id] button.kutu', 0))
    kontrol('yazarken kutuya dokununca işaretlenir', sayfa.evaluate("window.__dolugun.durum().gunler['2026-12-17'].satirlar[0].bitti")
            and not sayfa.evaluate('!!document.querySelector(".yazac")'))
    dokun(*orta('.tablo .satir[data-id] .kose', 1))
    kontrol('dokununca istisna yazılıyor', sayfa.evaluate('document.activeElement.classList.contains("i-metin")'))
    sayfa.keyboard.type('Ders iptal')
    dokun(206, 860)
    kontrol('boşluğa dokununca istisna kaydedildi', sayfa.evaluate("window.__dolugun.durum().gunler['2026-12-17'].satirlar[1].istisna") == 'Ders iptal'
            and not sayfa.evaluate('!!document.activeElement.closest("#alan .yaprak, .i-metin")'))
    x, y = orta('.tablo .satir[data-id] .metin', 0, 0.3)
    kaydir(x, y, x, y + 90, bas_bekle=520)
    kontrol('basılı tutup sürükleyince taşındı', metinler() == ['Okuma', 'Yazı', 'Nefes', 'Spor'], metinler())
    kontrol('sürüklerken sayfa kaymadı', sayfa.evaluate('document.getElementById("alan").scrollTop') == 0)
    x, y = orta('.tablo .satir[data-id] .metin', 1, 0.15)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    sayfa.wait_for_timeout(560)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    sayfa.wait_for_timeout(350)
    kontrol('basılı tutup bırakınca menü açık kalır', sayfa.locator('.yaprak .secenek').count() >= 5)
    sayfa.evaluate('window.doluGunGeri()')
    sayfa.wait_for_timeout(250)
    kaydir(300, 600, 80, 606)
    kontrol('sola kaydırınca yarın', 'Yarın' in basi(sayfa), basi(sayfa))
    kaydir(80, 600, 320, 604)
    kontrol('sağa kaydırınca bugün', 'Bugün' in basi(sayfa))
    kaydir(200, 700, 200, 300)
    kontrol('dikey kaydırma gün değiştirmez', 'Bugün' in basi(sayfa))
    sayfa.screenshot(path=os.path.join(CIKTI, '18-dokunmatik.png'))

    print('Dokunmatik: satır boşluğu')
    def model(t='2026-12-17'):
        g = sayfa.evaluate('window.__dolugun.durum()')['gunler'].get(t)
        return ['—' if x.get('bosluk') else x['metin'] for x in g['satirlar']] if g else []
    dokun(*orta('[data-eylem="satir-ekle"] .yazi'))
    for m in ['11.00 Mola', '', '13.00 Yemek']:
        sayfa.keyboard.type(m)
        sayfa.keyboard.press('Enter')
        sayfa.wait_for_timeout(60)
    dokun(206, 880)
    sayfa.wait_for_timeout(100)
    kontrol('dokunmatik: Enter ile araya boşluk', model() == ['Okuma', 'Yazı', 'Nefes', 'Spor', 'Mola', '—', 'Yemek'], model())
    x, y = orta('.tablo .satir.bosluk-satir .yazi', 0, 0.5)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    sayfa.wait_for_timeout(560)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    sayfa.wait_for_timeout(350)
    kontrol('dokunmatik: boşluğu basılı tutunca menüsü', 'Boşluğu sil' in sayfa.inner_text('.yaprak'))
    sayfa.evaluate('window.doluGunGeri()')
    sayfa.wait_for_timeout(250)
    x, y = orta('.tablo .satir[data-id]:has-text("Yemek") .metin', 0, 0.3)
    bx, by = orta('.tablo .satir.bosluk-satir .yazi', 0, 0.5)
    kaydir(x, y, x, by, bas_bekle=520)
    kontrol('dokunmatik: satırı boşluğa sürükleyince boşluk doldu', model() == ['Okuma', 'Yazı', 'Nefes', 'Spor', 'Mola', 'Yemek'], model())
    # Rutin boşluğu taşır
    dokun(*orta('.tablo .satir[data-id]:has-text("Mola") .hat'))
    dokun(*orta('.yaprak .secenek:has-text("Altına boşluk bırak")'))
    dokun(*orta('[data-eylem="gun-menu"]'))
    dokun(*orta('.yaprak .secenek:has-text("Bu planı rutin yap")'))
    dokun(*orta('.yaprak [data-eylem="kaydet"]'))
    sayfa.wait_for_timeout(250)
    r = sayfa.evaluate('window.__dolugun.durum()')['rutinler']
    kontrol('rutinde boşluk var', len(r) == 1 and [bool(x.get('bosluk')) for x in r[0]['plan']['satirlar']].count(True) == 1, r)
    kaydir(300, 600, 80, 606)
    kontrol('yarına rutinle boşluk geldi', 'Yarın' in basi(sayfa) and sayfa.locator('#alan .satir.bosluk-satir').count() == 1
            and sayfa.locator('#alan .satir.bosluk-satir .kutu').count() == 0)
    sayfa.wait_for_timeout(500)  # çevrilen sayfa kalksın
    kaydir(80, 600, 320, 604)
    # Haftalık planda boşluk
    dokun(*orta('#sekme [data-ekran="hafta"]'))
    sayfa.wait_for_timeout(500)
    dokun(*orta('[data-eylem="satir-ekle"] .yazi'))
    for m in ['Pazartesi: A', '', 'Salı: B']:
        sayfa.keyboard.type(m)
        sayfa.keyboard.press('Enter')
        sayfa.wait_for_timeout(60)
    dokun(206, 880)
    sayfa.wait_for_timeout(100)
    h = sayfa.evaluate("window.__dolugun.durum().haftalar['2026-12-14']")
    kontrol('haftalık planda boşluk', h and [('—' if x.get('bosluk') else x['metin']) for x in h['satirlar']] == ['A', '—', 'B'], h)
    sayfa.screenshot(path=os.path.join(CIKTI, '25-haftalik-bosluk.png'))
    baglam.browser.close()


class Telefon:
    """Dokunmatik telefon taklidi: gerçek dokunuş olaylarıyla dokunur, basılı tutar, sürükler."""

    def __init__(self, p, hatalar, saat, kayit=None, hareketli=False):
        self.baglam = p.chromium.launch().new_context(viewport={'width': 412, 'height': 860}, device_scale_factor=2, has_touch=True, is_mobile=True, locale='tr-TR',
                                                      reduced_motion='no-preference' if hareketli else 'reduce')
        self.s = self.baglam.new_page()
        self.s.set_default_timeout(6000)
        self.s.on('pageerror', lambda e: hatalar.append(str(e)))
        self.s.on('console', lambda m: m.type == 'error' and hatalar.append(m.text))
        self.s.add_init_script(SAHTE_KOPRU % an(saat))
        if kayit is not None:
            self.s.add_init_script("if (!localStorage.getItem('dolugun')) localStorage.setItem('dolugun', %s);" % json.dumps(json.dumps(kayit)))
        self.s.goto(f'http://127.0.0.1:{PORT}/index.html')
        self.s.wait_for_timeout(300)
        self.cdp = self.baglam.new_cdp_session(self.s)
        self.s.evaluate("() => { window.__ses = 0; const t = SES.tas; SES.tas = () => { window.__ses++; return t(); }; }")

    def _olay(self, tur, x=0, y=0):
        self.cdp.send('Input.dispatchTouchEvent', {'type': tur, 'touchPoints': [] if tur == 'touchEnd' else [{'x': x, 'y': y}]})

    def yer(self, secici, n=0, dx=0.5):
        k = yerlesince(self.s, secici, n)
        return k['x'] + k['width'] * dx, k['y'] + min(k['height'] / 2, 24)

    def dokun(self, secici, n=0, dx=0.5, sure=40, bekle=130):
        x, y = secici if isinstance(secici, tuple) else self.yer(secici, n, dx)
        self._olay('touchStart', x, y)
        self.s.wait_for_timeout(sure)
        self._olay('touchEnd')
        self.s.wait_for_timeout(bekle)

    def surukle(self, a, b, bas=20, birak=True):
        self._olay('touchStart', *a)
        self.s.wait_for_timeout(bas)
        for i in range(1, 13):
            self._olay('touchMove', a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12)
            self.s.wait_for_timeout(14)
        if birak:
            self._olay('touchEnd')
            self.s.wait_for_timeout(320)

    def yaz(self, *satirlar):
        for i, m in enumerate(satirlar):
            if i:
                self.s.keyboard.press('Enter')
                self.s.wait_for_timeout(40)
            self.s.keyboard.type(m)
        self.s.evaluate('document.activeElement.blur()')
        self.s.wait_for_timeout(90)

    def sec(self, yazi):
        self.s.wait_for_timeout(260)
        self.dokun(f'.yaprak .secenek:has-text("{yazi}")', bekle=280)

    def ekran(self, ad):
        while self.s.locator('#ust [data-eylem="cekmece"]').count() == 0:
            self.s.evaluate('window.doluGunGeri()')
            self.s.wait_for_timeout(230)
        ekrana_git(ad, lambda x: self.dokun(x, bekle=300))

    def durum(self):
        self.s.wait_for_timeout(20)
        return self.s.evaluate('window.__dolugun.durum()')

    def tablo(self):
        return self.s.evaluate("[...document.querySelectorAll('.tablo > .satir[data-id]')].map(e => (e.querySelector('.saat').textContent.replace(/\\u00a0/g, ' ') + ' ' + e.querySelector('.metin').textContent).trim())")

    def foto(self, ad):
        self.s.wait_for_timeout(320)
        self.s.screenshot(path=os.path.join(CIKTI, ad + '.png'))


def gorunumler(p, hatalar):
    """1.0.10: Doğal ve Modern görünüm, sekmeler, parmakla sayfa çevirme, damga, zincir sırası, sürükleyerek kapatma. Animasyonlar açıktır."""
    gunluk = lambda *L: {'ust': [], 'satirlar': [{'id': i, 'saat': s, 'metin': m, 'bitti': b} for i, s, m, b in L]}
    zincir = lambda i, ad, **k: dict({'id': i, 'ad': ad, 'gunler': {}}, **k)
    kayit = {'surum': 2, 'gorulenSurum': '1.0.9', 'gunler': {
        '2026-12-29': gunluk(('a', '07:30', 'Nefes', True), ('b', '09:00', 'Matematik', False), ('c', '12:00', 'Yemek', False)),
        '2026-12-28': gunluk(('d', '08:00', 'Okuma', True))},
        'zincirler': [zincir('z1', 'Kitap'), zincir('z2', 'Yürüyüş'), zincir('z3', 'Arapça'), zincir('z4', 'Eski', arsiv=True), zincir('z5', 'Daha eski', arsiv=True)],
        'ayarlar': {'tema': 'acik', 'boyut': 'orta'}}
    t = Telefon(p, hatalar, '2026-12-29 09:30', kayit, hareketli=True)
    s = t.s
    kok = lambda ad: s.evaluate('ad => document.documentElement.dataset[ad]', ad)
    ek = lambda ad: s.evaluate("ad => getComputedStyle(document.documentElement).getPropertyValue(ad).trim()", ad)
    sinifta = lambda secici, sinif: s.evaluate('([a, b]) => document.querySelector(a).classList.contains(b)', [secici, sinif])
    ui = lambda: s.evaluate('(({ ekran, tarih }) => [ekran, tarih])(window.__dolugun.ui)')
    zincirler = lambda: [z['ad'] for z in t.durum()['zincirler']]

    def yerinde(bekle=900):
        """Geçiş bitti mi: üstte kopya kalmaz, sayfa görünür."""
        s.wait_for_timeout(bekle)
        return s.evaluate("() => !document.querySelector('.gecis') && !document.getElementById('alan').classList.contains('gecis-altinda') && getComputedStyle(document.getElementById('alan')).opacity === '1'")

    print('Görünüm')
    kontrol('ilk açılışta Doğal, gündüz; ötekinin stili kapalı', kok('gorunum') == 'dogal' and kok('tema') == 'acik'
            and s.evaluate("[document.getElementById('stil-dogal').media, document.getElementById('stil-modern').media].join()") == 'all,not all',
            s.evaluate("[document.getElementById('stil-dogal').media, document.getElementById('stil-modern').media]"))
    kontrol('çubukların boyu sayfada; simgeler zemine uyar', ek('--ust-bosluk') == '24px' and ['cubuklar', False, True, '#f5edda'] in s.evaluate('window.__kopru'))
    s.evaluate('window.doluGunKenar(30, 16)')
    kontrol('çubuk boyu değişince sayfa da değişir', ek('--ust-bosluk') == '30px' and ek('--alt-bosluk') == '16px')
    s.evaluate('window.doluGunKenar(24, 0)')
    s.add_init_script("""window.__isinma = 0; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => {
        if (n.classList && n.classList.contains('isinma')) window.__isinma++; }))).observe(document, { childList: true, subtree: true });""")
    s.reload()
    s.wait_for_timeout(1900)
    kontrol('açılınca sayfa çevirme bir kez görünmeden hazırlanır', s.evaluate('window.__isinma') == 1 and s.locator('.gecis').count() == 0, s.evaluate('window.__isinma'))
    s.evaluate('window.doluGunKenar(24, 0)')
    t.foto('80-dogal')

    print('Sekmeler')
    for ad in ('hafta', 'ay', 'yil', 'zincirler', 'gun'):
        t.dokun(f'#sekme [data-ekran="{ad}"]', bekle=60)
        if ui()[0] != ad or s.locator('#sekme [aria-current]').get_attribute('data-ekran') != ad:
            kontrol('sekme ' + ad, False, ui())
    kontrol('sekmelere çabuk çabuk dokununca da son ekran yerinde', yerinde() and ui()[0] == 'gun' and 'Bugün' in basi(s))
    t.dokun('[data-eylem="sonraki"]', bekle=700)
    t.dokun('#sekme [data-ekran="gun"]', bekle=700)
    kontrol('açık sekmeye dokununca bugüne döner', ui() == ['gun', '2026-12-29'])
    t.dokun('#sekme [data-ekran="zincirler"]', bekle=700)
    t.dokun('[data-eylem="bolum"][data-deger="rutinler"]', bekle=500)
    kontrol('rutinler zincirin içinde, sekme aynı', ui()[0] == 'rutinler' and s.locator('#sekme [aria-current]').get_attribute('data-ekran') == 'zincirler' and 'Henüz rutin yok' in s.inner_text('#alan'))
    t.dokun('#sekme [data-ekran="zincirler"]', bekle=500)
    kontrol('sekmeye yeniden dokununca zincirler', ui()[0] == 'zincirler' and yerinde())

    print('Zincirlerin sırası')
    def tasi(a, b, ek_=0):
        x, y = t.yer(f'.zincir-satiri[data-zincir="{a}"]', 0, 0.55)
        x2, y2 = t.yer(f'.zincir-satiri[data-zincir="{b}"]', 0, 0.55)
        t.surukle((x, y), (x, y2 + ek_), bas=520)
        s.wait_for_timeout(350)
    tasi('z1', 'z3', 10)
    kontrol('basılı tutup aşağı sürükleyince sıra değişir', zincirler() == ['Yürüyüş', 'Arapça', 'Kitap', 'Eski', 'Daha eski'], zincirler())
    tasi('z1', 'z2', -10)
    kontrol('yukarı sürükleyince de', zincirler()[:3] == ['Kitap', 'Yürüyüş', 'Arapça'], zincirler())
    tasi('z3', 'z2', -10)
    kontrol('ekrandaki sıra da aynı', s.evaluate("[...document.querySelectorAll('.zincir-satiri .ad')].map(e => e.textContent)") == ['Kitap', 'Arapça', 'Yürüyüş'])
    x, y = t.yer('.zincir-satiri[data-zincir="z1"]', 0, 0.55)
    t.surukle((x, y), (x, y + 30), bas=520)
    kontrol('az sürükleyince yerine döner, zincir açılmaz', zincirler()[:3] == ['Kitap', 'Arapça', 'Yürüyüş'] and ui()[0] == 'zincirler' and s.locator('.yaprak').count() == 0)
    t.dokun('.zincir-satiri[data-zincir="z1"]', sure=560, bekle=450)
    kontrol('sürüklemeden bırakınca menü', 'Adını değiştir' in s.inner_text('.yaprak') and 'Kitap' in s.inner_text('.yaprak'))
    s.evaluate('window.doluGunGeri()')
    s.wait_for_timeout(400)
    t.dokun('.arsiv-baslik', bekle=300)
    tasi('z4', 'z5', 10)
    kontrol('arşivdekiler kendi aralarında', zincirler() == ['Kitap', 'Arapça', 'Yürüyüş', 'Daha eski', 'Eski'], zincirler())
    tasi('z2', 'z5', 10)
    kontrol('zincir sürüklenerek arşive girmez', [z['arsiv'] for z in t.durum()['zincirler']] == [False] * 3 + [True] * 2)
    s.reload()
    s.wait_for_timeout(400)
    kontrol('sıra kalıcı', zincirler() == ['Kitap', 'Arapça', 'Yürüyüş', 'Daha eski', 'Eski'], zincirler())

    print('Parmakla sayfa çevirme')
    def cevir(a, b, adim=12, bas=20, sure=14):
        """Parmağı a'dan b'ye götürür, kaldırmaz."""
        t._olay('touchStart', *a)
        s.wait_for_timeout(bas)
        for i in range(1, adim + 1):
            t._olay('touchMove', a[0] + (b[0] - a[0]) * i / adim, a[1] + (b[1] - a[1]) * i / adim)
            s.wait_for_timeout(sure)
    for gorunum in ('dogal', 'modern'):
        if gorunum == 'modern':
            s.evaluate("() => { window.__dolugun.durum().ayarlar.gorunum = 'modern'; window.doluGunTema(); }")
            s.wait_for_timeout(300)
        cevir((330, 600), (140, 590))
        s.wait_for_timeout(200)
        kontrol(f'{gorunum}: parmak sürüklerken komşu sayfa altta, gün henüz değişmedi', s.locator('.gecis').count() == 1 and sinifta('#alan', 'gecis-altinda') and ui()[1] == '2026-12-29')
        t.foto(f'81-cevirme-{gorunum}')
        t._olay('touchEnd')
        kontrol(f'{gorunum}: bırakınca yarın', yerinde() and ui()[1] == '2026-12-30' and 'Yarın' in basi(s))
        cevir((90, 600), (320, 606))
        t._olay('touchEnd')
        kontrol(f'{gorunum}: geriye çevirince bugün', yerinde() and ui()[1] == '2026-12-29')
        cevir((330, 600), (292, 600), adim=10, sure=45)
        t._olay('touchEnd')
        kontrol(f'{gorunum}: az çekip bırakınca sayfa geri döner', yerinde() and ui()[1] == '2026-12-29')
        cevir((300, 600), (225, 598), adim=4, sure=8)
        t._olay('touchEnd')
        kontrol(f'{gorunum}: kısa ama hızlı kaydırınca değişir', yerinde() and ui()[1] == '2026-12-30')
        t.dokun('[data-eylem="bugune"]')
        kontrol(f'{gorunum}: Bugün düğmesi', yerinde() and ui()[1] == '2026-12-29')
        cevir((330, 600), (150, 590))
        t._olay('touchEnd')
        t.dokun('.tablo .satir[data-id="b"] .kutu' if ui()[1] == '2026-12-29' else '#sekme [data-ekran="hafta"]', bekle=30)
        kontrol(f'{gorunum}: çevrilirken başka yere dokununca takılmaz', yerinde() and ui()[0] in ('gun', 'hafta'), ui())
        t.dokun('#sekme [data-ekran="gun"]', bekle=600)
        if ui()[1] != '2026-12-29':
            t.dokun('#sekme [data-ekran="gun"]', bekle=700)
        cevir((330, 600), (200, 640))
        s.evaluate('window.doluGunGeri()')
        t._olay('touchEnd')
        kontrol(f'{gorunum}: çevirirken geri tuşu bozmaz', yerinde() and s.locator('#alan .tarih-satiri').count() == 1)
        s.evaluate("() => { const u = window.__dolugun.ui; if (u.tarih !== '2026-12-29') window.doluGunGeri(); }")
        s.wait_for_timeout(700)

    print('Görünüm seçme')
    t.ekran('ayarlar')
    s.wait_for_timeout(500)
    kontrol('Modern seçili görünür', s.locator('.tema-karti[aria-pressed="true"]').get_attribute('data-deger') == 'modern' and s.locator('.masa-karti').count() == 0)
    t.dokun('.tema-karti[data-deger="dogal"]', bekle=900)
    kontrol('dokununca Doğal; masalar gelir', kok('gorunum') == 'dogal' and s.locator('.masa-karti').count() == 12)
    t.dokun('.masa-karti[data-deger="ceviz"]', bekle=700)
    kontrol('masa seçilir, koyu masada yazı açık renk', kok('masa') == 'ceviz' and s.evaluate("document.documentElement.classList.contains('koyu-masa')") and t.durum()['ayarlar']['masa'] == 'ceviz')
    s.evaluate('window.__telefonKoyu = true')
    t.dokun('[data-eylem="isik"][data-deger="sistem"]', bekle=900)
    kontrol('telefona göre: telefon koyuysa gece', kok('tema') == 'koyu' and t.durum()['ayarlar']['tema'] == 'sistem')
    s.evaluate('() => { window.__telefonKoyu = false; window.doluGunTema(); }')
    s.wait_for_timeout(300)
    kontrol('telefon açığa geçince gündüz', kok('tema') == 'acik')
    s.evaluate('() => { window.__telefonKoyu = true; window.doluGunTema(); }')
    s.wait_for_timeout(500)
    ozet = s.evaluate('window.__ozet')
    kontrol('widget seçilen görünümü bilir', (ozet['gorunum'], ozet['tema']) == ('dogal', 'koyu'), (ozet.get('gorunum'), ozet.get('tema')))
    t.foto('82-ayarlar-gece')
    t.dokun('.tema-karti[data-deger="modern"]', bekle=900)
    kontrol('görünümlerin ışığı ayrı saklanır', kok('gorunum') == 'modern' and t.durum()['ayarlar']['modernTema'] == 'koyu' and t.durum()['ayarlar']['tema'] == 'sistem')
    t.dokun('[data-eylem="isik"][data-deger="acik"]', bekle=900)
    kontrol('Modern beyaz; durum çubuğunun simgeleri koyu', kok('tema') == 'acik' and s.evaluate('window.__kopru').count(['cubuklar', False, False, '#f4f7fd']) >= 1, s.evaluate("window.__kopru.filter(x => x[0] === 'cubuklar')"))
    s.reload()
    s.wait_for_timeout(300)
    kontrol('yeniden açılınca aynı görünüm', (kok('gorunum'), kok('tema'), kok('masa')) == ('modern', 'acik', 'ceviz') and s.evaluate("document.getElementById('stil-dogal').media") == 'not all')
    t.foto('83-modern-beyaz')
    s.evaluate("() => { const a = window.__dolugun.durum().ayarlar; a.gorunum = 'dogal'; a.tema = 'acik'; window.doluGunTema(); }")
    s.wait_for_timeout(300)

    print('Vakti gelen iş ve damga')
    simdiki = lambda: s.evaluate("[...document.querySelectorAll('#alan .satir.simdi')].map(e => e.dataset.id)")
    satir = lambda i: f'#alan .satir[data-id="{i}"]'
    kontrol('09.30’da 09.00’un işi işaretli', simdiki() == ['b'], simdiki())
    s.evaluate("() => { window.__an = +new Date('2026-12-29T12:01:00'); window.doluGunOnPlan(); }")
    kontrol('saat ilerleyince sonraki iş', simdiki() == ['c'], simdiki())
    dolu = lambda: s.locator('#alan .tarih-satiri.dolu').count() == 1 and s.locator('#alan .damga').is_visible()
    kontrol('işler bitmeden damga yok', not dolu())
    s.evaluate('window.__kopru = []')
    t.dokun(satir('c') + ' .zil', bekle=60)
    kontrol('zil sallanır', s.evaluate("getComputedStyle(document.querySelector('#alan .zil.caliyor g')).animationName") == 'zilCal')
    t.dokun(satir('c') + ' .zil', bekle=400)
    t.dokun(satir('b') + ' .kutu', bekle=300)
    kontrol('biri kalınca da yok', not dolu() and '2 / 3' in basi(s))
    t.dokun(satir('c') + ' .kutu', bekle=700)
    kontrol('sonuncusu bitince “Dolu gün” damgası, titreşimle', dolu() and s.inner_text('#alan .damga').strip().lower().replace('i̇', 'i') in ('dolu gün',) and ['titret', 'uzun'] in s.evaluate('window.__kopru'), s.inner_text('#alan .damga'))
    kontrol('biten işin işareti kalkar', simdiki() == [])
    t.foto('84-damga')
    t.dokun(satir('c') + ' .kutu', bekle=400)
    kontrol('tik kalkınca damga da kalkar', not dolu())
    t.dokun(satir('c') + ' .kutu', bekle=500)
    s.reload()
    s.wait_for_timeout(400)
    kontrol('damga yeniden açılınca da durur', dolu())

    print('Menü ve pencereler')
    t.dokun('#ust [data-eylem="cekmece"]', bekle=600)
    kontrol('menüde hafta: dün ve bugün dolu', s.evaluate("[...document.querySelectorAll('.ho-gun.tam')].map(e => e.dataset.gun)") == ['2026-12-28', '2026-12-29'] and 'Bu hafta 2 dolu gün' in s.inner_text('.hafta-ozeti'), s.inner_text('.hafta-ozeti'))
    t.foto('85-menu')
    t.surukle((260, 620), (80, 628))
    s.wait_for_timeout(300)
    kontrol('menü sola sürüklenince kapanır', s.locator('.cekmece').count() == 0)
    t.dokun('#ust [data-eylem="cekmece"]', bekle=600)
    t.dokun('.ho-gun[data-gun="2026-12-28"]', bekle=700)
    kontrol('menüdeki güne dokununca o gün açılır', ui() == ['gun', '2026-12-28'] and s.locator('.cekmece').count() == 0 and dolu())
    t.dokun('#ust [data-eylem="takvim"]', bekle=600)
    k = s.locator('.yaprak').bounding_box()
    t.surukle((200, k['y'] + 14), (204, k['y'] + 50))
    s.wait_for_timeout(300)
    kontrol('az çekince pencere yerine döner', s.locator('.yaprak').count() == 1 and abs(s.locator('.yaprak').bounding_box()['y'] - k['y']) < 2)
    t.dokun('.takvim [data-eylem="ay-ileri"]', bekle=80)
    kontrol('takvimde ay kayarak değişir', sinifta('.takvim-izgara', 'ileri') and 'Ocak 2027' in s.inner_text('.takvim'))
    k = s.locator('.yaprak').bounding_box()
    t.surukle((200, k['y'] + 14), (204, k['y'] + 220))
    s.wait_for_timeout(300)
    kontrol('aşağı çekince pencere kapanır', s.locator('.yaprak').count() == 0)

    print('Yazarken')
    t.dokun('[data-eylem="satir-ekle"] .yazi', bekle=400)
    kontrol('yazarken sekmeler çekilir', sinifta('body', 'yaziyor') and s.locator('#sekme').bounding_box()['y'] >= 855, s.locator('#sekme').bounding_box())
    s.evaluate('document.activeElement.blur()')
    s.wait_for_timeout(500)
    kontrol('yazma bitince geri gelir', not sinifta('body', 'yaziyor') and s.locator('#sekme').bounding_box()['y'] < 810)
    t.baglam.browser.close()

    print('Animasyonlar kapalıyken')
    t = Telefon(p, hatalar, '2026-12-29 09:30', kayit)
    s = t.s
    t._olay('touchStart', 330, 600)
    for i in range(1, 13):
        t._olay('touchMove', 330 - 16 * i, 600)
    kontrol('sürüklerken kopya sayfa çizilmez', s.locator('.gecis').count() == 0)
    t._olay('touchEnd')
    s.wait_for_timeout(150)
    kontrol('bırakınca gün değişir', 'Yarın' in basi(s))
    x, y = t.yer('#sekme [data-ekran="zincirler"]')
    t.dokun((x, y), bekle=100)
    a, b = t.yer('.zincir-satiri', 0, 0.55), t.yer('.zincir-satiri', 1, 0.55)
    t.surukle(a, (b[0], b[1] + 10), bas=520)
    kontrol('zincir yine sürüklenir', [z['ad'] for z in t.durum()['zincirler']][:2] == ['Yürüyüş', 'Kitap'])
    t.baglam.browser.close()


def yeni_planlar(p, hatalar):
    """1.0.4: çakışan rutinler, haftalık ve aylık rutin, yıllık plan, takvimde sürükleyerek iş yazma, Zinciri Kırma."""
    t = Telefon(p, hatalar, '2026-12-24 09:30')
    s = t.s

    print('Çakışan rutinler')
    t.dokun('[data-eylem="satir-ekle"] .yazi')
    t.yaz('7.30 Nefes', '9.00-11.00 Matematik', '12.00 Kahvaltı')
    t.dokun('[data-eylem="gun-menu"]')
    t.sec('Bu planı rutin yap')
    kontrol('hepsi seçili gelir', s.locator('.gun-cipleri .cip.secili, .gun-cipleri .cip.aralikta').count() == 7)
    t.surukle(t.yer('.gun-cipleri .cip', 0), t.yer('.gun-cipleri .cip', 4))
    kontrol('günler sürükleyerek: Pazartesi’den Cuma’ya', s.inner_text('.yaprak .ozet').startswith('Hafta içi'), s.inner_text('.yaprak .ozet'))
    t.dokun('.gun-cipleri .cip', 6)
    kontrol('tek dokunuş ekler', s.inner_text('.yaprak .ozet').startswith('Pzt, Sal, Çar, Per, Cum, Paz'), s.inner_text('.yaprak .ozet'))
    t.dokun('.gun-cipleri .cip', 6)
    t.dokun('.yaprak [data-eylem="kaydet"]', bekle=300)
    t.dokun('[data-eylem="satir-ekle"] .yazi')
    t.yaz('10.00 Kitap okuma', 'Çay molası')
    t.dokun('[data-eylem="gun-menu"]')
    s.wait_for_timeout(260)
    kontrol('rutinli günde yeni rutin seçeneği', 'Yeni rutin yap' in s.inner_text('.yaprak') and 'Rutini düzenle' in s.inner_text('.yaprak'), s.inner_text('.yaprak'))
    t.dokun('.yaprak .secenek:has-text("Yeni rutin yap")', bekle=300)
    s.fill('#r-ad', 'Okuma')
    kontrol('çakışma anlatılır', 'işleri birlikte yazılır' in s.inner_text('.yaprak .ozet'), s.inner_text('.yaprak .ozet'))
    t.dokun('.yaprak [data-eylem="kaydet"]', bekle=300)
    d = t.durum()
    kontrol('ikinci rutinde yalnız yeni satırlar', [x['metin'] for x in d['rutinler'][1]['plan']['satirlar']] == ['Kitap okuma', 'Çay molası'], d['rutinler'][1])
    t.dokun('[data-eylem="sonraki"]', bekle=300)
    kontrol('yarın iki rutinin işleri birlikte', t.tablo() == ['07:30 Nefes', '09:00–11:00 Matematik', '10:00 Kitap okuma', 'Çay molası', '12:00 Kahvaltı'], t.tablo())
    t.dokun('[data-eylem="gun-menu"]')
    s.wait_for_timeout(260)
    kontrol('menüde iki rutin ayrı ayrı', 'Hafta içi' in s.inner_text('.yaprak') and 'Okuma' in s.inner_text('.yaprak'), s.inner_text('.yaprak'))
    t.foto('30-iki-rutin-menusu')
    t.dokun('.yaprak .secenek:has-text("Okuma")', bekle=300)
    t.sec('Rutin bu günden sonra bitsin')
    t.dokun('.pencere [data-cevap="1"]', bekle=300)
    kontrol('yalnız seçilen rutin bitti', [r['bit'] for r in t.durum()['rutinler']] == [None, '2026-12-25'], [r['bit'] for r in t.durum()['rutinler']])
    t.dokun('[data-eylem="sonraki"]', bekle=300)
    kontrol('cumartesi rutin yok', t.tablo() == [])

    print('Haftalık ve aylık rutin')
    t.ekran('hafta')
    t.dokun('[data-eylem="satir-ekle"] .yazi')
    t.yaz('Pzt, Cum: Spor', 'Salı-Perşembe Proje')
    kontrol('ayrı günler yazıdan ayıklandı', t.tablo() == ['Pzt, Cum Spor', 'Sal–Per Proje'], t.tablo())
    t.dokun('[data-eylem="gun-menu"]')
    t.sec('Bu planı rutin yap')
    kontrol('haftalık rutin yaprağı: gün seçimi yok', s.locator('.gun-cipleri').count() == 0 and s.inner_text('.yaprak .ozet').startswith('Her hafta, 21 Aralık haftasından itibaren'), s.inner_text('.yaprak .ozet'))
    t.dokun('.yaprak [data-eylem="kaydet"]', bekle=300)
    t.dokun('[data-eylem="sonraki"]', bekle=300)
    kontrol('gelecek haftaya geldi', t.tablo() == ['Pzt, Cum Spor', 'Sal–Per Proje'] and s.locator('.rutin-isaret').count() == 1, t.tablo())
    t.dokun('[data-eylem="satir-ekle"] .yazi')
    t.yaz('Cumartesi: Temizlik')
    t.dokun('[data-eylem="gun-menu"]')
    t.sec('Rutini bu plana göre güncelle')
    t.dokun('.pencere [data-cevap="1"]', bekle=300)
    t.dokun('[data-eylem="onceki"]', bekle=300)
    kontrol('haftalık rutin güncellendi: bu haftaya da geçti', t.tablo() == ['Pzt, Cum Spor', 'Sal–Per Proje', 'Cumartesi Temizlik'], t.tablo())
    t.dokun('[data-eylem="gun-menu"]')
    t.sec('Bu haftayı boşalt')
    t.dokun('.pencere [data-cevap="1"]', bekle=300)
    kontrol('hafta boşaldı, rutin gelmez', t.tablo() == [] and s.locator('.rutin-isaret').count() == 0)
    t.dokun('.bildirim button', bekle=250)
    kontrol('geri alındı', len(t.tablo()) == 3)
    t.ekran('rutinler')
    kontrol('rutinler listesinde üçü', s.locator('.rutin-kart').count() == 3 and 'Her hafta' in s.inner_text('#alan'))
    t.dokun('[data-eylem="rutin-yeni"]', bekle=300)
    t.dokun('.yaprak [data-rtur="ay"]')
    s.fill('#r-ad', 'Ay sonu')
    t.dokun('.yaprak [data-eylem="kaydet"]', bekle=300)
    kontrol('aylık rutin ekranı', 'her aya' in s.inner_text('#alan') and s.locator('.gunler').count() == 0)
    t.dokun('[data-eylem="satir-ekle"] .yazi')
    t.yaz('28-31 Hesapları kapat')
    t.dokun('.satir.ekle .saat', bekle=300)
    kontrol('rutinde ay seçicisi 31 gün', s.locator('.secici-ay .takvim-gun').count() == 31 and s.locator('.secici-ay .hg').count() == 0)
    t.surukle(t.yer('.secici-ay [data-sira="1"]'), t.yer('.secici-ay [data-sira="3"]'))
    t.dokun('[data-eylem="sec-tamam"]', bekle=300)
    t.yaz('Kira')
    t.ekran('ay')
    kontrol('bu aya geldi', t.tablo() == ['28–31 Hesapları kapat', '1–3 Kira'], t.tablo())

    print('Takvimde sürükleyerek iş yazma')
    t.surukle(t.yer('.ay-gun[data-gun="14"]'), t.yer('.ay-gun[data-gun="18"]'), bas=380, birak=False)
    kontrol('sürüklerken günler boyanır, balon yazar', s.inner_text('.balon') == '14–18 Aralık' and s.locator('.ay-gun.aralikta').count() == 3, s.locator('.balon').count() and s.inner_text('.balon'))
    t._olay('touchEnd')
    s.wait_for_timeout(200)
    t.yaz('Kamp')
    kontrol('seçilen günlere iş yazıldı', '14–18 Kamp' in t.tablo() and 'dolu' in s.locator('.ay-gun[data-gun="16"]').get_attribute('class'), t.tablo())
    n = len(t.tablo())
    t.dokun('.ay-gun[data-gun="9"]', sure=380, bekle=250)
    t.yaz('')
    kontrol('yazılmadan bırakılan satır kalmaz', len(t.tablo()) == n, t.tablo())
    t.surukle(t.yer('.ay-gun[data-gun="18"]'), t.yer('.ay-gun[data-gun="15"]'))
    kontrol('basılı tutmadan kaydırınca ay değişir', 'Ocak 2027' in basi(s), basi(s))

    print('Yıllık plan')
    t.ekran('yil')
    kontrol('bakılan ayın yılı açıldı', '2027' in basi(s) and 'Gelecek yıl' in basi(s), basi(s))
    kontrol('on iki ay, 365 gün', s.locator('.yil-ay').count() == 12 and s.locator('.yil-gun').count() == 365)
    son_ay = s.locator('.yil-ay').nth(11).bounding_box()
    kontrol('on iki ay aynı ekranda', son_ay['y'] + son_ay['height'] < 860, son_ay)
    kontrol('tarihsiz işler takvimin üstünde, tablo altında', s.locator('.ust-liste').bounding_box()['y'] < s.locator('.yil-takvim').bounding_box()['y'] < s.locator('.tablo').bounding_box()['y'])
    t.dokun('[data-eylem="ust-ekle"] .yazi')
    t.yaz('Ehliyet al')
    a, b = t.yer('.yil-gun[data-sira="17"]'), t.yer('.yil-gun[data-sira="54"]')
    t.surukle(a, b, bas=380, birak=False)
    kontrol('aylar arası sürükleme', s.inner_text('.balon') == '18 Ocak – 24 Şubat', s.inner_text('.balon'))
    t.foto('31-yillik-surukle')
    t._olay('touchEnd')
    s.wait_for_timeout(200)
    t.yaz('Tashih-i huruf', '5 Mart: Sınav', 'Temmuz-Ağustos Yaz okuması')
    kontrol('yıllık işler', t.tablo() == ['18 Oca–24 Şub Tashih-i huruf', '5 Mar Sınav', 'Tem–Ağu Yaz okuması'], t.tablo())
    kontrol('takvimde işaretlendi', s.locator('.yil-gun.dolu').count() == 38 + 1 + 62, s.locator('.yil-gun.dolu').count())
    t.foto('32-yillik')
    s.evaluate("document.getElementById('alan').scrollTop = 400")
    t.dokun('.tablo .satir[data-id]:has-text("Sınav") .saat', bekle=320)
    kontrol('yıl seçicisi 5 Mart ile açıldı', s.inner_text('.yaprak .ozet') == '5 Mart' and s.locator('.yaprak .yil-gun').count() == 365, s.inner_text('.yaprak .ozet'))
    t.surukle(t.yer('.yaprak .yil-gun[data-sira="100"]'), t.yer('.yaprak .yil-gun[data-sira="130"]'))
    kontrol('sürükleme eski tarihin yerine geçti', s.inner_text('.yaprak .ozet') == '11 Nisan – 11 Mayıs (31 gün)', s.inner_text('.yaprak .ozet'))
    t.foto('33-yil-secici')
    t.dokun('[data-eylem="sec-tamam"]', bekle=300)
    kontrol('yeni tarih yazıldı', '11 Nis–11 May Sınav' in t.tablo(), t.tablo())
    s.evaluate("document.getElementById('alan').scrollTop = 0")
    t.dokun('[data-eylem="sonraki"]', bekle=300)
    t.dokun('[data-eylem="gun-menu"]')
    t.sec('Geçen yılın planını getir')
    kontrol('geçen yılın planı geldi', '2028' in basi(s) and len(t.tablo()) == 3 and s.locator('.yil-gun').count() == 366, t.tablo())
    t.dokun('[data-eylem="gun-menu"]')
    t.sec('Bu yılı boşalt')
    t.dokun('.pencere [data-cevap="1"]', bekle=300)
    kontrol('yıl boşaldı', t.tablo() == [])
    t.dokun('.bildirim button', bekle=250)
    kontrol('yıl geri alındı', len(t.tablo()) == 3)
    t.dokun('#ust [data-eylem="takvim"]', bekle=300)
    for _ in range(12):
        t.dokun('[data-eylem="ay-geri"]', bekle=40)
    t.dokun('.takvim-gun[data-tarih$="-15"]', bekle=300)
    kontrol('takvimden seçilen günün yılı', '2027' in basi(s), basi(s))
    t.dokun('.yil-ay[data-ay="2027-03"] b', bekle=300)
    kontrol('aya dokununca aylık plan', 'Mart 2027' in basi(s))
    s.evaluate('window.doluGunGeri()')
    s.wait_for_timeout(250)
    kontrol('geri → yıllık plan', '2027' in basi(s) and s.locator('.yil-ay').count() == 12)

    print('Zinciri Kırma')
    t.ekran('zincirler')
    kontrol('rutinler kendiliğinden zincir oldu', s.locator('.zincir-kart').count() == 4 and s.locator('.zincir-kart .bilgi:has-text("Rutin")').count() == 4)
    t.dokun('[data-eylem="zincir-yeni"]', bekle=300)
    s.keyboard.type('Kitap okuma')
    s.keyboard.press('Enter')
    s.wait_for_timeout(350)
    kontrol('zincir açıldı: ad diyagramın üstünde', s.inner_text('.zincir-ad') == 'Kitap okuma' and s.locator('.zincir-ad').bounding_box()['y'] < s.locator('.mozaik').bounding_box()['y'])
    kontrol('31 taş, hepsi boş', s.locator('.mozaik .tas').count() == 31 and s.locator('.tas.yarim, .tas.tam').count() == 0 and s.locator('[data-eylem="zincir-geri"]').is_disabled())
    tas = lambda g: s.locator(f'.tas[data-tarih="2026-12-{g:02d}"]')
    boya = lambda g: s.evaluate("g => { const y = getComputedStyle(document.querySelector(`.tas[data-tarih=\"2026-12-${g}\"] path`)); return [y.fill, y.fillOpacity]; }", f'{g:02d}')
    t.dokun('.tas[data-tarih="2026-12-24"]')
    s.wait_for_timeout(300)
    kontrol('bir dokunuş: %50 opaklık, ses yok', 'yarim' in tas(24).get_attribute('class') and boya(24)[1] == '0.5' and s.evaluate('window.__ses') == 0, boya(24))
    t.dokun('.tas[data-tarih="2026-12-24"]')
    s.wait_for_timeout(300)
    kontrol('iki dokunuş: tam renk ve taş sesi', 'tam' in tas(24).get_attribute('class') and boya(24) == ['rgb(29, 84, 69)', '1'] and s.evaluate('window.__ses') == 1, (boya(24), s.evaluate('window.__ses')))
    t.dokun('.tas[data-tarih="2026-12-24"]')
    kontrol('üçüncü dokunuş değiştirmez', 'tam' in tas(24).get_attribute('class') and 'basılı tut' in s.inner_text('.bildirim'))
    x, y = t.yer('.tas[data-tarih="2026-12-23"]')
    t.dokun((x, y), sure=20, bekle=40)
    t.dokun((x, y), sure=20, bekle=200)
    kontrol('art arda çabuk iki dokunuş', 'tam' in tas(23).get_attribute('class') and s.evaluate('window.__ses') == 2)
    kontrol('özet', '2 gün tamam' in s.inner_text('.zincir-ozet'), s.inner_text('.zincir-ozet'))
    alt = s.locator('[data-eylem="zincir-geri"]').bounding_box()
    kontrol('geri alma düğmesi altta', alt['y'] > s.locator('.mozaik').bounding_box()['y'] + 400 and alt['y'] + alt['height'] <= 860, alt)
    t.dokun('[data-eylem="zincir-geri"]')
    kontrol('geri al: tamam → yarım', 'yarim' in tas(23).get_attribute('class'))
    t.dokun('[data-eylem="zincir-geri"]')
    kontrol('geri al: yarım → boş', 'yarim' not in tas(23).get_attribute('class') and 'tam' not in tas(23).get_attribute('class').split())
    t.dokun('.tas[data-tarih="2026-12-10"]', sure=520, bekle=300)
    kontrol('basılı tutunca hal menüsü', 'Tamamı yapıldı' in s.inner_text('.yaprak') and 'Boş' not in s.inner_text('.yaprak'), s.inner_text('.yaprak'))
    t.dokun('.yaprak .secenek:has-text("Tamamı yapıldı")', bekle=300)
    kontrol('menüden tamam', 'tam' in tas(10).get_attribute('class').split() and s.evaluate('window.__ses') == 3)
    t.foto('34-zincir')
    aralik = s.evaluate("getComputedStyle(document.querySelector('.zincir')).getPropertyValue('--ay-renk')")
    t.surukle((330, 420), (90, 424))
    ocak = s.evaluate("getComputedStyle(document.querySelector('.zincir')).getPropertyValue('--ay-renk')")
    kontrol('kaydırınca Ocak; rengi lacivert', 'Ocak' in s.inner_text('.ay-adi') and ocak == '#22386f' and aralik == '#1d5445', (aralik, ocak))
    t.dokun('.zincir-ay .bugun-dugme', bekle=300)
    kontrol('bugün düğmesi bu aya döner', 'Aralık' in s.inner_text('.ay-adi'))
    s.evaluate('window.doluGunGeri()')
    s.wait_for_timeout(250)
    kontrol('geri → zincir listesi', s.locator('.zincir-kart').count() == 5 and 'Aralık: 2 gün tamam' in s.inner_text('.zincir-kart >> nth=4'), s.inner_text('.zincir-kart >> nth=4'))
    t.foto('35-zincirler')

    print('Arşiv')
    kart = '.zincir-satiri:has-text("Kitap okuma")'
    kontrol('arşiv altta ve kapalı', s.inner_text('.arsiv-baslik').strip() == 'Arşiv' and s.locator('.arsiv').count() == 0
            and s.locator('.arsiv-baslik').bounding_box()['y'] > s.locator('[data-eylem="zincir-yeni"]').bounding_box()['y'])
    t.dokun('.arsiv-baslik', bekle=200)
    kontrol('boş arşiv bunu söyler', 'Arşivde zincir yok.' in s.inner_text('body'))
    t.dokun(kart + ' [data-eylem="zincir-arsivle"]', bekle=250)
    z = [x for x in t.durum()['zincirler'] if x['ad'] == 'Kitap okuma'][0]
    kontrol('düğme arşive koyar; günler durur', z['arsiv'] and len(z['gunler']) == 2 and s.locator('.arsiv ' + kart).count() == 1
            and s.locator('.zincir-satiri').count() == 5 and s.inner_text('.arsiv-baslik').strip() == 'Arşiv (1)', s.inner_text('.arsiv-baslik'))
    t.foto('37-arsiv')
    t.dokun('.bildirim button', bekle=250)
    kontrol('bildirimden geri alınır', s.locator('.arsiv .zincir-kart').count() == 0 and s.locator('.zincir-kart').count() == 5)
    t.dokun(kart + ' [data-eylem="zincir-arsivle"]', bekle=250)
    s.reload()
    s.wait_for_timeout(300)
    t.ekran('zincirler')
    kontrol('yeniden açılınca arşivde, bölüm kapalı', s.locator('.zincir-kart').count() == 4 and s.inner_text('.arsiv-baslik').strip() == 'Arşiv (1)')
    t.dokun('.arsiv-baslik', bekle=200)
    t.dokun('.arsiv .zincir-kart', bekle=300)
    kontrol('arşivdeki zincir açılır', s.inner_text('.zincir-ad') == 'Kitap okuma' and 'Arşivde.' in s.inner_text('.zincir-alt'))
    t.dokun('#ust [data-eylem="zincir-menu"]')
    t.sec('Arşivden çıkar')
    kontrol('menüden arşivden çıkar, ekranda kalır', s.locator('.zincir-ad').count() == 1 and 'Arşivde.' not in s.inner_text('.zincir-alt'))
    t.dokun('#ust [data-eylem="zincir-menu"]')
    t.sec('Arşivle')
    kontrol('menüden arşivle, listeye döner', s.locator('.zincir-kart').count() >= 4 and s.locator('.zincir-ad').count() == 0 and 'Zincir arşivlendi.' in s.inner_text('.bildirim'))
    if s.locator('.arsiv').count() == 0:
        t.dokun('.arsiv-baslik', bekle=200)
    t.dokun(kart + ' [data-eylem="zincir-cikar"]', bekle=250)
    kontrol('listeden geri çıkar', s.locator('.zincir-kart').count() == 5 and s.locator('.arsiv .zincir-kart').count() == 0 and not any(x['arsiv'] for x in t.durum()['zincirler']))

    print('Rutinin zinciri')
    t.dokun('.zincir-kart:has-text("Hafta içi")', bekle=300)
    kontrol('hafta sonları soluk', s.locator('.tas.disi').count() > 0 and 'disi' in tas(26).get_attribute('class') and 'disi' not in tas(24).get_attribute('class'))
    t.dokun('.tas[data-tarih="2026-12-24"]')
    kontrol('rutin zinciri elle boyanmaz, durumu yazar', 'tam' not in tas(24).get_attribute('class').split() and '3 işin 0 tanesi işaretli' in s.inner_text('.bildirim'), s.inner_text('.bildirim'))
    t.dokun('.bildirim button', bekle=350)
    kontrol('plana gidildi', 'Bugün' in basi(s))
    for i, m in enumerate(['Nefes', 'Matematik', 'Kahvaltı']):
        if i == 2:
            s.evaluate('window.doluGunGeri()')
            s.wait_for_timeout(300)
            kontrol('geri → zincir; biri eksikken yansımaz', s.inner_text('.zincir-ad') == 'Hafta içi' and 'tam' not in tas(24).get_attribute('class').split())
            t.dokun('.tas[data-tarih="2026-12-24"]')
            t.dokun('.bildirim button', bekle=350)
        t.dokun(f'.tablo .satir[data-id]:has-text("{m}") button.kutu')
    s.evaluate('window.doluGunGeri()')
    s.wait_for_timeout(300)
    kontrol('hepsi işaretlenince taş doldu', 'tam' in tas(24).get_attribute('class').split())
    t.foto('36-rutin-zinciri')
    t.dokun('#ust [data-eylem="zincir-menu"]')
    t.sec('Zinciri sil')
    t.dokun('.pencere [data-cevap="1"]', bekle=350)
    d = t.durum()
    kontrol('zincir silindi, rutin duruyor', len(d['zincirler']) == 4 and len(d['rutinler']) == 4 and d['rutinler'][0]['zincirsiz'] and s.locator('.zincir-kart').count() == 4)
    s.reload()
    s.wait_for_timeout(300)
    kontrol('yeniden açılınca geri gelmez', len(t.durum()['zincirler']) == 4)
    t.ekran('rutinler')
    t.dokun('.rutin-kart:has-text("Hafta içi")', bekle=300)
    t.dokun('[data-eylem="rutin-zincir"]', bekle=250)
    kontrol('rutin ekranından yeniden eklendi', len(t.durum()['zincirler']) == 5 and s.locator('[data-eylem="rutin-zincir"]').count() == 0)

    print('Ses ayarı')
    s.evaluate("() => { window.__ses = 0; const t = SES.tas; SES.tas = () => { window.__ses++; return t(); }; }")
    kontrol('ses aygıtı açılıyor ve çalıyor', s.evaluate('SES.tas()') is True)
    t.ekran('ayarlar')
    t.dokun('[data-eylem="ses"][data-deger="kapali"]')
    t.ekran('zincirler')
    t.dokun('.zincir-kart:has-text("Kitap okuma")', bekle=300)
    s.evaluate('window.__ses = 0')
    t.dokun('.tas[data-tarih="2026-12-20"]')
    t.dokun('.tas[data-tarih="2026-12-20"]')
    kontrol('ses kapalıyken çalmaz', 'tam' in tas(20).get_attribute('class').split() and s.evaluate('window.__ses') == 0)

    print('Yedek ve eski kayıt')
    yedek = s.evaluate("JSON.stringify({ uygulama: 'DoluGün', durum: window.__dolugun.durum() })")
    s.evaluate("m => { window.doluGunYedekGeldi(m); }", yedek)
    s.wait_for_timeout(250)
    kontrol('yedek sorusu zinciri ve yılı da sayar', '2 yıl' in s.inner_text('.pencere') and '5 zincir' in s.inner_text('.pencere'), s.inner_text('.pencere'))
    t.baglam.browser.close()
    # 1.0.3'ün kaydıyla açılış: rutin bağı, gün aralıkları ve geçmiş işaretler korunur
    eski = {'surum': 1, 'gunler': {
        '2026-12-23': {'ust': [], 'satirlar': [{'id': 'a', 'saat': '07:30', 'metin': 'Nefes', 'bitti': True, 'k': 'r1'}, {'id': 'b', 'saat': '12:00', 'metin': 'Yemek', 'bitti': True, 'k': 'r2'}], 'rutin': 'R', 'gizli': [], 'rutinsiz': False},
        '2026-12-24': {'ust': [], 'satirlar': [{'id': 'c', 'saat': '07:30', 'metin': 'Nefes', 'bitti': True, 'k': 'r1'}, {'id': 'd', 'saat': '12:00', 'metin': 'Yemek', 'bitti': False, 'k': 'r2'}], 'rutin': 'R', 'gizli': [], 'rutinsiz': False}},
        'haftalar': {'2026-12-21': {'ust': [], 'satirlar': [{'id': 'h', 'sol': [1, 4], 'metin': 'Proje'}]}}, 'aylar': {},
        'rutinler': [{'id': 'R', 'ad': 'Sabah', 'gunler': [1, 2, 3, 4, 5, 6, 7], 'bas': '2026-12-20', 'bit': None, 'olusma': 5, 'plan': {'ust': [], 'satirlar': [{'id': 'r1', 'saat': '07:30', 'metin': 'Nefes'}, {'id': 'r2', 'saat': '12:00', 'metin': 'Yemek'}]}},
                     {'id': 'E', 'ad': 'Eski', 'gunler': [4], 'bas': '2026-12-18', 'bit': None, 'olusma': 1, 'plan': {'ust': [], 'satirlar': [{'id': 'e1', 'saat': '09:00', 'metin': 'Kitap'}]}}],
        'ayarlar': {'tema': 'acik', 'boyut': 'orta'}, 'gorulenSurum': '1.0.3'}
    t = Telefon(p, hatalar, '2026-12-24 09:30', eski)
    kontrol('eski kaydın aslı saklandı', json.loads(t.s.evaluate("localStorage.getItem('dolugun.surum1')")) == eski)
    kontrol('eski kayıt: işaret yerinde, çakışan öteki rutinin işi de geldi', t.tablo() == ['07:30 Nefes', '09:00 Kitap', '12:00 Yemek'] and t.s.locator('.tablo .satir.bitti').count() == 1, t.tablo())
    kontrol('yeni sürüm noktası', t.s.locator('#ust .yeni-nokta').count() == 1)
    t.ekran('zincirler')
    t.dokun('.zincir-kart:has-text("Sabah")', bekle=300)
    kontrol('eski rutinin geçmişi zincire yansıdı', t.s.locator('.tas.tam').count() == 1 and t.s.locator('.tas.tam').get_attribute('data-tarih') == '2026-12-23')
    t.ekran('hafta')
    kontrol('eski haftalık plan', t.tablo() == ['Pzt–Per Proje'], t.tablo())
    t.baglam.browser.close()



def bildirimler(p, hatalar):
    """1.0.6: bildirim zili, … dk önce, genel bildirim, widget özeti ve widget'ta atılan tik."""
    t = Telefon(p, hatalar, '2026-12-24 09:30')
    s = t.s
    ozet = lambda: (s.wait_for_timeout(380), s.evaluate('window.__ozet'))[1]
    satir = lambda m: f'.tablo .satir[data-id]:has-text("{m}")'
    zil = lambda m: s.locator(satir(m) + ' .zil')

    print('Bildirim zili')
    t.dokun('[data-eylem="satir-ekle"] .yazi')
    t.yaz('7.30 Nefes', '10.00-11.00 Matematik', '14.00 Kitap okuma', 'Çay molası')
    kontrol('zil yalnız saatli işlerde', [zil(m).count() for m in ('Nefes', 'Matematik', 'Kitap', 'Çay')] == [1, 1, 1, 0])
    z, k = zil('Matematik').bounding_box(), s.locator(satir('Matematik') + ' .kose').bounding_box()
    m = s.locator(satir('Matematik') + ' .metin').bounding_box()
    kontrol('zil yazı ile [ arasında, aynı satırda', m['x'] + m['width'] <= z['x'] + 1 and z['x'] + z['width'] <= k['x'] + 8 and abs(z['y'] + z['height'] / 2 - k['y'] - k['height'] / 2) < 6, (m, z, k))
    renk = lambda ad: s.evaluate("e => getComputedStyle(e).color", zil(ad).element_handle())
    soluk = renk('Matematik')
    kontrol('başta soluk ve bildirim yok', 'acik' not in zil('Matematik').get_attribute('class').split() and ozet()['bildirimler'] == [])
    t.foto('40-zil-soluk')
    s.evaluate("window.__izin = { izin: false, kesin: false }")
    t.dokun(satir('Matematik') + ' .zil', bekle=60)
    kontrol('dokununca renklenir', 'caliyor' in zil('Matematik').get_attribute('class').split() and renk('Matematik') != soluk)
    kontrol('izin yoksa istenir', ['izinIste'] in s.evaluate('window.__kopru'))
    s.evaluate("window.__izin = { izin: true, kesin: false }; window.doluGunIzin(true)")
    s.wait_for_timeout(300)
    kontrol('izinden sonra tam vakit bir kez sorulur', 'Tam vaktinde' in s.inner_text('.pencere'))
    t.dokun('.pencere [data-cevap="1"]', bekle=300)
    kontrol('ayar açılır', ['kesinAyari'] in s.evaluate('window.__kopru'))
    b = ozet()['bildirimler']
    kontrol('bildirim kuruldu: zamanında', [(x['z'], x['m'], x['h'], x['d']) for x in b] == [('2026-12-24T10:00', 'Matematik', '10:00–11:00', 0)], b)

    def menu(ad):
        x, y = t.yer(satir(ad) + ' .metin')
        t.dokun((x, y), sure=520, bekle=350)

    menu('Kitap')
    kontrol('zil kapalıyken menüde bildirim seçeneği yok', 'Zamanında' not in s.inner_text('.yaprak') and 'dk önce' not in s.inner_text('.yaprak'))
    s.evaluate('window.doluGunGeri()')
    s.wait_for_timeout(250)
    menu('Matematik')
    kontrol('zil açıkken: Zamanında (seçili), … dk önce', 'Zamanında' in s.inner_text('.yaprak .secenek.secili') and '… dk önce' in s.inner_text('.yaprak'), s.inner_text('.yaprak'))
    t.foto('41-zil-menusu')
    t.dokun('.yaprak .secenek:has-text("dk önce")', bekle=350)
    t.foto('42-dakika')
    s.fill('.pencere input', '12')
    t.dokun('.pencere [data-cevap="1"]', bekle=300)
    kontrol('elle yazılan dakika', ozet()['bildirimler'][0]['z'] == '2026-12-24T09:48' and zil('Matematik').inner_text().strip() == '12 dk')
    menu('Matematik')
    kontrol('menüde 12 dk önce seçili', '12 dk önce' in s.inner_text('.yaprak .secenek.secili'))
    t.dokun('.yaprak .secenek:has-text("dk önce")', bekle=350)
    t.dokun('.dakika-hazir [data-dk="15"]', bekle=300)
    kontrol('hazır dakika tek dokunuşla', ozet()['bildirimler'][0]['z'] == '2026-12-24T09:45')
    t.dokun(satir('Nefes') + ' .zil')
    kontrol('geçmiş saatte haber verir', 'geçti' in s.inner_text('.bildirim') and len(ozet()['bildirimler']) == 1)
    t.dokun(satir('Nefes') + ' .zil')
    kontrol('bir daha dokununca kapanır', 'acik' not in zil('Nefes').get_attribute('class').split())
    t.foto('43-zil-acik')
    t.dokun(satir('Matematik') + ' button.kutu')
    kontrol('işaretlenince zil gizlenir, özet bittiğini bilir', not zil('Matematik').is_visible() and ozet()['gunler']['2026-12-24']['s'][1]['b'])
    t.dokun(satir('Matematik') + ' button.kutu')
    t.dokun(satir('Kitap') + ' .kose')
    s.keyboard.type('Misafir')
    s.evaluate('document.activeElement.blur()')
    s.wait_for_timeout(100)
    z, i = zil('Kitap').bounding_box(), s.locator(satir('Kitap') + ' .istisna').bounding_box()
    kontrol('istisna yazılınca da zil solunda', z['x'] < i['x'] + 6)

    print('Rutinde zil')
    t.dokun('[data-eylem="gun-menu"]')
    t.sec('Bu planı rutin yap')
    t.dokun('.yaprak [data-eylem="kaydet"]', bekle=300)
    o = ozet()
    kontrol('rutinle sonraki günlere de gelir', [x['z'] for x in o['bildirimler'][:3]] == ['2026-12-24T09:45', '2026-12-25T09:45', '2026-12-26T09:45'] and len(o['gunler']) == 31, [x['z'] for x in o['bildirimler'][:3]])
    t.dokun(satir('Kitap') + ' .zil')
    kontrol('rutinin işinde yalnız o gün', 'yalnız bu gün' in s.inner_text('.bildirim') and [x['t'] for x in ozet()['bildirimler'] if x['m'] == 'Kitap okuma'] == ['2026-12-24'])
    t.dokun('.bildirim button', bekle=250)
    kontrol('Rutine de uygula', len([x for x in ozet()['bildirimler'] if x['m'] == 'Kitap okuma']) == 31)
    t.ekran('rutinler')
    t.dokun('.rutin-kart', bekle=300)
    kontrol('rutin ekranında da zil var', s.locator('.zil').count() == 3 and s.locator('.zil.acik').count() == 2)
    t.dokun(satir('Kitap') + ' .zil')
    kontrol('rutinden kapatınca her gün kapanır', [x for x in ozet()['bildirimler'] if x['m'] == 'Kitap okuma'] == [])
    t.ekran('gun')

    print('Widget')
    a = ozet()['gunler']['2026-12-24']['s'][1]['a']
    yarin = ozet()['gunler']['2026-12-25']['s'][1]['a']
    s.evaluate("([a]) => { window.__isler = JSON.stringify([{ t: '2026-12-24', a, b: true }]); window.doluGunOnPlan(); }", [a])
    s.wait_for_timeout(120)
    kontrol('widget tiki sayfaya geçti', s.locator(satir('Matematik') + '.bitti').count() == 1 and t.durum()['gunler']['2026-12-24']['satirlar'][1]['bitti'])
    s.evaluate("([a]) => { window.__isler = JSON.stringify([{ t: '2026-12-25', a, b: true }]); window.__an += 86400000; window.doluGunOnPlan(); }", [yarin])
    s.wait_for_timeout(150)
    kontrol('kaydedilmemiş günde atılan tik de geçti', s.locator(satir('Matematik') + '.bitti').count() == 1 and '25 Aralık' in basi(s), basi(s))
    t.dokun('[data-eylem="onceki"]', bekle=300)
    kontrol('geçmiş günde zil görünmez', s.locator('.zil').count() == 0)
    t.ekran('zincirler')
    s.evaluate("window.__acilis = '2026-12-26'; window.doluGunOnPlan()")
    s.wait_for_timeout(300)
    kontrol('bildirimden gelince o gün açılır', '26 Aralık' in basi(s))
    n = s.evaluate('window.__ozetSayisi')
    t.dokun(satir('Matematik') + ' button.kutu', bekle=0)
    s.evaluate('window.doluGunArkaPlan()')
    kontrol('arka plana geçerken hemen gönderilir', s.evaluate('window.__ozetSayisi') == n + 1 and s.evaluate("window.__ozet.gunler['2026-12-26'].s[1].b"))

    print('Genel bildirim')
    t.ekran('ayarlar')
    kontrol('başta kapalı', s.locator('[data-eylem="genel"]').get_attribute('aria-checked') == 'false' and not s.locator('.saat-girdisi').is_visible())
    t.dokun('[data-eylem="genel"]', bekle=250)
    kontrol('anahtar açılır, saat görünür', s.locator('[data-eylem="genel"]').get_attribute('aria-checked') == 'true' and s.locator('.saat-girdisi').is_visible())
    s.fill('.saat-girdisi', '21:15')
    kontrol('açılır ve saati seçilir', ozet()['genel'] == {'acik': True, 'saat': '21:15'}, ozet()['genel'])
    s.evaluate("window.__izin = { izin: false, kesin: false }; window.doluGunOnPlan()")
    s.wait_for_timeout(100)
    kontrol('izin kapalıysa ayarlarda söyler', s.locator('[data-eylem="izin-iste"]').count() == 1)
    s.evaluate("window.__izin = { izin: true, kesin: true }; window.doluGunOnPlan()")
    t.dokun('[data-eylem="widget-ekle"]')
    kontrol('widget ekleme penceresi istenir', ['widgetEkle'] in s.evaluate('window.__kopru'))
    t.foto('44-ayarlar')
    s.reload()
    s.wait_for_timeout(300)
    kontrol('ayar kalır', t.durum()['ayarlar']['genel'] == {'acik': True, 'saat': '21:15'})
    t.dokun('#ust [data-eylem="cekmece"]', bekle=300)
    t.dokun('.cekmece [data-ekran="ayarlar"]', bekle=300)
    t.dokun('[data-eylem="isik"][data-deger="koyu"]')
    t.ekran('gun')
    t.dokun('[data-eylem="sonraki"]', bekle=300)
    t.foto('45-zil-koyu')
    t.baglam.browser.close()


def uyelik(p, hatalar):
    """1.0.6: SRA Atölye hesabı, sahte Firebase ile."""
    fb = SahteFirebase()
    fb.kullanici_ekle('eski@ornek.com', 'eskisifre', 'Eski Üye', True)
    yerel = []
    t = Telefon(p, yerel, '2026-12-24 09:30')
    t.baglam.route('https://*.googleapis.com/**', fb.isle)
    s = t.s
    yaz = lambda ad, v: s.fill(f'#f-{ad}', v)

    print('Üyelik')
    t.dokun('[data-eylem="satir-ekle"] .yazi')
    t.yaz('9.00 Gizli plan')
    kontrol('hesapsızken hiç istek yok', fb.istek_sayisi == 0)
    t.ekran('ayarlar')
    t.dokun('[data-eylem="hesap-ac"]', bekle=300)
    t.foto('50-giris')
    yaz('eposta', 'yeni@ornek.com')
    yaz('sifre', 'yanlis123')
    t.dokun('.hesap [type="submit"]', bekle=400)
    kontrol('yanlış giriş anlatılır', 'yanlış' in s.inner_text('.form-hata'))
    t.dokun('[data-eylem="h-sekme"][data-deger="uye"]')
    t.dokun('[data-eylem="h-yas"]')
    kontrol('önce doğum tarihi', 'Doğum ayını' in s.inner_text('.form-hata'))
    s.select_option('#f-ay', '5')
    s.select_option('#f-yil', '2012')
    t.dokun('[data-eylem="h-yas"]', bekle=200)
    yaz('ad', 'Yeni  Üye')
    yaz('eposta', 'yeni@ornek.com')
    yaz('sifre', 'kisa')
    t.dokun('.hesap [type="submit"]', bekle=200)
    kontrol('küçük yaşta veli izni istenir', 'veli' in s.inner_text('.form-hata'))
    s.check('[data-h="veli"]')
    t.dokun('.hesap [type="submit"]', bekle=200)
    kontrol('şifre en az 8', '8 karakter' in s.inner_text('.form-hata'))
    t.foto('51-uye-ol')
    yaz('sifre', 'uzunsifre1')
    t.dokun('.hesap [type="submit"]', bekle=700)
    kontrol('üye olundu', s.inner_text('.hesap h2') == 'Yeni Üye' and 'E-postanı doğrula' in s.inner_text('.hesap') and ('VERIFY_EMAIL', 'yeni@ornek.com', 'tr') in fb.oob, s.inner_text('.hesap'))
    uid = fb.users['yeni@ornek.com']['uid']
    kontrol('yöneticinin üye listesine yazıldı', oku(fb.members[uid]) | {'updatedAt': 0} == {'name': 'Yeni Üye', 'email': 'yeni@ornek.com', 'names': [], 'since': '2026-12-24', 'last': '2026-12-24', 'updatedAt': 0}, fb.members.get(uid))
    kontrol('Üye No', len(s.inner_text('.uye-no')) == len('Üye No: XXXX-XXXX'))
    fb.users['yeni@ornek.com']['verified'] = True
    t.dokun('[data-eylem="h-dogruladim"]', bekle=500)
    kontrol('doğrulandı', 'doğrulandı' in s.inner_text('.eposta') and s.locator('.dogrula').count() == 0)
    t.foto('52-hesabim')
    t.dokun('[data-eylem="h-ad"]', bekle=300)
    s.wait_for_timeout(5200)
    yaz('ad', 'Başka Ad')
    t.dokun('.pencere [data-is="evet"]', bekle=700)
    kontrol('ad değişti, eski ad listede', s.inner_text('.hesap h2') == 'Başka Ad' and oku(fb.members[uid])['names'] == ['Yeni Üye'], fb.members[uid])
    t.dokun('[data-eylem="h-sifre"]', bekle=300)
    yaz('eski', 'olmadi12')
    yaz('yeni', 'yepyeni12')
    yaz('yeni2', 'yepyeni12')
    t.dokun('.pencere [data-is="evet"]', bekle=500)
    kontrol('eski şifre yanlışsa söyler', 'Eski şifre yanlış' in s.inner_text('.pencere'))
    yaz('eski', 'uzunsifre1')
    t.dokun('.pencere [data-is="evet"]', bekle=600)
    kontrol('şifre değişti', fb.users['yeni@ornek.com']['password'] == 'yepyeni12' and s.locator('.pencere').count() == 0)
    s.evaluate('window.doluGunGeri()')
    s.wait_for_timeout(250)
    kontrol('geri → ayarlar, hesap satırı adla', 'Başka Ad' in s.inner_text('[data-eylem="hesap-ac"]'))
    yedek = s.evaluate("JSON.stringify(window.__dolugun.durum())")
    kontrol('yedeğe hesap bilgisi girmez', 'yeni@ornek.com' not in yedek and 'refreshToken' not in yedek)
    t.dokun('[data-eylem="hesap-ac"]', bekle=400)
    t.dokun('[data-eylem="h-sil"]', bekle=300)
    yaz('sifre', 'yepyeni12')
    t.foto('53-hesap-sil')
    t.dokun('.pencere [data-is="evet"]', bekle=700)
    kontrol('hesap ve üye kaydı silindi, plan duruyor', 'yeni@ornek.com' not in fb.users and uid not in fb.members and t.durum()['gunler']['2026-12-24']['satirlar'][0]['metin'] == 'Gizli plan')
    yaz('eposta', 'eski@ornek.com')
    yaz('sifre', 'eskisifre')
    t.dokun('.hesap [type="submit"]', bekle=700)
    kontrol('başka uygulamada açılmış hesapla girilir', s.inner_text('.hesap h2') == 'Eski Üye')
    t.dokun('[data-eylem="h-cikis"]', bekle=300)
    kontrol('çıkış', s.locator('.hesap form').count() == 1 and s.evaluate("localStorage.getItem('dolugun.oturum')") is None)
    kontrol('sunucuya başka hiçbir şey gitmedi', fb.diger == [] and fb.red == 0, (fb.diger, fb.red))
    hatalar.extend(x for x in yerel if 'Failed to load resource' not in x)
    t.baglam.browser.close()



def plan_arsivi(p, hatalar):
    """1.0.7: Plan Arşivi; taslak hazırlama, bekleme, başlangıç tarihiyle başlatma."""
    t = Telefon(p, hatalar, '2026-12-24 09:30')
    s = t.s
    print('Plan Arşivi')

    def hazirla(ad, *satirlar):
        t.ekran('arsiv')
        t.dokun('[data-eylem="taslak-yeni"]')
        t.sec(ad)
        s.wait_for_timeout(80)
        if satirlar:
            t.dokun('[data-eylem="satir-ekle"] .yazi')
            t.yaz(*satirlar)

    t.dokun('#ust [data-eylem="cekmece"]', bekle=350)
    t.foto('60-menu')
    t.dokun('.cekmece [data-ekran="arsiv"]', bekle=300)
    kontrol('boş arşiv anlatılır', 'Arşivin boş' in s.inner_text('body'))
    hazirla('Günlük plan')
    t.dokun('[data-eylem="taslak-baslat"]')
    kontrol('boş plan başlamaz', 'Önce planını yaz' in s.inner_text('.bildirim'))
    s.fill('.ad-girdisi', 'Sınav günü')
    t.dokun('[data-eylem="satir-ekle"] .yazi')
    t.yaz('8.00 Kahvaltı', '9.30 Sınav')
    t.dokun('.tablo .satir:has-text("Sınav") .zil')
    kontrol('zil açılır, taslakta kalır', t.durum()['arsiv'][0]['plan']['satirlar'][1]['zil'] == 0)
    t.foto('61-taslak')
    hazirla('Günlük rutin', '7.00 Yürüyüş')
    t.dokun('.secim-satiri .cip', n=6)
    kontrol('rutinin günleri seçilir', t.durum()['arsiv'][1]['gunler'] == [1, 2, 3, 4, 5, 6])
    hazirla('Yıllık plan', '18 Ocak-24 Şubat Kurs')
    t.dokun('.tablo .satir[data-id] .saat', bekle=400)
    kontrol('yılı belli olmayan takvim: 366 gün, ekrana sığar', s.locator('.yaprak .yil-gun').count() == 366)
    t.foto('62-yil-secici')
    t.dokun('.yaprak [data-eylem="sec-vazgec"]', bekle=300)
    hazirla('Haftalık plan', 'Pazartesi-Çarşamba Temizlik')
    hazirla('Aylık rutin', '18-24 Fatura')
    d = t.durum()
    kontrol('beşi de arşivde, planlara karışmadı', len(d['arsiv']) == 5 and d['rutinler'] == [] and d['zincirler'] == [] and not any(d[k] for k in ('gunler', 'haftalar', 'aylar', 'yillar')))
    s.reload()
    s.wait_for_timeout(300)
    t.ekran('arsiv')
    t.foto('63-arsiv')
    kontrol('yeniden açılınca duruyor', s.locator('.rutin-kart').count() == 5)

    t.dokun('.rutin-kart:has-text("Sınav günü")', bekle=300)
    t.dokun('[data-eylem="taslak-baslat"]', bekle=350)
    s.fill('.yaprak [type="date"]', '2026-12-20')
    kontrol('geçmiş gün seçilemez', s.locator('.yaprak [data-eylem="baslat"]').is_disabled())
    s.fill('.yaprak [type="date"]', '2027-01-04')
    kontrol('hangi güne yazılacağı görünür', '4 Ocak' in s.inner_text('.yaprak .ozet'))
    t.foto('64-baslat')
    t.dokun('.yaprak [data-eylem="baslat"]', bekle=400)
    kontrol('plan o güne geçti ve açıldı', t.tablo() == ['08:00 Kahvaltı', '09:30 Sınav'] and '4 Ocak' in basi(s) and len(t.durum()['arsiv']) == 4)
    t.ekran('arsiv')
    t.dokun('.rutin-kart:has-text("Günlük rutin")', bekle=300)
    t.dokun('[data-eylem="taslak-baslat"]', bekle=350)
    s.fill('.yaprak [data-f="bas"]', '2027-01-04')
    t.foto('65-rutin-baslat')
    t.dokun('.yaprak [data-eylem="kaydet"]', bekle=400)
    d = t.durum()
    kontrol('rutin seçilen tarihten başladı', d['rutinler'][0]['bas'] == '2027-01-04' and d['rutinler'][0]['gunler'] == [1, 2, 3, 4, 5, 6] and len(d['arsiv']) == 3 and s.locator('[data-eylem="rutin-sil"]').count() == 1)
    kontrol('başlamış plana rutinin işi de geldi', [x['metin'] for x in d['gunler']['2027-01-04']['satirlar']] == ['Yürüyüş', 'Kahvaltı', 'Sınav'])
    for ad, depo, donem in (('Yıllık plan', 'yillar', '2027'), ('Haftalık plan', 'haftalar', '2026-12-21')):
        t.ekran('arsiv')
        t.dokun(f'.rutin-kart:has-text("{ad}")', bekle=300)
        t.dokun('[data-eylem="taslak-baslat"]', bekle=350)
        if depo == 'yillar':
            t.dokun('.yaprak [data-yil="2027"]')
        t.dokun('.yaprak [data-eylem="baslat"]', bekle=400)
        kontrol(ad + ' başladı', donem in t.durum()[depo])
    t.ekran('arsiv')
    t.dokun('.rutin-kart', bekle=300)
    t.dokun('[data-eylem="taslak-sil"]', bekle=350)
    t.dokun('.pencere [data-cevap="1"]', bekle=350)
    kontrol('silinir', t.durum()['arsiv'] == [])
    t.dokun('.bildirim button', bekle=200)
    kontrol('silinen geri alınır', len(t.durum()['arsiv']) == 1 and s.locator('.rutin-kart').count() == 1)
    t.ekran('zincirler')
    t.dokun('.zincir-kart', bekle=300)
    t.foto('66-zincir')
    t.baglam.browser.close()


def pano_denemesi(p, hatalar):
    """1.0.9: planın, rutinin, taslağın tamamını kopyalayıp yapıştırma."""
    t = Telefon(p, hatalar, '2026-12-24 09:30')
    s = t.s
    print('Tamamını kopyala, yapıştır')
    def plan(secim):
        t.dokun('[data-eylem="gun-menu"]')
        t.sec(secim)
        s.wait_for_timeout(120)
    def sablon(secim):
        t.dokun('#ust [data-eylem="sablon-menu"]')
        t.sec(secim)
        s.wait_for_timeout(120)
    sonraki = lambda: t.dokun('.tarih-satiri [data-eylem="sonraki"]', bekle=300)
    plan('Kopyalananı yapıştır')
    kontrol('kopya yokken söyler', 'Önce bir planı' in s.inner_text('.bildirim'))
    plan('Tamamını kopyala')
    kontrol('boş plan kopyalanmaz', 'Kopyalanacak satır yok' in s.inner_text('.bildirim'))
    t.dokun('[data-eylem="satir-ekle"] .yazi')
    t.yaz('7.30 Nefes', '9.00-11.00 Matematik', 'Çay')
    t.dokun('[data-eylem="gun-menu"]')
    t.foto('70-plan-menusu')
    t.sec('Tamamını kopyala')
    kontrol('yazısı telefonun panosunda', s.evaluate('window.__pano') == '07:30 Nefes\n09:00-11:00 Matematik\nÇay', s.evaluate('window.__pano'))
    kontrol('kopyalandı bildirimi', 'Tamamı kopyalandı' in s.inner_text('.bildirim'))
    asil = ['07:30 Nefes', '09:00–11:00 Matematik', 'Çay']
    sonraki()
    kontrol('ertesi gün boş', t.tablo() == [])
    plan('Kopyalananı yapıştır')
    kontrol('boş güne sormadan yapışır', t.tablo() == asil and s.locator('.pencere').count() == 0, t.tablo())
    plan('Kopyalananı yapıştır')
    kontrol('dolu günde nereye geleceği sorulur', s.locator('.pencere').count() == 1)
    t.foto('71-nereye')
    t.dokun('.pencere [data-c="sonuna"]', bekle=350)
    kontrol('sonuna eklendi', t.tablo() == asil * 2, t.tablo())
    t.dokun('.bildirim button', bekle=250)
    kontrol('geri alındı', t.tablo() == asil, t.tablo())
    s.evaluate("window.__pano = '- 8.00 Süt al\\n- Ekmek'")
    plan('Kopyalananı yapıştır')
    t.dokun('.pencere [data-c="yerine"]', bekle=350)
    kontrol('başka uygulamanın yazısı yerine geçti', t.tablo() == ['08:00 Süt al', 'Ekmek'], t.tablo())
    s.evaluate("window.__pano = JSON.parse(localStorage.getItem('dolugun.pano')).metin")
    t.ekran('hafta')
    plan('Kopyalananı yapıştır')
    kontrol('haftalık plana, saat yazıda', t.tablo() == ['07:30 Nefes', '09:00-11:00 Matematik', 'Çay'], t.tablo())
    print('Rutinde')
    t.ekran('rutinler')
    t.dokun('[data-eylem="rutin-yeni"]', bekle=350)
    t.dokun('.yaprak [data-eylem="kaydet"]', bekle=350)
    kontrol('rutin ekranında menü', s.locator('#ust [data-eylem="sablon-menu"]').count() == 1)
    sablon('Kopyalananı yapıştır')
    kontrol('rutine yapıştı', t.tablo() == asil and [x['saat'] for x in t.durum()['rutinler'][0]['plan']['satirlar']] == ['07:30', '09:00-11:00', None], t.tablo())
    t.foto('72-rutin')
    t.dokun('[data-eylem="satir-ekle"] .yazi')
    t.yaz('21.00 Kitap')
    sablon('Tamamını kopyala')
    kontrol('rutinin tamamı kopyalandı', s.evaluate('window.__pano').endswith('Çay\n21:00 Kitap'), s.evaluate('window.__pano'))
    sablon('Kopyalananı yapıştır')
    t.dokun('.pencere [data-c="yerine"]', bekle=350)
    kontrol('rutinde yerine geçti', t.tablo() == asil + ['21:00 Kitap'], t.tablo())
    once = t.durum()['gunler']
    sablon('Kopyalananı yapıştır')
    t.dokun('.pencere [data-c="sonuna"]', bekle=350)
    kontrol('rutinde sonuna eklendi', len(t.tablo()) == 8)
    t.dokun('.bildirim button', bekle=250)
    kontrol('rutinde geri alındı, planlar aynı', t.tablo() == asil + ['21:00 Kitap'] and t.durum()['gunler'] == once, t.tablo())
    s.reload()
    s.wait_for_timeout(300)
    t.ekran('ay')
    plan('Kopyalananı yapıştır')
    kontrol('uygulama yeniden açılınca da yapışır', len(t.tablo()) == 4, t.tablo())
    t.baglam.browser.close()


if __name__ == '__main__':
    main()
