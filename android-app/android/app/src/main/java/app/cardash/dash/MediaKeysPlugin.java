package app.cardash.dash;

import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.content.Context;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.ActivityCallback;
import android.content.Intent;
import android.media.AudioManager;
import android.view.KeyEvent;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Sends media key presses (play/pause, next, previous) to whatever player is active, or opens the default music app. */
@CapacitorPlugin(name = "MediaKeys")
public class MediaKeysPlugin extends Plugin {
    @PluginMethod
    public void send(PluginCall call) {
        String key = call.getString("key", "");
        try {
            if ("app".equals(key)) {
                Intent i = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_MUSIC);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
                return;
            }
            int code;
            switch (key) {
                case "play": code = KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE; break;
                case "next": code = KeyEvent.KEYCODE_MEDIA_NEXT; break;
                case "prev": code = KeyEvent.KEYCODE_MEDIA_PREVIOUS; break;
                default: call.resolve(); return;
            }
            AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            am.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, code));
            am.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, code));
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    /** Shows the system dialog "allow CarDash to turn on Bluetooth?". */
    @PluginMethod
    public void enableBt(PluginCall call) {
        try {
            startActivityForResult(call, new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), "enableResult");
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @ActivityCallback
    private void enableResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject o = new JSObject();
        o.put("ok", result.getResultCode() == Activity.RESULT_OK);
        call.resolve(o);
    }
}
