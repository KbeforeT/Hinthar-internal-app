"use client";

import React, { createContext, useContext, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { CampusContextData } from "@/core/tenancy/campus-context";
import { setActiveCampusAction } from "@/core/tenancy/campus-actions";

interface CampusContextValue extends CampusContextData {
  isSwitching: boolean;
  switchCampus: (campusId: string | null) => void;
}

const CampusContext = createContext<CampusContextValue | null>(null);

export function CampusProvider({
  value,
  children,
}: {
  value: CampusContextData;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isSwitching, startTransition] = useTransition();

  const switchCampus = (campusId: string | null) => {
    startTransition(async () => {
      await setActiveCampusAction(campusId);
      router.refresh();
    });
  };

  return (
    <CampusContext.Provider value={{ ...value, isSwitching, switchCampus }}>
      {children}
    </CampusContext.Provider>
  );
}

export function useCampus(): CampusContextValue {
  const ctx = useContext(CampusContext);
  if (!ctx) {
    throw new Error("useCampus must be used within a CampusProvider");
  }
  return ctx;
}
