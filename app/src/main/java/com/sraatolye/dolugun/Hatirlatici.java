package com.sraatolye.dolugun;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Bildirimler: zili açık işler ("Zamanında" ya da "… dk önce") ve her gün gelen "Gününü kontrol et!".
 * Telefona yalnız sıradaki bildirimin alarmı kurulur; çalınca zamanı gelenler gösterilir ve bir sonraki kurulur.
 * "son": en son bakılan an. Bundan önceki bildirimler gösterilmiştir ya da geçmiştir.
 */
final class Hatirlatici {
    static final String EYLEM = "com.sraatolye.dolugun.HATIRLAT";
    private static final String IS_KANALI = "is";
    private static final String GENEL_KANALI = "genel";
    private static final String GENEL_ETIKET = "genel";
    private static final String SON = "sonBakilan";
    private static final int NO = 1;
    /** Telefon kapalıyken geçmiş bildirim en çok bu kadar gecikmeyle gösterilir. */
    private static final long EN_COK_GECIKME = 60 * 60000L;

    private Hatirlatici() {
    }

    /** Sayfadan yeni özet geldi: eski özetin vakti gelmiş bildirimleri kaçmasın diye önce onlara bakılır. */
    static synchronized void yeniOzet(Context c, String json) {
        goster(c, Veri.oku(c));
        if (!Veri.yaz(c, json)) return;
        kur(c);
        bitenleriKaldir(c);
    }

    /** Alarm çaldı, telefon açıldı, saat ya da izin değişti. */
    static synchronized void bak(Context c) {
        goster(c, Veri.oku(c));
        kur(c);
    }

    private static void goster(Context c, JSONObject ozet) {
        long simdi = System.currentTimeMillis();
        long son = Veri.tercihler(c).getLong(SON, simdi);
        Veri.tercihler(c).edit().putLong(SON, simdi).apply();
        if (ozet == null || son >= simdi) return;
        long enEski = Math.max(son, simdi - EN_COK_GECIKME);
        JSONArray l = ozet.optJSONArray("bildirimler");
        for (int i = 0; l != null && i < l.length(); i++) {
            JSONObject b = l.optJSONObject(i);
            if (b == null) continue;
            long z = Veri.an(b.optString("z"));
            if (z > simdi) break; // liste zamana göre sıralı
            if (z <= enEski) continue;
            JSONObject is = Veri.isBul(Veri.gun(ozet, b.optString("t")), b.optString("a"));
            if (is != null && is.optBoolean("b")) continue; // iş çoktan bitti
            isBildirimi(c, b, z, simdi);
        }
        JSONObject genel = ozet.optJSONObject("genel");
        if (genel != null && genel.optBoolean("acik")) {
            for (int kay = -1; kay <= 0; kay++) {
                long z = Veri.saatAni(genel.optString("saat"), kay);
                if (z > enEski && z <= simdi) genelBildirim(c, ozet);
            }
        }
    }

