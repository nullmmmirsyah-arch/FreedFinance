import { router } from "expo-router";
import { View } from "react-native";

import {
  AppText,
  Button,
  Card,
  FreeSpendingCard,
  Screen,
} from "@/components/ui";
import { useMockAuth } from "@/mocks/MockAuthProvider";
import { useMockActions, useMockState } from "@/mocks/MockConvexProvider";
import {
  calculateFreeSpending,
  sumObligations,
} from "@/mocks/onboardingMath.ts";
import { formatIDR } from "@/utils/currency";

export default function HomeRoute() {
  const { user, signOut, resetAuth } = useMockAuth();
  const { draft, account } = useMockState();
  const actions = useMockActions();

  const freeSpending = calculateFreeSpending(draft);

  function handleSignOut() {
    signOut();
    router.replace("/login");
  }

  function handleResetOnboarding() {
    actions.resetOnboarding();
    router.replace("/onboarding");
  }

  function handleResetAuth() {
    resetAuth();
    router.replace("/login");
  }

  return (
    <Screen>
      <View className="gap-2">
        <AppText variant="display">Halo, {account?.name ?? "Akun Utama"}</AppText>
        <AppText tone="muted">{user?.email ?? "Sesi mock"}</AppText>
      </View>

      <FreeSpendingCard amount={freeSpending} />

      <Card>
        <View className="gap-3">
          <View className="flex-row items-center justify-between gap-3">
            <AppText variant="title">Akun</AppText>
            <AppText variant="caption" tone="muted">
              {account ? "Tersimpan" : "Belum dibuat"}
            </AppText>
          </View>
          <View className="gap-1">
            <AppText variant="label">Pemilik</AppText>
            <AppText variant="caption" tone="muted">
              {account?.ownerEmail || "—"}
            </AppText>
          </View>
          <View className="flex-row items-center justify-between gap-3">
            <AppText variant="label" tone="muted">
              Pemasukan bulanan
            </AppText>
            <AppText variant="label" tabular>
              {formatIDR(draft.incomeCents)}
            </AppText>
          </View>
          <View className="flex-row items-center justify-between gap-3">
            <AppText variant="label" tone="muted">
              Tabungan bulanan
            </AppText>
            <AppText variant="label" tabular>
              {formatIDR(draft.savingsCents)}
            </AppText>
          </View>
        </View>
      </Card>

      <Card>
        <View className="gap-3">
          <View className="flex-row items-center justify-between gap-3">
            <AppText variant="title">Kewajiban</AppText>
            <AppText variant="label" tabular tone="muted">
              {formatIDR(sumObligations(draft.obligations))}
            </AppText>
          </View>
          {draft.obligations.length > 0 ? (
            <View className="gap-2">
              {draft.obligations.map((obligation) => (
                <View
                  key={obligation.id}
                  className="flex-row items-center justify-between gap-3"
                >
                  <AppText variant="body">
                    {obligation.label.trim() || "Kewajiban"}
                  </AppText>
                  <AppText variant="label" tabular>
                    {formatIDR(obligation.amountCents)}
                  </AppText>
                </View>
              ))}
            </View>
          ) : (
            <AppText variant="caption" tone="muted">
              Belum ada kewajiban rutin.
            </AppText>
          )}
        </View>
      </Card>

      <View className="gap-3">
        <Button variant="secondary" fullWidth onPress={handleSignOut}>
          Keluar
        </Button>
        <Button variant="ghost" fullWidth onPress={handleResetOnboarding}>
          Reset Onboarding (dev)
        </Button>
        <Button variant="ghost" fullWidth onPress={handleResetAuth}>
          Reset Auth (dev)
        </Button>
      </View>
    </Screen>
  );
}
