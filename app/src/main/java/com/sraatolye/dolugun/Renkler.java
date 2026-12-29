package com.sraatolye.dolugun;

import org.json.JSONObject;

/** Widget'ın renkleri: uygulamada seçili görünüme (Doğal, Modern) ve ışığa (gündüz, gece) uyar. */
final class Renkler {
    final boolean modern;
    int zemin; // köşeleri yuvarlak arka plan
    int murekkep;
    int murekkep2;
    int silik;
    int satirCizgisi; // defterin çizgisi (Modern'de yok)
    int baslikCizgisi;
    int hat; // saatlerin yanından inen çizgi
    int bitenHat;
    int bitenKutu;
    int kirmizi;

    private Renkler(boolean modern) {
        this.modern = modern;
    }

    static Renkler sec(JSONObject ozet) {
        boolean koyu = ozet != null && "koyu".equals(ozet.optString("tema"));
        Renkler r = new Renkler(ozet != null && "modern".equals(ozet.optString("gorunum")));
        if (r.modern) {
            r.zemin = koyu ? R.drawable.widget_lacivert : R.drawable.widget_beyaz;
            r.murekkep = koyu ? 0xFFF1F5FF : 0xFF101D42;
            r.murekkep2 = koyu ? 0xFFB3C0E4 : 0xFF4B5980;
            r.silik = koyu ? 0xFF8B9BCA : 0xFF6C799F;
            r.satirCizgisi = 0;
            r.baslikCizgisi = koyu ? 0x26A8C0FF : 0x1F162C70;
            r.hat = koyu ? 0xFF45568F : 0xFFC3CCE0;
            r.bitenHat = r.bitenKutu = koyu ? 0xFF46D3CD : 0xFF1C3F9E;
            r.kirmizi = koyu ? 0xFFFF8F84 : 0xFFC2362C;
        } else {
            r.zemin = koyu ? R.drawable.widget_koyu : R.drawable.widget_acik;
            r.murekkep = koyu ? 0xFFF0E9DB : 0xFF2A2318;
            r.murekkep2 = koyu ? 0xFFC3B8A4 : 0xFF5B4D3B;
            r.silik = koyu ? 0xFF978C7C : 0xFF85765C;
            r.satirCizgisi = koyu ? 0x269EB8D6 : 0x45547698;
            r.baslikCizgisi = koyu ? 0xFFB9554E : 0xFFC25A4F;
            r.hat = r.bitenHat = koyu ? 0xFFDED5C4 : 0xFF2F2A22;
            r.bitenKutu = r.silik;
            r.kirmizi = koyu ? 0xFFEF8474 : 0xFFB32D24;
        }
        return r;
    }
}
