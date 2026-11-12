import { router } from "expo-router";
import { X } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";

import {
  AppText,
  Button,
  Card,
  Chip,
  FreeSpendingCard,
  IconButton,
  Input,
  ProgressBar,
  Screen,
  StatusBanner,
  Stepper,
} from "@/components/ui";
import { useMockAuth } from "@/mocks/MockAuthProvider";
import { useMockActions, useMockState } from "@/mocks/MockConvexProvider";
import {
  calculateFreeSpending,
  sumObligations,
} from "@/mocks/onboardingMath.ts";
import { OBLIGATION_PRESETS } from "@/mocks/onboardingPresets.ts";
import { formatIDR } from "@/utils/currency";

const TOTAL_STEPS = 6;
const SAVINGS_STEP = 10_000_000;

type SummaryRowProps = {
  label: string;
  cents: number;
  tone?: "default" | "warning";
};

function SummaryRow({ label, cents, tone = "default" }: SummaryRowProps) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <AppText variant="label" tone="muted">
        {label}
      </AppText>
      <AppText variant="label" tabular tone={tone}>
        {formatIDR(cents)}
      </AppText>
    </View>
  );
}

export default function OnboardingRoute() {
  const { user } = useMockAuth();
  const { draft, account } = useMockState();
  const actions = useMockActions();
  const [step, setStep] = useState(1);
  const [accountName, setAccountName] = useState("Akun Utama");

  const freeSpending = calculateFreeSpending(draft);
  const isNegative = freeSpending < 0;
  const canContinue = step === 2 ? draft.incomeCents > 0 : !isNegative;

  function handleCreateAccount() {
    actions.completeOnboarding({
      name: accountName,
      ownerEmail: user?.email ?? "",
    });
    setStep(6);
  }

  function handleResetOnboarding() {
    actions.resetOnboarding();
    setAccountName("Akun Utama");
    setStep(1);
  }

  return (
    <Screen>
      {step >= 2 ? (
        <View className="gap-3">
          <View className="flex-row items-center justify-between gap-2">
            <AppText variant="caption" tone="muted">
              Langkah {step} dari {TOTAL_STEPS}
            </AppText>
            <AppText variant="caption" tone="muted" tabular>
              {formatIDR(freeSpending)}
            </AppText>
          </View>
          <ProgressBar
            value={(step / TOTAL_STEPS) * 100}
            tone={isNegative ? "warning" : "safe"}
          />
          <View className="gap-1">
            <AppText variant="label">Uang Bebas Pakai</AppText>
            <AppText
              variant="heading"
              tabular
              tone={isNegative ? "warning" : "default"}
            >
              {formatIDR(freeSpending)}
            </AppText>
          </View>
          {isNegative ? (
            <StatusBanner tone="warning">
              Uang Bebas negatif. Kurangi kewajiban atau tabungan dulu sebelum
              lanjut.
            </StatusBanner>
          ) : null}
        </View>
      ) : null}

      {step === 1 ? (
        <View className="gap-6">
          <Card variant="highlight">
            <View className="gap-3">
              <AppText variant="title">Uang Tenang, Keluarga Senang</AppText>
              <AppText tone="muted">
                Sisihkan kewajiban dan tabungan lebih dulu. Yang tersisa adalah
                Uang Bebas Pakai: aman dibelanjakan tanpa rasa bersalah.
              </AppText>
            </View>
          </Card>
          <Button fullWidth onPress={() => setStep(2)}>
            Mulai
          </Button>
        </View>
      ) : null}

      {step === 2 ? (
        <View className="gap-4">
          <View className="gap-1">
            <AppText variant="title">Berapa pemasukan bulanan?</AppText>
            <AppText variant="caption" tone="muted">
              Masukkan total pemasukan keluarga per bulan.
            </AppText>
          </View>
          <Input
            variant="amount"
            label="Pemasukan bulanan"
            hint="Dalam Rupiah per bulan."
            value={draft.incomeCents}
            onValueChange={actions.setIncome}
          />
        </View>
      ) : null}

      {step === 3 ? (
        <View className="gap-4">
          <View className="gap-1">
            <AppText variant="title">Kewajiban rutin bulanan</AppText>
            <AppText variant="caption" tone="muted">
              Pilih yang berlaku. Ketuk lagi untuk membatalkan.
            </AppText>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {OBLIGATION_PRESETS.map((preset) => {
              const selected = draft.obligations.some(
                (obligation) => obligation.id === preset.id,
              );

              return (
                <Chip
                  key={preset.id}
                  selected={selected}
                  onPress={() => actions.toggleObligation(preset)}
                >
                  {preset.label}
                </Chip>
              );
            })}
          </View>
          {draft.obligations.length > 0 ? (
            <View className="gap-3">
              {draft.obligations.map((obligation) => (
                <Card key={obligation.id}>
                  <View className="gap-3">
                    <View className="flex-row items-center justify-between gap-3">
                      <AppText variant="label">
                        {obligation.label.trim() || "Kewajiban"}
                      </AppText>
                      <IconButton
                        icon={X}
                        tone="neutral"
                        size="sm"
                        accessibilityLabel={`Hapus ${
                          obligation.label.trim() || "kewajiban"
                        }`}
                        onPress={() => actions.toggleObligation(obligation)}
                      />
                    </View>
                    <Input
                      label="Nama kewajiban"
                      placeholder="Listrik"
                      value={obligation.label}
                      onChangeText={(text) =>
                        actions.renameObligation(obligation.id, text)
                      }
                    />
                    <Input
                      variant="amount"
                      label="Nominal bulanan"
                      value={obligation.amountCents}
                      onValueChange={(cents) =>
                        actions.setObligationAmount(obligation.id, cents)
                      }
                    />
                  </View>
                </Card>
              ))}
              <Card>
                <SummaryRow
                  label="Total kewajiban"
                  cents={sumObligations(draft.obligations)}
                />
              </Card>
            </View>
          ) : (
            <AppText variant="caption" tone="muted">
              Belum ada kewajiban dipilih.
            </AppText>
          )}
        </View>
      ) : null}

      {step === 4 ? (
        <View className="gap-4">
          <View className="gap-1">
            <AppText variant="title">Berapa yang ingin ditabung?</AppText>
            <AppText variant="caption" tone="muted">
              Sisihkan sebelum belanja agar tujuan tetap aman.
            </AppText>
          </View>
          <Input
            variant="amount"
            label="Tabungan bulanan"
            hint="Sisihkan sebelum belanja."
            value={draft.savingsCents}
            onValueChange={actions.setSavings}
          />
          <Stepper
            value={draft.savingsCents}
            step={SAVINGS_STEP}
            min={0}
            max={draft.incomeCents}
            onChange={actions.setSavings}
          />
        </View>
      ) : null}

      {step === 5 ? (
        <View className="gap-4">
          <View className="gap-1">
            <AppText variant="title">Buat akun utama</AppText>
            <AppText variant="caption" tone="muted">
              Ringkasan ini yang akan tersimpan di akun Anda.
            </AppText>
          </View>
          <Card>
            <View className="gap-2">
              <SummaryRow
                label="Pemasukan"
                cents={draft.incomeCents}
              />
              <SummaryRow
                label="Kewajiban"
                cents={sumObligations(draft.obligations)}
              />
              <SummaryRow label="Tabungan" cents={draft.savingsCents} />
              <View className="mt-1 border-t border-border pt-2 dark:border-border-dark">
                <SummaryRow
                  label="Uang Bebas Pakai"
                  cents={freeSpending}
                  tone={isNegative ? "warning" : "default"}
                />
              </View>
            </View>
          </Card>
          <Input
            label="Nama akun"
            hint="Kosongkan untuk memakai Akun Utama."
            value={accountName}
            onChangeText={setAccountName}
            autoCapitalize="words"
          />
        </View>
      ) : null}

      {step === 6 ? (
        <View className="gap-6">
          <View className="gap-1">
            <AppText variant="display">Selamat!</AppText>
            <AppText tone="muted">
              Akun {account?.name ?? "Akun Utama"} siap dipakai. Ini Uang Bebas
              Pakai pertama Anda.
            </AppText>
          </View>
          <FreeSpendingCard amount={freeSpending} />
          <Card>
            <View className="gap-2">
              <SummaryRow label="Pemasukan" cents={draft.incomeCents} />
              <SummaryRow
                label="Kewajiban"
                cents={sumObligations(draft.obligations)}
              />
              <SummaryRow label="Tabungan" cents={draft.savingsCents} />
            </View>
          </Card>
          <View className="gap-3">
            <Button
              variant="secondary"
              fullWidth
              onPress={handleResetOnboarding}
            >
              Reset Onboarding
            </Button>
            <Button fullWidth onPress={() => router.replace("/home")}>
              Selesai
            </Button>
          </View>
        </View>
      ) : null}

      {step >= 2 && step <= 5 ? (
        <View className="flex-row gap-3">
          <Button
            variant="secondary"
            className="flex-1"
            onPress={() => setStep(step - 1)}
          >
            Kembali
          </Button>
          {step === 5 ? (
            <Button
              className="flex-1"
              disabled={!canContinue}
              onPress={handleCreateAccount}
            >
              Buat Akun
            </Button>
          ) : (
            <Button
              className="flex-1"
              disabled={!canContinue}
              onPress={() => setStep(step + 1)}
            >
              Lanjut
            </Button>
          )}
        </View>
      ) : null}
    </Screen>
  );
}
