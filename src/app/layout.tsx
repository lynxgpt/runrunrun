import type { Metadata } from "next";
import localFont from "next/font/local";
import { PageVisitTracker } from "@/components/analytics/page-visit-tracker";
import "flag-icons/css/flag-icons.min.css";
import "./globals.css";

// Self-hosted (OFL) rather than next/font/google: that fetches the font at
// build time, and when Google changes its reply every build and deploy fails.
const jost = localFont({
  src: "./fonts/jost.woff2",
  variable: "--font-jost",
  weight: "400 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: "run run run",
  description: "a running log derived directly from GPX files.",
  icons: {
    icon: [{ url: "/icon.jpeg", type: "image/jpeg" }],
    shortcut: [{ url: "/icon.jpeg", type: "image/jpeg" }],
  },
};

// Inline pre-hydration script: set data-theme from localStorage before first paint
// so the page doesn't flash the wrong mode.
const themeInit = `(function(){try{var t=localStorage.getItem('nodaysoff-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;}else{document.documentElement.dataset.theme='dark';}}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${jost.variable} h-full`} data-theme="dark">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="min-h-full antialiased font-sans">
        <PageVisitTracker />
        {children}
      </body>
    </html>
  );
}
