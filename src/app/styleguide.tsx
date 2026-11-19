import {
  ArrowLeftRight,
  Bell,
  Bookmark,
  ChevronDown,
  Eye,
  House,
  Landmark,
  Leaf,
  Receipt,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  UserRound,
  Users,
  Wallet,
  Zap,
} from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";

import { AppHeader } from "@/components/ui/AppHeader";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { BottomNavBar } from "@/components/ui/BottomNavBar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Divider } from "@/components/ui/Divider";
import { FreeSpendingCard } from "@/components/ui/FreeSpendingCard";
import { GoogleMark } from "@/components/ui/GoogleMark";
import { IconButton } from "@/components/ui/IconButton";
import { IconTile } from "@/components/ui/IconTile";
import { Input } from "@/components/ui/Input";
import { PaymentIntervalField } from "@/components/ui/PaymentIntervalField";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Screen } from "@/components/ui/Screen";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SettingsRow } from "@/components/ui/SettingsRow";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { StepProgress } from "@/components/ui/StepProgress";
import { Stepper } from "@/components/ui/Stepper";
import { TransactionItem } from "@/components/ui/TransactionItem";
import { colors } from "@/constants/theme";
import { useThemeColors } from "@/hooks/useThemeColors";
import type { ObligationUnit } from "../../convex/lib/money";
import { formatIDR } from "@/utils/currency";

const GALLERY_ICONS = [
  Wallet,
  Receipt,
  ShoppingCart,
  House,
  Users,
  Settings,
  Bell,
  SlidersHorizontal,
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <AppText variant="heading">{title}</AppText>
      {children}
    </View>
  );
}

