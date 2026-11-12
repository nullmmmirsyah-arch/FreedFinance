import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { mockConvexStore } from "./MockConvexStore.ts";
import {
  checkMockCredentials,
  type MockSignInResult,
} from "./mockAuth.ts";

type MockUser = { email: string };

export type MockAuthValue = {
  isSignedIn: boolean;
  user: MockUser | null;
  signIn(email: string, password: string): MockSignInResult;
  signOut(): void;
  resetAuth(): void;
};

const MockAuthContext = createContext<MockAuthValue | null>(null);

export function MockAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MockUser | null>(null);

  const signIn = useCallback((email: string, password: string) => {
    const result = checkMockCredentials(email, password);
    if (result.ok) {
      setUser({ email: result.email });
    }
    return result;
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
  }, []);

  const resetAuth = useCallback(() => {
    setUser(null);
    mockConvexStore.resetOnboarding();
  }, []);

  const value = useMemo<MockAuthValue>(
    () => ({
      isSignedIn: user !== null,
      user,
      signIn,
      signOut,
      resetAuth,
    }),
    [user, signIn, signOut, resetAuth],
  );

  return (
    <MockAuthContext.Provider value={value}>
      {children}
    </MockAuthContext.Provider>
  );
}

export function useMockAuth(): MockAuthValue {
  const value = useContext(MockAuthContext);

  if (!value) {
    throw new Error("useMockAuth must be used inside MockAuthProvider.");
  }

  return value;
}
