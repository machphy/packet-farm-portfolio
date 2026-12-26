import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Press_Start_2P } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
const pixel = Press_Start_2P({ subsets: ["latin"], weight: "400", variable: "--font-pixel" });

export const metadata: Metadata = {
  title: "Rajeev Sharma · Packet Farm · SOC Analyst Portfolio",
  description:
    "Rajeev Kr Sharma: SOC Analyst, CVE-2025-67485 researcher, ex-Red Team intern. An interactive farm-sim world where every crop is a packet and every field is an OSI layer.",
  authors: [{ name: "Rajeev Kr Sharma", url: "https://github.com/machphy" }],
  openGraph: {
    title: "Rajeev Sharma · Packet Farm",
    description: "SOC Analyst portfolio as a playable farm world: OSI layers, packets, ports and harvesters.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#7cc4ff",
  width: "device-width",
  initialScale: 1,
};

// Set day/night before first paint to avoid a flash.
const themeScript = `(function(){try{var t=localStorage.getItem('pf-theme');if(!t){var h=new Date().getHours();t=(h>=6&&h<18)?'day':'night';}document.documentElement.dataset.theme=t;if(!sessionStorage.getItem('pf-gate')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('gate-pending');}catch(e){document.documentElement.dataset.theme='day';}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable} ${pixel.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
