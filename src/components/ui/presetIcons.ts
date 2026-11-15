import {
  CreditCard,
  Droplets,
  GraduationCap,
  House,
  ReceiptText,
  ShoppingBasket,
  TrainFront,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react-native";

export const PRESET_ICONS: Record<string, LucideIcon> = {
  listrik: Zap,
  air: Droplets,
  internet: Wifi,
  sewa: House,
  transport: TrainFront,
  cicilan: CreditCard,
  dapur: ShoppingBasket,
  pendidikan: GraduationCap,
};

export function presetIcon(id: string | null): LucideIcon {
  return (id !== null ? PRESET_ICONS[id] : undefined) ?? ReceiptText;
}
