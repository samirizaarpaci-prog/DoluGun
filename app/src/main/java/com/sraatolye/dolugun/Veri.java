package com.sraatolye.dolugun;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * Sayfanın telefona verdiği özet (cekirdek.js, telefonOzeti): önümüzdeki günlerin planı, bildirimler, tema, genel bildirim.
 * Asıl kayıt sayfadadır; widget'ta atılan tik burada hemen görünür ve "isler" listesinde sayfanın almasını bekler.
 */
final class Veri {
    private static final String OZET = "ozet";
    private static final String ISLER = "widgetIsleri";

    private Veri() {
    }

    static SharedPreferences tercihler(Context c) {
        return c.getSharedPreferences("dolugun", Context.MODE_PRIVATE);
    }

    static synchronized boolean yaz(Context c, String json) {
        try {
            new JSONObject(json);
        } catch (JSONException e) {
            return false;
        }
        tercihler(c).edit().putString(OZET, json).apply();
        return true;
    }

    /** Özet; uygulama güncellemeden sonra hiç açılmadıysa null. */
    static synchronized JSONObject oku(Context c) {
        String s = tercihler(c).getString(OZET, null);
        if (s == null) return null;
        try {
            return new JSONObject(s);
        } catch (JSONException e) {
            return null;
        }
    }

    static JSONObject gun(JSONObject ozet, String t) {
        JSONObject g = ozet == null ? null : ozet.optJSONObject("gunler");
        return g == null ? null : g.optJSONObject(t);
    }

    /** O günün kimliği a olan işi (üstteki işler ya da tablo). */
    static JSONObject isBul(JSONObject gun, String a) {
        if (gun == null || a == null) return null;
        for (String liste : new String[]{"u", "s"}) {
            JSONArray l = gun.optJSONArray(liste);
            for (int i = 0; l != null && i < l.length(); i++) {
                JSONObject o = l.optJSONObject(i);
                if (o != null && a.equals(o.optString("a"))) return o;
            }
        }
        return null;
    }

    /** { toplam, biten }: not satırları ve boşluklar sayılmaz. */
    static int[] say(JSONObject gun) {
        int[] n = {0, 0};
        if (gun == null) return n;
        for (String liste : new String[]{"u", "s"}) {
            JSONArray l = gun.optJSONArray(liste);
            for (int i = 0; l != null && i < l.length(); i++) {
                JSONObject o = l.optJSONObject(i);
                if (o == null || o.optBoolean("n") || o.optBoolean("o") || o.optString("m").isEmpty()) continue;
                n[0]++;
                if (o.optBoolean("b")) n[1]++;
            }
        }
        return n;
    }

    /** Widget'ta kutuya dokunuldu: özette çevrilir, sayfanın alacağı listeye eklenir. İşin yeni hali; iş yoksa null. */
    static synchronized Boolean tikCevir(Context c, String t, String a) {
        JSONObject ozet = oku(c);
        JSONObject is = isBul(gun(ozet, t), a);
        if (is == null) return null;
        try {
            boolean b = !is.optBoolean("b");
            is.put("b", b);
            JSONArray isler = new JSONArray(tercihler(c).getString(ISLER, "[]"));
            isler.put(new JSONObject().put("t", t).put("a", a).put("b", b));
            tercihler(c).edit().putString(OZET, ozet.toString()).putString(ISLER, isler.toString()).apply();
            return b;
        } catch (JSONException e) {
            return null;
        }
    }

    static synchronized String isleriAl(Context c) {
        String s = tercihler(c).getString(ISLER, "[]");
        if (!"[]".equals(s)) tercihler(c).edit().remove(ISLER).apply();
        return s;
    }

    static String bugun() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    /** "2026-12-24T08:50" → telefonun şimdiki saat dilimindeki an; bozuksa -1. */
    static long an(String yerel) {
        try {
            Date d = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm", Locale.US).parse(yerel);
            return d == null ? -1 : d.getTime();
        } catch (ParseException e) {
            return -1;
        }
    }

    /** "SS:DD" saatinin bugünden kay gün sonraki anı. */
    static long saatAni(String saat, int kay) {
        int s = 8;
        int d = 0;
        try {
            s = Integer.parseInt(saat.substring(0, 2));
            d = Integer.parseInt(saat.substring(3, 5));
        } catch (RuntimeException e) {
            // bozuksa 08:00
        }
        Calendar k = Calendar.getInstance();
        k.add(Calendar.DAY_OF_YEAR, kay);
        k.set(Calendar.HOUR_OF_DAY, s);
        k.set(Calendar.MINUTE, d);
        k.set(Calendar.SECOND, 0);
        k.set(Calendar.MILLISECOND, 0);
        return k.getTimeInMillis();
    }
}
