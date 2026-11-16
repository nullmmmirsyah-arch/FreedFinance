import { useSSO } from "@clerk/expo/experimental";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

import { describeAuthError } from "@/utils/authErrors";

export type GoogleSignIn = {
  signInWithGoogle: () => Promise<boolean>;
  pending: boolean;
  error: string | null;
  clearError: () => void;
};

/**
 * Google OAuth through the system browser.
 *
 * `useSSO` from `@clerk/expo/experimental` already finalizes the returned
 * sign-in/sign-up and activates an existing session, so this hook must not
 * call `setActive` itself.
 */
export function useGoogleSignIn(): GoogleSignIn {
  const { startSSOFlow } = useSSO();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== "android") {
      return;
    }

    void WebBrowser.warmUpAsync();

    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setPending(true);
    setError(null);

    try {
      // No explicit redirectUrl: `startSSOFlow` defaults to
      // `makeRedirectUri({ path: "sso-callback" })`, which resolves to
      // `freedfinance://sso-callback` in a standalone build, the current origin
      // on web, and an `exp://…` URL inside Expo Go.
      const { createdSessionId, signIn, authSessionResult } =
        await startSSOFlow({ strategy: "oauth_google" });

      if (createdSessionId || signIn?.status === "complete") {
        return true;
      }

      // No session and no thrown error: the flow did not result in a new session.
      // This happens if the user dismisses the browser, or if the sign-up requires
      // additional fields that we do not support in this custom flow.
      if (authSessionResult?.type === "success") {
        setError(
          "Akun ini memerlukan pengaturan tambahan. Silakan daftar via email.",
        );
      }

      return false;
    } catch (thrown) {
      setError(describeAuthError(thrown));
      return false;
    } finally {
      setPending(false);
    }
  }, [startSSOFlow]);

  const clearError = useCallback(() => setError(null), []);

  return { signInWithGoogle, pending, error, clearError };
}
