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

Chuẩn bị một database PostgreSQL riêng cho Bookly. Nếu chưa có `apps/api/.env`, sao chép từ `apps/api/.env.example`, rồi điền thông tin kết nối vào `DATABASE_URL` (mã hóa các ký tự đặc biệt trong tên người dùng và mật khẩu theo chuẩn URL). Không chia sẻ hoặc commit file `.env`.

Trên PowerShell:

```powershell
if (-not (Test-Path apps\api\.env)) { Copy-Item apps\api\.env.example apps\api\.env }
```

Sau khi chỉnh `.env`, áp dụng migration và tạo 9 khung giờ:

```bash
npm run db:migrate -w @booking/api
npm run db:seed -w @booking/api
```

Seed có thể chạy lại: giữ nguyên các slot đã có, không xóa lead hay lịch đã đặt. Nếu thay đổi schema sau này, chạy `npm run prisma:generate -w @booking/api` để cập nhật Prisma Client.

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

API mặc định dùng cổng `3002`; có thể đổi qua biến `PORT` trong `.env`. Hai frontend mặc định gọi `http://localhost:3002`. Nếu đổi địa chỉ API, cấu hình `NEXT_PUBLIC_API_BASE_URL` trong `.env.local` của **cả hai** frontend (xem các file `.env.example`), rồi khởi động lại frontend hoặc build lại. Địa chỉ này được trình duyệt sử dụng, không chứa mật khẩu.

Khi khởi động, API kiểm tra cấu hình và kết nối PostgreSQL; nếu kết nối thất bại, API sẽ không khởi động. Kiểm tra API tại http://localhost:3002/health: `{"status":"ok"}`. Endpoint này xác nhận API đang chạy, không kiểm tra lại database ở mỗi request. CORS cho phép `http://localhost:3000` và `http://localhost:3001`.

## API

| Phương thức | Đường dẫn   | Mô tả                                                                                  |
| ----------- | ----------- | -------------------------------------------------------------------------------------- |
| `POST`      | `/leads`    | Tạo lead (`201`), trả `409` nếu số điện thoại đã đăng ký.                              |
| `GET`       | `/leads`    | Danh sách lead, mới nhất trước.                                                        |
| `GET`       | `/slots`    | Chín slot theo giờ, mỗi slot có `booking: null` hoặc thông tin booking và lead.        |
| `POST`      | `/bookings` | Tạo booking (`201`), trả `404` nếu lead hoặc slot không tồn tại, `409` nếu đã có lịch. |

Ví dụ body tạo lead:

```json
{ "name": "Nguyen An", "phone": "0901234567", "preferredPeriod": "MORNING" }
```

`preferredPeriod` là `MORNING`, `AFTERNOON` hoặc `EVENING`. Tên bắt buộc, tối đa 100 ký tự; số điện thoại gồm 9–15 chữ số, có thể bắt đầu bằng `+`. Số Việt Nam dạng `+84` hoặc `84` theo sau bởi 9 chữ số được chuẩn hóa sang dạng bắt đầu bằng `0`. Mỗi số điện thoại chỉ được đăng ký một lead; số đã có lịch sẽ nhận thông báo khi gửi lại. Body tạo booking dùng UUID nhận từ các API trên:

```json
{ "leadId": "<lead-uuid>", "slotId": "<slot-uuid>" }
```

Mỗi phần tử trong `GET /slots` có dạng:

```json
{
  "id": "<slot-uuid>",
  "startTime": "09:30",
  "booking": {
    "id": "<booking-uuid>",
    "lead": { "id": "<lead-uuid>", "name": "Nguyen An" }
  }
}
```

Với slot còn trống, `booking` là `null`.

Trang quản lý đánh dấu buổi khách mong muốn và yêu cầu nhân viên xác nhận khi chọn giờ thuộc buổi khác. Đây là cảnh báo trên giao diện; API vẫn cho phép đặt lịch khác buổi mong muốn.

Body không hợp lệ hoặc chứa trường không hỗ trợ trả `400` và danh sách lỗi tiếng Việt. Khi booking bị `409`, giao diện tải lại slot và giữ khách hàng đang chọn để nhân viên chọn giờ khác. Kiểm tra duy nhất thực hiện ở database, không phụ thuộc vào trạng thái giao diện. Danh sách khách hàng tự làm mới mỗi 5 giây và có nút làm mới thủ công; khung giờ có nút làm mới riêng.

Nếu mất kết nối hoặc hết thời gian chờ khi gửi thông tin/đặt phòng, kết quả có thể đã được lưu dù trình duyệt không nhận được phản hồi. Giao diện sẽ cảnh báo và yêu cầu kiểm tra trước khi thử lại, tránh gửi trùng.

Kiểm tra kiểu và build production:

```bash
npm run typecheck
npm run build
```

Chạy kiểm thử backend:

```bash
npm run test -w @booking/api -- --runInBand
npm run test:e2e -w @booking/api -- --runInBand
npm run test:frontend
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

Bài tập có một phòng trong một ngày cố định nên database không lưu ngày hay phòng: mỗi `Slot` là một trong chín giờ bắt đầu, thời lượng mặc định 30 phút. Giao diện nhóm slot theo giờ bắt đầu, không lưu buổi trong slot. `Lead` lưu thông tin khách và buổi mong muốn; `Booking` liên kết lead với slot. Ràng buộc unique trên số điện thoại, lead và slot đảm bảo mỗi số điện thoại chỉ có một lịch và mỗi slot chỉ được đặt một lần, kể cả khi gửi đồng thời.

## Phạm vi hiện tại

Hai frontend đã kết nối API và dùng dữ liệu PostgreSQL. Không có dữ liệu mẫu trong giao diện; cần chạy migration và seed trước khi sử dụng.
