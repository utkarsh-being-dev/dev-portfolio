import type { Metadata, Viewport } from "next";
import { profile } from "@/lib/data";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});

const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const description =
  "Portfolio of Utkarsh Sharma — CS undergrad building backend systems, AI tooling, and DSA-sharp software.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Utkarsh Sharma — CSE Undergrad",
  description,
  openGraph: {
    title: "Utkarsh Sharma — CSE Undergrad",
    description,
    type: "website",
    siteName: "Utkarsh Sharma",
  },
  twitter: { card: "summary_large_image", title: "Utkarsh Sharma — CSE Undergrad", description },
};

export const viewport: Viewport = {
  themeColor: "#0B0F0D",
  colorScheme: "dark",
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  email: `mailto:${profile.email}`,
  url: siteUrl,
  jobTitle: "Computer Science Undergraduate",
  address: { "@type": "PostalAddress", addressLocality: "Chandigarh", addressCountry: "IN" },
  alumniOf: profile.education.school,
  sameAs: [profile.linkedin],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="bg-bg text-ink font-body antialiased">
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </body>
    </html>
  );
}
