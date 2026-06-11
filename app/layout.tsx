import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./_components/ThemeProvider";
import Navbar from "./_components/Navbar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ProposalAI — AI-Powered Business Proposal Generator",
    template: "%s | ProposalAI",
  },
  description:
    "Generate professional business, technical, and project proposals in minutes using AI. Smart template selection, enterprise-grade formatting, and DOCX/PDF export.",
  keywords: [
    "business proposal generator",
    "AI proposal writer",
    "project proposal",
    "technical proposal",
    "proposal template",
  ],
  authors: [{ name: "ProposalAI" }],
  openGraph: {
    title: "ProposalAI — AI-Powered Business Proposal Generator",
    description:
      "Generate professional proposals in minutes. AI-powered, enterprise-grade, DOCX & PDF export.",
    type: "website",
    siteName: "ProposalAI",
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
      className={`${inter.variable} ${outfit.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider>
          <Navbar />
          <main>{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
