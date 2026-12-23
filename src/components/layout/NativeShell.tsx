"use client";
import { useEffect } from "react";
import { App } from "@capacitor/app";
import { SystemBars, SystemBarsStyle } from "@capacitor/core";
import { isPhoneApp } from "@/lib/native";

/** Mounted once in the root layout. Ties the phone's own controls to the app: Android's back button and the status bar colours. */
export default function NativeShell() {
  useEffect(() => {
    if (!isPhoneApp()) return;

    // Back leaves a game for the home screen, and on the home screen puts the app away.
    const back = App.addListener("backButton", ({ canGoBack }) => {
      if (window.location.pathname === "/" || !canGoBack) void App.minimizeApp();
      else window.history.back();
    });

    // The clock and battery icons have to stay readable when the theme changes.
    const root = document.documentElement;
    const paint = () => void SystemBars.setStyle({ style: root.dataset.theme === "dark" ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
    paint();
    const watch = new MutationObserver(paint);
    watch.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    return () => { watch.disconnect(); void back.then((l) => l.remove()); };
  }, []);
  return null;
}
