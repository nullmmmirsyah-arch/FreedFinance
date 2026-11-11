import {
  Bell,
  Bookmark,
  House,
  Receipt,
  Search,
  Settings,
  Share2,
  ShoppingCart,
  SlidersHorizontal,
  Trash2,
  Users,
  Wallet,
} from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { IconButton } from "@/components/ui/IconButton";
import { Screen } from "@/components/ui/Screen";
import { useThemeColors } from "@/hooks/useThemeColors";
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
  const colors = useThemeColors();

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

      <Section title="05 · Cards">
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
        </View>
      </Section>

      <Section title="04 · Buttons">
        <View className="flex-row flex-wrap items-center gap-3">
          <Button>Tambah Transaksi</Button>
          <Button variant="secondary">Lihat Laporan</Button>
          <Button variant="ghost">Batal</Button>
          <Button variant="danger">Hapus</Button>
          <Button size="sm">Simpan</Button>
          <Button loading>Menyimpan</Button>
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

      <Section title="11 · Iconography">
        <View className="flex-row flex-wrap gap-3">
          {GALLERY_ICONS.map((Icon, index) => (
            <View
              key={index}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface dark:bg-surface-dark"
            >
              <Icon color={colors.foreground} size={22} strokeWidth={2} />
            </View>
          ))}
        </View>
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
    </Screen>
  );
}
