import { useAuth } from "@clerk/expo";
import { useURL } from "expo-linking";
import { router } from "expo-router";
import { useEffect } from "react";

/**
 * Landing route for the OAuth redirect (`freedfinance://sso-callback` and the
 * web equivalent). `ClerkProvider` already runs `maybeCompleteAuthSession()`
 * on web, and the native flow is completed by `useGoogleSignIn`.
 *
 * This screen exists so the deep link has somewhere to land. It used to render
 * nothing and stop there, which left the app on a blank screen whenever the
 * in-flight SSO promise was gone (for example when Expo Go reopened the app).
 * Now it hands control back to the session gate, which decides between `/` and
 * `/login`.
 */
export default function SsoCallbackRoute() {
  const { isLoaded } = useAuth();
  const url = useURL();

  useEffect(() => {
    if (!__DEV__) {
      return;
    }

    // The single piece of evidence for a native SSO failure: did Clerk attach
    // the rotating token nonce to the allowlisted redirect URL?
    // eslint-disable-next-line no-console -- dev-only breadcrumb, gated by __DEV__
    console.log("[sso-callback] url", url);
  }, [url]);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    // `/` re-checks the session and sends a guest to `/login`, so this route
    // never has to duplicate that decision.
    router.replace("/");
  }, [isLoaded]);

  return null;
}
