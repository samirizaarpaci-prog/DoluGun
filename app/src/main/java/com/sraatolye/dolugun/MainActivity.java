package com.sraatolye.dolugun;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * DoluGün uygulamasının Android kabuğu.
 * Uygulamanın kendisi app/src/main/assets/index.html sayfasıdır; bu sınıf onu tam ekran açar, geri tuşunu sayfaya iletir
 * ve sayfanın istediği telefon işlerini yapar: sistem çubuklarının rengi, dokunma titreşimi, yedek dosyası kaydetme ve açma,
 * bildirimler (Hatirlatici), ana ekran widget'ı (PlanWidget), isteğe bağlı üyeliğin istekleri (Ag).
 * Planlar yalnız telefonda durur; internet yalnız üyelik için kullanılır.
 */
public class MainActivity extends Activity {
    private static final String SAYFA = "file:///android_asset/index.html";
    private static final int YEDEK_KAYDET = 61;
    private static final int YEDEK_AC = 62;
    private static final int IZIN = 63;
    private static final String BILDIRIM_IZNI = "android.permission.POST_NOTIFICATIONS";
    private static final String GUN = "gun";
    private static final int EN_BUYUK_YEDEK = 30 * 1024 * 1024;

    private WebView web;
    private FrameLayout kok;
    private String bekleyenYedek;
    private boolean ustAcik; // saat şeridindeki simgeler açık renk mi (koyu zeminde)
    private boolean altAcik; // alttaki gezinme çubuğundakiler
    private int zemin;
    private volatile int kenarUst; // sistem çubuklarının boyu (CSS pikseli); sayfa altlarına da çizilir
    private volatile int kenarAlt;
    private volatile String acilisGunu;
    private boolean onde;
    private final ExecutorService ag = Executors.newSingleThreadExecutor();
    private static WeakReference<MainActivity> acik = new WeakReference<>(null);

    /** Uygulamayı o günün planıyla açan niyet (bildirimden ve widget'tan). */
    static Intent gunuAc(Context c, String gun) {
        return new Intent(c, MainActivity.class).putExtra(GUN, gun)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    }

    /** Widget'ta tik atıldı: uygulama o sırada ekrandaysa (bölünmüş ekran) sayfa da yenilenir. */
    static void widgetDegisti() {
        MainActivity a = acik.get();
        if (a != null && a.onde) a.js("window.doluGunOnPlan && window.doluGunOnPlan()");
    }

