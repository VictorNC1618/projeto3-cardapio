import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "Alpha Project — Presença Digital para Restaurantes",
  description:
    "Plataforma profissional de presença digital. Cardápio online, localização, contato via WhatsApp e muito mais.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              fontFamily: "var(--font-family)",
              fontSize: "var(--font-size-sm)",
              borderRadius: "var(--radius-lg)",
              padding: "var(--space-4)",
            },
            success: {
              style: {
                background: "var(--color-success-light)",
                color: "#065F46",
                border: "1px solid var(--color-success)",
              },
            },
            error: {
              style: {
                background: "var(--color-error-light)",
                color: "#991B1B",
                border: "1px solid var(--color-error)",
              },
            },
          }}
        />
      </body>
    </html>
  );
}
