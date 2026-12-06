# La Cà Lô Cồ

Ứng dụng khám phá quán ăn và quán nước ở Thạnh Mỹ Tây, Bình Thạnh. Giao diện và dữ liệu khởi đầu được dựng lại từ [artifact La Cà Lô Cồ bản 13](https://claude.ai/artifact/QKvWZMLMF7wENgHYb5vfjZ).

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

## Dữ liệu trên trình duyệt

- IndexedDB `lacalo` lưu hồ sơ, tên hiển thị, quiz, quán đã lưu, đóng góp, ảnh, điểm, nhóm và lịch hẹn theo ID tài khoản Google. Hồ sơ khách có vùng lưu riêng. Khi đăng nhập lại trên cùng trình duyệt và địa chỉ web, hồ sơ cũ được mở lại.
- Phiên Google vẫn do Auth.js xác thực phía máy chủ. Biến OAuth được đặt trong môi trường máy chủ. IndexedDB chỉ chứa hồ sơ hiển thị và dữ liệu sử dụng ứng dụng.
- Mỗi trình duyệt, thiết bị và tên miền có dữ liệu riêng. Xóa dữ liệu trang web hoặc đóng phiên ẩn danh có thể xóa dữ liệu IndexedDB. Các lịch hẹn và chức năng duyệt đóng góp chạy trong tài khoản đang mở.
- Dữ liệu 72 quán và khoảng cách tham chiếu đến từ artifact. Giờ, giá và điểm Google Maps là thông tin tham khảo. Nếu từng chạy bản SQLite, file cũ vẫn nằm trên máy và cần được xuất riêng nếu muốn giữ lại các bản ghi.

## Triển khai Vercel

1. Import repository vào Vercel rồi chọn framework **Next.js**. Ứng dụng dùng IndexedDB phía trình duyệt nên không cần thêm dịch vụ lưu trữ.
2. Trong **Settings → Environment Variables**, khai báo `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` và `AUTH_URL`. Đặt `AUTH_URL` thành địa chỉ HTTPS ổn định của bản triển khai, chẳng hạn `https://lacaloco.vercel.app`.
3. Trong Google Cloud, thêm URI `https://lacaloco.vercel.app/api/auth/callback/google` với tên miền bạn thực sự dùng. Sau khi lưu cài đặt, deploy lại và thử đăng nhập từ tên miền đó.

## Cấu trúc

| Đường dẫn | Mục đích |
| --- | --- |
| `src/app/` | Route, layout và CSS toàn cục |
| `src/components/food/` | Các màn hình La Cà Lô Cồ |
| `src/components/ui/` | Component shadcn/ui |
| `src/lib/` | Danh mục, gợi ý quán và lưu dữ liệu IndexedDB |
| `public/` | Tệp tĩnh |
| `components.json` | Cấu hình shadcn/ui |

## Kiểm tra

```bash
npm run lint
npm run build
```
