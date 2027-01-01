package app.meudinheiro;

import android.Manifest;
import android.app.Activity;
import android.app.KeyguardManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final String HOST = "app.meudinheiro.invalid";
    private static final int ESCOLHER = 1, SALVAR = 2, DESTRAVAR = 4;
    private static final long FOLGA = 60000; // tempo fora do app sem pedir a senha de novo
    private WebView web;
    private ValueCallback<Uri[]> arquivo;
    private String paraSalvar;
    private boolean travado, pedindo;
    private long saiu = -FOLGA;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return HOST.equals(r.getUrl().getHost()) ? arquivoLocal(r.getUrl().getPath()) : null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (HOST.equals(r.getUrl().getHost())) return false;
                if ("https".equals(r.getUrl().getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException ignored) { }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (arquivo != null) arquivo.onReceiveValue(null);
                arquivo = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(i, ESCOLHER); } catch (ActivityNotFoundException e) { arquivo = null; return false; }
                return true;
            }
        });
        web.addJavascriptInterface(new Ponte(), "Android");
        travado = travaLigada();
        if (travado) web.setVisibility(View.INVISIBLE);
        esconderDosRecentes();
        web.loadUrl("https://" + HOST + "/index.html");
        Lembrete.agendar(this);
        if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 3);
    }

    private WebResourceResponse arquivoLocal(String caminho) {
        String nome = caminho == null || caminho.equals("/") ? "index.html" : caminho.substring(1);
        String tipo = nome.endsWith(".html") ? "text/html" : nome.endsWith(".js") ? "text/javascript" : nome.endsWith(".svg") ? "image/svg+xml" : "application/json";
        try {
            return new WebResourceResponse(tipo, "utf-8", getAssets().open(nome));
        } catch (IOException e) {
            WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            r.setStatusCodeAndReasonPhrase(404, "Not Found");
            return r;
        }
    }

    @Override protected void onActivityResult(int req, int res, Intent d) {
        super.onActivityResult(req, res, d);
        if (req == DESTRAVAR) {
            pedindo = false;
            if (res == RESULT_OK) destravar(); else moveTaskToBack(true);
            return;
        }
        Uri u = res == RESULT_OK && d != null ? d.getData() : null;
        if (req == ESCOLHER && arquivo != null) {
            arquivo.onReceiveValue(u == null ? null : new Uri[]{u});
            arquivo = null;
        } else if (req == SALVAR && u != null && paraSalvar != null) {
            try (OutputStream o = getContentResolver().openOutputStream(u)) {
                if (o != null) o.write(paraSalvar.getBytes(StandardCharsets.UTF_8));
            } catch (IOException ignored) { }
            paraSalvar = null;
        }
    }

    private KeyguardManager guarda() { return getSystemService(KeyguardManager.class); }
    private boolean travaLigada() { return getSharedPreferences("app", 0).getBoolean("trava", false) && guarda().isDeviceSecure(); }
    private void destravar() { travado = false; web.setVisibility(View.VISIBLE); }

    /** Com a trava ligada, a lista de apps recentes não mostra os valores. */
    private void esconderDosRecentes() { if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(!travaLigada()); }

    /** Pede a digital, o rosto ou a senha do próprio celular. O app não vê nem guarda nada disso. */
    @SuppressWarnings("deprecation")
    private void pedirSenha() {
        Intent i = guarda().createConfirmDeviceCredentialIntent("MoneYA", "Confirme que é você");
        if (i == null) { destravar(); return; } // o celular ficou sem bloqueio de tela
        pedindo = true;
        startActivityForResult(i, DESTRAVAR);
    }

    @Override protected void onStart() {
        super.onStart();
        if (pedindo) return;
        if (travaLigada() && SystemClock.elapsedRealtime() - saiu >= FOLGA) { travado = true; web.setVisibility(View.INVISIBLE); }
        if (travado) pedirSenha();
    }
    @Override protected void onStop() { if (!travado) saiu = SystemClock.elapsedRealtime(); super.onStop(); }

    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    private class Ponte {
        @JavascriptInterface public String lembrete() { return Lembrete.hora(MainActivity.this); }
        @JavascriptInterface public void definirLembrete(String h) { Lembrete.definir(MainActivity.this, h); }
        @JavascriptInterface public void definirVoz(String v) { getSharedPreferences("app", 0).edit().putString("voz", "leve".equals(v) ? "leve" : "ela").apply(); }
        /** "sim", "nao" ou "sem" (o celular não tem bloqueio de tela). */
        @JavascriptInterface public String trava() { return !guarda().isDeviceSecure() ? "sem" : travaLigada() ? "sim" : "nao"; }
        @JavascriptInterface public void definirTrava(boolean v) {
            getSharedPreferences("app", 0).edit().putBoolean("trava", v).apply();
            runOnUiThread(MainActivity.this::esconderDosRecentes);
        }
        @JavascriptInterface public String pendentes() { return Achados.ler(MainActivity.this); }
        @JavascriptInterface public void resolver(String id) { Achados.tirar(MainActivity.this, id); }
        @JavascriptInterface public boolean temAcesso() {
            String l = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
            return l != null && l.contains(getPackageName() + "/");
        }
        @JavascriptInterface public void abrirAcesso() {
            runOnUiThread(() -> startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
        }
        @JavascriptInterface public void exportar(String json) {
            runOnUiThread(() -> {
                paraSalvar = json;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, "meu-dinheiro.json");
                try { startActivityForResult(i, SALVAR); } catch (ActivityNotFoundException ignored) { }
            });
        }
    }
}
