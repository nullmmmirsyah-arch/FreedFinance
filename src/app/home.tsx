import { Redirect, router } from "expo-router";
import {
  Landmark,
  LogOut,
  PiggyBank,
  ReceiptText,
  RotateCcw,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react-native";
import { View } from "react-native";

import {
  AppText,
  Badge,
  Button,
  Card,
  FreeSpendingCard,
  IconTile,
  presetIcon,
  Screen,
} from "@/components/ui";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useMockActions, useMockState } from "@/mocks/MockConvexProvider";
import {
  calculateFreeSpending,
  formatIntervalShort,
  monthlyEquivalentCents,
  sumObligations,
} from "@/mocks/onboardingMath.ts";
import { formatIDR } from "@/utils/currency";

export default function HomeRoute() {
  const { email, signOut, isLoaded, isSignedIn } = useAuthUser();
  const { draft, account } = useMockState();
  const actions = useMockActions();
  const colors = useThemeColors();

  const freeSpending = calculateFreeSpending(draft);
  const isNegative = freeSpending < 0;

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
  }

  function handleResetOnboarding() {
    actions.resetOnboarding();
    router.replace("/onboarding");
  }

  if (!isLoaded) {
    return null;
  }

  if (!isSignedIn) {
    return <Redirect href="/login" />;
  }

  return (
    <Screen>
      <View className="flex-row items-center gap-3 pt-2">
        <View className="flex-1 gap-0.5">
          <AppText variant="caption" tone="muted">
            Selamat datang
          </AppText>
          <AppText variant="display" numberOfLines={1}>
            {account?.name ?? "Akun Utama"}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {email || "Akun"}
          </AppText>
        </View>
        <IconTile icon={UserRound} tone="accent" size="lg" />
      </View>

      <FreeSpendingCard
        amount={freeSpending}
        label="Uang Bebas Pakai"
        status={isNegative ? "warning" : "safe"}
        statusLabel={isNegative ? "Perlu disesuaikan" : "Aman untuk dipakai"}
        icon={Sparkles}
        caption="Sisa aman untuk dipakai bulan ini."
      />

      <Card variant="elevated">
        <View className="gap-4">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-2">
              <Landmark color={colors.primary} size={18} strokeWidth={2.2} />
              <AppText variant="title">Akun</AppText>
            </View>
            <Badge tone={account ? "safe" : "neutral"}>
              {account ? "Tersimpan" : "Belum dibuat"}
            </Badge>
          </View>

          <View className="flex-row items-center gap-2.5 rounded-xl bg-surface p-3 dark:bg-surface-dark">
            <IconTile icon={Wallet} tone="neutral" size="sm" />
            <View className="flex-1 gap-0.5">
              <AppText variant="caption" tone="muted">
                Pemilik
              </AppText>
              <AppText variant="label" numberOfLines={1}>
                {account?.ownerEmail || "-"}
              </AppText>
            </View>
          </View>

          <View className="gap-2">
            <View className="flex-row items-center justify-between gap-3">
              <AppText variant="label" tone="muted">
                Pemasukan bulanan
              </AppText>
              <AppText variant="label" tabular>
                {formatIDR(draft.incomeCents)}
              </AppText>
            </View>
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-row items-center gap-2">
                <PiggyBank
                  color={colors.primary}
                  size={16}
                  strokeWidth={2.2}
                />
                <AppText variant="label" tone="muted">
                  Tabungan bulanan
                </AppText>
              </View>
              <AppText variant="label" tabular>
                {formatIDR(draft.savingsCents)}
              </AppText>
            </View>
          </View>
        </View>
      </Card>

      <Card variant="elevated">
        <View className="gap-4">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-2">
              <ReceiptText
                color={colors.primary}
                size={18}
                strokeWidth={2.2}
              />
              <AppText variant="title">Kewajiban</AppText>
            </View>
            <Badge tone="neutral">
              {formatIDR(sumObligations(draft.obligations))}
            </Badge>
          </View>

          <AppText variant="caption" tone="muted">
            Cadangan bulanan — kewajiban tahunan sudah dirata-ratakan.
          </AppText>

          {draft.obligations.length > 0 ? (
            <View className="gap-2">
              {draft.obligations.map((obligation) => {
                const Icon = presetIcon(obligation.presetId);

                return (
                  <View
                    key={obligation.id}
                    className="flex-row items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2.5 dark:bg-surface-dark"
                  >
                    <View className="flex-1 flex-row items-center gap-2.5">
                      <IconTile icon={Icon} tone="sage" size="sm" />
                      <AppText
                        variant="label"
                        className="flex-1"
                        numberOfLines={1}
                      >
                        {obligation.label.trim() || "Kewajiban"}
                      </AppText>
                    </View>
                    <View className="items-end gap-0.5">
                      <AppText variant="label" tabular>
                        {formatIDR(obligation.amountCents)} /{" "}
                        {formatIntervalShort(
                          obligation.intervalUnit,
                          obligation.intervalCount,
                        )}
                      </AppText>
                      {obligation.intervalUnit !== "month" ||
                      obligation.intervalCount !== 1 ? (
                        <AppText variant="caption" tone="muted" tabular>
                          ≈ {formatIDR(monthlyEquivalentCents(obligation))} / bln
                        </AppText>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <AppText variant="caption" tone="muted">
              Belum ada kewajiban rutin.
            </AppText>
          )}
        </View>
      </Card>

      <View className="gap-3">
        <Button
          variant="secondary"
          fullWidth
          iconLeft={LogOut}
          onPress={handleSignOut}
        >
          Keluar
        </Button>
        <Button
          variant="ghost"
          fullWidth
          iconLeft={RotateCcw}
          onPress={handleResetOnboarding}
        >
          Reset Onboarding (dev)
        </Button>
      </View>
    </Screen>
  );
}
