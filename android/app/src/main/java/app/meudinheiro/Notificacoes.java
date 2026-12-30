package app.meudinheiro;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.Map;

/** Só olha os apps desta lista. O resto é ignorado sem ler o texto. */
public class Notificacoes extends NotificationListenerService {
    private static final Map<String, String> BANCOS = Map.of(
        "com.nu.production", "Nubank",
        "br.com.intermedium", "Inter",
        "com.picpay", "PicPay",
        "com.mercadopago.wallet", "Mercado Pago");

    @Override public void onNotificationPosted(StatusBarNotification s) {
        String banco = BANCOS.get(s.getPackageName());
        if (banco == null || (s.getNotification().flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        Bundle e = s.getNotification().extras;
        CharSequence titulo = e.getCharSequence(Notification.EXTRA_TITLE), grande = e.getCharSequence(Notification.EXTRA_BIG_TEXT), curto = e.getCharSequence(Notification.EXTRA_TEXT);
        String t = ((titulo == null ? "" : titulo) + ". " + (grande != null ? grande : curto == null ? "" : curto)).replaceAll("\\s+", " ").trim();
        double v = Leitor.valor(t);
        if (v > 0) Achados.por(this, banco, t.length() > 160 ? t.substring(0, 160) : t, v, s.getPostTime());
    }
}
