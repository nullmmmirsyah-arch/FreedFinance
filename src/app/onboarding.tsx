import { Redirect, router } from "expo-router";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Landmark,
  Leaf,
  Mail,
  PiggyBank,
  Plus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from "lucide-react-native";
import { useState } from "react";
import { Keyboard, Pressable, View } from "react-native";

import {
  AppHeader,
  AppText,
  Badge,
  Button,
  Card,
  Chip,
  FreeSpendingCard,
  IconButton,
  IconTile,
  Input,
  PaymentIntervalField,
  presetIcon,
  Screen,
  StatusBanner,
  StepProgress,
  Stepper,
} from "@/components/ui";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useBudget } from "@/hooks/useBudget";
import { useBudgetActions } from "@/hooks/useBudgetActions";
import { useBudgetDraft } from "@/hooks/useBudgetDraft";
import { useHousehold } from "@/hooks/useHousehold";
import { MAX_LABEL_LENGTH } from "../../convex/lib/budgetRules";
import { formatIntervalShort } from "../../convex/lib/money";
import { OBLIGATION_PRESETS } from "../../convex/lib/presets";
import { isOptimisticId } from "@/utils/budgetDraft";
import { formatIDR, formatIDRCompact } from "@/utils/currency";

const TOTAL_STEPS = 6;
const SAVINGS_STEP = 10_000_000;

const INCOME_PRESETS = [
  500_000_000, 1_000_000_000, 1_500_000_000, 2_000_000_000,
];

const SAVINGS_PRESETS = [
  50_000_000, 100_000_000, 200_000_000, 300_000_000,
];

const DOTS = {
  primary: "bg-primary dark:bg-primary-dark",
  warning: "bg-warning dark:bg-warning-dark",
  muted: "bg-muted dark:bg-muted-dark",
} as const;

type BudgetRowProps = {
  label: string;
  cents: number;
  dotTone?: keyof typeof DOTS;
  detail?: string;
  negative?: boolean;
};

function BudgetRow({
  label,
  cents,
  dotTone,
  detail,
  negative = false,
}: BudgetRowProps) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <View className="flex-1 flex-row items-center gap-2">
        {dotTone ? (
          <View className={["h-2 w-2 rounded-full", DOTS[dotTone]].join(" ")} />
        ) : null}
        <AppText variant="body" tone="muted" className="flex-shrink">
          {label}
        </AppText>
        {detail ? (
          <AppText variant="caption" tone="muted">
            {detail}
          </AppText>
        ) : null}
      </View>
      <AppText variant="label" tabular>
        {negative ? "- " : ""}
        {formatIDR(cents)}
      </AppText>
    </View>
  );
}

type StepActionsProps = {
  onBack: () => void;
  onNext: () => void;
  nextLabel?: string;
  disabled?: boolean;
  loading?: boolean;
};

function StepActions({
  onBack,
  onNext,
  nextLabel = "Lanjut",
  disabled = false,
  loading = false,
}: StepActionsProps) {
  return (
    <View className="flex-row items-center gap-3">
      <Button
        variant="secondary"
        className="w-1/3"
        disabled={loading}
        onPress={onBack}
      >
        Kembali
      </Button>
      <Button
        className="flex-1"
        disabled={disabled || loading}
        loading={loading}
        iconRight={ArrowRight}
        onPress={onNext}
      >
        {nextLabel}
      </Button>
    </View>
  );
}

