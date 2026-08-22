"use client";

import { useEffect } from "react";

export default function PwaRegister() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    const hadController = Boolean(navigator.serviceWorker.controller);
    const updateReloadKey = "soul:pwa-update-reload:0.8.0";
    const handleControllerChange = () => {
      if (!hadController || window.sessionStorage.getItem(updateReloadKey)) {
        return;
      }
      window.sessionStorage.setItem(updateReloadKey, "1");
      window.location.reload();
    };

    const register = async () => {
      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });
      await registration.update();
      await navigator.serviceWorker.ready;

      const reloadKey = "soul:pwa-controlled-reload";
      if (!hadController && !window.sessionStorage.getItem(reloadKey)) {
        window.sessionStorage.setItem(reloadKey, "1");
        window.location.reload();
      }
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange,
    );
    if (document.readyState === "complete") void register();
    else window.addEventListener("load", register, { once: true });

    return () => {
      window.removeEventListener("load", register);
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange,
      );
    };
  }, []);

  return null;
}
