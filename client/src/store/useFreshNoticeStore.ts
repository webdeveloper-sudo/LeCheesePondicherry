import { create } from "zustand";
import type { CustomerLocation } from "@/lib/customerLocation";

interface FreshNotice {
  location: CustomerLocation;
  /** Name of the cheese the customer tried to buy, if any */
  productName?: string;
  /** Lets the customer add it anyway, when the location is only a GPS guess */
  onContinue?: () => void;
}

interface FreshNoticeStore {
  notice: FreshNotice | null;
  show: (notice: FreshNotice) => void;
  close: () => void;
}

export const useFreshNoticeStore = create<FreshNoticeStore>((set) => ({
  notice: null,
  show: (notice) => set({ notice }),
  close: () => set({ notice: null }),
}));
