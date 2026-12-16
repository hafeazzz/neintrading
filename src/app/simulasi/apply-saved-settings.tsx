"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSettings } from "@/components/use-settings";
import { DEFAULT_SETTINGS, dcaQuery } from "@/lib/settings/settings";

/** When /simulasi is opened without amount/tolerance in the URL, use the browser's saved defaults. */
export function ApplySavedSettings({ hasParams, symbol }: { hasParams: boolean; symbol: string }) {
  const { settings } = useSettings();
  const router = useRouter();
  const isDefault =
    settings.monthlyAmount === DEFAULT_SETTINGS.monthlyAmount && settings.lossTolerance === DEFAULT_SETTINGS.lossTolerance;
  useEffect(() => {
    if (!hasParams && !isDefault) router.replace(`/simulasi?${dcaQuery(settings, symbol)}`);
  }, [hasParams, isDefault, router, settings, symbol]);
  return null;
}
