import type { Metadata } from "next";
import "@fontsource/anton/400.css";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./globals.css";
import "./food.css";

export const metadata: Metadata = {
  title: "La Cà Lô Cồ",
  description: "Tìm quán ăn, quán nước hợp gu và rủ bạn bè đi ăn ở Thạnh Mỹ Tây, Bình Thạnh.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
