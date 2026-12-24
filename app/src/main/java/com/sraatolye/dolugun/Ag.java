package com.sraatolye.dolugun;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Iterator;
import java.util.List;

/** Üyelik istekleri (hesap.js). Yalnız Firebase'in üç adresine, yalnız https ile bağlanır. */
final class Ag {
    private static final List<String> ADRESLER = Arrays.asList(
            "identitytoolkit.googleapis.com", "securetoken.googleapis.com", "firestore.googleapis.com");
    private static final int EN_BUYUK = 1024 * 1024;

    interface Sonuc {
        void geldi(int durum, String govde);
    }

    private Ag() {
    }

    /** İsteği yapar (arka planda çağrılır). Bağlanılamazsa durum 0. */
    static void iste(String json, Sonuc sonuc) {
        HttpURLConnection b = null;
        int durum = 0;
        String govde = "";
        try {
            JSONObject o = new JSONObject(json);
            URL u = new URL(o.getString("adres"));
            if (!"https".equals(u.getProtocol()) || !ADRESLER.contains(u.getHost()) || (u.getPort() != -1 && u.getPort() != 443)) {
                throw new SecurityException("izinsiz adres");
            }
            int ms = Math.max(1000, Math.min(60000, o.optInt("ms", 15000)));
            b = (HttpURLConnection) u.openConnection();
            b.setConnectTimeout(ms);
            b.setReadTimeout(ms);
            b.setInstanceFollowRedirects(false);
            b.setUseCaches(false);
            b.setRequestMethod(o.optString("yontem", "GET"));
            JSONObject basliklar = o.optJSONObject("basliklar");
            if (basliklar != null) {
                for (Iterator<String> i = basliklar.keys(); i.hasNext(); ) {
                    String ad = i.next();
                    b.setRequestProperty(ad, basliklar.getString(ad));
                }
            }
            String veri = o.optString("govde");
            if (!veri.isEmpty()) {
                b.setDoOutput(true);
                try (OutputStream c = b.getOutputStream()) {
                    c.write(veri.getBytes(StandardCharsets.UTF_8));
                }
            }
            int kod = b.getResponseCode();
            try (InputStream g = kod >= 400 ? b.getErrorStream() : b.getInputStream()) {
                govde = g == null ? "" : oku(g);
            }
            durum = kod;
        } catch (Exception e) {
            durum = 0;
            govde = "";
        } finally {
            if (b != null) b.disconnect();
        }
        sonuc.geldi(durum, govde);
    }

    private static String oku(InputStream g) throws Exception {
        ByteArrayOutputStream c = new ByteArrayOutputStream();
        byte[] t = new byte[8192];
        int n;
        while ((n = g.read(t)) > 0) {
            if (c.size() + n > EN_BUYUK) throw new IllegalStateException("çok büyük");
            c.write(t, 0, n);
        }
        return new String(c.toByteArray(), StandardCharsets.UTF_8);
    }
}
