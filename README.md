# NutriMate — Nền Tảng TMĐT Thực Phẩm Ăn Kiêng & Chatbot Tư Vấn Dinh Dưỡng AI

> **Đề tài:** Xây dựng website bán thực phẩm ăn kiêng tích hợp Chatbot tư vấn dinh dưỡng — **NutriMate**  
> **Học phần:** Niên luận Ngành Kỹ thuật phần mềm (`CT250E`) — Trường Công nghệ Thông tin & Truyền thông, Đại học Cần Thơ  
> **Giảng viên hướng dẫn:** ThS. Võ Huỳnh Trâm  
> **Nhóm thực hiện:** Nhóm 5  
> **Repository:** [Nhom-05-NLN/nutrimate](https://github.com/Nhom-05-NLN/nutrimate)

---

## 📌 Giới Thiệu Tổng Quan

**NutriMate** là nền tảng thương mại điện tử chuyên biệt cho thực phẩm ăn kiêng lành mạnh (*Low-Carb & KETO*, *High-Protein*, *Sugar-Free*), kết hợp công cụ theo dõi dinh dưỡng cá nhân và trợ lý ảo AI (**NutriBot**).

Khác với các sàn TMĐT thông thường (không lọc theo chỉ số macro hay tính dinh dưỡng giỏ hàng) và các ứng dụng đếm calo thuần túy (không hỗ trợ đặt mua thực phẩm), NutriMate nối liền cả hai nhu cầu trên một hệ thống thống nhất:
- Mua sắm thực phẩm ăn kiêng với thông tin **Nutrition Facts** minh bạch (*Calories, Protein, Carbs, Fat, Sugar*).
- Theo dõi tổng lượng **Kcal & Protein** xuyên suốt từ giỏ hàng đến lúc đặt đơn, hỗ trợ **giao siêu tốc 2H giữ lạnh 4°C**.
- Tính toán lộ trình calo cá nhân hóa (**BMI / BMR / TDEE** theo công thức Mifflin-St Jeor), ghi nhật ký ăn uống & nước uống hàng ngày.
- Tư vấn thực đơn, gợi ý sản phẩm trực tiếp từ kho dữ liệu thật, tra cứu đơn hàng qua **NutriBot AI**, và quét nhãn/ảnh món ăn bằng **NutriVision**.

---

## 👥 Thành Viên Nhóm, Vai Trò Scrum & Phân Công Nhiệm Vụ

Nhóm gồm **4 thành viên**, vận hành theo mô hình **Scrum** kết hợp phân chia phát triển Full-stack theo 4 phân hệ chuyên biệt (**M1 – M4**) và cùng phối hợp tích hợp toàn hệ thống (**M5**).

### 1. Vai trò trong quy trình Scrum

| Thành viên | MSSV | Vai trò Scrum | Trách nhiệm chính theo vai trò |
|---|---|---|---|
| **Nguyễn Kim Yến** | `B2303860` | **Product Owner**<br>*(kiêm Development Team)* | - Xây dựng, quản lý và sắp xếp thứ tự ưu tiên cho **Product Backlog** theo giá trị người dùng.<br>- Làm rõ yêu cầu nghiệp vụ, tiêu chí chấp nhận (Acceptance Criteria) cho các chức năng và nghiệm thu kết quả sau mỗi Sprint. |
| **Trần Tường Vy** | `B2303858` | **Scrum Master**<br>*(kiêm Development Team)* | - Điều phối quy trình Scrum, tổ chức họp Sprint Planning / Daily / Review và theo dõi tiến độ nhóm.<br>- Tháo gỡ vướng mắc kỹ thuật liên phân hệ, chuẩn hóa **Git Flow**, quy trình Review PR (`bun run verify`) và đồng bộ tích hợp toàn hệ thống. |
| **Trần Minh Thư** | `B2303851` | **Development Team** | - Phân tích thiết kế, phát triển, kiểm thử và bảo trì các tính năng thuộc phân hệ được giao theo đúng **Sprint Backlog** và quy chuẩn mã nguồn của nhóm. |
| **Nguyễn Thanh Yến Khoa** | `B2303823` | **Development Team** | - Phân tích thiết kế, phát triển, kiểm thử và tích hợp giải pháp AI cùng các tính năng dinh dưỡng theo **Sprint Backlog** của nhóm. |

### 2. Phân công phát triển kỹ thuật (Full-stack theo phân hệ)

| Thành viên | Phân hệ | Nhiệm vụ & Chức năng phụ trách |
|---|---|---|
| **Nguyễn Kim Yến**<br>(`B2303860`) | **M1: Tài khoản, Khách hàng & Tổng quan** | - Đăng ký, Đăng nhập/Đăng xuất, xác thực phiên JWT (`HttpOnly` cookie), phân quyền Customer / Admin.<br>- Quản lý hồ sơ cá nhân, sổ địa chỉ nhận hàng, nhập chỉ số thể trạng & tính BMI.<br>- Xây dựng Trang chủ, thông báo Admin, Quản lý khách hàng và Bảng điều khiển **Admin Dashboard**. |
| **Trần Minh Thư**<br>(`B2303851`) | **M2: Sản phẩm, Danh mục & Bộ lọc** | - Quản lý & hiển thị danh mục ăn kiêng (*Low-Carb & KETO*, *High-Protein*, *Sugar-Free*).<br>- Danh sách sản phẩm, tìm kiếm, bộ lọc dinh dưỡng chuyên sâu (*Calories, Protein, Carbs, Fat, Sugar*).<br>- Trang chi tiết sản phẩm, bảng Nutrition Facts, đánh giá sản phẩm (Reviews) và Quản lý sản phẩm / Danh mục Admin. |
| **Trần Tường Vy**<br>(`B2303858`) | **M3: Giỏ hàng, Thanh toán & Đơn hàng** | - Thêm vào giỏ hàng, quản lý giỏ hàng (cộng dồn Kcal/Đạm, thanh tiến trình Freeship mốc 300.000đ).<br>- Checkout, đặt hàng (PostgreSQL Transaction ACID, tự chọn voucher tối ưu, tự động hủy đơn QR quá 30 phút hoàn voucher).<br>- Thanh toán mô phỏng (**COD**, **VietQR Napas**, **MoMo EMVCo CRC16-CCITT**), Xem & Theo dõi đơn hàng (Stepper 4 bước), Quản lý đơn hàng & Mã giảm giá Admin. |
| **Nguyễn Thanh Yến Khoa**<br>(`B2303823`) | **M4: NutriBot AI & Dinh dưỡng cá nhân** | - Chatbot AI **NutriBot** (Grounding dữ liệu thật từ CSDL, gợi ý sản phẩm thêm vào giỏ, tra cứu đơn `#NM-xxxxxx`).<br>- Kiến trúc LLM 2 lớp (**Google Gemini `gemini-2.5-flash`** + **Groq fallback**).<br>- Quét nhãn dinh dưỡng & dự đoán dinh dưỡng từ hình ảnh (**NutriVision**, chống trùng ảnh bằng SHA-256).<br>- Kế hoạch Calo cá nhân hóa (BMR/TDEE), Nhật ký dinh dưỡng & nước uống hàng ngày, Quản lý tri thức AI (`knowledge_base`, import JSON) Admin. |

> **Phân hệ tích hợp (M5):** Cả 4 thành viên phối hợp kết nối luồng End-to-End xuyên suốt từ gợi ý sản phẩm của NutriBot (`is_ai_recommended`) vào Giỏ hàng/Đơn hàng, Dashboard dinh dưỡng cá nhân, Dashboard thống kê Admin và kiểm thử toàn hệ thống.

---

## 🛠️ Công Nghệ Sử Dụng (Tech Stack)

- **Frontend:** [Vue 3](https://vuejs.org/) (Composition API, `<script setup>`), [Vite 6](https://vite.dev/), TypeScript, [Tailwind CSS v4](https://tailwindcss.com/), [Pinia](https://pinia.vuejs.org/), Vue Router, Lucide Icons, Cloudinary (tải ảnh sản phẩm).
- **Backend:** [Node.js](https://nodejs.org/), [Express](https://expressjs.com/), TypeScript (ES Modules, `tsx` dev / `esbuild` bundle).
- **Database:** [PostgreSQL](https://www.postgresql.org/) (Neon Cloud hoặc PostgreSQL Local), kết nối qua `pg`.
- **AI & Computer Vision:**
  - **Primary:** Google Gemini (`gemini-2.5-flash`) cho hội thoại tư vấn & phân tích hình ảnh/nhãn dinh dưỡng.
  - **Fallback:** Groq SDK (`openai/gpt-oss-20b` cho chat, `qwen/qwen3.8-27b` cho vision) tự động dự phòng khi Gemini gặp lỗi kết nối/quota.

---

## 🌟 Tính Năng Chính

### 1. Khách Hàng (Customer)
- **Danh mục & Lọc dinh dưỡng chuyên sâu:** Phân loại theo chế độ ăn (*Low-Carb*, *High-Protein*, *Sugar-Free*); tìm kiếm và lọc theo khoảng Calories, Protein, Carbs, Fat, Sugar.
- **Chi tiết sản phẩm & Đánh giá:** Bảng thành phần dinh dưỡng đầy đủ, quy cách đóng gói và đánh giá từ người mua.
- **Giỏ hàng & Checkout thông minh:** Cộng dồn Kcal và Protein tức thời; thanh tiến trình miễn phí giao tiêu chuẩn từ 300.000đ; chọn giao tiêu chuẩn hoặc siêu tốc 2H giữ lạnh; tự động đề xuất mã giảm giá tối ưu.
- **Thanh toán mô phỏng & Theo dõi đơn hàng:** Hỗ trợ COD, VietQR động và MoMo QR động; theo dõi đơn theo Stepper 4 bước (*Đã ghi nhận → Đóng gói → Đang giao → Thành công*), mua lại nhanh và hủy đơn khi còn `pending`.
- **NutriBot AI & NutriVision:** Trò chuyện tư vấn chế độ ăn, gợi ý sản phẩm có sẵn trong kho, tra cứu trạng thái đơn hàng, quét nhãn hoặc ảnh món ăn để ước lượng chỉ số dinh dưỡng.
- **Hồ sơ sức khỏe & Nhật ký dinh dưỡng:** Thiết lập chỉ số cơ thể (BMI, BMR, TDEE, mục tiêu Calo), ghi nhận bữa ăn và lượng nước uống hàng ngày.

### 2. Quản Trị Viên (Admin)
- **Admin Dashboard:** Thống kê tổng quan doanh thu, đơn hàng, khách hàng và hiệu quả hệ thống.
- **Quản lý Sản phẩm & Danh mục:** Thêm, sửa, xóa mềm/cập nhật trạng thái, quản lý ảnh và chỉ số `nutrition_facts`.
- **Quản lý Đơn hàng:** 4 thẻ KPI thời gian thực (cảnh báo đơn giao siêu tốc 2H), lọc/tìm kiếm/phân trang và chuyển trạng thái xử lý đơn.
- **Quản lý Mã giảm giá (Vouchers):** Tạo, chỉnh sửa, bật/tắt, theo dõi lượt dùng với mức giảm cố định hoặc phần trăm kèm giới hạn tối đa.
- **Quản lý Khách hàng & Tri thức AI:** Tra cứu danh sách khách hàng, nhận thông báo hệ thống, quản lý CRUD và import JSON dữ liệu tri thức (`knowledge_base`) cho NutriBot.

---

## 🏛️ Kiến Trúc & Cấu Trúc Mã Nguồn

### Kiến trúc Client–Server đa tầng
```text
[ Frontend: Vue 3 + Pinia + Tailwind ]
                 │
        (RESTful API / JSON)
                 ▼
[ Backend: Express (Routes → Controllers → Services → Repositories) ]
                 │                                       │
                 ▼                                       ▼
   [ PostgreSQL (Neon / Local) ]           [ AI Engine: Gemini / Groq ]
```

### Cấu trúc thư mục chính
```text
nutrimate/
├── src/                  # Mã nguồn Frontend (Vue 3, Router, Pinia Stores, Views, Components)
├── server/               # Mã nguồn Backend Express (Routes, Controllers, Services, Repositories)
│   ├── db/               # Schema SQL, migrations, scripts migrate & seed dữ liệu mẫu
│   ├── middleware/       # Xác thực JWT, nhận diện phiên chat
│   ├── routes/           # Định tuyến API (/api/*)
│   └── services/         # Nghiệp vụ đơn hàng, NutriBot AI, NutriVision, Calo Plan...
├── shared/               # Logic/kiểu dùng chung giữa FE & BE
├── tests/                # Bộ kiểm thử tự động (tsx --test)
├── docs/                 # Tài liệu Git Flow, kế hoạch nhánh & hướng dẫn Review PR
├── .env.example          # Mẫu cấu hình biến môi trường
└── package.json          # Scripts khởi chạy, build, migrate, seed và kiểm thử
```

---

## 🚀 Hướng Dẫn Cài Đặt & Khởi Chạy

### Yêu cầu tiên quyết
- [Node.js](https://nodejs.org/) (`>= 18`), `npm` hoặc `bun`
- [PostgreSQL](https://www.postgresql.org/) (`>= 14`) chạy local hoặc tài khoản PostgreSQL Cloud ([Neon](https://neon.tech/))

### Các bước triển khai

```bash
# 1. Clone mã nguồn
git clone https://github.com/Nhom-05-NLN/nutrimate.git
cd nutrimate

# 2. Cài đặt thư viện phụ thuộc
npm install

# 3. Tạo file cấu hình môi trường
cp .env.example .env
```

4. **Cập nhật file `.env`:**
   - Thiết lập chuỗi kết nối PostgreSQL (`DATABASE_URL` hoặc các biến `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `PGSSLMODE`).
   - Tạo `JWT_SECRET` ngẫu nhiên (tối thiểu 32 ký tự), ví dụ bằng Node.js:
     ```bash
     node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
     ```
   - Cấu hình `LLM_API_KEY` (Gemini) và tùy chọn `GROQ_API_KEY` (fallback), `VITE_CLOUDINARY_*` nếu sử dụng upload ảnh sản phẩm.

5. **Khởi tạo cơ sở dữ liệu & dữ liệu mẫu:**
   ```bash
   # Chạy schema.sql và nạp dữ liệu mẫu (users, categories, products, vouchers, orders, knowledge_base)
   npm run db:setup
   ```
   *(Nếu nâng cấp từ database đã khởi tạo trước đó, tham khảo áp dụng bổ sung các script trong `server/db/migrations/` theo thứ tự).*

6. **Khởi chạy dự án ở chế độ phát triển:**
   ```bash
   npm run dev
   ```
   Lệnh `npm run dev` khởi chạy Backend Express kèm Vite HMR middleware trên cùng cổng cấu hình (`PORT`, mặc định `3000`).

7. **Build & chạy bản Production:**
   ```bash
   npm run build
   npm start
   ```

### Xác thực & Cấp quyền Quản trị viên (Admin)
- Đăng ký và đăng nhập lưu JWT trong cookie `HttpOnly` (phiên ghi nhớ 7 ngày; phiên thường hết hạn sau 12 giờ). Các route quản trị kiểm tra bản ghi trong bảng `admins` liên kết với `users.id`.
- Để cấp quyền quản trị cho một tài khoản đã đăng ký trong bảng `users`:
  ```sql
  INSERT INTO admins (user_id)
  SELECT id FROM users WHERE email = 'admin@example.com'
  ON CONFLICT (user_id) DO NOTHING;
  ```

---

## 🧪 Kiểm Tra Chất Lượng & Kiểm Thử

```bash
npm run typecheck     # Kiểm tra kiểu TypeScript (tsc --noEmit)
npm run lint          # Kiểm tra lint bằng oxlint
npm run build         # Build Frontend (Vite) và Backend (esbuild)
bun run verify        # Chạy nhanh typecheck + build trước khi tạo Pull Request
npm run test:chat     # Chạy unit test cho logic Chatbot
```

---

## 🔀 Quy Trình Quản Lý Mã Nguồn

Nhóm áp dụng quy trình **Git Flow** kết hợp **Pull Request Review**:
- `main`: Nhánh ổn định dùng để báo cáo và nghiệm thu.
- `develop`: Nhánh tích hợp chung giữa các thành viên.
- `feat/*`, `fix/*`: Nhánh tính năng/sửa lỗi ngắn hạn tách từ `develop`; bắt buộc chạy `bun run verify` và được thành viên khác review trước khi `Squash and merge` vào `develop`.

Chi tiết xem thêm tại [GIT_WORKFLOW.md](docs/GIT_WORKFLOW.md), [FEATURE_BRANCHES_PLAN.md](docs/FEATURE_BRANCHES_PLAN.md) và [CODE_REVIEW_GUIDE.md](docs/CODE_REVIEW_GUIDE.md).
