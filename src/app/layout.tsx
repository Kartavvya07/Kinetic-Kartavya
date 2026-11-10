import type { Viewport, Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Kynetic · Local learning",
  description:
    "Learn from your project modules and practise explaining your decisions.",
};
export const viewport: Viewport = { themeColor: "#101012" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
