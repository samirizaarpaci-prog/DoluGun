"""DoluGün'ü Android emülatöründe dener (.github/workflows/deneme.yml çalıştırır): python3 test/emulator.py <deneme.apk>

Sayfaya deneme paketinin WebView hata ayıklama kapısından bağlanır. Bildirim iznini, kurulan alarmı, gelen bildirimleri, bildirime
dokununca açılan günü, widget'ı (ekleme, tik, açma), güncellemeden sonra alarmın yeniden kurulmasını, üyeliğin bağlantısını, görünümleri,
klavyeyi ve parmakla sayfa çevirmeyi denetler.
Sonuçlar ekran/ klasörüne yazılır.
"""
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timedelta

import websocket
from PIL import Image

P = 'com.sraatolye.dolugun'
APK = sys.argv[1]
os.makedirs('ekran', exist_ok=True)
OZET = open('ekran/ozet.txt', 'w')
hatalar = []


def yaz(s):
    print(s, flush=True)
    OZET.write(s + '\n')
    OZET.flush()


def kontrol(ad, kosul, ayrinti=''):
    yaz(('TAMAM ' if kosul else 'HATA  ') + ad + (f'  → {ayrinti}' if not kosul else ''))
    if not kosul:
        hatalar.append(ad)


def adb(*a, ikili=False):
    r = subprocess.run(['adb', *a], capture_output=True, timeout=120)
    return r.stdout if ikili else (r.stdout + r.stderr).decode('utf-8', 'replace').replace('\r', '')


def kabuk(k):
    return adb('shell', k)


def resim(ad):
    with open(f'ekran/{ad}.png', 'wb') as f:
        f.write(adb('exec-out', 'screencap', '-p', ikili=True))


def agac():
    for _ in range(4):
        kabuk('uiautomator dump /sdcard/a.xml')
        x = kabuk('cat /sdcard/a.xml')
        if '<node' in x:
            return x
        time.sleep(1)
    return ''


