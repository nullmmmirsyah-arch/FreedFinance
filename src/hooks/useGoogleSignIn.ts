import { useSignUp } from "@clerk/expo";
import { useSSO } from "@clerk/expo/experimental";
import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

import { describeAuthError, isNewExternalAccount } from "@/utils/authErrors";

export type GoogleSignIn = {
  signInWithGoogle: () => Promise<boolean>;
  pending: boolean;
  error: string | null;
  clearError: () => void;
};

const UNSUPPORTED_ACCOUNT =
  "Akun ini memerlukan pengaturan tambahan. Silakan daftar via email.";

/**
 * Dev-only breadcrumb. The Google flow crosses app → browser → Clerk, so when it
 * stalls there is nothing on screen to inspect; this records which leg stopped.
 */
function logStage(stage: string, payload: Record<string, unknown>) {
  if (!__DEV__) {
    return;
  }

  // eslint-disable-next-line no-console -- dev-only breadcrumb, gated by __DEV__
  console.log(`[google-sign-in] ${stage}`, payload);
}

/**
 * Google OAuth through the system browser.
 *
 * `useSSO` from `@clerk/expo/experimental` finalizes an existing sign-in itself,
 * so this hook must not call `setActive` for that case. A first-time Google
 * account is different: Clerk answers `external_account_not_found` (a documented
 * transfer signal, not a failure) and no session exists until the verified
 * identity is transferred into a sign-up, which this hook does explicitly.
 */
export function useGoogleSignIn(): GoogleSignIn {
  const { startSSOFlow } = useSSO();
  const { signUp } = useSignUp();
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

  /** Turns a verified Google identity into a new account. */
  const createAccountFromGoogle = useCallback(async (): Promise<boolean> => {
    const { error: transferError } = await signUp.create({ transfer: true });

    logStage("transfer", {
      status: signUp.status,
      missingFields: signUp.missingFields,
      error: transferError ? describeAuthError(transferError) : null,
    });

    if (transferError) {
      setError(describeAuthError(transferError));
      return false;
    }

    if (signUp.status === "complete") {
      const { error: finalizeError } = await signUp.finalize();

      if (finalizeError) {
        setError(describeAuthError(finalizeError));
        return false;
      }

      return true;
    }

    setError(UNSUPPORTED_ACCOUNT);
    return false;
  }, [signUp]);

  const signInWithGoogle = useCallback(async () => {
    setPending(true);
    setError(null);

    try {
      // No explicit redirectUrl: `startSSOFlow` defaults to
      // `makeRedirectUri({ path: "sso-callback" })`, which resolves to
      // `freedfinance://sso-callback` in a standalone build, the current origin
      // on web, and an `exp://…` URL inside Expo Go. Each of those must be
      // allowlisted on the Clerk instance, otherwise Clerk omits the
      // `rotating_token_nonce` and the callback cannot be claimed.
      const redirectUrl = makeRedirectUri({ path: "sso-callback" });

      // Logged before the browser opens, because a stuck browser leaves nothing
      // else behind. This is the only proof of which URL the device used.
      logStage("start", { redirectUrl });

      const { createdSessionId, signIn, authSessionResult } =
        await startSSOFlow({ strategy: "oauth_google", redirectUrl });

      logStage("sso", {
        authSessionResult: authSessionResult?.type ?? null,
        signInStatus: signIn?.status ?? null,
        firstFactorStatus: signIn?.firstFactorVerification?.status ?? null,
        createdSessionId: Boolean(createdSessionId),
      });

      if (createdSessionId || signIn?.status === "complete") {
        return true;
      }

      // The browser came back, but the person has no account yet. Clerk signals
      // that as `external_account_not_found`; transferring is the documented
      // way to finish the sign-up.
      if (authSessionResult?.type === "success") {
        return await createAccountFromGoogle();
      }

      // Anything else is a dismissal or a cancelled browser session, which is not
      // an error and needs no banner.
      logStage("browser-closed", {
        authSessionResult: authSessionResult?.type ?? null,
      });
      return false;
    } catch (thrown) {
      if (isNewExternalAccount(thrown)) {
        logStage("new-account", { reason: "external_account_not_found" });
        return await createAccountFromGoogle();
      }

      logStage("failed", {
        message: thrown instanceof Error ? thrown.message : String(thrown),
      });
      setError(describeAuthError(thrown));
      return false;
    } finally {
      setPending(false);
    }
  }, [createAccountFromGoogle, startSSOFlow]);

  const clearError = useCallback(() => setError(null), []);

  return { signInWithGoogle, pending, error, clearError };
}