export default function OnboardingRoute() {
  const { email, isLoaded, isSignedIn } = useAuthUser();
  const budget = useBudget();
  const household = useHousehold();
  const actions = useBudgetActions();
  const draft = useBudgetDraft(budget.data, actions);
  const colors = useThemeColors();
  const [step, setStep] = useState(1);
  const [editingObligationId, setEditingObligationId] = useState<string | null>(
    null,
  );
  const [completing, setCompleting] = useState(false);

  const freeSpending = draft.freeSpendingCents;
  const obligationsTotal = draft.monthlyObligationCents;
  const householdName = household.data?.household.name ?? "Keluarga Saya";
  const isNegative = freeSpending < 0;
  const canContinue = step === 2 ? draft.incomeCents > 0 : !isNegative;
  const freeStatus = isNegative
    ? "warning"
    : draft.incomeCents > 0
      ? "safe"
      : "neutral";

  function goToStep(next: number) {
    Keyboard.dismiss();
    draft.flush();
    setEditingObligationId(null);
    setStep(next);
  }

  async function handleCreateAccount() {
    if (isNegative || completing) {
      return;
    }

    // Kiriman tertunda dikirim lebih dulu; Convex memproses mutation satu
    // klien secara berurutan, jadi `complete` melihat nilai terbaru.
    draft.flush();
    setCompleting(true);
    try {
      const completed = await actions.complete();
      if (completed === null) {
        return;
      }
      goToStep(6);
    } finally {
      setCompleting(false);
    }
  }

  if (!isLoaded) {
    return null;
  }

  if (!isSignedIn) {
    return <Redirect href="/login" />;
  }

  // Anggaran belum terbaca dari server; layar ini hanya bermakna bila ada.
  if (budget.data === undefined) {
    return null;
  }

  if (budget.data === null) {
    return <Redirect href="/" />;
  }

  const actionErrorBanner = actions.error ? (
    <StatusBanner
      tone="warning"
      title="Perubahan belum tersimpan"
      onDismiss={actions.dismissError}
    >
      {actions.error.message}
    </StatusBanner>
  ) : null;

  const freeSpendingFooter =
    draft.incomeCents > 0 ? (
      <View className="flex-row flex-wrap items-center gap-1 rounded-xl bg-surface px-3 py-2 dark:bg-surface-dark">
        <AppText variant="caption" tone="muted" tabular>
          Gaji: {formatIDR(draft.incomeCents)}
        </AppText>
        <AppText variant="caption" tone="muted">
          −
        </AppText>
        <AppText variant="caption" tone="primary" tabular>
          Kewajiban: {formatIDR(obligationsTotal)}
        </AppText>
      </View>
    ) : undefined;

  return (
    <Screen>
      {step === 1 ? (
        <View className="gap-5 pt-2">
          {/* Jalan keluar untuk anggota yang dilempar ke onboarding karena
              pemilik mereset anggaran: tanpa ini layar ini tanpa pintu keluar. */}
          <AppHeader
            title="Onboarding"
            onBack={() => router.replace("/household")}
          />
          <StepProgress step={1} total={TOTAL_STEPS} />

          <Card variant="elevated">
            <View className="gap-5">
              <View className="flex-row items-center justify-between gap-3">
                <IconTile icon={Leaf} tone="accent" size="lg" />
                <Badge tone="safe">Prinsip Uang Tenang</Badge>
              </View>

              <View className="gap-2">
                <AppText variant="display">
                  Uang Tenang,{"\n"}
                  <AppText variant="display" tone="primary">
                    Keluarga Senang.
                  </AppText>
                </AppText>
                <AppText tone="muted">
                  FreedFinance membantu Anda menghitung{" "}
                  <AppText variant="body" className="font-nunito-bold">
                    Uang Bebas
                  </AppText>{" "}
                  — uang yang benar-benar aman dibelanjakan setiap bulan
                  setelah semua kewajiban dan tabungan diamankan.
                </AppText>
              </View>

              <View className="gap-3">
                {[
                  {
                    icon: Wallet,
                    title: "Hitung pemasukan bulanan bersih",
                    caption: "Gaji pokok, bonus, dan pendapatan usaha rutin",
                  },
                  {
                    icon: Landmark,
                    title: "Kunci kewajiban rutin",
                    caption: "Listrik, sewa hunian, air, dan cicilan terjadwal",
                  },
                  {
                    icon: PiggyBank,
                    title: "Sisihkan tabungan di awal",
                    caption: "Dana darurat & masa depan sebelum belanja harian",
                  },
                ].map((pillar) => (
                  <View
                    key={pillar.title}
                    className="flex-row items-center gap-3 rounded-xl bg-surface p-3 dark:bg-surface-dark"
                  >
                    <IconTile icon={pillar.icon} tone="neutral" size="sm" />
                    <View className="flex-1 gap-0.5">
                      <AppText variant="label">{pillar.title}</AppText>
                      <AppText variant="caption" tone="muted">
                        {pillar.caption}
                      </AppText>
                    </View>
                    <CheckCircle2
                      color={colors.primary}
                      size={18}
                      strokeWidth={2.2}
                    />
                  </View>
                ))}
              </View>

              <View className="flex-row items-center gap-2.5 rounded-xl bg-accent-container px-3.5 py-2.5 dark:bg-accent-container-dark">
                <Sparkles
                  color={colors.accentForeground}
                  size={20}
                  strokeWidth={2.2}
                />
                <AppText variant="caption" tone="accent" className="flex-1">
                  Bebas rasa bersalah saat ngopi atau liburan, karena semua pos
                  penting sudah aman terlindungi.
                </AppText>
              </View>
            </View>
          </Card>

          <Button
            fullWidth
            iconRight={ArrowRight}
            onPress={() => goToStep(2)}
          >
            Mulai Sekarang
          </Button>

          <View className="flex-row items-center justify-center gap-1.5">
            <ShieldCheck color={colors.primary} size={14} strokeWidth={2.2} />
            <AppText variant="caption" tone="muted">
              Data tersimpan aman dan tersinkron dengan keluarga
            </AppText>
          </View>
        </View>
      ) : null}

      {step === 2 ? (
        <View className="gap-4">
          <AppHeader
            title="Pemasukan Bulanan"
            onBack={() => goToStep(1)}
          />
          <StepProgress step={2} total={TOTAL_STEPS} />

          <FreeSpendingCard
            amount={freeSpending}
            label="Uang Bebas Sementara"
            status={freeStatus}
            statusLabel={draft.incomeCents > 0 ? "Aman" : "Belum diatur"}
            icon={Sparkles}
          />

          <Card variant="elevated">
            <View className="gap-5">
              <View className="gap-1">
                <AppText variant="heading">
                  Berapa pemasukan bulanan Anda?
                </AppText>
                <AppText variant="caption" tone="muted">
                  Masukkan total gaji atau pemasukan bersih bulanan seluruh
                  keluarga.
                </AppText>
              </View>

              <View className="gap-2">
                <Input
                  variant="amount"
                  size="lg"
                  label="Pemasukan bulanan"
                  placeholder="0"
                  value={draft.incomeCents}
                  onValueChange={draft.setIncome}
                />
                <AppText variant="caption" tone="muted">
                  Dalam Rupiah per bulan. Nilai disimpan akurat dalam sen
                  integer.
                </AppText>
              </View>

              <View className="gap-2.5">
                <AppText variant="caption" tone="muted">
                  PILIHAN CEPAT
                </AppText>
                <View className="flex-row flex-wrap gap-2">
                  {INCOME_PRESETS.map((preset) => (
                    <Chip
                      key={preset}
                      tone="subtle"
                      selected={draft.incomeCents === preset}
                      onPress={() => draft.setIncome(preset)}
                    >
                      {formatIDRCompact(preset)}
                    </Chip>
                  ))}
                </View>
              </View>

              <View className="flex-row items-center gap-2.5 rounded-xl bg-accent-container px-3.5 py-2.5 dark:bg-accent-container-dark">
                <Sparkles
                  color={colors.accentForeground}
                  size={20}
                  strokeWidth={2.2}
                />
                <AppText variant="caption" tone="accent" className="flex-1">
                  Fondasi yang kokoh dimulai dari keterbukaan mencatat
                  pendapatan nyata.
                </AppText>
              </View>
            </View>
          </Card>

          {actionErrorBanner}

          <StepActions
            onBack={() => goToStep(1)}
            onNext={() => goToStep(3)}
            disabled={!canContinue}
          />
        </View>
      ) : null}

      {step === 3 ? (
        <View className="gap-4">
          <AppHeader
            title="Kewajiban Rutin"
            onBack={() => goToStep(2)}
          />
          <StepProgress
            step={3}
            total={TOTAL_STEPS}
            tone={isNegative ? "warning" : "safe"}
          />

          <FreeSpendingCard
            amount={freeSpending}
            label="Uang Bebas Sementara"
            status={freeStatus}
            statusLabel={isNegative ? "Perlu disesuaikan" : "Aman"}
            icon={Sparkles}
            footer={freeSpendingFooter}
          />

          <View className="gap-1">
            <AppText variant="heading">
              Pilih kewajiban rutin
            </AppText>
            <AppText variant="caption" tone="muted">
              Kewajiban adalah pos wajib. Atur ritme bayarnya — tahunan atau
              per beberapa bulan otomatis dirata-ratakan ke bulanan.
            </AppText>
          </View>

          <View className="flex-row flex-wrap gap-2">
            {OBLIGATION_PRESETS.map((preset) => {
              const count = draft.obligations.filter(
                (obligation) => obligation.presetId === preset.id,
              ).length;
              const Icon = presetIcon(preset.id);

              return (
                <Chip
                  key={preset.id}
                  tone="subtle"
                  selected={count > 0}
                  count={count}
                  icon={Icon}
                  meta={formatIDRCompact(preset.amountCents) + " /bln"}
                  showCheck
                  onPress={() => {
                    draft.flush();
                    void actions.toggleObligation(preset.id);
                  }}
                >
                  {preset.label}
                </Chip>
              );
            })}
            <Chip
              tone="subtle"
              icon={Plus}
              onPress={async () => {
                draft.flush();
                const id = await actions.addCustomObligation();
                if (id) {
                  setEditingObligationId(id);
                }
              }}
            >
              Lainnya
            </Chip>
          </View>

          <Card variant="elevated">
            <View className="gap-3">
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-row items-center gap-2">
                  <ReceiptText
                    color={colors.primary}
                    size={18}
                    strokeWidth={2.2}
                  />
                  <AppText variant="title">Rincian Pos Terpilih</AppText>
                </View>
                <Badge tone="neutral">
                  {draft.obligations.length} Kewajiban
                </Badge>
              </View>

              {draft.obligations.length > 0 ? (
                <View className="gap-3">
                  <AppText variant="caption" tone="muted">
                    Buka pos untuk mengubah, menduplikat, atau menghapus.
                  </AppText>

                  {draft.obligations.map((obligation) => {
                    const Icon = presetIcon(obligation.presetId);
                    const displayName =
                      obligation.label.trim() || "Kewajiban";
                    const isEditing =
                      editingObligationId === obligation.id;
                    // Baris hasil optimistic insert belum punya id server;
                    // jangan tawarkan edit/hapus sampai baris asli datang.
                    const isOptimistic = isOptimisticId(obligation.id);
                    const rowClasses = [
                      "rounded-xl border",
                      isEditing
                        ? "border-primary-sage/60 bg-surface dark:border-primary-sage-dark/60 dark:bg-surface-dark"
                        : "border-transparent bg-surface dark:bg-surface-dark",
                    ].join(" ");

                    return (
                      <View key={obligation.id} className={rowClasses}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Ubah ${displayName}`}
                          accessibilityState={{
                            expanded: isEditing,
                            disabled: isOptimistic,
                          }}
                          disabled={isOptimistic}
                          className="flex-row items-center gap-2.5 px-3 py-2.5"
                          onPress={() =>
                            setEditingObligationId(
                              isEditing ? null : obligation.id,
                            )
                          }
                        >
                          <IconTile
                            icon={Icon}
                            tone="sage"
                            size="sm"
                          />
                          <View className="flex-1 gap-0.5">
                            <AppText
                              variant="label"
                              numberOfLines={1}
                            >
                              {displayName}
                            </AppText>
                            <AppText
                              variant="caption"
                              tone="muted"
                              tabular
                            >
                              {formatIDR(obligation.amountCents)} /{" "}
                              {formatIntervalShort(
                                obligation.intervalUnit,
                                obligation.intervalCount,
                              )}
                            </AppText>
                            {obligation.intervalUnit !== "month" ||
                            obligation.intervalCount !== 1 ? (
                              <AppText
                                variant="caption"
                                tone="muted"
                                tabular
                              >
                                ≈ {formatIDR(obligation.monthlyEquivalentCents)}{" "}
                                / bln
                              </AppText>
                            ) : null}
                          </View>
                          {isOptimistic ? null : isEditing ? (
                            <ChevronUp
                              color={colors.primary}
                              size={18}
                              strokeWidth={2.4}
                            />
                          ) : (
                            <ChevronDown
                              color={colors.muted}
                              size={18}
                              strokeWidth={2.4}
                            />
                          )}
                          {isOptimistic ? null : (
                            <IconButton
                              icon={X}
                              tone="neutral"
                              size="sm"
                              accessibilityLabel={`Hapus ${displayName}`}
                              onPress={() => {
                                draft.discardObligation(obligation.id);
                                setEditingObligationId(null);
                                void actions.removeObligation(obligation.id);
                              }}
                            />
                          )}
                        </Pressable>

                        {isEditing ? (
                          <View className="gap-3 px-3 pb-3">
                            <Input
                              label="Nama kewajiban"
                              placeholder="Listrik"
                              value={obligation.label}
                              maxLength={MAX_LABEL_LENGTH}
                              onChangeText={(text) =>
                                draft.renameObligation(obligation.id, text)
                              }
                              returnKeyType="done"
                              onSubmitEditing={() => Keyboard.dismiss()}
                            />

                            <Input
                              variant="amount"
                              label="Nominal per pembayaran"
                              value={obligation.amountCents}
                              onValueChange={(cents) =>
                                draft.setObligationAmount(
                                  obligation.id,
                                  cents,
                                )
                              }
                            />

                            <PaymentIntervalField
                              unit={obligation.intervalUnit}
                              count={obligation.intervalCount}
                              monthlyEquivalentCents={
                                obligation.monthlyEquivalentCents
                              }
                              onChange={(unit, count) =>
                                draft.setObligationInterval(
                                  obligation.id,
                                  unit,
                                  count,
                                )
                              }
                            />

                            <View className="flex-row gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                className="flex-1"
                                accessibilityLabel={`Duplikat ${displayName}`}
                                onPress={async () => {
                                  draft.flush();
                                  const newId =
                                    await actions.duplicateObligation(
                                      obligation.id,
                                    );
                                  if (newId) {
                                    setEditingObligationId(newId);
                                  }
                                }}
                              >
                                Duplikat
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                className="flex-1"
                                onPress={() => {
                                  Keyboard.dismiss();
                                  draft.flush();
                                  setEditingObligationId(null);
                                }}
                              >
                                Selesai
                              </Button>
                            </View>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}

                  <View className="gap-1 rounded-xl bg-primary-container px-3 py-3 dark:bg-primary-container-dark">
                    <View className="flex-row items-center justify-between gap-3">
                      <AppText variant="label">Cadangan bulanan</AppText>
                      <AppText variant="title" tabular>
                        {formatIDR(obligationsTotal)}
                      </AppText>
                    </View>
                    <AppText variant="caption" tone="muted">
                      Kewajiban tahunan dan per beberapa bulan sudah
                      dirata-ratakan ke bulanan.
                    </AppText>
                  </View>
                </View>
              ) : (
                <AppText variant="caption" tone="muted">
                  Belum ada kewajiban dipilih.
                </AppText>
              )}
            </View>
          </Card>

          {isNegative ? (
            <StatusBanner tone="warning" title="Uang Bebas negatif">
              Kurangi kewajiban atau tabungan dulu sebelum lanjut.
            </StatusBanner>
          ) : (
            <StatusBanner tone="success" title="Uang Bebas Anda aman">
              Tersisa {formatIDR(freeSpending)} untuk tabungan impian & gaya
              hidup Anda.
            </StatusBanner>
          )}

          {actionErrorBanner}

          <StepActions
            onBack={() => goToStep(2)}
            onNext={() => goToStep(4)}
            disabled={!canContinue}
          />
        </View>
      ) : null}

      {step === 4 ? (
        <View className="gap-4">
          <AppHeader title="Tabungan Bulanan" onBack={() => goToStep(3)} />
          <StepProgress
            step={4}
            total={TOTAL_STEPS}
            tone={isNegative ? "warning" : "safe"}
          />

          <FreeSpendingCard
            amount={freeSpending}
            label="Uang Bebas Sementara"
            status={freeStatus}
            statusLabel={isNegative ? "Perlu disesuaikan" : "Aman"}
            icon={Sparkles}
            footer={freeSpendingFooter}
          />

          <Card variant="elevated">
            <View className="gap-5">
              <View className="gap-1">
                <AppText variant="heading">
                  Berapa yang ingin ditabung?
                </AppText>
                <AppText variant="caption" tone="muted">
                  Sisihkan sebelum belanja agar tujuan tetap aman.
                </AppText>
              </View>

              <View className="gap-3">
                <Input
                  variant="amount"
                  size="lg"
                  label="Tabungan bulanan"
                  placeholder="0"
                  value={draft.savingsCents}
                  onValueChange={draft.setSavings}
                />
                <Stepper
                  value={draft.savingsCents}
                  step={SAVINGS_STEP}
                  min={0}
                  max={draft.incomeCents}
                  onChange={draft.setSavings}
                />
              </View>

              <View className="gap-2.5">
                <AppText variant="caption" tone="muted">
                  PILIHAN CEPAT
                </AppText>
                <View className="flex-row flex-wrap gap-2">
                  {SAVINGS_PRESETS.map((preset) => (
                    <Chip
                      key={preset}
                      tone="subtle"
                      selected={draft.savingsCents === preset}
                      onPress={() => draft.setSavings(preset)}
                    >
                      {formatIDRCompact(preset)}
                    </Chip>
                  ))}
                </View>
              </View>

              <View className="flex-row items-center gap-2.5 rounded-xl bg-accent-container px-3.5 py-2.5 dark:bg-accent-container-dark">
                <PiggyBank
                  color={colors.accentForeground}
                  size={20}
                  strokeWidth={2.2}
                />
                <AppText variant="caption" tone="accent" className="flex-1">
                  Menyisihkan di awal membuat sisa uang benar-benar bebas
                  dipakai.
                </AppText>
              </View>
            </View>
          </Card>

          {actionErrorBanner}

          <StepActions
            onBack={() => goToStep(3)}
            onNext={() => goToStep(5)}
            disabled={!canContinue}
          />
        </View>
      ) : null}

      {step === 5 ? (
        <View className="gap-4">
          <AppHeader title="Tinjau Rencana" onBack={() => goToStep(4)} />
          <StepProgress
            step={5}
            total={TOTAL_STEPS}
            tone={isNegative ? "warning" : "safe"}
          />

          <Card variant="highlight">
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 flex-row items-center gap-2.5">
                <IconTile icon={Sparkles} tone="sage" size="md" />
                <View className="flex-1 gap-0.5">
                  <AppText variant="caption" tone="muted">
                    Estimasi Uang Bebas
                  </AppText>
                  <View className="flex-row items-baseline gap-1">
                    <AppText
                      variant="title"
                      tabular
                      tone={isNegative ? "warning" : "primary"}
                    >
                      {formatIDR(freeSpending)}
                    </AppText>
                    <AppText variant="caption" tone="muted">
                      / bln
                    </AppText>
                  </View>
                </View>
              </View>
              <Badge tone={isNegative ? "danger" : "safe"}>
                {isNegative ? "Perlu disesuaikan" : "Aman"}
              </Badge>
            </View>
          </Card>

          <View className="gap-1">
            <AppText variant="heading">
              Tinjau Rencana Keluarga
            </AppText>
            <AppText variant="caption" tone="muted">
              Pastikan pondasi keuangan Anda sudah pas sebelum melangkah ke
              tahap akhir.
            </AppText>
          </View>

          <Card variant="elevated">
            <View className="gap-4">
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-row items-center gap-2">
                  <Wallet
                    color={colors.primary}
                    size={18}
                    strokeWidth={2.2}
                  />
                  <AppText variant="title">Ringkasan Anggaran</AppText>
                </View>
                <Badge tone="neutral">Per Bulan</Badge>
              </View>

              <View className="gap-3">
                <BudgetRow
                  label="Pemasukan Bersih"
                  cents={draft.incomeCents}
                  dotTone="primary"
                />
                <BudgetRow
                  label="Cadangan Kewajiban"
                  detail={`(${draft.obligations.length} pos, sudah dirata-ratakan)`}
                  cents={obligationsTotal}
                  dotTone="muted"
                  negative
                />
                <BudgetRow
                  label="Tabungan Terjadwal"
                  cents={draft.savingsCents}
                  dotTone="warning"
                  negative
                />
              </View>

              <View className="h-px bg-border dark:bg-border-dark" />

              <View className="flex-row items-center justify-between gap-3 rounded-xl bg-success-container px-3 py-3 dark:bg-success-container-dark">
                <View className="flex-1">
                  <AppText variant="caption" tone="muted">
                    Uang Bebas Bulanan
                  </AppText>
                  <AppText variant="caption" tone="primary">
                    Dapat dialokasikan santai
                  </AppText>
                </View>
                <AppText
                  variant="title"
                  tabular
                  tone={isNegative ? "warning" : "primary"}
                >
                  {formatIDR(freeSpending)}
                </AppText>
              </View>
            </View>
          </Card>

          <Card variant="elevated">
            <View className="gap-4">
              <View className="flex-row items-center gap-2">
                <BadgeCheck
                  color={colors.primary}
                  size={18}
                  strokeWidth={2.2}
                />
                <AppText variant="title">Identitas Rumah Tangga</AppText>
              </View>

              <View className="gap-2.5">
                <AppText variant="caption" tone="muted">
                  NAMA RUMAH TANGGA
                </AppText>
                <AppText variant="title">{householdName}</AppText>
                <AppText variant="caption" tone="muted">
                  Nama rumah tangga bisa diubah dari halaman Rumah Tangga.
                </AppText>
              </View>

              <View className="flex-row items-center gap-2.5 rounded-xl bg-surface p-3 dark:bg-surface-dark">
                <IconTile icon={Mail} tone="neutral" size="sm" />
                <View className="flex-1 gap-0.5">
                  <AppText variant="caption" tone="muted">
                    Email Terdaftar
                  </AppText>
                  <AppText variant="label" numberOfLines={1}>
                    {email || "-"}
                  </AppText>
                </View>
                <Check
                  color={colors.primary}
                  size={18}
                  strokeWidth={2.6}
                />
              </View>
            </View>
          </Card>

          {actionErrorBanner}

          <StepActions
            onBack={() => goToStep(4)}
            onNext={handleCreateAccount}
            nextLabel="Selesaikan"
            disabled={!canContinue}
            loading={completing}
          />
        </View>
      ) : null}

      {step === 6 ? (
        <View className="gap-4 pt-2">
          <StepProgress step={6} total={TOTAL_STEPS} />

          <FreeSpendingCard
            amount={freeSpending}
            label="Uang Bebas Anda"
            status={isNegative ? "warning" : "safe"}
            statusLabel="Aman Digunakan"
            icon={Sparkles}
            caption="Bebas digunakan untuk jajan, hobi, dan gaya hidup tanpa rasa cemas."
            footer={
              <View className="flex-row items-start gap-2.5 rounded-xl bg-success-container p-3 dark:bg-success-container-dark">
                <ShieldCheck
                  color={colors.primary}
                  size={18}
                  strokeWidth={2.2}
                />
                <AppText
                  variant="caption"
                  tone="primary"
                  className="flex-1"
                >
                  Kebutuhan pokok dan alokasi masa depan Anda sudah terlindungi
                  terlebih dahulu.
                </AppText>
              </View>
            }
          />

          <Card variant="accent">
            <View className="gap-4">
              <View className="flex-row items-start gap-3">
                <IconTile icon={Leaf} tone="sage" size="md" />
                <View className="flex-1 gap-0.5">
                  <AppText variant="title">
                    Selamat! {householdName} siap dipakai.
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    Semua perhitungan berjalan seimbang dan rapi.
                  </AppText>
                </View>
              </View>

              <View className="gap-2">
                <View className="flex-row items-center justify-between gap-2 rounded-xl bg-surface-elevated px-3 py-3 dark:bg-surface-elevated-dark">
                  <View className="flex-row items-center gap-2">
                    <CheckCircle2
                      color={colors.primary}
                      size={18}
                      strokeWidth={2.2}
                    />
                    <AppText variant="body">
                      {draft.obligations.length} Kewajiban
                    </AppText>
                  </View>
                  <AppText variant="label" tone="primary" tabular>
                    {formatIDR(obligationsTotal)}
                  </AppText>
                </View>

                <View className="flex-row items-center justify-between gap-2 rounded-xl bg-surface-elevated px-3 py-3 dark:bg-surface-elevated-dark">
                  <View className="flex-row items-center gap-2">
                    <PiggyBank
                      color={colors.primary}
                      size={18}
                      strokeWidth={2.2}
                    />
                    <AppText variant="body">Tabungan Masa Depan</AppText>
                  </View>
                  <AppText variant="label" tabular>
                    {formatIDR(draft.savingsCents)}
                  </AppText>
                </View>
              </View>
            </View>
          </Card>

          <Button
            fullWidth
            iconRight={ArrowRight}
            onPress={() => router.replace("/home")}
          >
            Selesai &amp; Buka Beranda
          </Button>

          <View className="flex-row items-center justify-center gap-1.5">
            <Landmark color={colors.muted} size={15} strokeWidth={2.2} />
            <AppText variant="caption" tone="muted" className="text-center">
              Data tersimpan dan tersinkron untuk seluruh keluarga.
            </AppText>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
