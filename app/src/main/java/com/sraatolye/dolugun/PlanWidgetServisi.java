package com.sraatolye.dolugun;

import android.content.Context;
import android.content.Intent;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.StrikethroughSpan;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** Widget'ın satırları (Android 12'den öncesinde hizmet olarak, sonrasında doğrudan PlanWidget'tan kullanılır): üstte saatsiz işler, altında saat, siyah çizgi ve onay kutularıyla tablo; en altta boş defter satırları. */
public class PlanWidgetServisi extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent i) {
        return new Satirlar(getApplicationContext());
    }

    private static final class Satir {
        final JSONObject o; // null: boş defter satırı
        final boolean tablo;
        final String mesaj;
        boolean ilk;
        boolean son;

        Satir(JSONObject o, boolean tablo, String mesaj) {
            this.o = o;
            this.tablo = tablo;
            this.mesaj = mesaj;
        }
    }

    static final class Satirlar implements RemoteViewsFactory {
        private static final int EN_AZ = 14;
        private static final int EN_COK = 80;
        private final Context c;
        private final List<Satir> satirlar = new ArrayList<>();
        private boolean koyu;
        private String t = "";

        Satirlar(Context c) {
            this.c = c;
        }

        @Override
        public void onCreate() {
        }

        @Override
        public void onDestroy() {
        }

        @Override
        public synchronized void onDataSetChanged() {
            satirlar.clear();
            JSONObject ozet = Veri.oku(c);
            koyu = PlanWidget.koyuMu(ozet);
            t = Veri.bugun();
            JSONObject gun = Veri.gun(ozet, t);
            JSONArray u = gun == null ? null : gun.optJSONArray("u");
            JSONArray s = gun == null ? null : gun.optJSONArray("s");
            for (int i = 0; u != null && i < u.length(); i++) satirlar.add(new Satir(u.optJSONObject(i), false, null));
            if (s != null && s.length() > 0) {
                if (!satirlar.isEmpty()) satirlar.add(new Satir(null, false, null));
                Satir ilk = null;
                Satir y = null;
                for (int i = 0; i < s.length(); i++) {
                    y = new Satir(s.optJSONObject(i), true, null);
                    if (ilk == null) (ilk = y).ilk = true;
                    satirlar.add(y);
                }
                y.son = true;
            }
            if (satirlar.isEmpty()) satirlar.add(new Satir(null, false, gun == null ? "Planını görmek için dokun." : "Bugün için plan yok. Yazmak için dokun."));
            if (satirlar.size() > EN_COK) satirlar.subList(EN_COK, satirlar.size()).clear();
            while (satirlar.size() < EN_AZ) satirlar.add(new Satir(null, false, null));
        }

        @Override
        public synchronized int getCount() {
            return satirlar.size();
        }

        @Override
        public synchronized RemoteViews getViewAt(int i) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.plan_widget_satir);
            if (i < 0 || i >= satirlar.size()) return v;
            Satir x = satirlar.get(i);
            JSONObject o = x.o == null ? new JSONObject() : x.o;
            boolean bosluk = o.optBoolean("o");
            boolean not = o.optBoolean("n");
            String metin = o.optString("m");
            boolean kutulu = x.o != null && !bosluk && !not && !metin.isEmpty();
            boolean bitti = kutulu && o.optBoolean("b");
            int renk = bitti ? PlanWidget.silik(koyu) : not || x.mesaj != null ? PlanWidget.murekkep2(koyu) : PlanWidget.murekkep(koyu);

            v.setInt(R.id.satir_alt, "setBackgroundColor", koyu ? 0xFF2F2D29 : 0xFFE6E1D5);
            v.setViewVisibility(R.id.satir_saat, x.tablo ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.satir_hat, x.tablo ? View.VISIBLE : View.GONE);
            v.setTextViewText(R.id.satir_saat, o.optString("h").replace("–", "–\n").replace(", ", ",\n"));
            v.setTextColor(R.id.satir_saat, bitti ? PlanWidget.silik(koyu) : PlanWidget.murekkep(koyu));
            boolean uzun = o.optString("h").length() > 5;
            v.setTextViewTextSize(R.id.satir_saat, android.util.TypedValue.COMPLEX_UNIT_SP, uzun ? 10f : 14f);
            int cizgi = PlanWidget.murekkep(koyu);
            v.setInt(R.id.hat_ust, "setBackgroundColor", x.ilk ? 0 : cizgi);
            v.setInt(R.id.hat_alt, "setBackgroundColor", x.son ? 0 : cizgi);
            v.setInt(R.id.hat_nokta, "setColorFilter", cizgi);
            v.setViewVisibility(R.id.hat_nokta, bosluk ? View.INVISIBLE : View.VISIBLE);

            v.setViewVisibility(R.id.satir_kutu, kutulu ? View.VISIBLE : View.GONE);
            v.setImageViewResource(R.id.satir_kutu, bitti ? R.drawable.widget_kutu_dolu : R.drawable.widget_kutu);
            v.setInt(R.id.satir_kutu, "setColorFilter", bitti ? PlanWidget.silik(koyu) : PlanWidget.murekkep(koyu));
            v.setContentDescription(R.id.satir_kutu, bitti ? "Yapıldı" : "Yapılmadı");

            SpannableStringBuilder y = new SpannableStringBuilder(x.mesaj != null ? x.mesaj : metin);
            String istisna = o.optString("x");
            if (!istisna.isEmpty()) {
                int bas = y.length() + 1;
                y.append(" [İstisna: ").append(istisna).append("]");
                if (!bitti) {
                    int kirmizi = koyu ? 0xFFFF6B58 : 0xFFCF3A2C;
                    y.setSpan(new ForegroundColorSpan(kirmizi), bas, bas + 9, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                    y.setSpan(new ForegroundColorSpan(kirmizi), y.length() - 1, y.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                }
            }
            if (bitti) y.setSpan(new StrikethroughSpan(), 0, y.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            v.setTextViewText(R.id.satir_metin, y);
            v.setTextColor(R.id.satir_metin, renk);

            v.setOnClickFillInIntent(R.id.satir, new Intent().putExtra("t", t));
            if (kutulu) v.setOnClickFillInIntent(R.id.satir_kutu, new Intent().putExtra("t", t).putExtra("a", o.optString("a")).putExtra("tik", true));
            return v;
        }

        @Override
        public RemoteViews getLoadingView() {
            return null;
        }

        @Override
        public int getViewTypeCount() {
            return 1;
        }

        @Override
        public long getItemId(int i) {
            return i;
        }

        @Override
        public boolean hasStableIds() {
            return true;
        }
    }
}
