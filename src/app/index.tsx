import { Redirect } from "expo-router";
import { useConvexAuth } from "convex/react";

import { useBudget } from "@/hooks/useBudget";
import { useHousehold } from "@/hooks/useHousehold";

// Gate tunggal aplikasi. Keputusan diambil dari data Convex, bukan mock:
// belum punya rumah tangga -> /household, onboarding belum selesai ->
// /onboarding, selain itu /home. Memakai hook yang sama dengan layar supaya
// bentuk data dan status loading tidak berbeda (Ruling 2).

export default function Index() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const household = useHousehold();
  const budget = useBudget();

  if (isLoading || household.data === undefined) {
    return null;
  }

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (household.data === null) {
    return <Redirect href="/household" />;
  }

  if (budget.data === undefined) {
    return null;
  }

  // Keanggotaan ada tetapi dokumen anggaran tidak (invariant yang seharusnya
  // tidak terjadi). Ke /household, BUKAN /onboarding: onboarding memantulkan
  // balik ke sini saat anggaran null, sehingga keduanya berputar tanpa akhir.
  if (budget.data === null) {
    return <Redirect href="/household" />;
  }

  if (budget.data.budget.completedAt === null) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/home" />;
}
