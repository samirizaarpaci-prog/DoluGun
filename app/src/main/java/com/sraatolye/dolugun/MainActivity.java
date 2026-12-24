package com.sraatolye.dolugun;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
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
import java.nio.charset.StandardCharsets;

/**
 * DoluGün uygulamasının Android kabuğu.
 * Uygulamanın kendisi app/src/main/assets/index.html sayfasıdır; bu sınıf onu tam ekran açar, geri tuşunu sayfaya iletir
 * ve sayfanın istediği telefon işlerini yapar: sistem çubuklarının rengi, dokunma titreşimi, yedek dosyası kaydetme ve açma.
 * Uygulamanın hiçbir izni yoktur (internet de yok); kayıtlar yalnız telefonda durur.
 */
public class MainActivity extends Activity {
    private static final String SAYFA = "file:///android_asset/index.html";
    private static final int YEDEK_KAYDET = 61;
    private static final int YEDEK_AC = 62;
    private static final int ACIK_KAGIT = 0xFFFBF9F3;
    private static final int KOYU_KAGIT = 0xFF1C1B19;
    private static final int EN_BUYUK_YEDEK = 30 * 1024 * 1024;

    private WebView web;
    private FrameLayout kok;
    private String bekleyenYedek;
    private boolean koyu;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        koyu = tercihler().getBoolean("koyu", false);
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

    /** Ekran kenardan kenara çizilir; içerik durum çubuğu, gezinme çubuğu ve klavye kadar içeride durur. */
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
            int sol, ust, sag, alt;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets s = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets k = insets.getInsets(WindowInsets.Type.ime());
                sol = s.left;
                ust = s.top;
                sag = s.right;
                alt = Math.max(s.bottom, k.bottom);
            } else {
                sol = insets.getSystemWindowInsetLeft();
                ust = insets.getSystemWindowInsetTop();
                sag = insets.getSystemWindowInsetRight();
                alt = insets.getSystemWindowInsetBottom();
            }
            v.setPadding(sol, ust, sag, alt);
            return insets;
        });
    }

    /** Kâğıt rengi ve sistem çubuklarındaki simgelerin rengi (açık kâğıtta koyu simge, koyu kâğıtta açık simge). */
    @SuppressWarnings("deprecation")
    private void renkleriUygula() {
        int zemin = koyu ? KOYU_KAGIT : ACIK_KAGIT;
        kok.setBackgroundColor(zemin);
        web.setBackgroundColor(zemin);
        getWindow().getDecorView().setBackgroundColor(zemin);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                int acikCubuk = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(koyu ? 0 : acikCubuk, acikCubuk);
            }
        } else {
            int bayrak = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
            if (!koyu) bayrak |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            getWindow().getDecorView().setSystemUiVisibility(bayrak);
        }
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
        s.setUserAgentString(s.getUserAgentString() + " DoluGunApp");
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.addJavascriptInterface(new Kopru(), "DoluGunAndroid");
        web.setWebViewClient(new WebViewClient() {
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
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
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
        super.onDestroy();
    }

    private void js(String kod) {
        if (web != null) web.evaluateJavascript(kod, null);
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

        /** Açık ya da koyu kâğıt: sistem çubuklarının simge rengi ve açılış rengi buna uyar. */
        @JavascriptInterface
        public void sistemTemasi(boolean k) {
            runOnUiThread(() -> {
                if (koyu != k) {
                    koyu = k;
                    tercihler().edit().putBoolean("koyu", k).apply();
                }
                if (kok != null && web != null) renkleriUygula();
            });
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

        @JavascriptInterface
        public void yedekAc() {
            runOnUiThread(MainActivity.this::yedekAcBaslat);
        }
    }
}
