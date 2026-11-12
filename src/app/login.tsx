import { router } from "expo-router";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  Lock,
  Mail,
  RotateCcw,
  ShieldCheck,
} from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";

import {
  AppText,
  Badge,
  Button,
  Card,
  IconTile,
  Input,
  Screen,
  StatusBanner,
} from "@/components/ui";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useMockAuth } from "@/mocks/MockAuthProvider";

const MOCK_EMAIL = "test@freedfinance.com";
const MOCK_PASSWORD = "password123";

export default function LoginRoute() {
  const { signIn, resetAuth } = useMockAuth();
  const colors = useThemeColors();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const canSubmit = email.trim().length > 0 && password.length > 0;

  function handleSubmit() {
    const result = signIn(email, password);

    if (result.ok) {
      router.replace("/");
      return;
    }

    setError(result.error);
  }

  function handleResetAuth() {
    resetAuth();
    setEmail("");
    setPassword("");
    setError(null);
  }

  return (
    <Screen>
      <View className="items-center gap-2 pt-4">
        <IconTile icon={Leaf} tone="accent" size="lg" />
        <Badge tone="accent">Tenang &amp; Terukur</Badge>
        <AppText variant="display">FreedFinance</AppText>
        <AppText variant="caption" tone="muted" className="text-center">
          Kelola keuangan keluarga dengan damai dan terukur
        </AppText>
      </View>

      <Card variant="elevated">
        <View className="gap-4">
          <StatusBanner tone="info" title="Akses Cepat Pengujian">
            {`Kredensial mock: ${MOCK_EMAIL} / ${MOCK_PASSWORD}`}
          </StatusBanner>

          <View className="gap-1.5">
            <Input
              label="Email"
              placeholder="nama@email.com"
              leadingIcon={Mail}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setError(null);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
            />
            <View className="flex-row items-center justify-between gap-2">
              <AppText variant="caption" tone="muted" className="flex-1">
                Kredensial pengujian
              </AppText>
              <Button
                variant="ghost"
                size="sm"
                onPress={() => {
                  setEmail(MOCK_EMAIL);
                  setError(null);
                }}
              >
                Gunakan
              </Button>
            </View>
          </View>

          <View className="gap-1.5">
            <Input
              label="Password"
              placeholder="••••••••"
              leadingIcon={Lock}
              trailingIcon={showPassword ? EyeOff : Eye}
              trailingLabel={
                showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"
              }
              onTrailingPress={() => setShowPassword((current) => !current)}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setError(null);
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="current-password"
            />
            <View className="flex-row items-center justify-between gap-2">
              <AppText variant="caption" tone="muted" className="flex-1">
                Kredensial pengujian
              </AppText>
              <Button
                variant="ghost"
                size="sm"
                onPress={() => {
                  setPassword(MOCK_PASSWORD);
                  setError(null);
                }}
              >
                Gunakan
              </Button>
            </View>
          </View>

          {error ? <StatusBanner tone="warning">{error}</StatusBanner> : null}

          <Button
            fullWidth
            disabled={!canSubmit}
            iconRight={ArrowRight}
            onPress={handleSubmit}
          >
            Masuk
          </Button>
        </View>
      </Card>

      <Button
        variant="ghost"
        fullWidth
        iconLeft={RotateCcw}
        onPress={handleResetAuth}
      >
        Reset Auth (dev)
      </Button>

      <View className="flex-row items-center justify-center gap-1.5">
        <ShieldCheck color={colors.primary} size={15} strokeWidth={2.2} />
        <AppText variant="caption" tone="muted">
          Terenkripsi aman · Menjaga ketenangan finansial Anda
        </AppText>
      </View>
    </Screen>
  );
}
