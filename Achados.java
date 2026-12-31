package app.meudinheiro;

import android.content.Context;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Fila de gastos vistos nas notificações. Fica só neste aparelho até você confirmar. */
final class Achados {
    private Achados() { }

    static synchronized String ler(Context c) {
        return c.getSharedPreferences("achados", 0).getString("fila", "[]");
    }

    static synchronized void por(Context c, String app, String texto, double valor, long quando) {
        try {
            JSONArray velho = new JSONArray(ler(c)), novo = new JSONArray();
            int ini = Math.max(0, velho.length() - 49);
            for (int i = ini; i < velho.length(); i++) {
                JSONObject x = velho.getJSONObject(i);
                if (x.getString("app").equals(app) && x.getDouble("valor") == valor && Math.abs(quando - x.getLong("quando")) < 120000) return;
                novo.put(x);
            }
            novo.put(new JSONObject().put("id", Long.toString(quando, 36) + Integer.toString((int) (Math.random() * 1296), 36)).put("app", app).put("texto", texto).put("valor", valor).put("quando", quando));
            gravar(c, novo);
        } catch (JSONException ignored) { }
    }

    static synchronized void tirar(Context c, String id) {
        try {
            JSONArray velho = new JSONArray(ler(c)), novo = new JSONArray();
            for (int i = 0; i < velho.length(); i++) if (!velho.getJSONObject(i).getString("id").equals(id)) novo.put(velho.getJSONObject(i));
            gravar(c, novo);
        } catch (JSONException ignored) { }
    }

    private static void gravar(Context c, JSONArray a) {
        c.getSharedPreferences("achados", 0).edit().putString("fila", a.toString()).commit();
    }
}
