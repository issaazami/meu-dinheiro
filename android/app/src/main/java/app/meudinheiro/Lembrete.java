package app.meudinheiro;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.util.Calendar;

/** Lembrete diário. Também religa o alarme quando o celular reinicia. */
public class Lembrete extends BroadcastReceiver {
    private static final String TOCAR = "app.meudinheiro.TOCAR";
    private static final String[] FRASES = {
        "Amor, e esse Uber aí? Vai anotar ou fingir demência?",
        "Eu sou rica sim, e rica sabe pra onde foi. Anota aí. 💅",
        "O universo faz a parte dele. A sua são cinco segundos. ✨",
        "A Shopee não vai te lembrar disso. Eu vou.",
        "Prestação de contas com a diretoria. A diretoria é você.",
        "Gasto anotado não vira mistério no fim do mês. 🕵️",
        "Não gastou nada hoje? Só vim aplaudir. 👏"
    };

    private static final String[] LEVES = {
        "Bora anotar o dia? São cinco segundos.",
        "O dinheiro foi passear hoje? Anota pra onde.",
        "O universo faz a parte dele. A sua é anotar. ✨",
        "Gasto anotado não vira mistério no fim do mês. 🕵️",
        "Lanche, mercado, Uber… quem foi hoje?",
        "Prestação de contas com a diretoria. A diretoria é você.",
        "Não gastou nada hoje? Só vim aplaudir. 👏"
    };

    static String hora(Context c) {
        return c.getSharedPreferences("app", 0).getString("hora", "20:40");
    }

    static void definir(Context c, String h) {
        if (h == null || !h.matches("([01]\\d|2[0-3]):[0-5]\\d")) return;
        c.getSharedPreferences("app", 0).edit().putString("hora", h).apply();
        agendar(c);
    }

    static void agendar(Context c) {
        String[] h = hora(c).split(":");
        Calendar q = Calendar.getInstance();
        q.set(Calendar.HOUR_OF_DAY, Integer.parseInt(h[0]));
        q.set(Calendar.MINUTE, Integer.parseInt(h[1]));
        q.set(Calendar.SECOND, 0);
        q.set(Calendar.MILLISECOND, 0);
        if (q.getTimeInMillis() <= System.currentTimeMillis()) q.add(Calendar.DAY_OF_MONTH, 1);
        PendingIntent p = PendingIntent.getBroadcast(c, 0, new Intent(c, Lembrete.class).setAction(TOCAR), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, q.getTimeInMillis(), p);
    }

    @Override public void onReceive(Context c, Intent i) {
        if (TOCAR.equals(i.getAction())) avisar(c);
        agendar(c);
    }

    private static void avisar(Context c) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        n.createNotificationChannel(new NotificationChannel("lembrete", "Lembrete diário", NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent abre = PendingIntent.getActivity(c, 1, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String[] l = "leve".equals(c.getSharedPreferences("app", 0).getString("voz", "ela")) ? LEVES : FRASES;
        String f = l[Calendar.getInstance().get(Calendar.DAY_OF_YEAR) % l.length];
        n.notify(1, new Notification.Builder(c, "lembrete").setSmallIcon(R.drawable.aviso).setContentTitle("MoneYA").setContentText(f).setContentIntent(abre).setAutoCancel(true).build());
    }
}