    /** Sıradaki bildirimin alarmını kurar; bildirim yoksa alarmı kaldırır. */
    private static void kur(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        long simdi = System.currentTimeMillis();
        long sirada = Long.MAX_VALUE;
        JSONObject ozet = Veri.oku(c);
        if (ozet != null) {
            JSONArray l = ozet.optJSONArray("bildirimler");
            for (int i = 0; l != null && i < l.length(); i++) {
                JSONObject b = l.optJSONObject(i);
                long z = b == null ? -1 : Veri.an(b.optString("z"));
                if (z > simdi) {
                    sirada = z;
                    break;
                }
            }
            JSONObject genel = ozet.optJSONObject("genel");
            if (genel != null && genel.optBoolean("acik")) {
                long z = Veri.saatAni(genel.optString("saat"), 0);
                sirada = Math.min(sirada, z > simdi ? z : Veri.saatAni(genel.optString("saat"), 1));
            }
        }
        PendingIntent pi = PendingIntent.getBroadcast(c, NO, new Intent(c, Alici.class).setAction(EYLEM),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (sirada == Long.MAX_VALUE) {
            am.cancel(pi);
            return;
        }
        try {
            if (kesinVar(c)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, sirada, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, sirada, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, sirada, pi);
        }
    }

    /** Android 12 ve sonrasında "Alarmlar ve hatırlatıcılar" izni açıksa bildirim tam vaktinde gelir. */
    static boolean kesinVar(Context c) {
        if (Build.VERSION.SDK_INT < 31) return true;
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        return am != null && am.canScheduleExactAlarms();
    }

    static boolean izinVar(Context c) {
        if (Build.VERSION.SDK_INT >= 33
                && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
            return false;
        }
        NotificationManager nm = yonetici(c);
        return nm == null || nm.areNotificationsEnabled();
    }

    private static NotificationManager yonetici(Context c) {
        return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    }

    /** İşaretlenen işin ekranda bekleyen bildirimi kalkar. */
    static void bitenleriKaldir(Context c) {
        NotificationManager nm = yonetici(c);
        JSONObject ozet = Veri.oku(c);
        if (nm == null || ozet == null) return;
        for (StatusBarNotification s : nm.getActiveNotifications()) {
            String e = s.getTag();
            int i = e == null ? -1 : e.indexOf('|');
            if (i < 0) continue;
            JSONObject is = Veri.isBul(Veri.gun(ozet, e.substring(0, i)), e.substring(i + 1));
            if (is != null && is.optBoolean("b")) nm.cancel(e, NO);
        }
    }

    private static void isBildirimi(Context c, JSONObject b, long z, long simdi) {
        long kalan = Math.round((z + b.optInt("d") * 60000L - simdi) / 60000.0);
        String saat = b.optString("h");
        String metin = kalan >= 60 ? kalan / 60 + " sa" + (kalan % 60 == 0 ? "" : " " + kalan % 60 + " dk") + " sonra · " + saat
                : kalan >= 1 ? kalan + " dk sonra · " + saat : saat;
        bildir(c, IS_KANALI, b.optString("t") + "|" + b.optString("a"), b.optString("t"), b.optString("m"), metin);
    }

    private static void genelBildirim(Context c, JSONObject ozet) {
        String t = Veri.bugun();
        int[] n = Veri.say(Veri.gun(ozet, t));
        String metin = n[0] == 0 ? "Bugün için henüz plan yok."
                : n[1] == n[0] ? "Bugünün bütün işleri bitti."
                : n[1] == 0 ? "Bugün " + n[0] + " iş var." : "Bugün " + n[0] + " iş var, " + n[1] + " tanesi bitti.";
        bildir(c, GENEL_KANALI, GENEL_ETIKET, t, "Gününü kontrol et!", metin);
    }

    private static void bildir(Context c, String kanal, String etiket, String gun, String baslik, String metin) {
        NotificationManager nm = yonetici(c);
        if (nm == null || !izinVar(c)) return;
        NotificationChannel k = new NotificationChannel(kanal, IS_KANALI.equals(kanal) ? "İş bildirimleri" : "Genel bildirim",
                NotificationManager.IMPORTANCE_HIGH);
        k.setDescription(IS_KANALI.equals(kanal) ? "Zilini açtığın işlerin bildirimi." : "Her gün seçtiğin saatte “Gününü kontrol et!”");
        nm.createNotificationChannel(k);
        PendingIntent ac = PendingIntent.getActivity(c, etiket.hashCode(), MainActivity.gunuAc(c, gun),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        nm.notify(etiket, NO, new Notification.Builder(c, kanal)
                .setSmallIcon(R.drawable.ic_bildirim)
                .setColor(0xFFCF3A2C)
                .setContentTitle(baslik)
                .setContentText(metin)
                .setContentIntent(ac)
                .setAutoCancel(true)
                .setCategory(Notification.CATEGORY_REMINDER)
                .setShowWhen(true)
                .build());
    }
}
