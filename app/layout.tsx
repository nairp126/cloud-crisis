import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cloud Crisis | AWS Student Builder Group",
  description: "Real-time campus cloud architecture competition platform.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0B0F17] text-gray-100 flex flex-col antialiased selection:bg-emerald-500 selection:text-black">
        {children}
      </body>
    </html>
  );
}