export default function Index() {
  const palette = useThemeColors();
  const [search, setSearch] = useState("");
  const [name, setName] = useState("Belanja Bulanan");
  const [amount, setAmount] = useState(15_000_000);
  const [segment, setSegment] = useState("pengeluaran");
  const [stepperValue, setStepperValue] = useState(15_000_000);
  const [rhythm, setRhythm] = useState<{
    unit: ObligationUnit;
    count: number;
  }>({ unit: "month", count: 1 });
  const [activeKey, setActiveKey] = useState("home");

  return (
    <Screen>
      <View className="gap-2">
        <AppText variant="display">FreedFinance</AppText>
        <AppText tone="muted">
          Uang Tenang, Keluarga Senang. Kurangi kecemasan finansial dengan Uang
          Bebas Pakai.
        </AppText>
      </View>

      <Section title="02 · Color swatches">
        {Object.entries(colors).map(([tokenName, pair]) => (
          <View key={tokenName} className="flex-row items-center gap-3">
            <View
              className="h-10 flex-1 rounded-lg border border-border dark:border-border-dark"
              style={{ backgroundColor: pair.light }}
            />
            <View
              className="h-10 flex-1 rounded-lg border border-border dark:border-border-dark"
              style={{ backgroundColor: pair.dark }}
            />
            <View className="flex-1">
              <AppText variant="caption" tone="muted">
                {tokenName}
              </AppText>
              <AppText variant="caption" tabular>
                {pair.light} / {pair.dark}
              </AppText>
            </View>
          </View>
        ))}
      </Section>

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

      <Section title="04 · Buttons">
        <View className="flex-row flex-wrap items-center gap-3">
          <Button>Tambah Transaksi</Button>
          <Button variant="secondary">Lihat Laporan</Button>
          <Button variant="ghost">Batal</Button>
          <Button variant="danger">Hapus</Button>
          <Button size="sm">Simpan</Button>
          <Button loading>Menyimpan</Button>
          <Button variant="surface" leading={<GoogleMark />}>
            Masuk dengan Google
          </Button>
        </View>
        <View className="flex-row items-center gap-3">
          <IconButton
            icon={Search}
            accessibilityLabel="Cari transaksi"
            tone="sage"
          />
          <IconButton
            icon={Share2}
            accessibilityLabel="Bagikan"
            tone="accent"
          />
          <IconButton
            icon={Bookmark}
            accessibilityLabel="Simpan"
            tone="neutral"
          />
          <IconButton
            icon={Trash2}
            accessibilityLabel="Hapus"
            tone="accent"
            size="sm"
          />
        </View>
      </Section>

      <Section title="Cards">
        <Card>
          <View className="gap-1">
            <AppText variant="label" tone="muted">
              Uang Bebas Pakai
            </AppText>
            <AppText variant="heading" tabular>
              {formatIDR(435_000_000)}
            </AppText>
            <AppText variant="caption" tone="muted">
              Sisa aman untuk dipakai bulan ini.
            </AppText>
          </View>
        </Card>
        <Card variant="highlight">
          <View className="gap-1">
            <AppText variant="title">Kewajiban sudah aman</AppText>
            <AppText variant="body" tone="muted">
              Tabungan dan tagihan rutin sudah dipisahkan sebelum kamu belanja.
            </AppText>
          </View>
        </Card>
      </Section>

      <Section title="05 · Inputs">
        <Input
          variant="text"
          label="Cari"
          placeholder="Cari transaksi…"
          value={search}
          onChangeText={setSearch}
          leadingIcon={Search}
        />
        <Input
          variant="amount"
          label="Jumlah"
          value={amount}
          onValueChange={setAmount}
          hint="Dalam Rupiah"
        />
        <Input
          variant="text"
          label="Nama transaksi"
          value={name}
          onChangeText={setName}
          hint="Contoh: Belanja Bulanan"
        />
        <Input
          variant="text"
          label="Password"
          value={name}
          onChangeText={setName}
          leadingIcon={ShieldCheck}
          trailingIcon={Eye}
          trailingLabel="Tampilkan sandi"
          onTrailingPress={() => setName(name)}
        />
        <Input
          variant="amount"
          label="Nominal besar"
          size="lg"
          value={amount}
          onValueChange={setAmount}
        />
        <View className="gap-1.5">
          <AppText variant="label">Kategori</AppText>
          <Pressable className="flex-row items-center justify-between rounded-xl border border-danger bg-surface-elevated px-4 py-3 dark:border-danger-dark dark:bg-surface-elevated-dark">
            <AppText tone="muted">Pilih Kategori</AppText>
            <ChevronDown color={palette.muted} size={18} strokeWidth={2.2} />
          </Pressable>
          <AppText variant="caption" tone="warning">
            Kategori wajib dipilih
          </AppText>
        </View>
      </Section>

      <Section title="06 · Filter chips">
        <View className="flex-row flex-wrap gap-2">
          <Chip selected>Semua</Chip>
          <Chip>Minggu Ini</Chip>
          <Chip>Bulan Ini</Chip>
          <Chip>Keluarga</Chip>
          <Chip tone="subtle" selected>
            Uang Bebas Pakai
          </Chip>
          <Chip disabled>Arsip</Chip>
          <Chip
            tone="subtle"
            icon={Zap}
            meta="Rp 300rb"
            count={3}
            selected
            showCheck
          >
            Listrik
          </Chip>
          <Chip tone="subtle" icon={Leaf} meta="Rp 150rb">
            Air
          </Chip>
        </View>
      </Section>

      <Section title="07 · Core cards">
        <FreeSpendingCard
          amount={435_000_000}
          label="Uang Bebas Sementara"
          statusLabel="Aman"
          icon={Sparkles}
          caption="Sisa aman untuk dipakai bulan ini."
        />
        <View className="gap-2">
          <TransactionItem
            title="Belanja Bulanan"
            date="12 Okt 2023"
            amount={45_000_000}
            icon={ShoppingCart}
          />
          <TransactionItem
            title="Uang Saku"
            date="12 Okt 2023"
            amount={15_000_000}
            tone="income"
            icon={Wallet}
          />
          <TransactionItem
            title="Listrik"
            date="12 Okt 2023"
            amount={15_000_000}
            icon={Receipt}
          />
        </View>
      </Section>

      <Section title="08 · Progress">
        <ProgressBar value={68} />
        <View className="flex-row justify-between">
          <AppText variant="label" tone="success">
            68% Aman
          </AppText>
          <AppText variant="label" tone="muted">
            Target 100%
          </AppText>
        </View>
        <ProgressBar value={35} tone="warning" />
      </Section>

      <Section title="09 · Settings">
        <SettingsRow
          title="Akun Keluarga"
          subtitle="Budi & Sarah"
          leadingIcon={Users}
        />
        <SettingsRow
          title="Sinkronisasi Rekening Bank"
          subtitle="Terhubung 2 rekening"
          leadingIcon={Landmark}
        />
      </Section>

      <Section title="10 · Bottom navigation">
        <BottomNavBar
          items={[
            { key: "home", label: "Home", icon: House },
            { key: "transactions", label: "Transaksi", icon: ArrowLeftRight },
            { key: "wallet", label: "Dompet", icon: Wallet },
            { key: "budget", label: "Budget", icon: Target },
            { key: "profile", label: "Profil", icon: UserRound },
          ]}
          activeKey={activeKey}
          onChange={setActiveKey}
        />
      </Section>

      <Section title="11 · Iconography">
        <View className="flex-row flex-wrap gap-3">
          {GALLERY_ICONS.map((Icon, index) => (
            <View
              key={index}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface dark:bg-surface-dark"
            >
              <Icon color={palette.foreground} size={22} strokeWidth={2} />
            </View>
          ))}
        </View>
      </Section>

      <Section title="12 · Segmented">
        <SegmentedControl
          options={[
            { value: "pemasukan", label: "Pemasukan" },
            { value: "pengeluaran", label: "Pengeluaran" },
            { value: "alokasi", label: "Alokasi Bebas" },
          ]}
          value={segment}
          onChange={setSegment}
        />
      </Section>

      <Section title="13 · Stepper">
        <Stepper
          value={stepperValue}
          step={5_000_000}
          min={0}
          max={100_000_000}
          onChange={setStepperValue}
        />
      </Section>

      <Section title="14 · Banners">
        <StatusBanner tone="success">
          Alokasi Uang Bebas Pakai berhasil diperbarui
        </StatusBanner>
        <StatusBanner tone="warning">
          Perlu penyesuaian anggaran belanja
        </StatusBanner>
        <StatusBanner tone="info" title="Informasi">
          Sesi Anda aktif di perangkat ini
        </StatusBanner>
      </Section>

      <Section title="15 · Badges">
        <View className="flex-row flex-wrap gap-2">
          <Badge>Aman</Badge>
          <Badge tone="accent">Keluarga</Badge>
          <Badge tone="neutral">Rutin Bulanan</Badge>
          <Badge tone="danger">Darurat</Badge>
          <Badge tone="outline">Tabungan Masa Depan</Badge>
        </View>
      </Section>

      <Section title="16 · Header & step progress">
        <AppHeader title="Kewajiban" onBack={() => undefined} />
        <StepProgress step={3} total={6} />
        <StepProgress step={6} total={6} />
      </Section>

      <Section title="17 · Icon tiles">
        <View className="flex-row flex-wrap items-center gap-3">
          <IconTile icon={Leaf} tone="accent" size="lg" />
          <IconTile icon={Wallet} tone="sage" />
          <IconTile icon={Zap} tone="sage" size="sm" />
          <IconTile icon={Sparkles} tone="accent" size="sm" />
          <IconTile icon={ShieldCheck} tone="neutral" size="sm" />
        </View>
      </Section>

      <Section title="18 · Divider">
        <Divider />
        <Divider label="atau" />
      </Section>

      <Section title="19 · Ritme kewajiban">
        <PaymentIntervalField
          unit={rhythm.unit}
          count={rhythm.count}
          monthlyEquivalentCents={13_000_000}
          onChange={(unit, count) => setRhythm({ unit, count })}
        />
      </Section>
    </Screen>
  );
}
