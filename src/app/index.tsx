import { Redirect } from "expo-router";

import { useMockAuth } from "@/mocks/MockAuthProvider";
import { useMockState } from "@/mocks/MockConvexProvider";

export default function Index() {
  const { isSignedIn } = useMockAuth();
  const { account } = useMockState();

  if (!isSignedIn) {
    return <Redirect href="/login" />;
  }

  if (!account) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/home" />;
}