    private void acilisGunuAl(Intent i) {
        String g = i == null ? null : i.getStringExtra(GUN);
        if (g != null && g.matches("\\d{4}-\\d{2}-\\d{2}")) acilisGunu = g;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        acilisGunuAl(i);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        acik = new WeakReference<>(this);
        if (savedInstanceState == null) acilisGunuAl(getIntent());
        SharedPreferences t = tercihler();
        boolean koyu = t.getBoolean("koyu", false); // 1.0.9 ve öncesi
        zemin = t.getInt("zemin", getColor(koyu ? R.color.gece : R.color.kagit));
        ustAcik = t.getBoolean("ustAcik", koyu);
        altAcik = t.getBoolean("altAcik", koyu);
        kenarUst = t.getInt("kenarUst", 0);
        kenarAlt = t.getInt("kenarAlt", 0);
        kok = new FrameLayout(this);
        web = new WebView(this);
        kok.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(kok);

        cubuklariAyarla(kok);
        renkleriUygula();
        sayfayiAyarla();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::geri);
        }
        web.loadUrl(SAYFA);
    }

    private SharedPreferences tercihler() {
        return getSharedPreferences("dolugun", MODE_PRIVATE);
    }

    /** Ekran kenardan kenara çizilir; klavye açılınca sayfa onun üstünde kalır. */
    @SuppressWarnings("deprecation")
    private void cubuklariAyarla(View kokGorunum) {
        Window w = getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) {
            w.setStatusBarContrastEnforced(false);
            w.setNavigationBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
        kokGorunum.setOnApplyWindowInsetsListener((v, insets) -> {
            int sol, ust, sag, alt, klavye;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets s = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                sol = s.left;
                ust = s.top;
                sag = s.right;
                alt = s.bottom;
                klavye = insets.getInsets(WindowInsets.Type.ime()).bottom;
            } else {
                sol = insets.getSystemWindowInsetLeft();
                ust = insets.getSystemWindowInsetTop();
                sag = insets.getSystemWindowInsetRight();
                alt = insets.getStableInsetBottom();
                klavye = insets.getSystemWindowInsetBottom();
            }
            boolean klavyeAcik = klavye > alt;
            v.setPadding(sol, 0, sag, klavyeAcik ? klavye : 0);
            kenarSoyle(ust, klavyeAcik ? 0 : alt, klavyeAcik);
            return insets;
        });
    }

    /** Sayfa, saat şeridinin ve gezinme çubuğunun altına da çizilir; yazılar onların dışında kalsın diye boyları sayfaya söylenir. */
    private void kenarSoyle(int ust, int alt, boolean gecici) {
        float y = getResources().getDisplayMetrics().density;
        int u = Math.round(ust / y);
        int a = Math.round(alt / y);
        if (u == kenarUst && a == kenarAlt) return;
        kenarUst = u;
        kenarAlt = a;
        if (!gecici) tercihler().edit().putInt("kenarUst", u).putInt("kenarAlt", a).apply();
        js("window.doluGunKenar && window.doluGunKenar(" + u + "," + a + ")");
    }

    /** Açılışta görünen zemin rengi ve sistem çubuklarındaki simgelerin rengi (açık zeminde koyu simge, koyu zeminde açık simge). */
    @SuppressWarnings("deprecation")
    private void renkleriUygula() {
        kok.setBackgroundColor(zemin);
        web.setBackgroundColor(zemin);
        getWindow().getDecorView().setBackgroundColor(zemin);
        int bayrak = Build.VERSION.SDK_INT >= 30 ? 0 : View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
        if (!ustAcik) bayrak |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (!altAcik) bayrak |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        getWindow().getDecorView().setSystemUiVisibility(bayrak); // Android 11'de yenisi (aşağıdaki) tek başına yetmiyor
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                int ust = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS;
                int alt = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance((ustAcik ? 0 : ust) | (altAcik ? 0 : alt), ust | alt);
            }
        }
    }

    /** Android 12 ve sonrası: uygulama bir daha açılırken görünen ekran da seçilen görünümün renginde olsun. */
    private void acilisTemasi() {
        if (Build.VERSION.SDK_INT < 31) return;
        int tema = zemin == getColor(R.color.gece) ? R.style.Theme_DoluGun_Gece
                : zemin == getColor(R.color.lacivert) ? R.style.Theme_DoluGun_Lacivert
                : zemin == getColor(R.color.beyaz) ? R.style.Theme_DoluGun_Beyaz : R.style.Theme_DoluGun;
        getSplashScreen().setSplashScreenTheme(tema);
    }

    /** Telefon gündüz ya da gece temasına geçti: "Telefona göre" seçiliyse sayfa da geçer. */
    @Override
    public void onConfigurationChanged(Configuration yeni) {
        super.onConfigurationChanged(yeni);
        js("window.doluGunTema && window.doluGunTema()");
    }

    private void sayfayiAyarla() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // kayıtlar bu depoda (localStorage) tutulur
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100); // yazı boyutu uygulamanın kendi ayarından gelir; çizgiler kaymasın
        s.setMediaPlaybackRequiresUserGesture(false); // taş sesi: ses aygıtı parmak değer değmez açılsın, ses gecikmesin
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true); // yalnız deneme paketinde
        s.setUserAgentString(s.getUserAgentString() + " DoluGunApp");
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setDefaultFocusHighlightEnabled(false); // klavye bağlıyken telefon bütün sayfayı karartmasın
        web.addJavascriptInterface(new Kopru(), "DoluGunAndroid");
        web.setWebViewClient(new WebViewClient() {
            /** Sayfanın süreci kapandı (bellek yetmedi): uygulama kapanmaz, sayfa yeniden açılır. Kayıtlar durur. */
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail ayrinti) {
                if (view == web) {
                    kok.removeView(web);
                    web.destroy();
                    web = null;
                    recreate();
                }
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest istek) {
                Uri u = istek.getUrl();
                if ("file".equals(u.getScheme())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u)); // dış bağlantılar tarayıcıda açılır
                } catch (Exception e) {
                    // açacak uygulama yok
                }
                return true;
            }
        });
    }

    /** Geri tuşu: açık pencereyi, menüyü ya da alt ekranı kapatır; başka günden bugüne döner; yoksa uygulamayı arka plana alır. */
    private void geri() {
        if (web == null) {
            moveTaskToBack(true);
            return;
        }
        web.evaluateJavascript("(window.doluGunGeri && window.doluGunGeri()) ? 1 : 0", sonuc -> {
            if (!"1".equals(sonuc)) moveTaskToBack(true);
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        geri(); // Android 12 ve öncesi
    }

    @Override
    protected void onPause() {
        onde = false;
        if (web != null) {
            // Son değişiklikler widget'a ve bildirimlere geçsin; sayfa bundan sonra uyur.
            web.evaluateJavascript("window.doluGunArkaPlan && window.doluGunArkaPlan()", s -> {
                if (web != null && !onde) web.onPause();
            });
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        onde = true;
        if (web != null) {
            web.onResume();
            js("window.doluGunOnPlan && window.doluGunOnPlan()");
        }
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.removeJavascriptInterface("DoluGunAndroid");
            web.destroy();
            web = null;
        }
        ag.shutdown();
        super.onDestroy();
    }

    private void js(String kod) {
        if (web != null) web.evaluateJavascript(kod, null);
    }

    // ───────────── Bildirim izni ve widget ─────────────

    /** İzin penceresini açar; daha önce kesin "hayır" denmişse telefonun bildirim ayarlarını açar. */
    private void izinIste() {
        if (Hatirlatici.izinVar(this)) {
            izinSonucu();
            return;
        }
        boolean soruldu = tercihler().getBoolean("izinSoruldu", false);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(BILDIRIM_IZNI) != PackageManager.PERMISSION_GRANTED
                && (!soruldu || shouldShowRequestPermissionRationale(BILDIRIM_IZNI))) {
            tercihler().edit().putBoolean("izinSoruldu", true).apply();
            requestPermissions(new String[]{BILDIRIM_IZNI}, IZIN);
        } else {
            ayarAc(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
        }
    }

    @Override
    public void onRequestPermissionsResult(int kod, String[] izinler, int[] sonuclar) {
        super.onRequestPermissionsResult(kod, izinler, sonuclar);
        if (kod == IZIN) izinSonucu();
    }

    private void izinSonucu() {
        js("window.doluGunIzin && window.doluGunIzin(" + Hatirlatici.izinVar(this) + ")");
    }

    private void ayarAc(Intent i) {
        try {
            startActivity(i);
        } catch (Exception e) {
            try {
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
            } catch (Exception e2) {
                // ayar ekranı açılamadı
            }
        }
    }

    // ───────────── Yedek dosyası ─────────────

    private void yedekKaydetBaslat(String json, String ad) {
        bekleyenYedek = json;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("application/json")
                .putExtra(Intent.EXTRA_TITLE, ad);
        try {
            startActivityForResult(i, YEDEK_KAYDET);
        } catch (Exception e) {
            bekleyenYedek = null;
            js("window.doluGunYedekSonuc && window.doluGunYedekSonuc('acilamadi')");
        }
    }

    private void yedekAcBaslat() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("*/*");
        try {
            startActivityForResult(i, YEDEK_AC);
        } catch (Exception e) {
            js("window.doluGunYedekSonuc && window.doluGunYedekSonuc('acilamadi')");
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    protected void onActivityResult(int kod, int sonuc, Intent veri) {
        super.onActivityResult(kod, sonuc, veri);
        Uri u = (sonuc == RESULT_OK && veri != null) ? veri.getData() : null;
        if (kod == YEDEK_KAYDET) {
            String metin = bekleyenYedek;
            bekleyenYedek = null;
            if (u == null || metin == null) return;
            try (OutputStream o = yazmakIcinAc(u)) {
                o.write(metin.getBytes(StandardCharsets.UTF_8));
                o.flush();
                js("window.doluGunYedekSonuc && window.doluGunYedekSonuc('kaydedildi')");
            } catch (Exception e) {
                js("window.doluGunYedekSonuc && window.doluGunYedekSonuc('hata')");
            }
        } else if (kod == YEDEK_AC) {
            if (u == null) return;
            try (InputStream in = getContentResolver().openInputStream(u)) {
                if (in == null) throw new IllegalStateException("akış yok");
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                byte[] tampon = new byte[16384];
                int n;
                int toplam = 0;
                while ((n = in.read(tampon)) > 0) {
                    toplam += n;
                    if (toplam > EN_BUYUK_YEDEK) throw new IllegalStateException("çok büyük");
                    b.write(tampon, 0, n);
                }
                String metin = new String(b.toByteArray(), StandardCharsets.UTF_8);
                js("window.doluGunYedekGeldi && window.doluGunYedekGeldi(" + JSONObject.quote(metin) + ")");
            } catch (Exception e) {
                js("window.doluGunYedekSonuc && window.doluGunYedekSonuc('okunamadi')");
            }
        }
    }

    private OutputStream yazmakIcinAc(Uri u) throws Exception {
        OutputStream o;
        try {
            o = getContentResolver().openOutputStream(u, "wt");
        } catch (Exception e) {
            o = getContentResolver().openOutputStream(u, "w");
        }
        if (o == null) throw new IllegalStateException("yazılamadı");
        return o;
    }

    @SuppressWarnings("deprecation")
    private String surumAdi() {
        try {
            PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0);
            return p.versionName == null ? "" : p.versionName;
        } catch (Exception e) {
            return "";
        }
    }

    /** Sayfanın çağırdığı köprü (sayfada window.DoluGunAndroid). Bu metotlar ayrı bir iş parçacığında çalışır. */
    private class Kopru {
        @JavascriptInterface
        public String surum() {
            return surumAdi();
        }

        /** Sistem çubuklarındaki simgeler açık renk mi, açılışta görünen zemin ne (#rrggbb): seçilen görünüme uyar. */
        @JavascriptInterface
        public void cubuklar(boolean ust, boolean alt, String renk) {
            int r;
            try {
                r = Color.parseColor(renk);
            } catch (IllegalArgumentException e) {
                return;
            }
            runOnUiThread(() -> {
                ustAcik = ust;
                altAcik = alt;
                zemin = r;
                tercihler().edit().putBoolean("ustAcik", ust).putBoolean("altAcik", alt).putInt("zemin", r).apply();
                if (kok != null && web != null) renkleriUygula();
                acilisTemasi();
            });
        }

        /** Saat şeridinin ve gezinme çubuğunun boyu (CSS pikseli). */
        @JavascriptInterface
        public String kenarlar() {
            return "{\"ust\":" + kenarUst + ",\"alt\":" + kenarAlt + "}";
        }

        /** Telefon koyu temada mı. */
        @JavascriptInterface
        public boolean telefonKoyu() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        }

        /** Hafif dokunma titreşimi (telefonun dokunma geri bildirimi ayarına uyar). */
        @JavascriptInterface
        public void titret(String tur) {
            runOnUiThread(() -> {
                if (web == null) return;
                int t = "uzun".equals(tur) ? HapticFeedbackConstants.LONG_PRESS
                        : Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.VIRTUAL_KEY;
                web.performHapticFeedback(t);
            });
        }

        /** Telefonun yazı boyutu ölçeği: ilk açılışta uygulamanın yazı boyutu buna göre seçilir. */
        @JavascriptInterface
        public String yaziOlcegi() {
            return String.valueOf(getResources().getConfiguration().fontScale);
        }

        @JavascriptInterface
        public void yedekKaydet(String json, String ad) {
            runOnUiThread(() -> yedekKaydetBaslat(json, ad));
        }

        /** Planın özeti değişti: bildirimler yeniden kurulur, widget yenilenir. */
        @JavascriptInterface
        public void telefonVerisi(String json) {
            Hatirlatici.yeniOzet(getApplicationContext(), json);
            PlanWidget.yenile(getApplicationContext());
        }

        /** Widget'ta atılmış, sayfanın henüz almadığı tikler. */
        @JavascriptInterface
        public String widgetIsleri() {
            return Veri.isleriAl(getApplicationContext());
        }

        /** Bildirimden ya da widget'tan gelindiyse açılacak gün; bir kez verilir. */
        @JavascriptInterface
        public String acilisGunu() {
            String g = acilisGunu;
            acilisGunu = null;
            return g == null ? "" : g;
        }

        @JavascriptInterface
        public String izinDurumu() {
            return "{\"izin\":" + Hatirlatici.izinVar(MainActivity.this) + ",\"kesin\":" + Hatirlatici.kesinVar(MainActivity.this) + "}";
        }

        @JavascriptInterface
        public void izinIste() {
            runOnUiThread(MainActivity.this::izinIste);
        }

        /** Telefonun "Alarmlar ve hatırlatıcılar" ayarı: bildirim dakikası dakikasına gelsin (Android 12 ve sonrası). */
        @JavascriptInterface
        public void kesinAyari() {
            if (Build.VERSION.SDK_INT < 31) return;
            runOnUiThread(() -> ayarAc(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()))));
        }

        /** Ana ekrana widget eklemeyi önerir. Ana ekran bunu desteklemiyorsa false. */
        @JavascriptInterface
        public boolean widgetEkle() {
            AppWidgetManager m = getSystemService(AppWidgetManager.class);
            return m != null && m.isRequestPinAppWidgetSupported()
                    && m.requestPinAppWidget(new ComponentName(MainActivity.this, PlanWidget.class), null, null);
        }

        /** Üyelik isteği; cevabı window.doluGunAg(no, durum, govde) ile döner. */
        @JavascriptInterface
        public void ag(int no, String json) {
            if (ag.isShutdown()) return;
            ag.execute(() -> Ag.iste(json, (durum, govde) ->
                    runOnUiThread(() -> js("window.doluGunAg(" + no + "," + durum + "," + JSONObject.quote(govde) + ")"))));
        }

        @JavascriptInterface
        public boolean kopyala(String metin) {
            ClipboardManager p = getSystemService(ClipboardManager.class);
            if (p == null) return false;
            p.setPrimaryClip(ClipData.newPlainText("DoluGün", metin));
            return true;
        }

        /** Panodaki yazı; yazı yoksa boş. */
        @JavascriptInterface
        public String panoOku() {
            ClipboardManager p = getSystemService(ClipboardManager.class);
            ClipData d = p == null ? null : p.getPrimaryClip();
            if (d == null) return "";
            for (int i = 0; i < d.getItemCount(); i++) {
                CharSequence m = d.getItemAt(i).getText();
                if (m != null && m.length() > 0) return m.toString();
            }
            return "";
        }

        @JavascriptInterface
        public void yedekAc() {
            runOnUiThread(MainActivity.this::yedekAcBaslat);
        }
    }
}
