"use client";

import { Toaster } from "sonner";

/** Light Sonner toaster matched to Hufan auth canvas. */
export function AuthToaster() {
  return (
    <Toaster
      theme="light"
      position="bottom-right"
      richColors
      closeButton
      duration={4200}
      toastOptions={{
        classNames: {
          toast: "auth-toast",
          title: "auth-toast-title",
          description: "auth-toast-desc",
        },
      }}
    />
  );
}
