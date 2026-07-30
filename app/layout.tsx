import type { Metadata, Viewport } from "next";
import PwaRegister from "./PwaRegister";
import "./globals.css";
import "./visual-v3.css";
import "./ui-layout-v4.css";
import "./home-scene.css";

export const metadata: Metadata = {
  title: "Душа — Alpha 0.5",
  description:
    "Карманная жизнь потерянной цифровой Души: помоги ей обрести тело, дом и собственный характер.",
  applicationName: "Душа",
  manifest: "/manifest.webmanifest",
  formatDetection: {
    telephone: false,
  },
  appleWebApp: {
    capable: true,
    title: "Душа",
    statusBarStyle: "black-translucent",
  },
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#17110e",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
