- kiến trúc: dùng nestjs backend, nextjs frontend, database postgres và prisma
- npm i ở thư mục gốc để cài đặt
- từ thư mục gốc: chạy

* npm run dev:lead
* npm run dev:booking
* npm run dev:api

- 1 số điện thoại chỉ được đặt 1 lần. không thể update. không thể đặt nhiều buổi.
- không có tính năng đăng nhập
- booking có thể đặt khác buổi với mong muốn của lead khi đã liên hệ xác nhận với họ.
- highlight buổi mong muốn của khách trong giao diện booking
- có 3 trường hợp đặt lịch trùng:

* thứ nhất: nhưng 1 booking đặt trước và lưu thành công vào db. booking sau đặt trùng lịch nhưng đã kiểm tra backend và nhận ra lịch trùng.
* thứ hai: hai booking cùng ở giao diện booking và book trùng 1 giờ, nhưng khoảng thời gian cả hai cùng click đặt phòng gần như là như nhau khi đó unique index đã khai báo trong postgres nhận thấy hai request cùng 1 slotid nhưng chỉ hoàn thành 1 request và request còn lại thông báo fail.
* thứ ba: hai booking cùng ở giao diện booking và book trùng giờ nhưng mà là giờ bị chồng nhau. ví dụ 9h -10h và 9h30 - 10h30. lúc này cần phải dùng exclusion constraint.

- dùng polling cách 5s refresh danh sách lead 1 lần.
-

- đầu tiên chạy npm run db:migrate -w @booking/api để khởi tạo các table trong database
- tiếp đó chạy npm run db:seed -w @booking/api để tạo như liệu ban đầu gồm 9 khung giờ cố định cho table slot
- sau đó chạy backend
