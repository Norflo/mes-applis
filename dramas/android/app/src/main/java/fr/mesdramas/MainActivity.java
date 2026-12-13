package fr.mesdramas;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.PointF;
import android.media.FaceDetector;
import android.net.Uri;
import android.os.Bundle;
import android.os.Message;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

import org.json.JSONObject;

/**
 * Appli « Mes dramas » : la page (dramas/site/index.html) est dans l'APK et marche hors connexion.
 *
 * - Elle est servie depuis une adresse interne fixe : les séries vues (localStorage) et les
 *   photos ajoutées (IndexedDB) restent enregistrées sur le téléphone d'une ouverture à l'autre.
 * - « Touchez la pastille » ouvre la galerie / l'appareil photo (sélecteur de fichiers Android).
 * - Les liens « Photos » et « Fiche » s'ouvrent dans le navigateur du téléphone.
 * - Le visage de la photo choisie est trouvé par le détecteur d'Android (hors connexion)
 *   pour le centrer dans la pastille (AndroidApp.detectFace).
 */
public class MainActivity extends Activity {

    /** Adresse interne de l'appli (fixe : les données enregistrées restent attachées à elle). */
    static final String HOST = "mes-dramas.app";
    static final String HOME = "https://" + HOST + "/index.html";
    static final int PICK_IMAGE = 1;

    private WebView web;
    private ValueCallback<Uri[]> pending;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0xFB, 0xF6, 0xFF));
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // séries vues (localStorage) + photos (IndexedDB)
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setSupportMultipleWindows(true);     // target="_blank" → onCreateWindow → navigateur
        s.setJavaScriptCanOpenWindowsAutomatically(true);

        web.addJavascriptInterface(new Bridge(), "AndroidApp");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equalsIgnoreCase(u.getHost())) return false;
                openExternal(u);
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (!HOST.equalsIgnoreCase(u.getHost())) return null;   // polices Google, etc.
                return serve(u);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            /** Liens target="_blank" : on récupère l'adresse et on l'ouvre dans le navigateur. */
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                WebView tmp = new WebView(MainActivity.this);
                tmp.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                        openExternal(r.getUrl());
                        v.destroy();
                        return true;
                    }
                });
                ((WebView.WebViewTransport) resultMsg.obj).setWebView(tmp);
                resultMsg.sendToTarget();
                return true;
            }

            /** <input type="file" accept="image/*"> : galerie ou appareil photo. */
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = callback;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("image/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Choisir une photo"), PICK_IMAGE);
                } catch (ActivityNotFoundException e) {
                    pending = null;
                    return false;
                }
                return true;
            }
        });

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
            web.loadUrl(HOME);
        }
    }

    /** Fonctions appelées par la page. */
    class Bridge {
        /** Version installée (ex. « 1.12 »), affichée en bas de l'appli. */
        @JavascriptInterface
        public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
            catch (Exception e) { return ""; }
        }

        /** Cherche le visage principal ; répond par window.__face(id, json) (json vide : aucun visage). */
        @JavascriptInterface
        public void detectFace(final int id, final String dataUrl) {
            new Thread(() -> {
                String r = findFace(dataUrl);
                runOnUiThread(() -> web.evaluateJavascript(
                    "window.__face&&window.__face(" + id + "," + JSONObject.quote(r) + ")", null));
            }).start();
        }
    }

    /**
     * Visage le plus grand de la photo : centre entre les yeux (x, y) et écart des yeux (e),
     * en fractions de la largeur / hauteur de l'image.
     */
    static String findFace(String dataUrl) {
        try {
            byte[] b = Base64.decode(dataUrl.substring(dataUrl.indexOf(',') + 1), Base64.DEFAULT);
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(b, 0, b.length, o);
            int sample = 1;
            while (Math.max(o.outWidth, o.outHeight) / sample > 1024) sample *= 2;
            o = new BitmapFactory.Options();
            o.inSampleSize = sample;
            o.inPreferredConfig = Bitmap.Config.RGB_565;     // format exigé par FaceDetector
            Bitmap bmp = BitmapFactory.decodeByteArray(b, 0, b.length, o);
            if (bmp == null) return "";
            int w = bmp.getWidth() & ~1, h = bmp.getHeight();  // largeur paire exigée
            if (w != bmp.getWidth() || bmp.getConfig() != Bitmap.Config.RGB_565) {
                Bitmap c = Bitmap.createBitmap(w, h, Bitmap.Config.RGB_565);
                new android.graphics.Canvas(c).drawBitmap(bmp, 0, 0, null);
                bmp = c;
            }
            FaceDetector.Face[] faces = new FaceDetector.Face[5];
            int n = new FaceDetector(w, h, faces.length).findFaces(bmp, faces);
            FaceDetector.Face best = null;
            for (int i = 0; i < n; i++) {
                FaceDetector.Face f = faces[i];
                if (f == null || f.confidence() < 0.3f) continue;
                if (best == null || f.eyesDistance() > best.eyesDistance()) best = f;
            }
            if (best == null) return "";
            PointF p = new PointF();
            best.getMidPoint(p);
            JSONObject j = new JSONObject();
            j.put("x", p.x / w);
            j.put("y", p.y / h);
            j.put("e", best.eyesDistance() / w);
            return j.toString();
        } catch (Throwable t) {
            return "";
        }
    }

    private void openExternal(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == PICK_IMAGE && pending != null) {
            Uri[] r = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            pending.onReceiveValue(r);
            pending = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    // ------------------------------------------------------------------------------------
    // Fichiers de la page (dans l'APK)
    // ------------------------------------------------------------------------------------

    private WebResourceResponse serve(Uri u) {
        String path = u.getPath() == null ? "" : u.getPath().replaceFirst("^/+", "");
        if (path.isEmpty()) path = "index.html";
        if (path.contains("..")) return notFound();
        byte[] data = asset(path);
        if (data == null) return notFound();
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-cache");
        String mime = mime(path);
        String enc = mime.startsWith("text/") || mime.equals("application/json") ? "utf-8" : null;
        return new WebResourceResponse(mime, enc, 200, "OK", h, new ByteArrayInputStream(data));
    }

    private byte[] asset(String path) {
        try (InputStream in = getAssets().open(path)) {
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
            return bos.toByteArray();
        } catch (Exception e) {
            return null;
        }
    }

    private static String mime(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "image/jpeg";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
            new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    // ------------------------------------------------------------------------------------

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        // Retour : la page ferme d'abord le cadrage ou efface la recherche (window.appBack()) ;
        // sinon l'appli se ferme normalement.
        web.evaluateJavascript("(function(){try{return !!(window.appBack&&window.appBack());}catch(e){return false;}})()", r -> {
            if (!"true".equals(r)) super.onBackPressed();
        });
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (pending != null) { pending.onReceiveValue(null); pending = null; }
        web.destroy();
        super.onDestroy();
    }
}
