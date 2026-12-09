# La Cà Lô Cồ

Ứng dụng khám phá quán ăn và quán nước tại TP.HCM. Danh mục ban đầu tập trung ở Thạnh Mỹ Tây, Bình Thạnh. Giao diện và dữ liệu khởi đầu được dựng lại từ [artifact La Cà Lô Cồ bản 13](https://claude.ai/artifact/QKvWZMLMF7wENgHYb5vfjZ).

## Chạy dự án

Dùng Node.js 22 LTS (từ 22.13) và npm.

```bash
npm ci
npm run dev
```

Mở [localhost:3000](http://localhost:3000).

Khi chưa cấu hình Google OAuth, chọn **Khám phá bản dùng thử** để dùng hồ sơ khách. Có thể thử quiz, lưu quán, thêm đóng góp, kích hoạt Plus và lưu lịch hẹn.

## Bật đăng nhập Google

1. Trong [Google Auth Platform](https://console.cloud.google.com/auth/clients), chọn dự án Cloud, cấu hình Branding và Audience, rồi tạo OAuth Client loại **Web application**. Nếu ứng dụng ở chế độ Testing và Google yêu cầu giới hạn người dùng thử, thêm các tài khoản cần dùng vào Audience.
2. Thêm **Authorized redirect URI** `http://localhost:3000/api/auth/callback/google`. Khi triển khai, thêm URI tương ứng với tên miền HTTPS đang chạy, ví dụ `https://ten-mien-cua-ban.vn/api/auth/callback/google`.
3. Sao chép `.env.example` thành `.env.local`. Điền Client ID vào `AUTH_GOOGLE_ID`, Client Secret vào `AUTH_GOOGLE_SECRET` và địa chỉ web vào `AUTH_URL`. Tạo `AUTH_SECRET` bằng lệnh dưới đây và điền kết quả vào `.env.local`.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

4. Khởi động lại ứng dụng rồi mở đúng địa chỉ trong `AUTH_URL`, mặc định là [http://localhost:3000](http://localhost:3000). Nút Google sẽ chuyển sang trang xác thực của Google và tạo phiên sau khi nhận lại tài khoản có email đã xác minh. `.env.local` nằm ngoài Git.

[Tài liệu tạo OAuth Client của Google](https://developers.google.com/workspace/guides/create-credentials) · [Google provider của Auth.js](https://authjs.dev/getting-started/providers/google)

## Tài khoản quản trị

Để đăng nhập tại [localhost:3000/admin](http://localhost:3000/admin), đặt `ADMIN_USERNAME=admin` và điền `ADMIN_PASSWORD` trong `.env.local`. Có thể tạo mật khẩu bằng `node -e "console.log(require('node:crypto').randomBytes(24).toString('base64url'))"`. Tài khoản cũng cần `AUTH_SECRET` như hướng dẫn ở trên. Khởi động lại ứng dụng sau khi đổi biến môi trường.

## MongoDB và danh mục TP.HCM

- Đặt `MONGODB_URI` trong `.env.local` khi chạy local hoặc trong Vercel Environment Variables khi triển khai. Có thể đặt `MONGODB_DB` để chọn cơ sở dữ liệu, mặc định là `lacalo`. Giữ chuỗi kết nối ở máy chủ.
- Trang `/admin` hiển thị danh sách quán cùng quận hoặc khu vực. Khi thêm hoặc sửa quán, quản trị viên có thể chọn một trong các icon có sẵn hoặc để ứng dụng tự chọn theo loại món. Nếu cấp quyền qua Google, đặt `ADMIN_EMAILS` thành danh sách email phân cách bằng dấu phẩy.
- 72 quán tham chiếu tiếp tục được đọc từ danh mục gốc. Quán mới, chỉnh sửa và đóng góp được duyệt sẽ xuất hiện trong danh mục chung. Khoảng cách tham chiếu chỉ có ở các bản ghi đã có số liệu.
- Ở mục **Hẹn → Kèo**, dùng **Sao chép link kèo** để mời bạn bè bình chọn ngay trên đường dẫn `/keo/…`. Khách có thể chọn hoặc đổi quán trên cùng trình duyệt trước khi người lập kèo chốt. Số phiếu hiển thị trên link và trong mục **Kèo**.
- Gói Free có 1 lượt tìm kiếm mỗi ngày theo giờ Việt Nam. Lọc và sắp xếp danh mục không tính lượt.
- Trên trình duyệt đã tạo dữ liệu cũ, lần đăng nhập đầu sẽ thử nhập tên hiển thị, quiz, quán đã lưu, theo dõi, nhóm và lịch hẹn từ IndexedDB. Chỉ nhập quán còn có trong danh mục. Điểm, Plus, bài đóng góp và ảnh cũ vẫn nằm ở bản lưu trình duyệt. Ứng dụng chỉ ghi dữ liệu mới vào MongoDB.

## Triển khai Vercel

1. Import repository và chọn framework **Next.js**.
2. Khai báo `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_URL`, `MONGODB_URI` và `MONGODB_DB` trong Environment Variables. Để bật tài khoản tại `/admin`, thêm `ADMIN_USERNAME` và `ADMIN_PASSWORD`. Thêm `ADMIN_EMAILS` nếu cần cấp quyền qua email Google.
3. Đặt `AUTH_URL` thành địa chỉ HTTPS của bản triển khai. Trong Google Cloud, thêm địa chỉ tương ứng kết thúc bằng `/api/auth/callback/google`.

## Cấu trúc

| Đường dẫn | Mục đích |
| --- | --- |
| `src/app/` | Route, layout và CSS toàn cục |
| `src/components/food/` | Các màn hình La Cà Lô Cồ |
| `src/components/ui/` | Component shadcn/ui |
| `src/lib/` | Danh mục, gợi ý quán và lưu dữ liệu MongoDB |
| `public/` | Tệp tĩnh |
| `components.json` | Cấu hình shadcn/ui |

## Kiểm tra

```bash
npm run lint
npm run build
```
