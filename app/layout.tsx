import "./globals.css";
import Providers from "./providers";
export const metadata = {
  title: "P4 Fit | Administração",
  icons: { icon: "/logo.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
