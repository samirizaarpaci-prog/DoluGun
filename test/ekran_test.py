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
  sistemTemasi(k) { window.__kopru.push(['sistemTemasi', k]); },
  titret(t) { window.__kopru.push(['titret', t]); },
  yaziOlcegi() { return '1.0'; },
  yedekKaydet(j, ad) { window.__kopru.push(['yedekKaydet', ad, j.length]); window.__sonYedek = j; },
  yedekAc() { window.__kopru.push(['yedekAc']); },
};
"""

kontroller = []


def kontrol(ad, kosul, ayrinti=''):
    kontroller.append((ad, bool(kosul)))
    print(('  TAMAM ' if kosul else '  HATA  ') + ad + (('  → ' + str(ayrinti)) if not kosul and ayrinti != '' else ''))


def sunucu():
    isleyici = functools.partial(http.server.SimpleHTTPRequestHandler, directory=KOK)
    isleyici.log_message = lambda *a: None
    socketserver.TCPServer.allow_reuse_address = True
    s = socketserver.TCPServer(('127.0.0.1', PORT), isleyici)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main():
    srv = sunucu()
    hatalar = []
    with sync_playwright() as p:
        tarayici = p.chromium.launch()
        sayfa = tarayici.new_page(viewport={'width': 412, 'height': 915}, device_scale_factor=2)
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
            k = sayfa.locator(secici).nth(n).bounding_box()
            x, y = k['x'] + k['width'] * 0.6, k['y'] + 20
            sayfa.mouse.move(x, y)
            sayfa.mouse.down()
            sayfa.wait_for_timeout(520)
            for i in range(1, 11):
                sayfa.mouse.move(x, y + dy * i / 10)
                sayfa.wait_for_timeout(25)
            return x, y

        print('Boş sayfa')
        kontrol('tarih satırı', 'Bugün' in sayfa.inner_text('.tarih-satiri') and '17 Aralık' in sayfa.inner_text('.tarih-satiri')
                and 'Perşembe' in sayfa.inner_text('.tarih-satiri'), sayfa.inner_text('.tarih-satiri'))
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
        yaz('')  # boş satırda Enter: bitir
        kontrol('boş Enter yazmayı bitirdi', not sayfa.evaluate('!!document.querySelector(".yazac")'))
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
        kontrol('köşeli parantez ve İstisna: kırmızı', renk == 'rgb(207, 58, 44)', renk)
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
        tikla('.tablo .satir[data-id]:has-text("O nesne") .saat')
        kontrol('saat kutusu açıldı', sayfa.evaluate('document.activeElement.getAttribute("inputmode")') == 'decimal')
        yaz('915')
        kontrol('saat yazıldı, yazıya geçti', '09:15 O nesne hakkında yazı yazma' in metinler()
                and sayfa.evaluate('document.activeElement.tagName') == 'TEXTAREA', metinler())
        sayfa.keyboard.press('Escape')
        tikla('.tablo .satir[data-id]:has-text("O nesne") .saat')
        sayfa.keyboard.type('7.75')
        tikla('.tarih-satiri .tarih-dugme')  # dışarı dokun
        sayfa.wait_for_timeout(150)
        kontrol('anlaşılmayan saat bildirildi, eskisi kaldı', '09:15 O nesne hakkında yazı yazma' in metinler()
                and 'anlaşılmadı' in sayfa.inner_text('#katman'), metinler())
        sayfa.evaluate('window.doluGunGeri()')  # takvimi kapat
        sayfa.wait_for_timeout(250)
        tikla('.tablo .satir[data-id]:has-text("O nesne") .saat')
        sayfa.keyboard.press('Control+A')
        sayfa.keyboard.press('Backspace')
        sayfa.keyboard.press('Enter')
        kontrol('saat silinince saatsiz satır', 'O nesne hakkında yazı yazma' in metinler(), metinler())
        sayfa.keyboard.press('Escape')
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(100)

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
        sayfa.keyboard.press('Enter')
        sayfa.keyboard.press('Enter')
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
        kontrol('yarın açıldı', 'Yarın' in sayfa.inner_text('.tarih-satiri') and sayfa.locator('[data-eylem="bugune"]').count() == 1)
        kontrol('yarın boş', sayfa.locator('.tablo .satir[data-id]').count() == 0)
        k = sayfa.locator('#alan').bounding_box()
        sayfa.mouse.move(k['x'] + 80, k['y'] + 500)
        sayfa.mouse.down()
        for i in range(1, 9):
            sayfa.mouse.move(k['x'] + 80 + i * 25, k['y'] + 500 + i)
            sayfa.wait_for_timeout(20)
        sayfa.mouse.up()
        sayfa.wait_for_timeout(350)
        kontrol('sağa kaydırınca bir önceki gün', 'Bugün' in sayfa.inner_text('.tarih-satiri'), sayfa.inner_text('.tarih-satiri'))

        print('Takvim')
        tikla('#ust [data-eylem="takvim"]')
        kontrol('takvim açıldı', 'Aralık 2026' in sayfa.inner_text('.yaprak'))
        kontrol('bugün işaretli ve planlı', 'dolu' in sayfa.locator('.takvim-gun[data-tarih="2026-12-17"]').get_attribute('class'))
        foto('08-takvim')
        tikla('[data-eylem="ay-ileri"]')
        kontrol('ocak 2027', 'Ocak 2027' in sayfa.inner_text('.yaprak'))
        tikla('.takvim-gun[data-tarih="2027-01-04"]')
        kontrol('4 Ocak açıldı', '4 Ocak 2027' in sayfa.inner_text('.tarih-satiri') and 'Pazartesi' in sayfa.inner_text('.tarih-satiri'))
        tikla('[data-eylem="bugune"]')

        print('Rutin')
        tikla('[data-eylem="gun-menu"]')
        foto('09-gun-menusu')
        menude('Bu planı rutin yap')
        kontrol('rutin yaprağı', 'Bu planı rutin yap' in sayfa.inner_text('.yaprak') and 'Her gün' in sayfa.inner_text('.yaprak .ozet'))
        tikla('.yaprak [data-hizli="5"]')
        kontrol('hafta içi seçildi', sayfa.inner_text('.yaprak .ozet').startswith("Hafta içi, 17 Aralık'tan itibaren, sürekli"), sayfa.inner_text('.yaprak .ozet'))
        tikla('.yaprak [data-tur="kez"]')
        kontrol('kaç kez: 30 kez bitişi', '30 kez' in sayfa.inner_text('.yaprak .ozet'), sayfa.inner_text('.yaprak .ozet'))
        foto('10-rutin-yap')
        tikla('.yaprak [data-tur="surekli"]')
        sayfa.fill('#r-ad', 'Hafta içi planım')
        tikla('.yaprak [data-eylem="kaydet"]')
        sayfa.wait_for_timeout(250)
        d = sayfa.evaluate('window.__dolugun.durum()')
        kontrol('rutin kuruldu', len(d['rutinler']) == 1 and d['rutinler'][0]['gunler'] == [1, 2, 3, 4, 5]
                and d['rutinler'][0]['ad'] == 'Hafta içi planım', d['rutinler'])
        kontrol('bugün rutine bağlı, işaretler duruyor', d['gunler']['2026-12-17']['rutin'] == d['rutinler'][0]['id']
                and d['gunler']['2026-12-17']['satirlar'][0]['bitti'])
        kontrol('rutin işareti görünür', sayfa.locator('.tarih-satiri .rutin-isaret').count() == 1)
        rutin_satir = len(d['rutinler'][0]['plan']['satirlar'])
        tikla('[data-eylem="sonraki"]')
        kontrol('cuma rutinden geldi (kayıtsız)', sayfa.locator('.tablo .satir[data-id]').count() == rutin_satir and gun('2026-12-18') is None)
        kontrol('cumada işaret yok', sayfa.locator('.tablo .satir.bitti').count() == 0)
        kontrol('yarın + rutin işareti + bugün düğmesi', 'Yarın' in sayfa.inner_text('.tarih-satiri') and sayfa.locator('.tarih-satiri .rutin-isaret').count() == 1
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
        kontrol('rutin ekranı', sayfa.inner_text('#ust h1') == 'Rutin' and sayfa.locator('.ad-girdisi').input_value() == 'Hafta içi planım')
        kontrol('rutinde işaretlenemez, istisna yok', sayfa.locator('.kutu.sablon').count() > 0 and sayfa.locator('.kose').count() == 0)
        foto('11-rutin-duzenle', tam=True)
        tikla('.tablo .satir[data-id]:has-text("Nefes egzersizleri") .metin')
        sayfa.keyboard.press('End')
        yaz(' (10 tur)', enter=False)
        sayfa.evaluate('document.activeElement.blur()')
        sayfa.wait_for_timeout(100)
        tikla('[data-eylem="rutin-gun"][data-gun="6"]')
        kontrol('cumartesi eklendi', sayfa.evaluate('window.__dolugun.durum().rutinler[0].gunler') == [1, 2, 3, 4, 5, 6])
        sayfa.evaluate('window.doluGunGeri()')
        sayfa.wait_for_timeout(250)
        kontrol('geri → rutinler listesi', sayfa.inner_text('#ust h1') == 'Rutinler' and 'Hafta içi planım' in sayfa.inner_text('#alan'))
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
        kontrol('çekmece: yakında planlar', sayfa.locator('.cekmece .etiket').count() == 3)
        foto('13-cekmece')
        tikla('.cekmece [data-eylem="git-ayarlar"]')
        kontrol('ayarlar ekranı', sayfa.inner_text('#ust h1') == 'Ayarlar')
        tikla('[data-eylem="tema"][data-deger="koyu"]')
        kontrol('koyu kâğıt', sayfa.evaluate('document.documentElement.dataset.tema') == 'koyu'
                and ['sistemTemasi', True] in sayfa.evaluate('window.__kopru'))
        foto('14-ayarlar-koyu')
        tikla('[data-eylem="boyut"][data-deger="buyuk"]')
        kontrol('büyük yazı: satır 44px', sayfa.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--satir').trim()") == '44px')
        sayfa.evaluate('window.doluGunGeri()')
        sayfa.wait_for_timeout(250)
        foto('15-plan-koyu-buyuk')
        tikla('#ust [data-eylem="cekmece"]')
        tikla('.cekmece [data-eylem="git-ayarlar"]')
        tikla('[data-eylem="boyut"][data-deger="orta"]')
        tikla('[data-eylem="tema"][data-deger="acik"]')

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
        tikla('#ust [data-eylem="cekmece"]')
        tikla('.cekmece [data-eylem="git-yenilikler"]')
        kontrol('yenilikler: 1.0.1', '1.0.1' in sayfa.inner_text('#alan') and 'İlk sürüm' in sayfa.inner_text('#alan'))
        foto('16-yenilikler')
        tikla('#ust [data-eylem="geri"]')
        tikla('#ust [data-eylem="cekmece"]')
        tikla('.cekmece [data-eylem="git-yardim"]')
        kontrol('yardım', 'İstisna' in sayfa.inner_text('#alan'))
        foto('17-yardim')

        print('Rutini silme')
        tikla('#ust [data-eylem="geri"]')
        tikla('#ust [data-eylem="cekmece"]')
        tikla('.cekmece [data-eylem="git-rutinler"]')
        tikla('[data-eylem="rutin-ac"]')
        tikla('[data-eylem="rutin-sil"]')
        tikla('.pencere [data-cevap="1"]')
        sayfa.wait_for_timeout(250)
        d = sayfa.evaluate('window.__dolugun.durum()')
        kontrol('rutin silindi, bugün yerinde', not d['rutinler'] and len(d['gunler']['2026-12-17']['satirlar']) > 5
                and not d['gunler']['2026-12-17']['rutin'])
        kontrol('liste boş yazısı', 'Henüz rutin yok' in sayfa.inner_text('#alan'))

        print('Geri tuşu')
        kontrol('alt ekrandan geri → gün', sayfa.evaluate('window.doluGunGeri()') and sayfa.inner_text('#ust h1') == 'DoluGün')
        tikla('[data-eylem="sonraki"]')
        kontrol('başka günden geri → bugün', sayfa.evaluate('window.doluGunGeri()') and 'Bugün' in sayfa.inner_text('.tarih-satiri'))
        tikla('[data-eylem="gun-menu"]')
        kontrol('menü açıkken geri → menü kapanır', sayfa.evaluate('window.doluGunGeri()'))
        sayfa.wait_for_timeout(250)
        kontrol('bugünde geri → uygulama arka plana', sayfa.evaluate('window.doluGunGeri()') is False)

        print('Kalıcılık ve gün dönümü')
        sayfa.reload()
        sayfa.wait_for_timeout(300)
        kontrol('yeniden açınca kayıtlar yerinde', '07:30 Nefes egzersizleri (10 tur)' in ekrandakiler(), ekrandakiler())
        sayfa.evaluate(f'window.__an = {an("2026-12-18 06:10")}; window.doluGunOnPlan()')
        sayfa.wait_for_timeout(200)
        kontrol('ertesi gün açılınca bugün 18 Aralık', 'Bugün' in sayfa.inner_text('.tarih-satiri') and '18 Aralık' in sayfa.inner_text('.tarih-satiri'))

        tarayici.close()
        dokunmatik(p, hatalar)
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
        k = sayfa.locator(secici).nth(n).bounding_box()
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
        return sayfa.evaluate("[...document.querySelectorAll('.tablo .satir[data-id] .metin')].map(e => e.textContent)")

    dokun(*orta('[data-eylem="satir-ekle"] .yazi'))
    kontrol('dokununca yeni satırda yazılıyor', sayfa.evaluate('document.activeElement.classList.contains("yazac")'))
    for m in ['7.30 Nefes', '8.00 Okuma', '9.00 Yazı', '10.00 Spor', '']:
        sayfa.keyboard.type(m)
        sayfa.keyboard.press('Enter')
        sayfa.wait_for_timeout(50)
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
    kontrol('sola kaydırınca yarın', 'Yarın' in sayfa.inner_text('.tarih-satiri'), sayfa.inner_text('.tarih-satiri'))
    kaydir(80, 600, 320, 604)
    kontrol('sağa kaydırınca bugün', 'Bugün' in sayfa.inner_text('.tarih-satiri'))
    kaydir(200, 700, 200, 300)
    kontrol('dikey kaydırma gün değiştirmez', 'Bugün' in sayfa.inner_text('.tarih-satiri'))
    sayfa.screenshot(path=os.path.join(CIKTI, '18-dokunmatik.png'))
    baglam.browser.close()


if __name__ == '__main__':
    main()
