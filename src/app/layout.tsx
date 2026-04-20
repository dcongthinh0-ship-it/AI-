import type { Metadata } from "next";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  weight: ["400", "500"],
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "RelayOps | AI Automation Systems For Service Teams",
    template: "%s | RelayOps",
  },
  description:
    "RelayOps builds practical AI automation systems for service businesses that want faster follow-up, cleaner operations, and less manual admin.",
  openGraph: {
    title: "RelayOps | AI Automation Systems For Service Teams",
    description:
      "Done-for-you automation systems for lead intake, follow-up, onboarding, and operator workflows.",
    siteName: "RelayOps",
    type: "website",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "RelayOps | AI Automation Systems For Service Teams",
    description:
      "Lead handling, follow-up, and service operations automation for lean teams.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
