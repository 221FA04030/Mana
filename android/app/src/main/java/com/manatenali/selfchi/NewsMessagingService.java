package com.manatenali.selfchi;

import android.app.NotificationManager;
import android.service.notification.StatusBarNotification;
import android.util.Log;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationManagerCompat;
import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Objects;

/**
 * The push plugin's own service, which shows a message that comes while the app is on the screen
 * (presentationOptions in mobile/capacitor.config.ts). This only adds what happened to the phone's log:
 * `adb logcat -s ManaPush`. Android shows messages by itself while the app is hidden or closed, without coming here.
 */
public class NewsMessagingService extends MessagingService {

    static final String LOG = "ManaPush";

    @Override
    public void onNewToken(@NonNull String token) {
        Log.i(LOG, "new device token " + shortened(token));
        super.onNewToken(token);
    }

    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        Log.i(LOG, "message received while the app is open: " + message.getMessageId());
        super.onMessageReceived(message);
        RemoteMessage.Notification news = message.getNotification();
        if (news == null) return;
        if (!NotificationManagerCompat.from(this).areNotificationsEnabled()) Log.w(LOG, "not shown: notifications are off for this app");
        else Log.i(LOG, isShown(news.getTag()) ? "local notification shown" : "local notification not in the list");
    }

    private boolean isShown(String tag) {
        for (StatusBarNotification one : getSystemService(NotificationManager.class).getActiveNotifications())
            if (Objects.equals(one.getTag(), tag)) return true;
        return false;
    }

    /** Whoever has a whole token could be sent messages to: the log gets only its end. */
    static String shortened(String token) {
        return "…" + token.substring(Math.max(0, token.length() - 6));
    }
}
