import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "./globals.css";
import AnalyticsProvider from "@/components/analytics/AnalyticsProvider";
import ClickSounds from "@/components/layout/ClickSounds";
import NativeShell from "@/components/layout/NativeShell";
import Splash from "@/components/layout/Splash";
import { SITE, SITE_URL } from "@/lib/site";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], display: "swap" });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], display: "swap" });

// Light is the default. Dark is used only if the visitor chose it with the toggle.
const themeInit = `var t="light";try{if(localStorage.getItem("theme")==="dark")t="dark"}catch(e){}document.documentElement.dataset.theme=t;try{if(sessionStorage.getItem("splash"))document.documentElement.dataset.splash="off";else sessionStorage.setItem("splash","1")}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE.title, template: "%s | Kinplay" },
  description: SITE.description,
  applicationName: SITE.name,
  formatDetection: { telephone: false, email: false, address: false },
  icons: { icon: { url: "/logo.svg", type: "image/svg+xml" } },
};

export const viewport: Viewport = {
  themeColor: SITE.themeColor,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // draw behind the status bar; --safe-* in globals.css keeps content clear of it
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${bricolage.variable} ${dmSans.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      {/* Browser extensions (e.g. Bitdefender) inject attributes onto <body> before hydration. */}
      <body suppressHydrationWarning>
        <Splash />
        {children}
        <NativeShell />
        <ClickSounds />
        <AnalyticsProvider />
      </body>
    </html>
  );
}
