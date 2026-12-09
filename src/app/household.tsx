import { Redirect, router } from "expo-router";
import { useConvexAuth, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { LogOut, RefreshCw, RotateCcw } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { api } from "../../convex/_generated/api";
import {
  INVITE_CODE_LENGTH,
  MAX_HOUSEHOLD_NAME,
  MAX_MEMBERS,
  normalizeInviteCode,
} from "../../convex/lib/householdRules";
import {
  AppHeader,
  AppText,
  Badge,
  Button,
  Card,
  Divider,
  Input,
  Screen,
  StatusBanner,
} from "@/components/ui";
import { useBudgetActions } from "@/hooks/useBudgetActions";
import { useHousehold } from "@/hooks/useHousehold";

// Layar keanggotaan: membuat/menggabung rumah tangga, lalu mengelola nama,
// kode undangan, anggota, reset onboarding (owner) dan keluar (member).
// householdId tidak pernah dikirim dari sini — server membacanya dari sesi.

const ERROR_MESSAGES: Record<string, string> = {
  INVALID_CODE: "Kode undangan tidak dikenal. Periksa lagi.",
  FULL_HOUSEHOLD: `Rumah tangga ini sudah penuh (maksimal ${MAX_MEMBERS} anggota).`,
  INVALID_HOUSEHOLD_NAME: `Nama rumah tangga harus 1–${MAX_HOUSEHOLD_NAME} karakter.`,
  ALREADY_IN_HOUSEHOLD: "Anda sudah menjadi anggota rumah tangga.",
  OWNER_ONLY: "Hanya pemilik rumah tangga yang bisa melakukan ini.",
  INVITE_CODE_COLLISION: "Gagal membuat kode baru. Coba lagi.",
  NOT_A_MEMBER: "Sesi belum siap. Coba lagi sebentar.",
};

function toMessage(caught: unknown): string {
  if (caught instanceof ConvexError) {
    const code =
      (caught.data as { code?: string } | null | undefined)?.code ?? "";
    return ERROR_MESSAGES[code] ?? "Terjadi kesalahan. Coba lagi.";
  }
  return "Tidak dapat terhubung. Periksa koneksi lalu coba lagi.";
}

type Busy = "create" | "join" | "rename" | "rotate" | "reset" | "leave" | null;

export default function HouseholdRoute() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const household = useHousehold();
  const budgetActions = useBudgetActions();

  const createHousehold = useMutation(api.households.create);
  const joinHousehold = useMutation(api.households.join);
  const renameHousehold = useMutation(api.households.rename);
  const rotateInviteCode = useMutation(api.households.rotateInviteCode);
  const leaveHousehold = useMutation(api.households.leave);

  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("Keluarga Saya");
  const [code, setCode] = useState("");
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  // Reset dan keluar butuh dua ketukan. Satu state + satu timer supaya
  // konfirmasi aksi sebelumnya tidak tertinggal saat aksi lain dijalankan.
  const [armed, setArmed] = useState<"reset" | "leave" | null>(null);
  const armTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Ref, bukan state: dua ketukan dalam frame yang sama sama-sama melihat
  // `busy === null` dari closure lama dan akan mengirim dua mutation.
  const busyRef = useRef<Busy>(null);

  useEffect(() => {
    return () => {
      if (armTimer.current !== null) clearTimeout(armTimer.current);
    };
  }, []);

  function disarm() {
    if (armTimer.current !== null) {
      clearTimeout(armTimer.current);
      armTimer.current = null;
    }
    setArmed(null);
  }

  function arm(next: "reset" | "leave") {
    setArmed(next);
    if (armTimer.current !== null) clearTimeout(armTimer.current);
    armTimer.current = setTimeout(() => {
      armTimer.current = null;
      setArmed(null);
    }, 5000);
  }

  // Gate "/" memakai <Redirect>, jadi pengguna baru tidak punya riwayat;
  // router.back() akan menjadi no-op. Fallback ke gate.
  function goBack() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/");
  }

  const isOwner = household.data?.role === "owner";
  const householdName = household.data?.household.name ?? "";
  const nameValue = nameDraft ?? householdName;

  async function run(label: Exclude<Busy, null>, action: () => Promise<void>) {
    if (busyRef.current !== null) return;
    busyRef.current = label;
    setBusy(label);
    setError(null);
    disarm();
    try {
      await action();
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      busyRef.current = null;
      setBusy(null);
    }
  }

  function handleCreate() {
    void run("create", async () => {
      await createHousehold({ name: newName });
      // Gate "/" memutuskan onboarding atau beranda berdasarkan completedAt.
      router.replace("/");
    });
  }

  function handleJoin() {
    void run("join", async () => {
      await joinHousehold({ code });
      setCode("");
      router.replace("/");
    });
  }

  function handleRename() {
    void run("rename", async () => {
      await renameHousehold({ name: nameValue });
      setNameDraft(null);
    });
  }

  function handleRotate() {
    void run("rotate", async () => {
      await rotateInviteCode({});
    });
  }

  function handleLeavePress() {
    if (armed !== "leave") {
      arm("leave");
      return;
    }
    disarm();
    void run("leave", async () => {
      await leaveHousehold({});
    });
  }

  function handleResetPress() {
    if (armed !== "reset") {
      arm("reset");
      return;
    }
    disarm();
    void run("reset", async () => {
      const ok = await budgetActions.reset();
      if (ok) router.replace("/onboarding");
    });
  }

  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (household.data === undefined) {
    return null;
  }

  const shownError = error ?? budgetActions.error?.message ?? null;
  const errorBanner = shownError ? (
    <StatusBanner
      tone="warning"
      title="Gagal"
      onDismiss={() => {
        setError(null);
        budgetActions.dismissError();
      }}
    >
      {shownError}
    </StatusBanner>
  ) : null;

  if (household.data === null) {
    return (
      <Screen>
        {/* Belum punya rumah tangga: tidak ada tujuan kembali yang bermakna. */}
        <AppHeader title="Rumah Tangga" />
        {errorBanner}

        <Card variant="elevated">
          <View className="gap-4">
            <View className="gap-1">
              <AppText variant="title">Buat rumah tangga</AppText>
              <AppText variant="caption" tone="muted">
                Satu rumah tangga berbagi satu anggaran. Anda menjadi pemiliknya
                dan bisa mengundang anggota keluarga.
              </AppText>
            </View>

            <Input
              label="Nama rumah tangga"
              value={newName}
              onChangeText={setNewName}
              maxLength={MAX_HOUSEHOLD_NAME}
              autoCapitalize="words"
            />

            <Button
              fullWidth
              loading={busy === "create"}
              disabled={busy !== null}
              onPress={handleCreate}
            >
              Buat
            </Button>
          </View>
        </Card>

        <Divider label="atau" />

        <Card variant="elevated">
          <View className="gap-4">
            <View className="gap-1">
              <AppText variant="title">Gabung dengan kode</AppText>
              <AppText variant="caption" tone="muted">
                Minta kode undangan {INVITE_CODE_LENGTH} karakter dari pemilik
                rumah tangga.
              </AppText>
            </View>

            <Input
              label="Kode undangan"
              placeholder="ABCD2345"
              value={code}
              // Normalisasi dulu, baru potong: maxLength native memotong
              // sebelum normalize, sehingga "ABCD-2345" menjadi "ABCD234".
              onChangeText={(text) =>
                setCode(normalizeInviteCode(text).slice(0, INVITE_CODE_LENGTH))
              }
              autoCapitalize="characters"
              autoCorrect={false}
            />

            <Button
              variant="secondary"
              fullWidth
              loading={busy === "join"}
              disabled={busy !== null || code.length !== INVITE_CODE_LENGTH}
              onPress={handleJoin}
            >
              Gabung
            </Button>
          </View>
        </Card>
      </Screen>
    );
  }

  const data = household.data;

  return (
    <Screen>
      <AppHeader title="Rumah Tangga" onBack={goBack} />
      {errorBanner}

      <Card variant="elevated">
        <View className="gap-4">
          <View className="gap-1">
            <AppText variant="title">Nama rumah tangga</AppText>
            <AppText variant="caption" tone="muted">
              Nama ini tampil di beranda semua anggota.
            </AppText>
          </View>

          {isOwner ? (
            <Input
              label="Nama rumah tangga"
              value={nameValue}
              onChangeText={setNameDraft}
              maxLength={MAX_HOUSEHOLD_NAME}
              autoCapitalize="words"
            />
          ) : (
            <AppText variant="display" numberOfLines={2}>
              {householdName}
            </AppText>
          )}

          {isOwner ? (
            <Button
              variant="secondary"
              fullWidth
              loading={busy === "rename"}
              disabled={busy !== null || nameValue.trim().length === 0}
              onPress={handleRename}
            >
              Simpan
            </Button>
          ) : null}
        </View>
      </Card>

      <Card variant="elevated">
        <View className="gap-4">
          <View className="gap-1">
            <AppText variant="title">Kode undangan</AppText>
            <AppText variant="caption" tone="muted">
              Bagikan kode ini ke anggota keluarga yang ingin bergabung.
            </AppText>
          </View>

          <AppText variant="display" selectable>
            {data.household.inviteCode}
          </AppText>
          <AppText variant="caption" tone="muted">
            Ketuk dan tahan untuk menyalin.
          </AppText>

          {isOwner ? (
            <Button
              variant="secondary"
              fullWidth
              iconLeft={RefreshCw}
              loading={busy === "rotate"}
              disabled={busy !== null}
              onPress={handleRotate}
            >
              Ganti kode
            </Button>
          ) : null}
        </View>
      </Card>

      <Card variant="elevated">
        <View className="gap-4">
          <View className="flex-row items-center justify-between gap-3">
            <AppText variant="title">Anggota</AppText>
            <Badge tone="neutral">{`${data.members.length} / ${MAX_MEMBERS}`}</Badge>
          </View>

          <View className="gap-2">
            {data.members.map((member) => (
              <View
                key={member.userId}
                className="flex-row items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2.5 dark:bg-surface-dark"
              >
                <View className="flex-1 gap-0.5">
                  <AppText variant="label" numberOfLines={1}>
                    {member.displayName || "Anggota"}
                  </AppText>
                  {member.email ? (
                    <AppText variant="caption" tone="muted" numberOfLines={1}>
                      {member.email}
                    </AppText>
                  ) : null}
                </View>
                {member.role === "owner" ? (
                  <Badge tone="safe">Pemilik</Badge>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      </Card>

      {isOwner ? (
        <Button
          variant="ghost"
          fullWidth
          iconLeft={RotateCcw}
          loading={busy === "reset"}
          disabled={busy !== null}
          onPress={handleResetPress}
        >
          {armed === "reset" ? "Yakin? Ketuk lagi" : "Reset Onboarding"}
        </Button>
      ) : (
        <Button
          variant="secondary"
          fullWidth
          iconLeft={LogOut}
          loading={busy === "leave"}
          disabled={busy !== null}
          onPress={handleLeavePress}
        >
          {armed === "leave" ? "Yakin? Ketuk lagi" : "Keluar dari rumah tangga"}
        </Button>
      )}

      <AppText variant="caption" tone="muted" className="text-center">
        {isOwner
          ? "Pemilik tidak bisa keluar; ubah nama atau ganti kode bila perlu."
          : "Sebagai anggota, Anda bisa keluar kapan saja."}
      </AppText>
    </Screen>
  );
}
