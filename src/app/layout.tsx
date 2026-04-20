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
    default: "RelayOps | AI Operator Workspace Beta",
    template: "%s | RelayOps",
  },
  description:
    "RelayOps is a product-first beta for teams that need cleaner lead intake, reply review, and operator follow-up without a heavy CRM.",
  openGraph: {
    title: "RelayOps | AI Operator Workspace Beta",
    description:
      "A lightweight product beta for inbound lead review, operator queues, and follow-up visibility.",
    siteName: "RelayOps",
    type: "website",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "RelayOps | AI Operator Workspace Beta",
    description:
      "A product beta for lead handling, reply review, and operator follow-up.",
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
