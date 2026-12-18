import type { Metadata } from "next";
import "../../../styles/global.css";

export const metadata: Metadata = {
  title: "Đăng ký lịch hẹn | Bookly",
  description: "Để lại thông tin để được tư vấn đặt lịch.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
