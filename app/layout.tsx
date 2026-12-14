import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Club Store Creator",
  description: "Create and manage your club store.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
