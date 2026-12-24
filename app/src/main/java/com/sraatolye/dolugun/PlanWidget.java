package com.sraatolye.dolugun;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Ana ekran widget'ı: bugünün planı, uygulamadaki gibi çizgili kâğıtta (satırları PlanWidgetServisi kurar).
 * Kutuya dokununca iş işaretlenir, yazıya ya da başlığa dokununca uygulama açılır. Gece yarısı yeni güne geçer.
 */
public class PlanWidget extends AppWidgetProvider {
    static final String DOKUN = "com.sraatolye.dolugun.WIDGET_DOKUN";
    private static final String GECE = "com.sraatolye.dolugun.WIDGET_GECE";

    @Override
    @SuppressWarnings("deprecation")
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, gorunum(c, id));
        if (Build.VERSION.SDK_INT < 31) m.notifyAppWidgetViewDataChanged(ids, R.id.widget_liste);
        geceyiKur(c);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        String e = i == null ? null : i.getAction();
        if (DOKUN.equals(e)) dokunuldu(c, i);
        else if (GECE.equals(e)) yenile(c);
        else super.onReceive(c, i);
    }

    @Override
    public void onDisabled(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(geceNiyeti(c));
    }

    static void yenile(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (m == null) return;
        int[] ids = m.getAppWidgetIds(new ComponentName(c, PlanWidget.class));
        if (ids != null && ids.length > 0) new PlanWidget().onUpdate(c, m, ids);
    }

    private static void dokunuldu(Context c, Intent i) {
        String t = i.getStringExtra("t");
        if (i.getBooleanExtra("tik", false)) {
            if (Veri.tikCevir(c, t, i.getStringExtra("a")) != null) {
                Hatirlatici.bitenleriKaldir(c);
                MainActivity.widgetDegisti();
            }
            yenile(c);
            return;
        }
        try {
            c.startActivity(MainActivity.gunuAc(c, t));
        } catch (RuntimeException e) {
            // telefon arka plandan açmaya izin vermedi; başlığa dokununca açılır
        }
    }

    @SuppressWarnings("deprecation")
    private static RemoteViews gorunum(Context c, int id) {
        JSONObject ozet = Veri.oku(c);
        boolean koyu = koyuMu(ozet);
        String t = Veri.bugun();
        Locale tr = new Locale("tr", "TR");
        Date simdi = new Date();
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.plan_widget);
        v.setInt(android.R.id.background, "setBackgroundResource", koyu ? R.drawable.widget_koyu : R.drawable.widget_acik);
        v.setTextViewText(R.id.widget_tarih, new SimpleDateFormat("d MMMM", tr).format(simdi));
        v.setTextColor(R.id.widget_tarih, murekkep(koyu));
        v.setTextViewText(R.id.widget_gun, new SimpleDateFormat("EEEE", tr).format(simdi));
        v.setTextColor(R.id.widget_gun, murekkep2(koyu));
        int[] n = Veri.say(Veri.gun(ozet, t));
        v.setTextViewText(R.id.widget_sayi, n[0] == 0 ? "" : n[1] + "/" + n[0]);
        v.setTextColor(R.id.widget_sayi, murekkep2(koyu));
        v.setInt(R.id.widget_cizgi, "setBackgroundColor", koyu ? 0xFF3D3A34 : 0xFFD2CBBC);
        v.setOnClickPendingIntent(R.id.widget_baslik, PendingIntent.getActivity(c, 2, MainActivity.gunuAc(c, t),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));

        if (Build.VERSION.SDK_INT >= 31) {
            // Satırlar widget'la birlikte gider: ana ekran arka plandayken yapılan değişiklik de eksiksiz görünür.
            PlanWidgetServisi.Satirlar s = new PlanWidgetServisi.Satirlar(c);
            s.onDataSetChanged();
            RemoteViews.RemoteCollectionItems.Builder b = new RemoteViews.RemoteCollectionItems.Builder()
                    .setHasStableIds(true).setViewTypeCount(1);
            for (int i = 0; i < s.getCount(); i++) b.addItem(s.getItemId(i), s.getViewAt(i));
            v.setRemoteAdapter(R.id.widget_liste, b.build());
        } else {
            // Adres içerikle birlikte değişir; böylece ana ekran eski satırları tutmaz.
            Intent servis = new Intent(c, PlanWidgetServisi.class);
            servis.setData(Uri.parse("dolugun://widget/" + id + "/" + t + "/" + (ozet == null ? 0 : ozet.toString().hashCode())));
            v.setRemoteAdapter(R.id.widget_liste, servis);
        }
        // Satırlar kendi bilgilerini bu niyete ekler; bunun için değişebilir olması gerekir. Hedefi yalnız bu sınıftır.
        int bayrak = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        v.setPendingIntentTemplate(R.id.widget_liste, PendingIntent.getBroadcast(c, 3, new Intent(c, PlanWidget.class).setAction(DOKUN), bayrak));
        return v;
    }

    static boolean koyuMu(JSONObject ozet) {
        return ozet != null && "koyu".equals(ozet.optString("tema"));
    }

    static int murekkep(boolean koyu) {
        return koyu ? 0xFFECE8DF : 0xFF23221F;
    }

    static int murekkep2(boolean koyu) {
        return koyu ? 0xFFB4AFA4 : 0xFF5F5B52;
    }

    static int silik(boolean koyu) {
        return koyu ? 0xFF6F6B62 : 0xFFAAA598;
    }

    private static PendingIntent geceNiyeti(Context c) {
        return PendingIntent.getBroadcast(c, 4, new Intent(c, PlanWidget.class).setAction(GECE),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Gece yarısından hemen sonra yeni güne geçilir; telefon uyandırılmaz, ekran açılınca yenilenir. */
    private static void geceyiKur(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.set(AlarmManager.RTC, Veri.saatAni("00:00", 1) + 1000, geceNiyeti(c));
    }
}
