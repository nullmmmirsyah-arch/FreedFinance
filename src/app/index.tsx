import { Redirect } from "expo-router";

import { useAuthUser } from "@/hooks/useAuthUser";
import { useMockState } from "@/mocks/MockConvexProvider";

export default function Index() {
  const { isLoaded, isSignedIn } = useAuthUser();
  const { account } = useMockState();

  if (!isLoaded) {
    return null;
  }

  if (!isSignedIn) {
    return <Redirect href="/login" />;
  }

  if (!account) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/home" />;
}
