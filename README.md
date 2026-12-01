# AIHN Frontend

Ứng dụng Web tư vấn hướng nghiệp cho học sinh THPT. Khách có thể làm trắc nghiệm Holland và tra cứu nghề. Học sinh có tài khoản có thể lưu kết quả, nhận gợi ý nghề, lập lộ trình và mở phiên tư vấn. Quản trị viên có khu vực riêng để quản lý câu hỏi, nội dung Holland, học sinh và dữ liệu nghề.

Frontend dùng React, TypeScript, Vite, React Router, TanStack Query và Socket.IO. Dữ liệu nghiệp vụ đến từ NestJS Backend.

## Cài đặt

Cần Node.js 24 và pnpm 10.33.2. Chạy các lệnh trong thư mục Frontend.

```sh
pnpm install --frozen-lockfile
cp -n .env.example .env.local
pnpm dev
```

Mở <http://127.0.0.1:5173>. Khởi động Backend và nạp dữ liệu tham chiếu theo hướng dẫn trong repo Backend. Mặc định Backend lắng nghe cổng 3000.

| Biến | Giá trị mặc định | Sử dụng |
|---|---|---|
| `VITE_API_ORIGIN` | `http://localhost:3000` khi chạy local | Origin của Backend, không kèm `/api/v1` |
| `VITE_SOCKET_ORIGIN` | Cùng origin với API khi bỏ trống | Origin HTTP(S) của Socket.IO. Đổi nếu dùng host riêng |
| `VITE_PENCIL_TRAVEL` | `false` | Bật hiệu ứng bút chì khi đặt thành `true` |

Các biến `VITE_*` xuất hiện trong bundle. Nếu Backend đặt allowlist CORS, thêm origin đang mở Frontend vào `CORS_ORIGINS`.

## Sử dụng

| Đường dẫn | Thao tác |
|---|---|
| `/assessment` | Làm bài Holland Có/Không. Khách có thể xem kết quả và đăng nhập để lưu vào tài khoản. Bản nháp khách lưu trong tab hiện tại |
| `/careers` | Tìm nghề và đọc thông tin nguồn O\*NET |
| `/signup`, `/login` | Tạo tài khoản, nhập OTP, đăng nhập. Với Backend dùng Mailpit, mở hộp thư tại <http://127.0.0.1:8025> |
| `/dashboard`, `/history` | Xem kết quả và lịch sử của tài khoản |
| `/career-profile`, `/recommendations`, `/roadmap` | Tự đánh giá kỹ năng, tạo gợi ý từ kết quả Holland, đặt mục tiêu và lưu minh chứng nhiệm vụ |
| `/advisor` | Mở hội thoại sau khi có bài Holland hoàn thành. Để sinh phản hồi, Backend cần kết nối được tới AI-service |
| `/admin` | Đăng nhập bằng tài khoản có vai trò `ADMIN` để quản lý dữ liệu |

Các màn `/preview/*` dành cho xem trước giao diện và có thể dùng dữ liệu mẫu.

> **Lưu ý nhánh `test`:** Các nghề chưa có ảnh thật (~900 nghề ngoài 25 ảnh `.webp` sẵn có) đang dùng minh họa SVG sinh tự động (`CareerIllustration`) để phục vụ demo/test. Khi triển khai sản phẩm thật (production), cần upload ảnh thật cho từng nghề qua Admin/API hoặc thay thế bằng bộ ảnh được cấp phép thay vì dùng SVG tạm này.

## Kiểm tra và đóng gói

```sh
pnpm run typecheck
pnpm run lint
pnpm run test:unit
pnpm exec playwright install chromium
pnpm run test:e2e
pnpm run build
pnpm run preview
```

Build xuất ra `dist/`. Preview/E2E mặc định dùng cổng 4173. Đặt `E2E_PORT` để chạy bộ trình duyệt trên cổng khác khi cần. Các test fixture có thể chạy với API giả lập. Khi kiểm tra tích hợp thật, dùng Backend và cơ sở dữ liệu demo riêng.

## Triển khai Cloudflare Pages

Đặt `VITE_API_ORIGIN` thành origin HTTPS của Backend trong cấu hình Pages. Chạy `pnpm run build:deploy` với thư mục đầu ra `dist`. Bản build triển khai tạo `dist/_headers` với CSP và header chống nhúng trang. Với host tĩnh khác, cấu hình các header tương ứng và chuyển deep link của ứng dụng về `index.html`.

Nếu dùng Cloudflare Quick Tunnel, chạy lệnh sau khi Backend cục bộ đã sẵn sàng.

```sh
cloudflared tunnel --url http://127.0.0.1:3000
```

Giữ tiến trình tunnel chạy trong buổi demo. Khi Cloudflare cấp URL mới, cập nhật `VITE_API_ORIGIN`, cập nhật hoặc bỏ `VITE_SOCKET_ORIGIN` cũ, rồi build lại Pages. Kiểm tra `/api/v1/health/ready` qua HTTPS và thử làm bài, tra cứu nghề, đăng nhập cùng chat từ một trình duyệt khác trước khi trình chiếu.
