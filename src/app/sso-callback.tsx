/**
 * Landing route for the OAuth redirect (`freedfinance://sso-callback` and the
 * web equivalent). `ClerkProvider` already runs `maybeCompleteAuthSession()`
 * on web, so this screen only needs to exist and render nothing.
 */
export default function SsoCallbackRoute() {
  return null;
}
