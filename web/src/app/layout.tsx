import type { Metadata, Viewport } from "next";
import { SITE_URL, BASE_PATH, BRAND_NAME, BRAND_DESCRIPTION, BRAND_SHORT_NAME } from "@/lib/site";
import SWRegister from "@/components/SWRegister";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#0b0f14",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const pageTitle = BRAND_NAME;
const pageDescription = BRAND_DESCRIPTION;
const canIndex = true;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  manifest: `${BASE_PATH}/manifest.webmanifest`,
  icons: {
    icon: `${BASE_PATH}/favicon.svg`,
    shortcut: `${BASE_PATH}/favicon.svg`,
    apple: `${BASE_PATH}/icons/icon-192.png`,
    other: [
      { rel: "icon", type: "image/png", sizes: "192x192", url: `${BASE_PATH}/icons/icon-192.png` },
      { rel: "icon", type: "image/png", sizes: "512x512", url: `${BASE_PATH}/icons/icon-512.png` },
      { rel: "apple-touch-icon", sizes: "180x180", url: `${BASE_PATH}/icons/icon-192.png` },
    ],
  },
  title: { default: pageTitle, template: `%s | ${BRAND_SHORT_NAME}` },
  description: pageDescription,
  keywords: [
    "senha freeroll poker",
    "senha de freeroll hoje",
    "poker senha freeroll",
    "senhas de poker grátis",
    "torneios freeroll",
    "senha freeroll GGPoker",
    "senha freeroll ACR",
    "senha freeroll PokerStars",
    "senha freeroll KKPoker",
    "senha freeroll PokerKing",
    "senha freeroll ChampionPoker",
    "senha freeroll Ignition",
    "senha freeroll YaPoker",
    "senha freeroll BetOnline",
    "senha freeroll Tiger Poker",
  ],
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: BRAND_NAME,
    title: pageTitle,
    description: pageDescription,
    url: SITE_URL,
  },
  twitter: {
    card: "summary",
    title: pageTitle,
    description: pageDescription,
  },
  robots: {
    index: canIndex,
    follow: true,
    googleBot: {
      index: canIndex,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: BRAND_SHORT_NAME,
    startupImage: [
      { url: `${BASE_PATH}/icons/icon-512.png`, media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3)" },
      { url: `${BASE_PATH}/icons/icon-512.png`, media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2)" },
    ],
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: BRAND_NAME,
    url: SITE_URL,
    description: pageDescription,
    inLanguage: "pt-BR",
  };

  return (
    <html lang="pt-BR">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
        {children}
        <SWRegister />
      </body>
    </html>
  );
}