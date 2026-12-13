import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import "./studio.css";
export const metadata = { title: "InvoiceForge · Milestone escrow" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
