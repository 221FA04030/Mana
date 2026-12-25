package com.manatenali.selfchi;

import android.net.Uri;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Set;

/**
 * Gives the website navigator.share, which Chrome on Android has and the WebView has not (without it the
 * Share button copies the link instead), and brings the "no connection" page back to the website. A plugin,
 * because plugins load before the first page does.
 */
@CapacitorPlugin(name = "Website")
public class WebsitePlugin extends Plugin {

    private static final String SHARE = """
        Object.defineProperty(navigator, 'share', {
          configurable: true,
          value: ({ title, text, url } = {}) =>
            Capacitor.nativePromise('Share', 'share', { title, text, url }).then(
              () => undefined,
              (err) => { throw new DOMException(err.message, 'AbortError'); },
            ),
        });
        """;

    @Override
    public void load() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return;
        WebViewCompat.addDocumentStartJavaScript(getBridge().getWebView(), SHARE, Set.of(getBridge().getServerUrl()));
    }

    /** offline.html has its own address, so "Try again" asks for /retry and the website is opened here. */
    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (!"localhost".equals(url.getHost()) || !"/retry".equals(url.getPath())) return null;
        getBridge().getWebView().loadUrl(getBridge().getServerUrl());
        return true;
    }
}
