import type { Metadata } from "next";
import "../../../styles/global.css";

export const metadata: Metadata = {
  title: "Quản lý đặt lịch | Bookly",
  description: "Quản lý khách hàng và lịch hẹn.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
