// Rupterya no celular Android (pedido do dono, 29/12/2026): o jogo do site em tela cheia. Não guarda cópia do jogo: abre o endereço oficial, então toda
// publicação do site já vale aqui, sem baixar o aplicativo de novo. Só a biblioteca do próprio Android, sem código de terceiros.
package com.rupterya.jogo;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

public class Jogo extends Activity {
  static final String CASA = "rupteryagame.vercel.app", ENDERECO = "https://" + CASA + "/", VERSAO = "1.0";
  static final int NOITE = Color.rgb(9, 15, 35), OURO = Color.rgb(217, 164, 65), CREME = Color.rgb(233, 217, 176);
  static final long DE_NOVO = 10000;
  static final int MINIMO = 105; // o Chrome (e o WebView) mais antigo que entende os estilos do jogo, como :has()

  private FrameLayout raiz;
  private WebView tela;
  private View capa, espera, aviso;
  private TextView titulo, motivo;
  private Button botao;
  private boolean falhou, abriu, velho;
  private final Handler relogio = new Handler(Looper.getMainLooper());
  private final Runnable tenta = new Runnable() { public void run() { abre(); } };

  @Override protected void onCreate(Bundle estado) {
    super.onCreate(estado);
    Window w = getWindow();
    w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); // o farm automático roda com a tela acesa
    if (Build.VERSION.SDK_INT >= 28) try { // o jogo ocupa a tela até a borda; o recorte da câmera vira margem em margens()
      WindowManager.LayoutParams a = w.getAttributes();
      a.getClass().getField("layoutInDisplayCutoutMode").setInt(a, Build.VERSION.SDK_INT >= 30 ? 3 : 1);
      w.setAttributes(a);
    } catch (Exception e) { /* aparelho sem o recorte */ }
    raiz = new FrameLayout(this);
    raiz.setBackgroundColor(NOITE);
    raiz.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      public WindowInsets onApplyWindowInsets(View v, WindowInsets i) { margens(i); return i; }
    });
    tela = novaTela();
    raiz.addView(tela, cheio());
    capa = novaCapa();
    raiz.addView(capa, cheio());
    setContentView(raiz);
    telaCheia();
    if (velho = antigo()) pedeAtualizar(); else abre();
  }

  // O WebView, que desenha a página, é atualizado pela Play Store. Parado há anos, ele não entende o código do jogo e a tela sairia quebrada.
  private boolean antigo() {
    java.util.regex.Matcher m = java.util.regex.Pattern.compile("Chrome/(\\d+)").matcher(tela.getSettings().getUserAgentString());
    return m.find() && Integer.parseInt(m.group(1)) < MINIMO;
  }
  private void pedeAtualizar() {
    espera.setVisibility(View.GONE);
    aviso.setVisibility(View.VISIBLE);
    titulo.setText(R.string.velho);
    motivo.setText(R.string.velho_por_que);
    botao.setText(R.string.atualizar);
  }
  private void loja() {
    for (String u : new String[]{"market://details?id=com.google.android.webview", "https://play.google.com/store/apps/details?id=com.google.android.webview"}) try {
      startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u)));
      return;
    } catch (Exception e) { /* sem a loja: tenta pelo navegador */ }
  }

  private static FrameLayout.LayoutParams cheio() { return new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT); }
  private int dp(float n) { return Math.round(n * getResources().getDisplayMetrics().density); }

  private WebView novaTela() {
    WebView t = new WebView(this);
    t.setBackgroundColor(NOITE);
    t.setOverScrollMode(View.OVER_SCROLL_NEVER);
    t.setVerticalScrollBarEnabled(false);
    t.setHorizontalScrollBarEnabled(false);
    t.setLongClickable(true); // segurar uma habilidade mostra a explicação dela, não a seleção de texto do Android
    t.setOnLongClickListener(new View.OnLongClickListener() {
      public boolean onLongClick(View v) { int o = ((WebView) v).getHitTestResult().getType(); return o != WebView.HitTestResult.EDIT_TEXT_TYPE; }
    });
    t.setHapticFeedbackEnabled(false);
    WebSettings s = t.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true); // o login e as preferências ficam guardados
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100); // letra aumentada no sistema não desmonta as janelas do jogo
    s.setSupportZoom(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    s.setUserAgentString(s.getUserAgentString() + " RupteryaApp/" + VERSAO); // o site reconhece o aplicativo por aqui (src/web/porta.js)
    CookieManager.getInstance().setAcceptThirdPartyCookies(t, false);
    t.setWebChromeClient(new WebChromeClient());
    t.setWebViewClient(new WebViewClient() {
      // Só o jogo abre aqui dentro. Qualquer outro endereço vai para o navegador ou para o e-mail da pessoa.
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if ("https".equals(u.getScheme()) && CASA.equals(u.getHost())) return false;
        if (r.isForMainFrame() && ("https".equals(u.getScheme()) || "mailto".equals(u.getScheme()))) try {
          startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception e) { /* sem programa para abrir */ }
        return true;
      }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) semInternet(); }
      @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse p) { if (r.isForMainFrame() && p.getStatusCode() >= 400) semInternet(); }
      @Override public void onPageCommitVisible(WebView v, String url) { if (!falhou) mostra(); }
      // O Android fechou a parte da página para liberar memória, no meio da caçada: abre de novo, sem derrubar o aplicativo.
      public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    return t;
  }

  private View novaCapa() {
    LinearLayout c = new LinearLayout(this);
    c.setOrientation(LinearLayout.VERTICAL);
    c.setGravity(Gravity.CENTER);
    c.setPadding(dp(24), dp(16), dp(24), dp(16));
    c.setBackgroundColor(NOITE);
    c.setClickable(true);
    ImageView logo = new ImageView(this);
    logo.setImageResource(R.drawable.logo);
    logo.setAdjustViewBounds(true);
    logo.setMaxWidth(dp(300));
    logo.setContentDescription("Rupterya");
    c.addView(logo, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
    ProgressBar roda = new ProgressBar(this);
    roda.getIndeterminateDrawable().setTint(OURO);
    LinearLayout.LayoutParams m = new LinearLayout.LayoutParams(dp(40), dp(40));
    m.topMargin = dp(28);
    c.addView(espera = roda, m);

    LinearLayout a = new LinearLayout(this);
    a.setOrientation(LinearLayout.VERTICAL);
    a.setGravity(Gravity.CENTER_HORIZONTAL);
    a.setPadding(0, dp(22), 0, 0);
    a.addView(titulo = texto(R.string.falhou, 21, CREME));
    a.addView(motivo = texto(R.string.confira, 16, Color.rgb(185, 173, 143)));
    Button b = botao = new Button(this);
    b.setText(R.string.tentar);
    b.setAllCaps(false);
    b.setTextSize(17);
    b.setTextColor(Color.rgb(32, 22, 10));
    b.setBackgroundResource(R.drawable.tecla);
    b.setPadding(dp(28), dp(10), dp(28), dp(10));
    b.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { if (velho) loja(); else abre(); } });
    LinearLayout.LayoutParams q = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    q.topMargin = dp(18);
    a.addView(b, q);
    a.setVisibility(View.GONE);
    c.addView(aviso = a);
    return c;
  }

  private TextView texto(int qual, float tamanho, int cor) {
    TextView t = new TextView(this);
    t.setText(qual);
    t.setTextSize(tamanho);
    t.setTextColor(cor);
    t.setGravity(Gravity.CENTER);
    t.setPadding(0, 0, 0, dp(8));
    t.setMaxWidth(dp(420));
    return t;
  }

  private void abre() {
    relogio.removeCallbacks(tenta);
    falhou = false;
    capa.setVisibility(View.VISIBLE);
    espera.setVisibility(View.VISIBLE);
    aviso.setVisibility(View.GONE);
    tela.loadUrl(ENDERECO);
  }

  private void semInternet() {
    falhou = true;
    abriu = false;
    capa.setVisibility(View.VISIBLE);
    espera.setVisibility(View.GONE);
    aviso.setVisibility(View.VISIBLE);
    relogio.removeCallbacks(tenta);
    relogio.postDelayed(tenta, DE_NOVO);
  }

  private void mostra() {
    abriu = true;
    capa.setVisibility(View.GONE);
    tela.requestFocus();
  }

  // O voltar fecha a janela de cima do jogo (src/web/voltar.js). Sem nada para fechar, pergunta antes de sair.
  @Override public void onBackPressed() {
    if (!abriu) { finish(); return; }
    tela.evaluateJavascript("!!(window.RPApp&&RPApp.voltar())", new ValueCallback<String>() {
      public void onReceiveValue(String r) { if (!"true".equals(r) && !isFinishing()) pergunta(); }
    });
  }

  private void pergunta() {
    AlertDialog d = new AlertDialog.Builder(this).setMessage(R.string.sair_pergunta).setNegativeButton(R.string.ficar, null)
      .setPositiveButton(R.string.sair, new DialogInterface.OnClickListener() { public void onClick(DialogInterface x, int qual) { finish(); } }).create();
    d.setOnDismissListener(new DialogInterface.OnDismissListener() { public void onDismiss(DialogInterface x) { telaCheia(); } });
    d.show();
  }

  @SuppressWarnings("deprecation")
  private void telaCheia() {
    View v = getWindow().getDecorView();
    v.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
      | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    if (Build.VERSION.SDK_INT >= 30) try {
      Object c = Window.class.getMethod("getInsetsController").invoke(getWindow());
      if (c == null) return;
      Class<?> k = Class.forName("android.view.WindowInsetsController");
      k.getMethod("setSystemBarsBehavior", int.class).invoke(c, 2); // as barras aparecem por cima ao puxar a borda e somem sozinhas
      k.getMethod("hide", int.class).invoke(c, tipo("systemBars"));
    } catch (Exception e) { /* ficam as opções de cima */ }
  }

  private static int tipo(String qual) throws Exception { return (Integer) Class.forName("android.view.WindowInsets$Type").getMethod(qual).invoke(null); }

  // O recorte da câmera e o teclado viram margem: nada do jogo fica embaixo deles.
  private void margens(WindowInsets i) {
    int e = 0, c = 0, d = 0, b = 0;
    try {
      if (Build.VERSION.SDK_INT >= 30) {
        Object m = WindowInsets.class.getMethod("getInsets", int.class).invoke(i, tipo("displayCutout") | tipo("ime"));
        e = lado(m, "left"); c = lado(m, "top"); d = lado(m, "right"); b = lado(m, "bottom");
      } else {
        // Antes do Android 11 o teclado só aparece aqui; com as barras escondidas, o que sobra embaixo é ele.
        if (i.getSystemWindowInsetBottom() > dp(100)) b = i.getSystemWindowInsetBottom();
        Object r = Build.VERSION.SDK_INT >= 28 ? WindowInsets.class.getMethod("getDisplayCutout").invoke(i) : null;
        if (r != null) {
          e = corte(r, "Left"); c = corte(r, "Top"); d = corte(r, "Right"); b = Math.max(b, corte(r, "Bottom"));
        }
      }
    } catch (Exception x) { /* sem recorte nem teclado */ }
    raiz.setPadding(e, c, d, b);
  }
  private static int lado(Object m, String qual) throws Exception { return m.getClass().getField(qual).getInt(m); }
  private static int corte(Object r, String qual) throws Exception { return (Integer) r.getClass().getMethod("getSafeInset" + qual).invoke(r); }

  @Override public void onWindowFocusChanged(boolean tem) { super.onWindowFocusChanged(tem); if (tem) telaCheia(); }
  // Fora da tela o som para; o jogo segue como numa aba escondida e volta de onde estava.
  @Override protected void onPause() { super.onPause(); tela.onPause(); }
  @Override protected void onResume() { super.onResume(); tela.onResume(); if (velho && !antigo()) recreate(); }
  @Override protected void onDestroy() {
    relogio.removeCallbacks(tenta);
    raiz.removeView(tela);
    tela.destroy();
    super.onDestroy();
  }
}
