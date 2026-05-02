import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/layout/sidebar";
import { SessionProvider } from "@/contexts/SessionContext";
import { ToastProvider } from "@/components/ui/toast";
import { CommandPalette } from "@/components/ui/command-palette";
import { MainWrapper } from "@/components/layout/main-wrapper";

export const metadata: Metadata = {
  title: "Sistema de Gestión de Talleres",
  description: "Sistema de gestión para talleres mecánicos y venta de autopartes",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body suppressHydrationWarning className="overflow-x-hidden">
        <SessionProvider>
          <ToastProvider>
            <Sidebar />
            <CommandPalette />
            <MainWrapper>
              {children}
            </MainWrapper>
          </ToastProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
