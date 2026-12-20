# ĐỒ ÁN TỐT NGHIỆP: XÂY DỰNG HỆ THỐNG E-LEARNING DẠY VÀ HỌC TIẾNG ANH

Hệ thống Web Application E-Learning MVP hỗ trợ giảng dạy và học tập Tiếng Anh theo khung chuẩn quốc tế CEFR (A1 - C2) và luyện thi chứng chỉ IELTS. Kiến trúc phân tách rõ ràng giữa **Frontend (React + TypeScript + Tailwind CSS)** và **Backend (Node.js + Express.js + TypeScript + Prisma ORM + PostgreSQL)**.

---

## 1. Công Nghệ Sử Dụng

- **Frontend:** React 19, TypeScript, Tailwind CSS, Lucide Icons, Vite
- **Backend:** Node.js, Express.js, TypeScript, RESTful API
- **Database & ORM:** PostgreSQL, Prisma ORM
- **Authentication:** JSON Web Token (JWT), bcryptjs hashing
- **Kiến trúc:** Layered Architecture (Controller - Service - Database Layer) với hybrid database fallback (chạy được ngay trong môi trường preview đồng thời kết nối trực tiếp PostgreSQL với `DATABASE_URL`).

---

## 2. Cấu Trúc Thư Mục Dự Án (Directory Structure)

```text
├── prisma/
│   ├── schema.prisma              # Database schema (User, Category, Course, Lesson, Enrollment, LessonProgress)
│   └── seed.ts                    # Script khởi tạo dữ liệu mẫu mẫu theo chuẩn CEFR & IELTS
│
├── server/                        # BACKEND APPLICATION
│   ├── config/
│   │   └── jwt.ts                 # Cấu hình Secret key và thời hạn JWT
│   ├── controllers/               # Bộ điều khiển tiếp nhận Request & trả về Response
│   │   ├── authController.ts      # Đăng ký, đăng nhập, lấy profile
│   │   ├── courseController.ts    # CRUD khóa học, danh mục
│   │   ├── enrollmentController.ts# Đăng ký học, theo dõi bài học
│   │   └── dashboardController.ts # Thống kê cho Admin, Teacher, Student
│   ├── db/
│   │   ├── prisma.ts              # Data Access Layer (Prisma client & MockStore fallback)
│   │   └── seedData.ts            # Dữ liệu ban đầu (Tài khoản mẫu, khóa học mẫu)
│   ├── middlewares/
│   │   ├── auth.ts                # Middleware xác thực JWT & phân quyền Role
│   │   └── errorHandler.ts        # Bộ xử lý lỗi tập trung
│   ├── routes/
│   │   ├── apiRouter.ts           # Router tổng hợp
│   │   ├── authRoutes.ts          # /api/auth
│   │   ├── courseRoutes.ts        # /api/courses
│   │   ├── dashboardRoutes.ts     # /api/dashboard
│   │   └── enrollmentRoutes.ts    # /api/enrollments
│   ├── services/                  # Business Logic Layer
│   └── types/                     # Server-side TypeScript interfaces
│
├── src/                           # FRONTEND APPLICATION
│   ├── components/
│   │   ├── common/                # Navbar, Footer, Sidebar
│   │   ├── course/                # CourseCard, CourseFilter, LessonList
│   │   └── ui/                    # Button, Card, Table, Modal, Input, Badge, Toast, Spinner
│   ├── hooks/                     # useAuth, useToast
│   ├── layouts/                   # DashboardLayout
│   ├── pages/
│   │   ├── LandingPage.tsx        # Trang chủ E-Learning hiện đại (Hero, Danh mục, Khóa học nổi bật, CTA)
│   │   ├── CoursesPage.tsx        # Danh sách khóa học & bộ lọc cấp độ CEFR A1-C2
│   │   ├── CourseDetailPage.tsx   # Chi tiết khóa học, giáo trình, video mẫu & nút đăng ký
│   │   ├── LoginPage.tsx          # Đăng nhập & nút 1-Click điền nhanh tài khoản demo
│   │   ├── RegisterPage.tsx       # Đăng ký học viên / giảng viên
│   │   └── dashboard/
│   │       ├── AdminDashboard.tsx   # Quản trị hệ thống, quản lý users & khóa học
│   │       ├── TeacherDashboard.tsx # Giảng viên: soạn bài, tạo khóa học, thống kê học viên
│   │       └── StudentDashboard.tsx # Học viên: theo dõi tiến độ %, đánh dấu hoàn thành bài học
│   ├── services/                  # API Client (Axios/Fetch wrapper với JWT header)
│   ├── types/                     # Client-side TypeScript interfaces
│   ├── App.tsx                    # Điều hướng và định tuyến giao diện
│   ├── index.css                  # Tailwind CSS styling
│   └── main.tsx                   # React DOM render
│
├── server.ts                      # Server entry point (Tích hợp Vite middleware + Express API)
├── package.json                   # Dependencies & Scripts
├── tsconfig.json                  # Cấu hình TypeScript
└── .env.example                   # Biến môi trường mẫu
```

---

## 3. Tài Khoản Thử Nghiệm Mặc Định (Demo Accounts)

Hệ thống đã chuẩn bị sẵn 3 tài khoản tương ứng với 3 phân quyền để chấm điểm đồ án:

