import { useSSO } from "@clerk/expo/experimental";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

import { describeAuthError } from "@/utils/authErrors";

export type GoogleSignIn = {
  signInWithGoogle: () => Promise<boolean>;
  pending: boolean;
  error: string | null;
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
      // Omitted on web so the current origin is used; on native this resolves
      // to the app scheme (or `exp://` inside Expo Go).
      const redirectUrl =
        Platform.OS === "web"
          ? undefined
          : AuthSession.makeRedirectUri({ path: "sso-callback" });

      const { createdSessionId, signIn } = await startSSOFlow({
        strategy: "oauth_google",
        redirectUrl,
      });

      // A dismissed browser returns no session and no error: stay on the form.
      return Boolean(createdSessionId) || signIn?.status === "complete";
    } catch (thrown) {
      setError(describeAuthError(thrown));
      return false;
    } finally {
      setPending(false);
    }
  }, [startSSOFlow]);

  return { signInWithGoogle, pending, error };
}
