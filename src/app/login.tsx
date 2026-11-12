import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import {
  AppText,
  Button,
  Card,
  Input,
  Screen,
  StatusBanner,
} from "@/components/ui";
import { useMockAuth } from "@/mocks/MockAuthProvider";

export default function LoginRoute() {
  const { signIn, resetAuth } = useMockAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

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
      <View className="gap-2">
        <AppText variant="display">Masuk ke FreedFinance</AppText>
        <AppText tone="muted">
          Uang Tenang, Keluarga Senang. Masuk untuk mulai menyusun Uang Bebas
          Pakai keluarga Anda.
        </AppText>
      </View>

      <Card variant="elevated">
        <View className="gap-4">
          <Input
            label="Email"
            hint="Coba test@freedfinance.com"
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

          <Input
            label="Password"
            hint="Coba password123"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setError(null);
            }}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
          />

          {error ? <StatusBanner tone="warning">{error}</StatusBanner> : null}

          <Button fullWidth disabled={!canSubmit} onPress={handleSubmit}>
            Masuk
          </Button>
        </View>
      </Card>

      <Button variant="ghost" fullWidth onPress={handleResetAuth}>
        Reset Auth (dev)
      </Button>
    </Screen>
  );
}
