import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "./globals.css";
import AnalyticsProvider from "@/components/analytics/AnalyticsProvider";
import ClickSounds from "@/components/layout/ClickSounds";
import Splash from "@/components/layout/Splash";
import { SITE, SITE_URL, TWITTER_HANDLE, VERIFICATION } from "@/lib/site";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], display: "swap" });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], display: "swap" });

// Light is the default. Dark is used only if the visitor chose it with the toggle.
const themeInit = `var t="light";try{if(localStorage.getItem("theme")==="dark")t="dark"}catch(e){}document.documentElement.dataset.theme=t;try{if(sessionStorage.getItem("splash"))document.documentElement.dataset.splash="off";else sessionStorage.setItem("splash","1")}catch(e){}`;

const ogImage = { url: "/og.png", width: 1200, height: 630, type: "image/png", alt: `${SITE.name}: ${SITE.tagline}` };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE.title, template: "%s | Kinplay" },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [...SITE.keywords],
  authors: [{ name: SITE.name, url: SITE_URL }],
  creator: SITE.name,
  publisher: SITE.name,
  category: "games",
  formatDetection: { telephone: false, email: false, address: false },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  verification: {
    google: VERIFICATION.google,
    yandex: VERIFICATION.yandex,
    other: VERIFICATION.bing ? { "msvalidate.01": VERIFICATION.bing } : undefined,
  },
  appleWebApp: { capable: true, title: SITE.name, statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/logo.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website", siteName: SITE.name, locale: SITE.locale, url: "/",
    title: SITE.title, description: SITE.description, images: [ogImage],
  },
  twitter: { card: "summary_large_image", title: SITE.title, description: SITE.description, images: [ogImage.url], ...(TWITTER_HANDLE ? { site: TWITTER_HANDLE, creator: TWITTER_HANDLE } : {}) },
};

export const viewport: Viewport = {
  themeColor: SITE.themeColor,
  width: "device-width",
  initialScale: 1,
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
        <ClickSounds />
        <AnalyticsProvider />
      </body>
    </html>
  );
}
