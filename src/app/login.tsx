import { useSignIn } from "@clerk/expo";
import { router } from "expo-router";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";

import {
  AppText,
  Badge,
  Button,
  Card,
  Divider,
  GoogleMark,
  IconTile,
  Input,
  Screen,
  StatusBanner,
} from "@/components/ui";
import { useGoogleSignIn } from "@/hooks/useGoogleSignIn";
import { useThemeColors } from "@/hooks/useThemeColors";
import { describeAuthError } from "@/utils/authErrors";

const UNEXPECTED_STATUS = "Masuk belum selesai. Coba lagi.";
const UNSUPPORTED_SECOND_FACTOR =
  "Akun ini memakai verifikasi tambahan yang belum didukung aplikasi.";

export default function LoginRoute() {
  const { signIn, fetchStatus } = useSignIn();
  const {
    signInWithGoogle,
    pending: googlePending,
    error: googleError,
    clearError: clearGoogleError,
  } = useGoogleSignIn();
  const colors = useThemeColors();
  const [step, setStep] = useState<"form" | "device">("form");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const loading = fetchStatus === "fetching";
  const canSubmit = email.trim().length > 0 && password.length > 0;
  const canVerify = code.trim().length > 0;
  const banner = error ?? googleError;

  async function requestDeviceCode() {
    const supportsEmailCode = signIn.supportedSecondFactors.some(
      (factor) => factor.strategy === "email_code",
    );

    if (!supportsEmailCode) {
      setError(UNSUPPORTED_SECOND_FACTOR);
      return false;
    }

    const { error: sendError } = await signIn.mfa.sendEmailCode();

    if (sendError) {
      setError(describeAuthError(sendError));
      return false;
    }

    return true;
  }

  async function handleSubmit() {
    setError(null);
    setInfo(null);

    // A dismissed Google sheet or an abandoned code step leaves the sign-in
    // mid-flow; start the password attempt from a clean resource.
    if (signIn.status !== "needs_identifier") {
      await signIn.reset();
    }

    const { error: signInError } = await signIn.password({
      emailAddress: email.trim(),
      password,
    });

    if (signInError) {
      setError(describeAuthError(signInError));
      return;
    }

    if (signIn.status === "complete") {
      const { error: finalizeError } = await signIn.finalize();

      if (finalizeError) {
        setError(describeAuthError(finalizeError));
        return;
      }
      router.replace("/");
      return;
    }

    if (
      signIn.status === "needs_client_trust" ||
      signIn.status === "needs_second_factor"
    ) {
      if (await requestDeviceCode()) {
        setCode("");
        setStep("device");
      }
      return;
    }

    setError(UNEXPECTED_STATUS);
  }

  async function handleVerify() {
    setError(null);
    setInfo(null);

    const { error: verifyError } = await signIn.mfa.verifyEmailCode({
      code: code.trim(),
    });

    if (verifyError) {
      setError(describeAuthError(verifyError));
      return;
    }

    if (signIn.status === "complete") {
      const { error: finalizeError } = await signIn.finalize();

      if (finalizeError) {
        setError(describeAuthError(finalizeError));
        return;
      }
      router.replace("/");
      return;
    }

    setError(UNEXPECTED_STATUS);
  }

  async function handleResendCode() {
    setError(null);
    setInfo(null);

    if (await requestDeviceCode()) {
      setInfo("Kode baru sudah dikirim ke email Anda.");
    }
  }

  async function handleRestart() {
    setError(null);
    setInfo(null);
    setCode("");
    await signIn.reset();
    setStep("form");
  }

  async function handleGoogle() {
    const signedIn = await signInWithGoogle();

    if (signedIn) {
      router.replace("/");
    }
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

      {step === "device" ? (
        <Card variant="elevated">
          <View className="gap-4">
            <View className="gap-1">
              <AppText variant="title">Verifikasi perangkat</AppText>
              <AppText variant="caption" tone="muted">
                {`Kami mengirim kode ke ${email.trim()}. Masukkan kodenya untuk melanjutkan di perangkat ini.`}
              </AppText>
            </View>

            <Input
              label="Kode verifikasi"
              placeholder="123456"
              value={code}
              onChangeText={(text) => {
                setCode(text);
                setError(null);
                clearGoogleError();
              }}
              keyboardType="number-pad"
              autoComplete="one-time-code"
            />

            {banner ? (
              <StatusBanner tone="warning">{banner}</StatusBanner>
            ) : null}
            {info ? <StatusBanner tone="success">{info}</StatusBanner> : null}

            <Button
              fullWidth
              loading={loading}
              disabled={!canVerify}
              iconRight={ArrowRight}
              onPress={handleVerify}
            >
              Verifikasi
            </Button>

            <Button
              variant="ghost"
              fullWidth
              disabled={loading}
              onPress={handleResendCode}
            >
              Kirim ulang kode
            </Button>
            <Button
              variant="ghost"
              fullWidth
              disabled={loading}
              onPress={handleRestart}
            >
              Mulai ulang
            </Button>
          </View>
        </Card>
      ) : (
        <>
          <Card variant="elevated">
            <View className="gap-4">
              <Button
                variant="surface"
                fullWidth
                leading={<GoogleMark />}
                loading={googlePending}
                onPress={handleGoogle}
              >
                Masuk dengan Google
              </Button>

              <Divider label="atau" />

              <Input
                label="Email"
                placeholder="nama@email.com"
                leadingIcon={Mail}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setError(null);
                  clearGoogleError();
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
              />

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
                  clearGoogleError();
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="current-password"
              />

              {banner ? (
                <StatusBanner tone="warning">{banner}</StatusBanner>
              ) : null}

              <Button
                fullWidth
                loading={loading}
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
            onPress={() => router.push("/sign-up")}
          >
            Belum punya akun? Daftar
          </Button>
        </>
      )}

      <View className="flex-row items-center justify-center gap-1.5">
        <ShieldCheck color={colors.primary} size={15} strokeWidth={2.2} />
        <AppText variant="caption" tone="muted">
          Terenkripsi aman · Menjaga ketenangan finansial Anda
        </AppText>
      </View>
    </Screen>
  );
}
