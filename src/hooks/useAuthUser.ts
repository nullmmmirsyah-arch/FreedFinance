import { useAuth, useUser } from "@clerk/expo";

export type AuthUser = {
  isLoaded: boolean;
  isSignedIn: boolean;
  email: string;
  displayName: string;
  signOut: () => Promise<void>;
};

function firstNonEmpty(...values: Array<string | null | undefined>): string {
  for (const value of values) {
    const trimmed = value?.trim();

    if (trimmed) {
      return trimmed;
    }
  }

  return "";
}

/**
 * The single bridge between Clerk and the rest of the app. Screens read the
 * signed-in person from here, so a change in Clerk's user shape touches one
 * file instead of every screen.
 */
export function useAuthUser(): AuthUser {
  const { isLoaded, isSignedIn, signOut } = useAuth();
  const { user } = useUser();

  const email = user?.primaryEmailAddress?.emailAddress?.trim() ?? "";

  const displayName =
    firstNonEmpty(user?.fullName, user?.firstName, email) || "Akun";

  return {
    isLoaded,
    isSignedIn: Boolean(isSignedIn),
    email,
    displayName,
    signOut,
  };
}
