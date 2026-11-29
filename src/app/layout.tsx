import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display" });
const sans = Outfit({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Tabuleiros",
  description: "Sistema didático de jogos de tabuleiro com design patterns, Swagger e PostgreSQL.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${display.variable} ${sans.variable}`}>
        <header className="topo">
          <Link href="/" className="marca">
            Tabuleiros
          </Link>
          <nav>
            <Link href="/partidas/nova">Nova partida</Link>
            <Link href="/docs">API</Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
