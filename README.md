# FB-CHATBOX

Bot Facebook Messenger tự động trả lời tin nhắn, được xây dựng bằng NodeJS và Express.

## ✨ Tính năng

### 1. Cơ bản (Echo Bot)
- Mặc định, bot sẽ lặp lại (echo) mọi tin nhắn văn bản mà người dùng gửi tới với cú pháp: `🔁 Bạn nói: "[nội dung]"`

### 2. Nâng cao (Keyword & API Integrations)
Bot đã được tích hợp sẵn khả năng nhận dạng từ khóa để tự động phản hồi các thông tin hữu ích:
- **Chào hỏi**: Gửi `hello`, `hi`, `chào`... để nhận lời chào ngẫu nhiên.
- **Trợ giúp**: Gửi `help`, `giúp`... để xem danh sách các tính năng.
- **Thời tiết**: Gửi `thời tiết [tên thành phố]` (VD: `thời tiết hà nội`) để xem nhiệt độ, độ ẩm hiện tại (Sử dụng API wttr.in).
- **Tỷ giá**: Gửi `tỷ giá`, `usd`... để xem tỷ giá ngoại tệ hiện tại (Sử dụng Exchangerate API).
- **Giá vàng**: Gửi `giá vàng` để nhận thông tin giá vàng thế giới (Sử dụng GoldAPI).

---

## 🚀 Hướng dẫn Cài đặt & Khởi chạy

### Bước 1: Khởi động Server
1. Mở terminal tại thư mục dự án và chạy dòng lệnh sau nếu chưa cài dependencies:
   ```bash
   npm install
   ```
2. Khởi động server (Mặc định chạy ở cổng 3000):
   ```bash
   npm run dev
   ```
   *Terminal sẽ hiện ra thông báo kết nối thành công với đường dẫn webhook là: `http://localhost:3000/webhook`*

### Bước 2: Công khai Server bằng Ngrok (Dùng Test Local)
Facebook yêu cầu đường dẫn Webhook phải là **HTTPS**. Để test local, bạn cài đặt [Ngrok](https://ngrok.com/) và chạy câu lệnh:
```bash
ngrok http 3000
```
Bạn sẽ nhận được một link dạng `https://xxxx-xxx-xxx.ngrok.io`. Đây là địa chỉ dùng để cấu hình Webhook ở bước sau.
- Đường dẫn Webhook hoàn chỉnh sẽ là: `https://xxxx-xxx-xxx.ngrok.io/webhook`

### Bước 3: Cấu hình Facebook Meta App & Page
1. **Tạo App & Lấy Token**:
   - Truy cập [Meta for Developers](https://developers.facebook.com/).
   - Tạo App loại **Khác (Other)** -> Loại ứng dụng: **Không có (None)**.
   - Thêm sản phẩm **Messenger**.
   - Tại phần **Mã truy cập (Access Token)**, click "Thêm Trang" (Add Page) để kết nối Fanpage của bạn, sau đó ấn "Tạo mã" để lấy **PAGE_ACCESS_TOKEN**.

2. **Cập nhật Biến môi trường**:
   - Mở file `.env` (hoặc copy từ `.env.example`).
   - Cập nhật thông số:
     ```env
     PORT=3000
     PAGE_ACCESS_TOKEN=điền_token_mới_lấy_ở_bước_trên_vào_đây
     VERIFY_TOKEN=một_chuỗi_ký_tự_bí_mật_bạn_tự_nghĩ_ra_không_khoảng_trắng
     ```
   - Khởi động lại Server Node.js (nếu chưa dùng nodemon).

3. **Cấu hình Webhook trên Facebook**:
   - Kéo xuống mục **Webhook** trong Messenger API -> click "Cấu hình".
   - **URL gọi lại (Callback URL)**: Điền đường link Ngrok (hoặc domain thực tế) + `/webhook`. VD: `https://xxxx.ngrok-free.app/webhook`.
   - **Mã xác minh (Verify Token)**: Điền chính xác chuỗi ký tự bạn đã nhập trong biến biến `VERIFY_TOKEN` ở file `.env`.
   - Nhấn "Xác minh và lưu".

4. **Đăng ký Sự kiện (Subscriptions)**:
   - Tại mục Webhook, click vào "Quản lý" (Manage).
   - Tích chọn hai sự kiện là `messages` (để nhận tin nhắn) và `messaging_postbacks` (nếu dùng nút bấm).
   - Lưu lại.

---

🎉 **Hoàn tất!** Bây giờ bạn có thể mở ứng dụng Messenger, nhắn tin cho Fanpage vừa kết nối và test thử các tính năng của bot.