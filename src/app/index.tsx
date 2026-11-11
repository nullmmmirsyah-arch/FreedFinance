import type { ReactNode } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Screen } from "@/components/ui/Screen";
import { formatIDR } from "@/utils/currency";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <AppText variant="heading">{title}</AppText>
      {children}
    </View>
  );
}

export default function Index() {
  return (
    <Screen>
      <View className="gap-2">
        <AppText variant="display">FreedFinance</AppText>
        <AppText tone="muted">
          Uang Tenang, Keluarga Senang. Kurangi kecemasan finansial dengan Uang
          Bebas Pakai.
        </AppText>
      </View>

      <Section title="03 · Typography">
        <AppText variant="display">Find your calm</AppText>
        <AppText variant="heading">Uang Bebas Pakai</AppText>
        <AppText variant="title">Belanja Bulanan</AppText>
        <AppText variant="body">
          Kurangi kecemasan finansial dengan Uang Bebas Pakai.
        </AppText>
        <AppText variant="label">Aman untuk dipakai</AppText>
        <AppText variant="caption" tone="muted">
          Catatan transaksi
        </AppText>
        <View className="flex-row justify-between">
          <AppText variant="heading" tabular>
            {formatIDR(435_000_000)}
          </AppText>
          <AppText variant="label" tabular tone="muted">
            {formatIDR(15_000_000)}
          </AppText>
        </View>
        <AppText variant="label" tabular>
          {formatIDR(4_500_000)}
        </AppText>
      </Section>
    </Screen>
  );
}
