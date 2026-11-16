import { useSignUp } from "@clerk/expo";
import { router } from "expo-router";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  Lock,
  Mail,
  UserRound,
} from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";

import {
  AppText,
  Button,
  Card,
  IconTile,
  Input,
  Screen,
  StatusBanner,
} from "@/components/ui";
import { describeAuthError } from "@/utils/authErrors";

const UNEXPECTED_STATUS = "Pendaftaran belum selesai. Coba lagi.";

export default function SignUpRoute() {
  const { signUp, fetchStatus } = useSignUp();
  const [step, setStep] = useState<"form" | "code">("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const loading = fetchStatus === "fetching";
  const canSubmit =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length > 0;
  const canVerify = code.trim().length > 0;

  async function sendCode() {
    const { error: sendError } = await signUp.verifications.sendEmailCode();

    if (sendError) {
      setError(describeAuthError(sendError));
      return false;
    }

    return true;
  }

  async function completeSignUp() {
    const { error: finalizeError } = await signUp.finalize();

    if (finalizeError) {
      setError(describeAuthError(finalizeError));
      return;
    }

    router.replace("/");
  }

  async function handleSubmit() {
    setError(null);
    setInfo(null);

    const { error: signUpError } = await signUp.password({
      firstName: name.trim(),
      emailAddress: email.trim(),
      password,
    });

    if (signUpError) {
      setError(describeAuthError(signUpError));
      return;
    }

    if (signUp.status === "complete") {
      await completeSignUp();
      return;
    }

    // Only advance when the next step really is the email code. Anything else
    // Clerk still wants (another attribute, a protect challenge) has no screen
    // here, so say so instead of failing on sendEmailCode().
    if (signUp.unverifiedFields.includes("email_address")) {
      if (await sendCode()) {
        setCode("");
        setStep("code");
      }
      return;
    }

    setError(UNEXPECTED_STATUS);
  }

  async function handleVerify() {
    setError(null);
    setInfo(null);

    const { error: verifyError } = await signUp.verifications.verifyEmailCode({
      code: code.trim(),
    });

    if (verifyError) {
      setError(describeAuthError(verifyError));
      return;
    }

    if (signUp.status === "complete") {
      await completeSignUp();
      return;
    }

    setError(UNEXPECTED_STATUS);
  }

  async function handleResendCode() {
    setError(null);
    setInfo(null);

    if (await sendCode()) {
      setInfo("Kode baru sudah dikirim ke email Anda.");
    }
  }

  async function handleEditData() {
    setError(null);
    setInfo(null);
    setCode("");
    await signUp.reset();
    setStep("form");
  }

  return (
    <Screen>
      <View className="items-center gap-2 pt-4">
        <IconTile icon={Leaf} tone="accent" size="lg" />
        <AppText variant="heading">Buat akun FreedFinance</AppText>
        <AppText variant="caption" tone="muted" className="text-center">
          Mulai dengan nama, email, dan password Anda.
        </AppText>
      </View>

      {step === "code" ? (
        <Card variant="elevated">
          <View className="gap-4">
            <View className="gap-1">
              <AppText variant="title">Cek email Anda</AppText>
              <AppText variant="caption" tone="muted">
                {`Kami mengirim kode verifikasi ke ${email.trim()}.`}
              </AppText>
            </View>

            <Input
              label="Kode verifikasi"
              placeholder="123456"
              value={code}
              onChangeText={(text) => {
                setCode(text);
                setError(null);
              }}
              keyboardType="number-pad"
              autoComplete="one-time-code"
            />

            {error ? <StatusBanner tone="warning">{error}</StatusBanner> : null}
            {info ? <StatusBanner tone="success">{info}</StatusBanner> : null}

            <Button
              fullWidth
              loading={loading}
              disabled={!canVerify}
              iconRight={ArrowRight}
              onPress={handleVerify}
            >
              Buat akun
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
              onPress={handleEditData}
            >
              Ubah data
            </Button>
          </View>
        </Card>
      ) : (
        <>
          <Card variant="elevated">
            <View className="gap-4">
              <Input
                label="Nama"
                placeholder="Nama Anda"
                leadingIcon={UserRound}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setError(null);
                }}
                autoCapitalize="words"
                autoComplete="name"
              />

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

              <Input
                label="Password"
                placeholder="Minimal 8 karakter"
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
                autoComplete="new-password"
              />

              <View nativeID="clerk-captcha" />

              {error ? (
                <StatusBanner tone="warning">{error}</StatusBanner>
              ) : null}

              <Button
                fullWidth
                loading={loading}
                disabled={!canSubmit}
                iconRight={ArrowRight}
                onPress={handleSubmit}
              >
                Daftar
              </Button>
            </View>
          </Card>

          <Button
            variant="ghost"
            fullWidth
            onPress={() => router.push("/login")}
          >
            Sudah punya akun? Masuk
          </Button>
        </>
      )}
    </Screen>
  );
}
