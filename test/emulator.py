"""DoluGün'ü Android emülatöründe dener (.github/workflows/deneme.yml çalıştırır): python3 test/emulator.py <deneme.apk>

Sayfaya deneme paketinin WebView hata ayıklama kapısından bağlanır. Bildirim iznini, kurulan alarmı, gelen bildirimleri, bildirime
dokununca açılan günü, widget'ı (ekleme, tik, açma), güncellemeden sonra alarmın yeniden kurulmasını ve üyeliğin bağlantısını denetler.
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

    def js(self, kod):
        self.no += 1
        self.ws.send(json.dumps({'id': self.no, 'method': 'Runtime.evaluate', 'params': {'expression': kod, 'awaitPromise': True, 'returnByValue': True, 'userGesture': True}}))
        while True:
            m = json.loads(self.ws.recv())
            if m.get('id') == self.no:
                r = m.get('result', {})
                if 'exceptionDetails' in r:
                    raise RuntimeError(r['exceptionDetails'])
                return r.get('result', {}).get('value')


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
    kontrol('widget planı gösteriyor', bool(dugumler('Kitap okuma')) and bool(dugumler('Faturayı öde')) and bool(dugumler(r'^1/6$')))
    n = len(dugumler('^Yapıldı$'))
    # Kutular sırayla: Faturayı öde, (Yürüyüş yapıldı), Kitap okuma, Matematik, Çay molası, Ders
    kontrol('kutuya dokunuldu', dokun('^Yapılmadı$', 3, 0))
    resim('07-widget-tik')
    kontrol('widget’ta işaretlendi', len(dugumler('^Yapıldı$')) == n + 1 and bool(dugumler(r'^2/6$')))
    kontrol('yazıya dokununca uygulama açılıyor', dokun('^Matematik', 3) and onde(P))
    if not onde(P):
        ac()
    # Uygulamada yapılan değişiklik (ana ekran arka plandayken) widget'ta görünmeli
    s.js("window.__dolugun.durum().gunler['%s'].ust[0].metin = 'Yeni yazı'; window.__dolugun.durum().ayarlar.tema = 'koyu'; window.doluGunOnPlan()" % bugun)
    time.sleep(1)
    widgeta_git()
    resim('07b-widget-koyu')
    kontrol('uygulamadaki değişiklik widget’ta', bool(dugumler('^Yeni yazı')) and not dugumler('^Faturayı öde'))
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


try:
    main()
except Exception as e:
    import traceback
    yaz('HATA  deneme yarıda kaldı: ' + traceback.format_exc())
    hatalar.append(str(e))
    resim('99-son')
yaz('SONUÇ: ' + ('GEÇTİ' if not hatalar else 'BAŞARISIZ: ' + ', '.join(hatalar)))
sys.exit(1 if hatalar else 0)
