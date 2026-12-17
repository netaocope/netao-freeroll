"use client";

import { useEffect } from "react";
import { BASE_PATH } from "@/lib/site";

export default function SWRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register(`${BASE_PATH}/sw.js`)
        .then((registration) => {
          console.log("SW registered:", registration.scope);
        })
        .catch((error) => {
          console.warn("SW registration failed:", error);
        });
    }
  }, []);

  return null;
}