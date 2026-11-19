import { useAuth } from "@clerk/expo";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import type { ReactNode } from "react";

// Pola yang sama dengan key Clerk di _layout.tsx: lempar di module scope
// bila env hilang, supaya kegagalannya jelas sejak startup.
const url = process.env.EXPO_PUBLIC_CONVEX_URL;

if (!url) {
  throw new Error("Missing EXPO_PUBLIC_CONVEX_URL in .env.local");
}

const client = new ConvexReactClient(url);

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  return (
    <ConvexProviderWithClerk client={client} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}
