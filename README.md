# Festicket - Hệ thống Đặt vé Sự kiện

Ứng dụng web đặt vé và quản lý sự kiện **Festicket**, xây dựng với **Node.js / Express**, **MySQL** và giao diện **HTML/CSS/JavaScript** tĩnh được phục vụ trực tiếp từ server.

---

## Tính năng chính

### Người dùng & Khách hàng
- **Đăng ký / Đăng nhập / Quên mật khẩu**: Xác thực tài khoản với mật khẩu mã hóa `bcrypt` và gửi email đặt lại mật khẩu qua `nodemailer`.
- **Trang chủ & Tìm kiếm**: Xem danh sách sự kiện và tìm kiếm chương trình (`trangchu/`, `timkiem/`).
- **Chi tiết sự kiện & Chọn vé**: Xem thông tin chương trình, loại vé và số lượng vé còn lại (`chuongtrinh/`, `chonve/`).
- **Đặt vé & Thanh toán**: Khởi tạo đơn hàng, chọn phương thức thanh toán và ghi nhận thanh toán (`phuongthucthanhtoan/`).
- **Quản lý vé & Tài khoản cá nhân**: Xem danh sách vé đã đặt, lịch sử đơn hàng và cập nhật thông tin tài khoản (`vecuatoi/`, `taikhoancuatoi/`).

### Ban tổ chức (Organizer)
- **Tạo & Quản lý sự kiện**: Tạo chương trình mới (`taochuongtrinh/`) và quản lý danh sách sự kiện của mình (`sukiencuatoi/`).

### Quản trị viên (Admin)
- **Bảng điều khiển quản trị (`admin/`)**:
  - Quản lý người dùng, sự kiện, đơn hàng, vé theo đơn hàng và trạng thái thanh toán.
  - Thống kê doanh thu, đơn hàng theo ngày và tỷ lệ vé.

---

## Công nghệ sử dụng

- **Backend**: Node.js (`>= 14.0.0`), Express (`^4.18.2`)
- **Cơ sở dữ liệu**: MySQL (`mysql2` `^3.6.5`)
- **Bảo mật & Tiện ích**: `bcrypt`, `jsonwebtoken`, `cors`, `dotenv`, `nodemailer`, `qrcode`
- **Kiểm thử**: Playwright (`@playwright/test`), `blackbox_test.js`, Postman Collection

---

## Cấu trúc thư mục

```text
Festicket_Project-main/
├── admin/                  # Giao diện quản trị viên
├── chonve/                 # Giao diện chọn vé
├── chuongtrinh/            # Giao diện chi tiết chương trình
├── phuongthucthanhtoan/    # Giao diện thanh toán
├── quenmatkhau/            # Giao diện quên / đặt lại mật khẩu
├── sukiencuatoi/           # Giao diện sự kiện của ban tổ chức
├── taikhoancuatoi/         # Giao diện quản lý tài khoản
├── taochuongtrinh/         # Giao diện tạo sự kiện mới
├── timkiem/                # Giao diện tìm kiếm sự kiện
├── trangchu/               # Trang chủ
├── vecuatoi/               # Giao diện vé của tôi
├── tests/                  # Bộ test Playwright
├── server.js               # Express server & REST API
├── header.js               # Thanh điều hướng dùng chung
├── database.sql            # Script cơ sở dữ liệu MySQL (VeSuKienDB)
├── blackbox_test.js        # Script kiểm thử hộp đen
├── playwright.config.js    # Cấu hình Playwright
├── Festicket_Module_TaiKhoan.postman_collection.json
├── DacTa_ChucNang_Festicket.docx
├── DacTa_PhanMem_Festicket.docx
└── Kiểm thử Module_TaiKhoan.docx
```

---

## Cài đặt & Chạy dự án

### 1. Yêu cầu môi trường
- **Node.js** phiên bản `>= 14.0.0`
- **MySQL Server**

### 2. Cài đặt thư viện
```bash
npm install
```

### 3. Cấu hình cơ sở dữ liệu & Email
- Tạo database MySQL tên `VeSuKienDB` (charset `utf8mb4`) và import cấu trúc từ `database.sql` (nếu cần).
- Kiểm tra và cập nhật thông tin kết nối MySQL (`host`, `user`, `password`, `database`) và cấu hình `nodemailer` trong `server.js` cho phù hợp với môi trường của bạn.

### 4. Khởi chạy server
```bash
# Chạy bình thường
npm start

# Hoặc chạy chế độ phát triển với nodemon
npm run dev
```

Mặc định server chạy tại: `http://localhost:3000`

---

## API chính (`server.js`)

| Nhóm | Endpoint tiêu biểu |
| :--- | :--- |
| **Xác thực & Tài khoản** | `POST /api/register`, `POST /api/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET/PUT /api/users/:id` |
| **Sự kiện** | `GET /api/events`, `GET /api/events/:id`, `GET /api/events/:id/tickets` |
| **Đơn hàng & Thanh toán** | `POST /api/order/initialize`, `GET /api/payment/methods`, `POST /api/payment/record`, `PUT /api/orders/:id/status`, `GET /api/users/:userId/orders`, `GET /api/orders/:orderCode/tickets` |
| **Ban tổ chức** | `GET /api/organizer/my-events`, `DELETE /api/organizer/events/:id` |
| **Quản trị (Admin)** | `/api/admin/events`, `/api/admin/users`, `/api/admin/payments`, `/api/admin/tickets-by-order`, `/api/admin/stats/daily`, `/api/admin/stats/revenue-daily`, `/api/admin/stats/orders-daily`, `/api/admin/stats/ticket-ratio` |

---

## Kiểm thử

- **Playwright**:
  ```bash
  npx playwright test
  ```
- **Postman**: Import file `Festicket_Module_TaiKhoan.postman_collection.json` để kiểm thử các API module tài khoản.
- **Black-box test**: Chạy `node blackbox_test.js` khi server đang hoạt động.
