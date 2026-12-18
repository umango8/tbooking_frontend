import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spice Garden — Table Reservations",
  description: "Reserve your table online with real-time 60-minute availability.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FAF9F6] text-[#222522] font-sans antialiased selection:bg-[#174D3A]/15 selection:text-[#174D3A]">
        {children}
      </body>
    </html>
  );
}
