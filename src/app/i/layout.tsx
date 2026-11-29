import "../globals.css";
import { templateFontVars } from "./fonts";

/** Root layout for public invitation pages: no site header, nothing heavy. */
export default function InvitationRootLayout({ children }: LayoutProps<"/i">) {
  return (
    <html lang="fr" className={`${templateFontVars} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