| Vai Trò | Email | Mật Khẩu | Quyền Hạn |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (ADMIN)** | `admin@edulink.vn` | `Password123@` | Giám sát người dùng, duyệt khóa học, xem toàn bộ thống kê |
| **Giảng viên (TEACHER)** | `teacher@edulink.vn` | `Password123@` | Tạo khóa học mới, quản lý bài giảng, xem học viên tham gia |
| **Học viên (STUDENT)** | `student@edulink.vn` | `Password123@` | Đăng ký khóa học, xem bài giảng, đánh dấu hoàn thành & theo dõi % tiến độ |

> *Gợi ý:* Tại trang Đăng Nhập (`/login`), có sẵn 3 nút **1-Click Điền Nhanh** (Admin, Teacher, Student) giúp kiểm thử nhanh chóng mà không cần gõ thủ công.

---

## 4. Hướng Dẫn Cài Đặt & Chạy Dự Án (Trong VS Code / Terminal)

### Bước 1: Clone hoặc mở thư mục dự án trong VS Code
Mở VS Code -> File -> Open Folder -> Chọn thư mục đồ án.

### Bước 2: Cài đặt thư viện phụ thuộc (Dependencies)
Mở terminal tích hợp trong VS Code (`Ctrl + ~` hoặc `Cmd + ~`) và chạy:
```bash
npm install
```

### Bước 3: Cấu hình biến môi trường
Tạo file `.env` từ `.env.example`:
```bash
cp .env.example .env
```
Cấu hình trong `.env`:
```env
PORT=3000
JWT_SECRET=super_secret_jwt_key_2026
JWT_EXPIRES_IN=7d
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/elearning_db?schema=public"
```
*(Nếu chưa có sẵn server PostgreSQL cục bộ, hệ thống sẽ tự động sử dụng In-Memory Mock Store với đầy đủ dữ liệu mẫu để bạn chạy và nghiệm thu ngay lập tức).*

### Bước 4: Khởi tạo cơ sở dữ liệu với Prisma (Khi kết nối PostgreSQL thật)
```bash
# 1. Sinh Prisma Client
npm run prisma:generate

# 2. Tạo bảng tự động theo schema
npm run prisma:migrate

# 3. Nạp dữ liệu mẫu ban đầu
npm run prisma:seed
```

### Bước 5: Chạy dự án ở chế độ Phát Triển (Development)
```bash
npm run dev
```
Truy cập trình duyệt tại địa chỉ: `http://localhost:3000`

### Bước 6: Đóng gói và chạy phiên bản Production (Khi triển khai / nộp đồ án)
```bash
npm run build
npm start
```

---

## 5. Các Tính Năng Đã Hoàn Thiện

1. **Trang Chủ (Landing Page):**
   - Header sticky cùng navigation linh hoạt, nhận diện trạng thái đăng nhập và phân quyền.
   - Hero Section truyền cảm hứng với số liệu thống kê trực quan.
   - Danh mục khóa học theo nhu cầu (IELTS, Giao tiếp, CEFR A1-C2, Tiếng Anh học thuật).
   - Khóa học nổi bật kèm cấp độ (Level badge), giảng viên, thời lượng và học phí.
   - Giới thiệu các tính năng cốt lõi và Call-To-Action banner.
   - Footer chuẩn giáo dục và ghi nhận thông tin đồ án tốt nghiệp.

2. **Khóa Học & Lọc Nâng Cao:**
   - Bộ lọc cấp độ từ A1 đến C2 theo chuẩn CEFR.
   - Bộ lọc danh mục và ô tìm kiếm khóa học theo từ khóa thời gian thực.
   - Trang chi tiết khóa học: Giới thiệu mục tiêu, giảng viên, giáo trình chi tiết từng bài học, thời lượng, video xem trước và nút Đăng ký học.

3. **Xác Thực & Phân Quyền (JWT Authentication):**
   - Đăng ký tài khoản (hỗ trợ chọn vai trò Học viên hoặc Giảng viên).
   - Đăng nhập bảo mật với mã hóa mật khẩu bcrypt và sinh JWT Token.
   - Tự động điều hướng đến Dashboard phù hợp với từng Role.

4. **Dashboard Quản Trị Viên (Admin Dashboard):**
   - Thống kê tổng số người dùng, tổng khóa học, tổng lượt ghi danh và trạng thái hệ thống.
   - Bảng quản lý người dùng: Tìm kiếm, hiển thị Role badge, ngày tham gia.
   - Bảng quản lý khóa học: Xem danh sách, duyệt học phí và chức năng xóa khóa học.

5. **Dashboard Giảng Viên (Teacher Dashboard):**
   - Thống kê số lượng khóa học đã xuất bản, tổng học viên tham gia.
   - Form soạn và tạo khóa học mới: Tiêu đề, cấp độ CEFR, danh mục, thời lượng, học phí, mô tả và ảnh bìa.
   - Danh sách khóa học cá nhân kèm tùy chọn quản lý.

6. **Dashboard Học Viên (Student Dashboard):**
   - Thống kê số khóa học đã tham gia, số bài học đã xong, % tiến độ trung bình.
   - Danh sách khóa học đang theo học với thanh tiến độ (Progress Bar) trực quan.
   - Danh sách bài học cho phép học viên tích chọn "Đã hoàn thành" để hệ thống cập nhật tức thì phần trăm tiến độ.
