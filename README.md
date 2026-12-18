# Bookly — đặt lịch

Hai ứng dụng Next.js chạy riêng trong cùng workspace:

- Form đăng ký: http://localhost:3000
- Ứng dụng đặt phòng: http://localhost:3001
- API NestJS: http://localhost:3002

## Chạy local

Cần Node.js 20.19+, 22.12+ hoặc 24+; npm; và PostgreSQL chạy trên máy. Tại thư mục gốc:

```bash
npm install
```

Chuẩn bị một database PostgreSQL riêng cho Bookly. Sao chép `apps/api/.env.example` thành `apps/api/.env` và điền thông tin kết nối của bạn vào `DATABASE_URL` (mã hóa các ký tự đặc biệt trong tên người dùng và mật khẩu theo chuẩn URL). Không chia sẻ hoặc commit file `.env`.

Trên PowerShell:

```powershell
Copy-Item apps\api\.env.example apps\api\.env
```

Sau khi chỉnh `.env`, áp dụng migration và tạo 9 khung giờ:

```bash
npm run db:migrate -w @booking/api
npm run db:seed -w @booking/api
```

Seed có thể chạy lại: cập nhật buổi của các slot đã có, không xóa lead hay lịch đã đặt. Nếu thay đổi schema sau này, chạy `npm run prisma:generate -w @booking/api` để cập nhật Prisma Client.

Sau đó chạy các lệnh sau trong ba terminal riêng:

```bash
npm run dev:lead
```

```bash
npm run dev:booking
```

```bash
npm run dev:api
```

API mặc định dùng cổng `3002`; có thể đổi qua biến `PORT` trong `.env`. Khi khởi động, API kiểm tra cấu hình và kết nối PostgreSQL; nếu kết nối thất bại, API sẽ không khởi động. Kiểm tra API tại http://localhost:3002/health: `{"status":"ok"}`. Endpoint này xác nhận API đang chạy, không kiểm tra lại database ở mỗi request. CORS cho phép `http://localhost:3000` và `http://localhost:3001`.

Kiểm tra kiểu và build production:

```bash
npm run typecheck
npm run build
```

Chạy kiểm thử backend:

```bash
npm run test -w @booking/api -- --runInBand
npm run test:e2e -w @booking/api -- --runInBand
```

Kiểm thử database cần một PostgreSQL database **riêng, trống và dành cho test**. Mở một terminal PowerShell riêng, thay URL mẫu bằng thông tin database test, rồi chạy:

```powershell
$env:DATABASE_URL = "postgresql://USER:PASSWORD@localhost:5432/bookly_test"
$env:TEST_DATABASE_URL = $env:DATABASE_URL
npm run db:migrate -w @booking/api
npm run test:db -w @booking/api
```

Test tạo 9 slot mẫu và ghi/xóa lead, booking thử nghiệm; không chạy trên database chứa dữ liệu cần giữ.

## Mô hình dữ liệu

Bài tập có một phòng trong một ngày cố định nên database không lưu ngày hay phòng: mỗi `Slot` là một trong chín giờ bắt đầu, thời lượng mặc định 30 phút. `Lead` lưu thông tin khách và buổi mong muốn; `Booking` liên kết lead với slot. `Booking.slotId` có ràng buộc unique ở PostgreSQL, đảm bảo chỉ một lượt đặt được ghi cho mỗi slot kể cả khi gửi đồng thời. Một lead có thể có nhiều booking vì đề chưa yêu cầu giới hạn.

## Phạm vi hiện tại

Backend đã có schema, migration, seed và health check; chưa có API lead/booking. Form chỉ mô phỏng thao tác gửi; thông tin không được lưu hay chuyển sang ứng dụng đặt phòng. Ứng dụng đặt phòng dùng danh sách lead mẫu và lưu lịch mẫu trong localStorage của trình duyệt; nút làm mới trên phần lịch xóa các lịch mẫu đã đặt. Dữ liệu không được đồng bộ giữa thiết bị và không đảm bảo an toàn khi đặt đồng thời. Việc truyền lead và xử lý xung đột qua API sẽ được thực hiện sau.
