"use client";

import { useEffect } from "react";

export function ClearLegacyData() {
  useEffect(() => {
    window.localStorage.removeItem("ration-desk-data");
  }, []);
  return null;
}