def dugumler(desen):
    """Metni ya da açıklaması desene uyan öğelerin orta noktaları."""
    out = []
    for n in re.findall(r'<node [^>]*>', agac()):
        m = re.search(r' text="([^"]*)"', n).group(1)
        d = re.search(r' content-desc="([^"]*)"', n).group(1)
        if re.search(desen, m) or re.search(desen, d):
            a, b, c, e = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n).groups())
            out.append(((a + c) // 2, (b + e) // 2))
    return out


def dokun(desen, bekle=1.5, n=0):
    L = dugumler(desen)
    if len(L) <= n:
        return False
    kabuk(f'input tap {L[n][0]} {L[n][1]}')
    time.sleep(bekle)
    return True


class Sayfa:
    def __init__(self):
        for _ in range(30):
            pid = kabuk(f'pidof {P}').strip()
            if pid and f'webview_devtools_remote_{pid}' in kabuk('cat /proc/net/unix'):
                break
            time.sleep(1)
        adb('forward', 'tcp:9333', f'localabstract:webview_devtools_remote_{pid}')
        for _ in range(20):
            try:
                L = json.load(urllib.request.urlopen('http://127.0.0.1:9333/json', timeout=5))
                self.ws = websocket.create_connection(L[0]['webSocketDebuggerUrl'], timeout=60, suppress_origin=True)
                break
            except Exception as e:
                hata = e
                time.sleep(1)
        else:
            raise hata
        self.no = 0
        for _ in range(40):  # sayfa açılıp dokunuşları dinlemeye başlayana kadar
            try:
                if self.js('!!window.__dolugun && document.readyState === "complete"'):
                    break
            except Exception:
                pass
            time.sleep(0.5)
        time.sleep(0.5)

    def komut(self, ad, **p):
        self.no += 1
        self.ws.send(json.dumps({'id': self.no, 'method': ad, 'params': p}))
        while True:
            m = json.loads(self.ws.recv())
            if m.get('id') == self.no:
                return m.get('result', {})

    def js(self, kod):
        r = self.komut('Runtime.evaluate', expression=kod, awaitPromise=True, returnByValue=True, userGesture=True)
        if 'exceptionDetails' in r:
            raise RuntimeError(r['exceptionDetails'])
        return r.get('result', {}).get('value')


def orta(s, secici, dx=0.5, dy=0.5):
    """Sayfadaki öğenin telefon ekranındaki yeri (sayfa bütün ekranı kaplar)."""
    r = s.js(f"(() => {{ const r = document.querySelector({json.dumps(secici)}).getBoundingClientRect(); const k = devicePixelRatio; return [(r.left + r.width * {dx}) * k, (r.top + r.height * {dy}) * k]; }})()")
    return int(r[0]), int(r[1])


def bas(s, secici, bekle=1.2, **k):
    x, y = orta(s, secici, **k)
    kabuk(f'input tap {x} {y}')
    time.sleep(bekle)


def kare(s, ad, once=False):
    """Ekran görüntüsü. Emülatör duran sayfanın son karesini bazen göstermiyor; iki kare istenir. once: ondan önceki hali de saklanır."""
    if once:
        resim(ad + '-once')
    s.js('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))')
    time.sleep(0.4)
    resim(ad)


def saat_rengi(ad, boy):
    """Ekran görüntüsünde telefonun saatinin zemine göre rengi: 'açık', 'koyu' ya da 'okunmuyor'."""
    r = Image.open(f'ekran/{ad}.png').convert('L')
    k = sorted(r.crop((int(r.width * .02), 4, int(r.width * .13), boy)).getdata())
    zemin, en_koyu, en_acik = k[len(k) // 2], k[int(len(k) * .01)], k[int(len(k) * .99)]
    return 'açık' if en_acik - zemin > 90 else 'koyu' if zemin - en_koyu > 60 else 'okunmuyor'


def olana_kadar(s, kod, sure=12):
    """Emülatör yavaştır: koşul gerçekleşene kadar bekler."""
    for _ in range(sure * 2):
        if s.js(kod):
            return True
        time.sleep(0.5)
    return False


def ac():
    kabuk(f'am start -W -n {P}/.MainActivity')
    time.sleep(3)


def onde(paket):
    return paket in kabuk("dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity'")


def widgeta_git():
    """Ana ekrana döner; widget sonraki sayfadaysa oraya kaydırır."""
    kabuk('input keyevent KEYCODE_HOME')
    time.sleep(3)
    for _ in range(3):
        if dugumler('^Matematik'):
            return
        kabuk('input swipe 900 1300 150 1300 250')
        time.sleep(2)


def bildirimler():
    return kabuk('dumpsys notification --noredact')


def alarm():
    """Sıradaki HATIRLAT alarmı var mı ve tam vaktinde mi."""
    t = kabuk('dumpsys alarm')
    with open('ekran/alarm.txt', 'w') as f:
        f.write(t)
    i = t.find(P + '.HATIRLAT')
    return t[i - 200:i + 500] if i >= 0 else ''


def main():
    kabuk('input keyevent KEYCODE_WAKEUP')
    kabuk('wm dismiss-keyguard')
    kabuk('svc power stayon true')
    kabuk('settings put global hide_error_dialogs 1')  # emülatörün kendi uygulamalarının uyarıları araya girmesin
    sdk = int(kabuk('getprop ro.build.version.sdk'))
    yaz(f'Android API {sdk}')
    kabuk('setprop persist.sys.timezone Europe/Istanbul')
    kabuk('cmd alarm set-timezone Europe/Istanbul')
    kontrol('kuruldu', 'Success' in adb('install', '-r', APK))
    adb('logcat', '-c')
    ac()
    s = Sayfa()
    kontrol('sayfa açıldı', s.js("!!window.__dolugun"))
    simdi = datetime.strptime(kabuk('date "+%Y-%m-%d %H:%M:%S"').strip(), '%Y-%m-%d %H:%M:%S')
    bugun = simdi.strftime('%Y-%m-%d')
    yaz(f'telefonun saati: {simdi}')
    sa = lambda dk: (simdi + timedelta(minutes=dk)).strftime('%H:%M')
    yakin, sonraki = sa(4), sa(34)
    satirlar = [{'id': 'a1', 'saat': sa(-60) if simdi.hour > 1 else None, 'metin': 'Yürüyüş', 'bitti': True},
                {'id': 'a2', 'saat': yakin, 'metin': 'Kitap okuma'},
                {'id': 'a3', 'saat': sonraki, 'metin': 'Matematik', 'zil': 30},
                {'id': 'a4', 'saat': None, 'metin': 'Çay molası', 'istisna': 'Misafir geldi'},
                {'id': 'a5', 'saat': sa(90) + '-' + sa(150), 'metin': 'Ders'}]
    d = {'surum': 2, 'gunler': {bugun: {'ust': [{'id': 'u1', 'metin': 'Faturayı öde'}], 'satirlar': satirlar}}, 'gorulenSurum': '1.0.6'}
    s.js(f"localStorage.setItem('dolugun', {json.dumps(json.dumps(d))}); location.reload()")
    time.sleep(3)
    s = Sayfa()

    # Görünüm: sayfa çubukların altına da çizilir, yazılar dışında kalır
    k = json.loads(s.js('DoluGunAndroid.kenarlar()'))
    kontrol('sistem çubuklarının boyu sayfaya geldi', k['ust'] >= 20 and s.js("getComputedStyle(document.documentElement).getPropertyValue('--ust-bosluk').trim()") == f"{k['ust']}px", k)
    serit = int(k['ust'] * s.js('devicePixelRatio')) - 4
    kontrol('sayfa bütün ekranı kaplıyor', abs(s.js('innerHeight * devicePixelRatio') - int(re.search(r'(\d+)x(\d+)', kabuk('wm size')).group(2))) < 4, s.js('innerHeight * devicePixelRatio'))
    kontrol('ilk görünüm Doğal, gündüz', s.js('[document.documentElement.dataset.gorunum, document.documentElement.dataset.tema].join()') == 'dogal,acik')
    yaz('WebView: ' + s.js('navigator.userAgent.match(/Chrome.([0-9.]+)/)[1]'))
    kare(s, '00-dogal')
    kontrol('Doğal gündüzde saat koyu renk', saat_rengi('00-dogal', serit) == 'koyu')
    bas(s, '#sekme [data-ekran="hafta"]')
    kontrol('parmakla sekme değişti', s.js('window.__dolugun.ui.ekran') == 'hafta')
    kare(s, '00b-hafta', once=True)
    bas(s, '#sekme [data-ekran="gun"]')
    # Klavye: yazılan satır görünür, sekmeler yer kaplamaz
    boy = s.js('innerHeight')
    bas(s, '[data-eylem="satir-ekle"] .yazi', 3)
    kabuk("input text 'Klavye%sdenemesi'")
    time.sleep(1.5)
    kare(s, '00c-klavye')
    kontrol('klavye açılınca sayfa üstünde kalır', s.js('innerHeight') < boy * 0.8, [boy, s.js('innerHeight')])
    kontrol('yazılan satır görünür', s.js('(() => { const r = document.activeElement.getBoundingClientRect(); return document.activeElement.value === "Klavye denemesi" && r.top > 60 && r.bottom <= innerHeight; })()'),
            s.js('(() => { const r = document.activeElement.getBoundingClientRect(); return [document.activeElement.value, r.top, r.bottom, innerHeight]; })()'))
    kontrol('klavyede alt boşluk kalkar', s.js("getComputedStyle(document.documentElement).getPropertyValue('--alt-bosluk').trim()") == '0px')
    kabuk('input keyevent KEYCODE_BACK')
    time.sleep(1.5)
    kontrol('klavye kapanınca sayfa eski boyunda', s.js('innerHeight') == boy, [boy, s.js('innerHeight')])
    s.js('document.activeElement.blur()')
    time.sleep(0.5)
    # Parmakla sayfa çevirme (animasyonlar açıkken)
    kabuk('settings put global animator_duration_scale 1')
    kabuk(f'am force-stop {P}')  # sayfa bu ayarı açılışta okur
    ac()
    s = Sayfa()
    # Sayfa açılır açılmaz kareleri ve dokunuşları saymaya başlar
    s.komut('Page.enable')
    s.komut('Page.addScriptToEvaluateOnNewDocument', source="""(() => { window.__olay = []; window.__kareler = [];
      for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) document.addEventListener(t, e => window.__olay.push(t.slice(7) + Math.round(e.clientX) + '@' + Math.round(performance.now())), true);
      const kare = () => { window.__kareler.push(Math.round(performance.now())); if (window.__kareler.length < 20000) requestAnimationFrame(kare); }; kare(); })()""")
    s.js(f"localStorage.setItem('dolugun', {json.dumps(json.dumps(d))}); location.reload()")
    time.sleep(9)  # açılıştan sonra kıvrılma bir kez görünmeden çizilir (HR.isit); emülatörün ekran kartı yazılımdır, uzun sürer

    def aralik():
        k = s.js('window.__kareler')
        return sorted((b - a for a, b in zip(k, k[1:])), reverse=True)
    kontrol('animasyonlar açık', s.js('!HR.kapali()'))
    yaz('açılış ve hazırlık: kare aralıkları (ms): %s' % aralik()[:8])
    s.js('window.__kareler.length = 0')
    e, b = map(int, re.search(r'(\d+)x(\d+)', kabuk('wm size')).groups())
    surukle = subprocess.Popen(['adb', 'shell', f'input swipe {int(e * .86)} {int(b * .66)} {int(e * .2)} {int(b * .6)} 2600'])
    time.sleep(1.9)
    resim('00d-sayfa-cevirme')
    surukle.wait()
    time.sleep(1.6)
    yarin = (simdi + timedelta(days=1)).strftime('%Y-%m-%d')
    kontrol('sayfa parmakla çevrildi', s.js('window.__dolugun.ui.tarih') == yarin and s.js("document.querySelectorAll('.gecis').length") == 0,
            [s.js('window.__dolugun.ui.tarih'), s.js("window.__olay.length + ': ' + window.__olay.slice(0, 4).concat('…', window.__olay.slice(-4)).join(' ')")])
    uzun = aralik()
    yaz('sayfa çevirme: %d dokunuş olayı, kare aralıkları (ms): %s' % (s.js('window.__olay.length'), uzun[:12]))
    kontrol('ilk çevirişte donma yok', uzun[0] < 1500, uzun[:4])
    s.js('window.__kareler.length = 20000')
    bas(s, '[data-eylem="bugune"]', 0.35)
    resim('00e-geri-donus')
    time.sleep(1.2)
    kontrol('bugüne dönüldü', s.js('window.__dolugun.ui.tarih') == bugun and s.js("document.querySelectorAll('.gecis').length") == 0)
    # Art arda çevirme: uygulama ayakta kalmalı
    pid = kabuk(f'pidof {P}').strip()
    for i in range(4):
        for a, c in ((.86, .2), (.14, .8)):
            kabuk(f'input swipe {int(e * a)} {int(b * .66)} {int(e * c)} {int(b * .62)} 400')
            time.sleep(1.2)
    kontrol('art arda çevirince uygulama ayakta', kabuk(f'pidof {P}').strip() == pid and s.js('window.__dolugun.ui.tarih') == bugun, s.js('window.__dolugun.ui.tarih'))
    # Sayfanın süreci kapanırsa (bellek yetmezse) uygulama kapanmaz, sayfa yeniden açılır
    alt = re.findall(r'^\S+\s+(\d+).*webview.*sandboxed_process', kabuk('ps -A'), re.M)
    kabuk('su 0 kill -9 ' + ' '.join(alt))
    time.sleep(4)
    s = Sayfa()
    kontrol('sayfa süreci kapanınca uygulama yeniden açtı', alt and kabuk(f'pidof {P}').strip() == pid and s.js("document.querySelectorAll('.satir[data-id]').length") == 5, [alt, pid, kabuk(f'pidof {P}').strip()])
    kabuk('settings put global animator_duration_scale 1')
    # Telefonun koyu teması ve Modern görünüm
    bas(s, '#ust [data-eylem="cekmece"]')
    kare(s, '00f-menu', once=True)
    bas(s, '.cekmece [data-ekran="ayarlar"]')
    olana_kadar(s, "!document.querySelector('.gecis')")
    for _ in range(3):
        bas(s, '[data-eylem="isik"][data-deger="sistem"]')
        if s.js("window.__dolugun.durum().ayarlar.tema") == 'sistem':
            break
    kontrol('“Telefona göre” seçildi', s.js("window.__dolugun.durum().ayarlar.tema") == 'sistem')
    kabuk('cmd uimode night yes')
    kontrol('telefon gece olunca defter de gece', olana_kadar(s, "DoluGunAndroid.telefonKoyu() && document.documentElement.dataset.tema === 'koyu'"))
    time.sleep(1.5)
    kare(s, '00g-gece', once=True)
    kontrol('gecede saat açık renk', saat_rengi('00g-gece', serit) == 'açık')
    kabuk('cmd uimode night no')
    kontrol('telefon gündüz olunca defter de gündüz', olana_kadar(s, "document.documentElement.dataset.tema === 'acik'"))
    time.sleep(1)
    bas(s, '.tema-karti[data-deger="modern"]', 2)
    kontrol('Modern görünüme geçildi', s.js('[document.documentElement.dataset.gorunum, document.documentElement.dataset.tema].join()') == 'modern,koyu')
    kare(s, '00h-modern-ayarlar', once=True)
    s.js('window.doluGunGeri()')
    time.sleep(1.5)
    kare(s, '00i-modern')
    kontrol('Modern lacivertte saat açık renk', saat_rengi('00i-modern', serit) == 'açık')
    kabuk('settings put global animator_duration_scale 0')
    kabuk(f'am force-stop {P}')
    adb('shell', f'am start -n {P}/.MainActivity; sleep 0.7; screencap -p /sdcard/acilis.png')
    adb('pull', '/sdcard/acilis.png', 'ekran/00j-acilis.png')
    ac()
    s = Sayfa()
    s.js(f"localStorage.setItem('dolugun', {json.dumps(json.dumps(d))}); localStorage.removeItem('dolugun.gorunum'); location.reload()")
    time.sleep(3)
    s = Sayfa()

    if os.environ.get('HIZLI'):  # yalnız görünüm denenir (yükleme iletisinde [hızlı] varsa)
        kayitlar()
        return

    # Zil ve izin
    s.js("""document.querySelector('.satir[data-id="a2"] .zil').click()""")
    time.sleep(2)
    resim('01-izin')
    if sdk >= 33:
        kontrol('bildirim izni istendi', dokun(r'^(Allow|İzin ver)$', 2))
        kontrol('izinden sonra tam vakit soruldu', s.js("(document.querySelector('.pencere')||{}).innerText || ''").startswith('Tam vaktinde'))
        resim('02-tam-vakit')
        s.js("document.querySelector('.pencere [data-cevap=\"1\"]').click()")
        time.sleep(3)
        resim('03-tam-vakit-ayari')
        kontrol('telefonun ayarı açıldı', onde('com.android.settings'))
        kabuk(f'appops set {P} SCHEDULE_EXACT_ALARM allow')
    ac()
    kontrol('izin durumu sayfada', json.loads(s.js('DoluGunAndroid.izinDurumu()')) == {'izin': True, 'kesin': True}, s.js('DoluGunAndroid.izinDurumu()'))
    a = alarm()
    kontrol('alarm kuruldu', bool(a))
    kontrol('alarm tam vaktinde', 'window=0' in a, a)
    resim('04-gunluk-plan')

    pano = '07:30 Nefes\n\nÇay içme (ığüşöç)'
    kontrol('panoya yazıp okuyor', s.js(f"DoluGunAndroid.kopyala({json.dumps(pano)}) && DoluGunAndroid.panoOku()") == pano, s.js('DoluGunAndroid.panoOku()'))

    # Üyelik bağlantısı: gerçek Firebase, olmayan hesap
    e = s.js("HS.girisYap('olmayan-deneme@ornek.com', 'deneme12345').then(() => 'girdi', e => e.code + ' ' + e.status)")
    kontrol('üyelik sunucusuna bağlanıyor', e == 'INVALID_LOGIN_CREDENTIALS 400', e)
    kontrol('Üye No hesaplanabiliyor', s.js("crypto.subtle.digest('SHA-256', new Uint8Array(3)).then(b => b.byteLength)") == 32)
    kontrol('başka adrese bağlanmaz', s.js("""new Promise(c => { const f = window.doluGunAg; window.doluGunAg = (n, d) => { window.doluGunAg = f; c(d); };
      DoluGunAndroid.ag(999, JSON.stringify({ adres: 'https://example.com/', yontem: 'GET' })); })""") == 0)

    # Widget
    s.js("DoluGunAndroid.widgetEkle()")
    time.sleep(3)
    resim('05-widget-ekle')
    kontrol('widget ekleme penceresi', dokun('(?i)^add automatically$', 3) or dokun('(?i)^add to home screen$', 3))
    widgeta_git()
    resim('06-widget')
    kontrol('widget planı gösteriyor', bool(dugumler('Kitap okuma')) and bool(dugumler('Faturayı öde')) and bool(dugumler(r'^1 / 6$')))
    n = len(dugumler('^Yapıldı$'))
    # Kutular sırayla: Faturayı öde, (Yürüyüş yapıldı), Kitap okuma, Matematik, Çay molası, Ders
    kontrol('kutuya dokunuldu', dokun('^Yapılmadı$', 3, 0))
    resim('07-widget-tik')
    kontrol('widget’ta işaretlendi', len(dugumler('^Yapıldı$')) == n + 1 and bool(dugumler(r'^2 / 6$')))
    kontrol('yazıya dokununca uygulama açılıyor', dokun('^Matematik', 3) and onde(P))
    if not onde(P):
        ac()
    # Uygulamada yapılan değişiklik (ana ekran arka plandayken) widget'ta görünmeli
    s.js("window.__dolugun.durum().gunler['%s'].ust[0].metin = 'Yeni yazı'; window.__dolugun.durum().ayarlar.tema = 'koyu'; window.doluGunOnPlan()" % bugun)
    time.sleep(1)
    widgeta_git()
    resim('07b-widget-koyu')
    kontrol('uygulamadaki değişiklik widget’ta', bool(dugumler('^Yeni yazı')) and not dugumler('^Faturayı öde'))
    s.js("window.__dolugun.durum().ayarlar.gorunum = 'modern'; window.doluGunOnPlan()")
    time.sleep(1)
    widgeta_git()
    resim('07c-widget-modern')
    kontrol('Modern görünümde widget', bool(dugumler('^Yeni yazı')) and bool(dugumler(r'^2 / 6$')))
    s.js("window.__dolugun.durum().ayarlar.modernTema = 'acik'; window.doluGunOnPlan()")
    time.sleep(1)
    widgeta_git()
    resim('07d-widget-modern-beyaz')
    s.js("window.__dolugun.durum().ayarlar.gorunum = 'dogal'; window.__dolugun.durum().ayarlar.tema = 'acik'; window.doluGunOnPlan()")
    ac()
    kontrol('tik uygulamaya geçti', s.js(f"window.__dolugun.durum().gunler['{bugun}'].ust[0].bitti") is True)

    # Bildirimler
    kabuk('input keyevent KEYCODE_HOME')
    son = time.time() + 330
    while time.time() < son and not ('Kitap okuma' in bildirimler() and 'Matematik' in bildirimler()):
        time.sleep(5)
    gelis = datetime.strptime(kabuk('date "+%Y-%m-%d %H:%M:%S"').strip(), '%Y-%m-%d %H:%M:%S')
    b = bildirimler()
    kontrol('“Zamanında” bildirimi geldi', 'Kitap okuma' in b)
    kontrol('“30 dk önce” bildirimi geldi', '30 dk sonra · ' + sonraki in b)
    kontrol('vaktinde geldi', gelis.strftime('%H:%M') == yakin and gelis.second < 25, gelis)
    kabuk('cmd statusbar expand-notifications')
    time.sleep(2)
    resim('08-bildirimler')
    kontrol('bildirime dokununca uygulama açılıyor', dokun('^Kitap okuma', 3) and onde(P))
    kabuk('cmd statusbar collapse')
    # İşaretlenince öteki bildirim kalkar
    s.js("""document.querySelector('.satir[data-id="a3"] button.kutu').click()""")
    time.sleep(2)
    kontrol('işaretlenince bildirim kalkıyor', 'pkg=' + P not in re.sub(r'(?s)Archive.*', '', kabuk(f'cmd notification list | grep {P}')) and not kabuk(f'cmd notification list | grep {P}').strip(), kabuk('cmd notification list'))

    # Genel bildirim: bir dakika sonraya
    simdi = datetime.strptime(kabuk('date "+%Y-%m-%d %H:%M:%S"').strip(), '%Y-%m-%d %H:%M:%S')
    genel = (simdi + timedelta(minutes=2)).strftime('%H:%M')
    s.js("window.__dolugun.ui.ekran = 'ayarlar'; window.doluGunOnPlan()")
    time.sleep(1)
    s.js("document.querySelector('[data-eylem=\"genel\"][data-deger=\"acik\"]').click()")
    s.js(f"(g => {{ g.value = '{genel}'; g.dispatchEvent(new Event('input', {{ bubbles: true }})); }})(document.querySelector('.saat-girdisi'))")
    time.sleep(1)
    resim('09-ayarlar')
    # Güncelleme alarmları siler; alıcı yeniden kurmalı. Uygulama açılmadan bildirim gelmeli.
    kontrol('üstüne kuruldu', 'Success' in adb('install', '-r', APK))
    time.sleep(4)
    kontrol('güncellemeden sonra alarm yeniden kuruldu', bool(alarm()))
    kabuk('input keyevent KEYCODE_HOME')
    son = time.time() + 170
    while time.time() < son and 'Gününü kontrol et!' not in kabuk('dumpsys notification --noredact'):
        time.sleep(4)
    kabuk('cmd statusbar expand-notifications')
    time.sleep(2)
    resim('10-genel-bildirim')
    kontrol('“Gününü kontrol et!” geldi', bool(dugumler('Gününü kontrol et!')))
    kabuk('cmd statusbar collapse')
    kontrol('yarının alarmı kurulu', bool(alarm()))

    # Koyu kâğıt ve gece yarısı
    ac()
    s = Sayfa()
    s.js("window.__dolugun.durum().ayarlar.tema = 'koyu'; window.doluGunOnPlan()")
    time.sleep(1)
    widgeta_git()
    resim('11-widget-koyu')
    kontrol('widget güncellemeden sonra da yerinde', bool(dugumler('^Matematik')))

    c = kabuk('logcat -d -b crash')
    with open('ekran/cokme.txt', 'w') as f:
        f.write(c)
    kontrol('çökme yok', P not in c, c[:1500])
    with open('ekran/log.txt', 'w') as f:
        f.write('\n'.join(x for x in kabuk('logcat -d').split('\n') if 'dolugun' in x.lower() or 'chromium' in x)[-200000:])


def kayitlar():
    """Sorun çıkarsa nedeni burada: çökme kaydı, uygulamanın kapanma nedenleri, uygulamayla ilgili satırlar."""
    with open('ekran/cokme.txt', 'w') as f:
        f.write(kabuk('logcat -d -b crash') + '\n\n' + kabuk(f'dumpsys activity exit-info {P}'))
    with open('ekran/log.txt', 'w') as f:
        f.write('\n'.join(x for x in kabuk('logcat -d').split('\n') if re.search(r'(?i)dolugun|chromium|cr_|DEBUG|libc|lowmemory|lmkd|RenderThread|hwui|GraphicsEnv|am_kill|am_proc', x))[-400000:])


try:
    main()
except Exception as e:
    import traceback
    yaz('HATA  deneme yarıda kaldı: ' + traceback.format_exc())
    hatalar.append(str(e))
    resim('99-son')
    kayitlar()
yaz('SONUÇ: ' + ('GEÇTİ' if not hatalar else 'BAŞARISIZ: ' + ', '.join(hatalar)))
sys.exit(1 if hatalar else 0)
