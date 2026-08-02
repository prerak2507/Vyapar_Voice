import type { Metadata } from "next";
import { Noto_Sans_Gujarati } from "next/font/google";
import "./globals.css";

const gujaratiFont = Noto_Sans_Gujarati({
  subsets: ["gujarati", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-gujarati",
});

export const metadata: Metadata = {
  title: "વ્યાપાર Voice — VyaparVoice",
  description: "Gujarati Business Instruction Assistant powered by Gemma 4",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="gu" className={`${gujaratiFont.variable}`}>
      <body className={`${gujaratiFont.className} min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-emerald-500 selection:text-white`}>
        {children}
      </body>
    </html>
  );
}

