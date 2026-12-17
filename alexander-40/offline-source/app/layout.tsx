import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "От заката до рассвета · Александр 40",
  description: "Рабочая программа юбилея Александра в АрхиЛофте. Два зала, один вечер.",
  icons: {icon: "/favicon.svg"}
};
export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="ru"><body>{children}</body></html>;
}
