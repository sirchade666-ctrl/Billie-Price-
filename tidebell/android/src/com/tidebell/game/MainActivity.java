package com.tidebell.game;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;

/** Hosts the game in a WebView served from the app's own files, and feeds it controller input (WebView has no Gamepad API). */
public class MainActivity extends Activity {
  private static final String HOST = "tidebell.local";
  private WebView web;
  private final float[] axes = new float[2];
  private final boolean[] keys = new boolean[17];
  private final float[] trig = new float[2];
  private float hatX, hatY;
  private String pad = "";
  private String last = "";

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    WindowManager.LayoutParams lp = getWindow().getAttributes();
    lp.preferredRefreshRate = 60f;
    if (Build.VERSION.SDK_INT >= 28) {
      // LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES; reflection because the build SDK predates it
      try { lp.getClass().getField("layoutInDisplayCutoutMode").setInt(lp, 1); } catch (Exception ignored) { }
    }
    getWindow().setAttributes(lp);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    web.setBackgroundColor(0xff06161d);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setVerticalScrollBarEnabled(false);
    web.setHorizontalScrollBarEnabled(false);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.setWebChromeClient(new WebChromeClient());
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        return serve(HOST.equals(r.getUrl().getHost()) ? r.getUrl().getPath() : null);
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }
    });
    setContentView(web);
    immersive();
    web.loadUrl("https://" + HOST + "/index.html");
  }

  private WebResourceResponse serve(String path) {
    if (path != null && !path.contains("..")) {
      try {
        InputStream in = getAssets().open("web" + path);
        HashMap<String, String> h = new HashMap<String, String>();
        h.put("Cache-Control", "no-cache");
        return new WebResourceResponse(mime(path), path.endsWith(".webp") || path.endsWith(".mp3") || path.endsWith(".woff2") ? null : "utf-8", 200, "OK", h, in);
      } catch (IOException ignored) { }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new java.io.ByteArrayInputStream(new byte[0]));
  }

  private static String mime(String p) {
    if (p.endsWith(".html")) return "text/html";
    if (p.endsWith(".js")) return "text/javascript";
    if (p.endsWith(".css")) return "text/css";
    if (p.endsWith(".webp")) return "image/webp";
    if (p.endsWith(".mp3")) return "audio/mpeg";
    if (p.endsWith(".woff2")) return "font/woff2";
    return "application/octet-stream";
  }

  @SuppressWarnings("deprecation") private void immersive() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }

  // Order matches the W3C "standard" gamepad: A B X Y LB RB LT RT Back Start L3 R3 Up Down Left Right Home
  private static int button(int k) {
    switch (k) {
      case KeyEvent.KEYCODE_BUTTON_A: return 0;
      case KeyEvent.KEYCODE_BUTTON_B: return 1;
      case KeyEvent.KEYCODE_BUTTON_X: return 2;
      case KeyEvent.KEYCODE_BUTTON_Y: return 3;
      case KeyEvent.KEYCODE_BUTTON_L1: return 4;
      case KeyEvent.KEYCODE_BUTTON_R1: return 5;
      case KeyEvent.KEYCODE_BUTTON_L2: return 6;
      case KeyEvent.KEYCODE_BUTTON_R2: return 7;
      case KeyEvent.KEYCODE_BUTTON_SELECT: return 8;
      case KeyEvent.KEYCODE_BUTTON_START: return 9;
      case KeyEvent.KEYCODE_BUTTON_THUMBL: return 10;
      case KeyEvent.KEYCODE_BUTTON_THUMBR: return 11;
      case KeyEvent.KEYCODE_DPAD_UP: return 12;
      case KeyEvent.KEYCODE_DPAD_DOWN: return 13;
      case KeyEvent.KEYCODE_DPAD_LEFT: return 14;
      case KeyEvent.KEYCODE_DPAD_RIGHT: return 15;
      default: return -1;
    }
  }

  private static boolean isPad(int src) {
    return (src & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD || (src & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
  }

  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    int k = e.getKeyCode();
    boolean padDev = isPad(e.getSource()) || (e.getDevice() != null && isPad(e.getDevice().getSources()));
    int i = button(k);
    if (i >= 0 && (padDev || KeyEvent.isGamepadButton(k))) {
      keys[i] = e.getAction() == KeyEvent.ACTION_DOWN;
      name(e.getDevice());
      send();
      return true;
    }
    if (k == KeyEvent.KEYCODE_BACK) {
      // Some controllers also send BACK for B or Select: ignore those. The system back gesture pauses the game.
      if (!padDev && e.getAction() == KeyEvent.ACTION_UP) js("window.Input&&(Input.tq.pause=1)");
      return true;
    }
    return super.dispatchKeyEvent(e);
  }

  @Override public boolean dispatchGenericMotionEvent(MotionEvent e) {
    if (!isPad(e.getSource()) || e.getAction() != MotionEvent.ACTION_MOVE) return super.dispatchGenericMotionEvent(e);
    axes[0] = e.getAxisValue(MotionEvent.AXIS_X);
    axes[1] = e.getAxisValue(MotionEvent.AXIS_Y);
    hatX = e.getAxisValue(MotionEvent.AXIS_HAT_X);
    hatY = e.getAxisValue(MotionEvent.AXIS_HAT_Y);
    trig[0] = Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER), e.getAxisValue(MotionEvent.AXIS_BRAKE));
    trig[1] = Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER), e.getAxisValue(MotionEvent.AXIS_GAS));
    name(e.getDevice());
    send();
    return true;
  }

  private void name(InputDevice d) {
    if (d != null && d.getName() != null) pad = d.getName().replaceAll("[^A-Za-z0-9 _-]", "");
  }

  private void send() {
    float[] v = new float[17];
    for (int i = 0; i < 17; i++) v[i] = keys[i] ? 1 : 0;
    v[6] = Math.max(v[6], trig[0]);
    v[7] = Math.max(v[7], trig[1]);
    if (hatY < -.5f) v[12] = 1;
    if (hatY > .5f) v[13] = 1;
    if (hatX < -.5f) v[14] = 1;
    if (hatX > .5f) v[15] = 1;
    StringBuilder b = new StringBuilder("window.Input&&Input.nativePad([");
    b.append(String.format(Locale.US, "%.2f,%.2f],[", axes[0], axes[1]));
    for (int i = 0; i < 17; i++) b.append(i > 0 ? "," : "").append(String.format(Locale.US, "%.1f", v[i]));
    String m = b.append("],'").append(pad).append("')").toString();
    if (!m.equals(last)) { last = m; js(m); }
  }

  private void clearPad() {
    for (int i = 0; i < 17; i++) keys[i] = false;
    axes[0] = axes[1] = trig[0] = trig[1] = hatX = hatY = 0;
    send();
  }

  private void js(String s) { if (web != null) web.evaluateJavascript(s, null); }

  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); else clearPad(); }
  @Override protected void onPause() { clearPad(); super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); immersive(); }
  @Override protected void onDestroy() { web.destroy(); web = null; super.onDestroy(); }
}
