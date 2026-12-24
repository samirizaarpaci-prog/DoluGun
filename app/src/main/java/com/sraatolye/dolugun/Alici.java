package com.sraatolye.dolugun;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Bildirim vakti gelince, telefon açılınca, uygulama güncellenince, saat ya da "Alarmlar ve hatırlatıcılar" izni değişince çalışır. */
public class Alici extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        Hatirlatici.bak(c);
        if (i != null && !Hatirlatici.EYLEM.equals(i.getAction())) PlanWidget.yenile(c);
    }
}
