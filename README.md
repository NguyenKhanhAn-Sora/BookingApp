# Khoảng — giao diện đặt lịch

Hai ứng dụng Next.js chạy riêng trong cùng workspace:

- Form đăng ký: http://localhost:3000
- Ứng dụng đặt phòng: http://localhost:3001

## Chạy local

Cần Node.js 20.9 trở lên và npm. Tại thư mục gốc:

```bash
npm install
```

Chạy hai lệnh sau trong hai terminal riêng:

```bash
npm run dev:lead
```

```bash
npm run dev:booking
```

Kiểm tra kiểu và build production:

```bash
npm run typecheck
npm run build
```

## Phạm vi hiện tại

Đây chỉ là bản xem trước frontend, chưa có NestJS, PostgreSQL hoặc API. Form chỉ mô phỏng thao tác gửi; thông tin không được lưu hay chuyển sang ứng dụng đặt phòng. Ứng dụng đặt phòng dùng danh sách lead mẫu và lưu lịch mẫu trong localStorage của trình duyệt; nút làm mới trên phần lịch xóa các lịch mẫu đã đặt. Dữ liệu không được đồng bộ giữa thiết bị và không đảm bảo an toàn khi đặt đồng thời. Việc truyền lead và chống đặt trùng sẽ được xử lý ở backend sau.
