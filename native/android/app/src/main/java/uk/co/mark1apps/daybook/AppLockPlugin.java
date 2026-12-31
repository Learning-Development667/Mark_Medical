package uk.co.mark1apps.daybook;

import android.app.KeyguardManager;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppLock")
public class AppLockPlugin extends Plugin {

    private PluginCall waiting;

    @PluginMethod
    public void ask(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (waiting != null) answer(waiting, false, false);
            waiting = null;
            if (getActivity().getSupportFragmentManager().isStateSaved()) waiting = call;
            else check(call);
        });
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        PluginCall call = waiting;
        waiting = null;
        if (call != null) check(call);
    }

    private void check(PluginCall call) {
        KeyguardManager guard = getContext().getSystemService(KeyguardManager.class);
        if (guard == null || !guard.isDeviceSecure()) {
            answer(call, false, guard != null);
            return;
        }
        BiometricPrompt prompt = new BiometricPrompt(
            getActivity(),
            ContextCompat.getMainExecutor(getContext()),
            new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                    answer(call, true, false);
                }

                @Override
                public void onAuthenticationError(int code, @NonNull CharSequence words) {
                    answer(call, false, false);
                }
            }
        );
        prompt.authenticate(
            new BiometricPrompt.PromptInfo.Builder()
                .setTitle(call.getString("reason", "Unlock Daybook"))
                .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                .setConfirmationRequired(false)
                .build()
        );
    }

    private void answer(PluginCall call, boolean ok, boolean none) {
        call.resolve(new JSObject().put("ok", ok).put("none", none));
    }
}
