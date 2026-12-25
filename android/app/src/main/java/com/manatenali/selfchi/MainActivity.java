package com.manatenali.selfchi;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.LayerDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.Objects;

/** Shows the live website (mobile/capacitor.config.ts) and does what the browser would otherwise do for it. */
public class MainActivity extends BridgeActivity {

    /** On a very slow connection the splash screen gives way to the page, whatever it shows by then. */
    private static final long LONGEST_SPLASH_MS = 10_000;

    private boolean isPageReady = false;
    private boolean hasFailed = false;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private String savedCookies;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        long started = SystemClock.uptimeMillis();
        SplashScreen.installSplashScreen(this).setKeepOnScreenCondition(
            () -> !isPageReady && SystemClock.uptimeMillis() - started < LONGEST_SPLASH_MS
        );
        EdgeToEdge.enable(
            this,
            SystemBarStyle.dark(Color.TRANSPARENT),
            SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
        );
        registerPlugin(WebsitePlugin.class);
        super.onCreate(savedInstanceState);

        if (getBridge() == null) { // this phone has no WebView: Capacitor says so on the screen
            isPageReady = true;
            return;
        }
        WebView page = getBridge().getWebView();
        keepClearOfBarsAndKeyboard(findViewById(android.R.id.content));
        watchLoading();
        handleBack(page);
        page.setDownloadListener((url, agent, disposition, type, length) -> openOutside(url));
    }

    /** Sign-in is a cookie, which the WebView writes to the phone only now and then: save each change at once. */
    private final Runnable saveSignIn = new Runnable() {
        @Override
        public void run() {
            String cookies = CookieManager.getInstance().getCookie(getBridge().getServerUrl());
            if (!Objects.equals(cookies, savedCookies)) {
                CookieManager.getInstance().flush();
                savedCookies = cookies;
            }
            handler.postDelayed(this, 1000);
        }
    };

    /** White icons on the green status bar. Capacitor has one setting for both bars and applies it late, so this waits its turn. */
    private void whitenStatusIcons() {
        handler.post(() ->
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(false)
        );
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        whitenStatusIcons();
    }

    @Override
    public void onResume() {
        super.onResume();
        whitenStatusIcons();
        if (getBridge() == null) return;
        handler.post(saveSignIn);
        // The WebView does not tell the page itself. Someone may come from the phone's settings (usePreferences.js).
        if (isPageReady) getBridge().triggerWindowJSEvent("manaresume");
    }

    @Override
    public void onPause() {
        super.onPause();
        handler.removeCallbacks(saveSignIn);
        CookieManager.getInstance().flush(); // Android may end the app at any time once it is hidden
    }

    private void keepClearOfBarsAndKeyboard(View root) {
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, insets) -> {
            Insets space = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime()
            );
            root.setBackground(groundWithTop(space.top));
            view.setPadding(space.left, space.top, space.right, space.bottom);
            return WindowInsetsCompat.CONSUMED; // the page must not add the same space again
        });
    }

    /** The page's colour, with the website's header colour behind the status bar. Made anew: one on show keeps its old height. */
    private Drawable groundWithTop(int height) {
        Drawable top = new ColorDrawable(getColor(R.color.forest));
        LayerDrawable ground = new LayerDrawable(new Drawable[] { new ColorDrawable(getColor(R.color.cream)), top });
        ground.setLayerGravity(1, Gravity.TOP);
        ground.setLayerHeight(1, height);
        return ground;
    }

    private void watchLoading() {
        getBridge().addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageLoaded(WebView page) {
                    isPageReady = true;
                    if (isOffline(page)) {
                        hasFailed = true;
                    } else if (hasFailed) {
                        hasFailed = false;
                        page.clearHistory(); // so Back does not return to the "no connection" page
                    }
                }

                /** Android ended the page to free memory: start it again instead of closing the app. */
                @Override
                public boolean onRenderProcessGone(WebView page, RenderProcessGoneDetail detail) {
                    recreate();
                    return true;
                }
            }
        );
    }

    /** Back goes to the previous page; on the first one it leaves the app, which stays open behind. */
    private void handleBack(WebView page) {
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    if (page.canGoBack() && !isOffline(page)) page.goBack();
                    else moveTaskToBack(true);
                }
            }
        );
    }

    private static boolean isOffline(WebView page) {
        String url = page.getUrl();
        return url != null && url.endsWith("/offline.html");
    }

    private void openOutside(String url) {
        Uri address = Uri.parse(url);
        if (!"https".equals(address.getScheme())) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, address));
        } catch (ActivityNotFoundException e) {
            // A phone without a browser has nothing to open it with.
        }
    }
}
