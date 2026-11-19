import { Redirect, router } from "expo-router";
import {
  Landmark,
  LogOut,
  PiggyBank,
  ReceiptText,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react-native";
import { View } from "react-native";

import {
  AppText,
  Badge,
  Button,
  Card,
  FreeSpendingCard,
  IconButton,
  IconTile,
  presetIcon,
  Screen,
} from "@/components/ui";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useBudget } from "@/hooks/useBudget";
import { useHousehold } from "@/hooks/useHousehold";
import { formatIntervalShort } from "../../convex/lib/money";
import { formatIDR } from "@/utils/currency";

export default function HomeRoute() {
  const { email, signOut, isLoaded, isSignedIn } = useAuthUser();
  const budget = useBudget();
  const household = useHousehold();
  const colors = useThemeColors();

  const householdName = household.data?.household.name ?? "Keluarga Saya";

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
  }

  if (!isLoaded) {
    return null;
  }

  if (!isSignedIn) {
    return <Redirect href="/login" />;
  }

  // Anggaran masih dimuat; beranda hanya menampilkan data server.
  if (budget.data === undefined) {
    return null;
  }

  if (budget.data === null) {
    return <Redirect href="/" />;
  }

  const data = budget.data;

  // Owner bisa mereset onboarding saat anggota sedang di beranda. Tanpa gate
  // ini anggota melihat Rp 0 berlabel "Aman" tanpa jalan kembali ke onboarding.
  if (data.budget.completedAt === null) {
    return <Redirect href="/onboarding" />;
  }

  const freeSpending = data.freeSpendingCents;
  const isNegative = freeSpending < 0;

  return (
    <Screen>
      <View className="flex-row items-center gap-3 pt-2">
        <View className="flex-1 gap-0.5">
          <AppText variant="caption" tone="muted">
            Selamat datang
          </AppText>
          <AppText variant="display" numberOfLines={1}>
            {householdName}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {email || "Akun"}
          </AppText>
        </View>
        <IconButton
          icon={Users}
          tone="neutral"
          accessibilityLabel="Rumah tangga"
          onPress={() => router.push("/household")}
        />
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
          <View className="flex-row items-center gap-2">
            <Landmark color={colors.primary} size={18} strokeWidth={2.2} />
            <AppText variant="title">Ringkasan Bulanan</AppText>
          </View>

          <View className="gap-2">
            <View className="flex-row items-center justify-between gap-3">
              <AppText variant="label" tone="muted">
                Pemasukan bulanan
              </AppText>
              <AppText variant="label" tabular>
                {formatIDR(data.budget.incomeCents)}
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
                {formatIDR(data.budget.savingsCents)}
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
              {formatIDR(data.monthlyObligationCents)}
            </Badge>
          </View>

          <AppText variant="caption" tone="muted">
            Cadangan bulanan — kewajiban tahunan sudah dirata-ratakan.
          </AppText>

          {data.obligations.length > 0 ? (
            <View className="gap-2">
              {data.obligations.map((obligation) => {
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
                          ≈ {formatIDR(obligation.monthlyEquivalentCents)} / bln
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

      <Button
        variant="secondary"
        fullWidth
        iconLeft={LogOut}
        onPress={handleSignOut}
      >
        Keluar
      </Button>
    </Screen>
  );
}
