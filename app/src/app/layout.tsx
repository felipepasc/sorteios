import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { Toaster } from "sonner";
import { AuthJwtBootstrap } from "@/components/auth-jwt-bootstrap";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: "800",
  variable: "--font-bricolage",
  display: "swap",
});

const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-figtree",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://sorteios.felipepasc.com"),
  title: "Sorteios",
  description: "Amigo secreto e sorteios online: crie a sala, convide pelo link e deixe o sorteio com a gente.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#0E4D3C",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${bricolage.variable} ${figtree.variable}`}
    >
      <body className="font-sans antialiased">
        <AuthJwtBootstrap />
        {children}

        <Toaster
          position="top-center"
          toastOptions={{ className: "!rounded-[1rem] !font-sans !font-bold" }}
        />
      </body>
    </html>
  );
}
