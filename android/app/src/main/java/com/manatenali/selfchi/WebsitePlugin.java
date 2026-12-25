package com.manatenali.selfchi;

import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import android.util.Log;
import androidx.core.app.NotificationManagerCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Set;

/**
 * Gives the website navigator.share, which Chrome on Android has and the WebView has not (without it the
 * Share button copies the link instead), and brings the "no connection" page back to the website. A plugin,
 * because plugins load before the first page does. It also has what the site needs to know and do about push
 * messages that the push plugin does not offer (client/src/features/notifications/androidPush.js).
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

    /** Whether Android shows this app's notifications at all: someone can switch them off in the phone's settings. */
    @PluginMethod
    public void areNotificationsOn(PluginCall call) {
        call.resolve(new JSObject().put("isOn", NotificationManagerCompat.from(getContext()).areNotificationsEnabled()));
    }

    /** After a second "Don't allow" Android does not ask again: only the settings can change it. */
    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Intent settings = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        getActivity().startActivity(settings.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()));
        call.resolve();
    }

    @PluginMethod
    public void logPush(PluginCall call) {
        Log.i(NewsMessagingService.LOG, call.getString("text", ""));
        call.resolve();
    }

    /** offline.html has its own address, so "Try again" asks for /retry and the website is opened here. */
    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (!"localhost".equals(url.getHost()) || !"/retry".equals(url.getPath())) return null;
        getBridge().getWebView().loadUrl(getBridge().getServerUrl());
        return true;
    }
}
