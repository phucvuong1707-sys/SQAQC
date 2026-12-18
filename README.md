# LOTUS SHOP (B2A2C) — Hệ sinh thái Thương mại Sản phẩm Sen & Thiên nhiên (`v2.0-production`)

Ứng dụng Full-Stack thương mại điện tử theo mô hình **B2A2C (Business → Ambassador → Customer)** lấy **Hoa Sen & Thiên nhiên** làm chủ đạo, kết nối từ nền tảng cung ứng & chế tác (**Business**) qua mạng lưới Đại sứ CLB Sinh viên UEH & KOC sống xanh (**Ambassador**) đến khách hàng cá nhân & tổ chức (**Customer**).

Kho mã nguồn này là hồ sơ kỹ thuật và minh chứng cho đồ án học phần **Đảm bảo và Kiểm soát Chất lượng Phần mềm (SQA & QC — Nhóm 09 — UEH)**, được hiệu đính và đồng bộ toàn diện theo **Vòng Phản biện 2** (khớp 100% với báo cáo `Nhom09_Revised_V2.docx` và `Response_to_Reviewer_Nhom09.docx`).

---

## 1. Chiến lược Kiểm định Hai Phiên bản & Truy vết Cấu hình (SCM)

| Phiên bản | Nhánh Git | Release Tag | Commit SHA chuẩn | Vai trò trong quy trình SQA/QC |
|---|---|---|---|---|
| **v1.0 Beta (Baseline)** | `master` | `v1.0.0-beta` / `v1.0-beta-sqa` | `529b622` | Phiên bản nền sơ khởi trước kiểm định bảo mật; ghi nhận **06 lỗi nghiệp vụ (`SQA-BUG-01..06`)** và **10 lỗ hổng phân quyền/bảo mật (`DEF-AC-001..010`)**. |
| **v2.0 (Sau cải tiến)** | `v2.0-production` | `v2.0.0` → HEAD | `da3cfc4` → `c9c8994` / `f559e39` | Phiên bản sau khắc phục **16/16 khiếm khuyết đã ghi nhận** (`Defect Closure Rate = 100%`), tích hợp **Spring Security 6 + JWT + RBAC 4 vai trò + Audit Logging**, hoàn thiện qua các PR `#7, #8, #9, #12, #17, #19, #20, #21`. |

> **Lưu ý về định danh phiên bản & tính sẵn sàng:** Tên nhánh `v2.0-production` là định danh phiên bản hoàn thiện sau cải tiến trong khuôn khổ đồ án học phần. Phiên bản hiện đạt chuẩn nghiệm thu đồ án và phù hợp **triển khai thử nghiệm nội bộ (Pilot) quy mô nhỏ**, **chưa** đủ điều kiện vận hành thương mại đại trà (xem chi tiết giới hạn tại Mục 6).

---

## 2. Kiến trúc Hệ thống & Công nghệ

- **Backend (`backend/`)**: Java 21 LTS, Spring Boot `3.4.2`, Spring Security 6 + JJWT (HMAC-SHA256), Spring Data JPA (Hibernate), Bean Validation, SLF4J Audit Logging (30 điểm ghi vết), MariaDB 11 / H2 In-Memory, JUnit 5 + Spring MockMvc. Tổng cộng **9 REST Controllers / 32 REST API Endpoints** (mốc v2.0, mở rộng CRUD `/api/admin/*` tại PR `#21`).
- **Frontend (`frontend/`)**: React 18, TypeScript 5, Vite `6.4.6`, Tailwind CSS, Lucide Icons, Leaflet Map (`AddressMapPickerModal`), Carbon Dark Mode (`ThemeSwitcher`), `RoleGuard` + `rbacRouter` phân tách 3 phân hệ: **Khách hàng**, **Portal Đại sứ (B2A)** và **Quản trị Hệ thống (Admin Console 6 phân hệ)**.
- **Cơ sở dữ liệu (`database/schema.sql`)**: 7 bảng quan hệ (`users`, `products`, `vouchers`, `ambassadors`, `orders`, `order_items`, `gift_set_requests`), tách hoàn toàn thông tin nhạy cảm sang biến môi trường (`${DB_PASSWORD}`, `${JWT_SECRET}`).
- **CI/CD & Kiểm toán tự động (`.github/workflows/ci-sqa.yml`)**: 4 Job độc lập (`backend-ci`, `frontend-ci`, `security-static-audit`, `api-smoke-and-newman`) kết hợp **GitGuardian Secret Scanning** (`0 secrets`).

---

## 3. Tổng hợp Chỉ số Chất lượng & Kết quả Kiểm định (Đồng bộ Báo cáo Vòng 2)

### 3.1. Đối chiếu 08 chỉ số chất lượng định lượng (Bảng 7 & Bảng 18)

| STT | Chỉ số chất lượng (Metric) | Ngưỡng mục tiêu v2.0 | Kết quả thực tế xác thực | Trạng thái |
|---|---|---|---|---|
| 1 | **Độ bao phủ yêu cầu (Requirement Coverage / RTM)** | `100%` (`20/20 REQ`) | `100%` (`20/20 REQ` trên RTM hai chiều) | ĐẠT |
| 2 | **Tuân thủ Checklist Software Inspection (TPR)** | `100%` (`15/15` tiêu chí) | `100%` (`15/15` tiêu chí đạt; đóng `14/14` khiếm khuyết `F01–F14`) | ĐẠT |
| 3 | **Tỷ lệ xác nhận khắc phục lỗi (Defect Closure Rate)** | `100%` (`16/16` lỗi đã ghi nhận) | `100%` (`6/6` nghiệp vụ + `10/10` bảo mật `CLOSED`) *(xem lưu ý DDP bên dưới)* | ĐẠT |
| 4 | **Tỷ lệ Đạt kiểm thử (Test Case Pass Rate)** | `100%` Critical/Security; `≥ 95%` toàn suite | `100%` trên tập đã thực thi (`23/23` JUnit mốc v2.0; `27/27` tại HEAD; `6/6` Newman; `57/57` Manual) | ĐẠT |
| 5 | **Số lỗi nghiêm trọng (S1/S2) còn mở** | `0` lỗi S1 & `0` lỗi S2 | `0` lỗi S1 & `0` lỗi S2 còn mở (`16/16 CLOSED`) | ĐẠT |
| 6 | **Độ phức tạp chu trình McCabe $V(G)$** | $V(G) \le 10$ mọi hàm cốt lõi | Tối đa $V(G) = 6$; `lookupByPhone`: $4 \rightarrow 1$ | ĐẠT |
| 7 | **Hiệu năng phản hồi API (Response Time SLA)** | `Avg ≤ 300 ms`; `Max ≤ 500 ms` | **`Avg = 27,8 ms`; `Max = 91,6 ms`** (`N = 20`/API, H2 đơn luồng) | ĐẠT *(phạm vi H2)* |
| 8 | **Cổng CI/CD & Quét bảo mật tĩnh** | `4/4` CI, `5/5` Audit, `0` Secret | `4/4` CI jobs xanh, `5/5` Static Audit, `0` Secret GitGuardian | ĐẠT |

> **Phân định phương pháp luận (Hiệu đính Vòng 2):**
> - **DDP vs Defect Closure Rate:** Vì hệ thống chưa vận hành thương mại thực tế sau phát hành, nhóm **không** khẳng định `DDP = 100%` cho toàn phần mềm; chỉ số công bố chính xác là **Defect Closure Rate = 100% (`16/16` khiếm khuyết đã ghi nhận)**.
> - **Phạm vi kiểm thử & 3 khái niệm Coverage:** Bộ Master Test Suite gồm **86 kịch bản** = **57 kịch bản thủ công** (UI/E2E/EP/BVA/Responsive) + **23 phương thức JUnit 5** tại mốc v2.0 (chứa `68` HTTP calls & `>105` assertions; mở rộng lên **27 phương thức** tại HEAD sau PR `#21`) + **6 bước Newman**. Trên **32 REST API Endpoints**, có **22/32 (68,75%)** kiểm thử đầy đủ (Happy path + Biên/Âm + RBAC/IDOR tự động) và **10/32 (31,25%)** mới kiểm thử một phần (Smoke/Manual). Nhóm chưa đo Line/Branch Code Coverage bằng JaCoCo.
> - **Đánh giá nội bộ theo khung ISO/IEC 25010:2011:** Điểm tự đánh giá nội bộ theo bộ tiêu chí Rubric thang 5 (trọng số đều `12,5%` cho 8 đặc tính) tăng từ **`2,58/5,0`** *(chính xác `2,575`)* lên **`4,59/5,0`** *(chính xác `4,5875`)*, tương ứng **`+78,16%`** *(tính trên số chưa làm tròn)* / **`+77,9%`** *(tính trên số làm tròn)*. Đây là mô hình **tự đánh giá nội bộ của nhóm**, **không phải** chứng nhận chất lượng chính thức theo ISO/IEC 25010.

### 3.2. Kết quả Đo Thực nghiệm Thời gian Phản hồi REST API (`N = 20` lượt/endpoint)

Môi trường đo: Windows 11, JDK `21.0.4` LTS, Spring Boot `3.4.2` (`lotus-shop-backend-2.0.0.jar`), profile `h2` (H2 In-Memory), localhost, 2 lượt warm-up + `20` lượt đo liên tiếp/endpoint (tổng `160` requests đơn luồng):

| API Endpoint đại diện | HTTP | N | Min (ms) | Avg (ms) | P95 (ms) | Max (ms) | SLA (`≤300` / `≤500ms`) |
|---|---|---|---|---|---|---|---|
| `GET /api/products` | 200 | 20 | 5,6 | 17,3 | 29,3 | 31,8 | ĐẠT |
| `POST /api/auth/login` *(BCrypt + JWT)* | 200 | 20 | 75,2 | 81,7 | 90,1 | 91,6 | ĐẠT |
| `POST /api/vouchers/validate` | 200 | 20 | 4,5 | 13,6 | 27,2 | 27,5 | ĐẠT |
| `GET /api/orders/lookup?phone=0901234567` | 200 | 20 | 4,5 | 14,7 | 27,4 | 29,3 | ĐẠT |
| `GET /api/orders/lookup?phone=@@@` *(Fail-closed)* | 400 | 20 | 3,4 | 14,9 | 16,6 | 23,5 | ĐẠT |
| `GET /api/orders/my` *(JWT Customer)* | 200 | 20 | 10,4 | 22,8 | 34,9 | 38,8 | ĐẠT |
| `GET /api/dashboard/summary` *(JWT Admin)* | 200 | 20 | 7,7 | 25,9 | 40,4 | 43,2 | ĐẠT |
| `GET /api/ambassadors/AMB-UEHGREEN/dashboard` | 200 | 20 | 28,6 | 31,5 | 34,8 | 35,1 | ĐẠT |
| **TỔNG HỢP (8 Endpoints / 160 Requests)** | — | **160** | **3,4** | **27,8** | — | **91,6** | **ĐẠT *(H2 đơn luồng)*** |

### 3.3. Chi phí Chất lượng (CoQ) & Mô hình Quy trình (CMMI / ISO 90003 / PDCA)
- **Cost of Quality (phân bổ từ `108` giờ công thực tế):** Chi phí Phòng ngừa (*Prevention*: **36h – 33,3%**), Chi phí Đánh giá (*Appraisal*: **34h – 31,5%**), Chi phí Sai hỏng nội bộ (*Internal Failure*: **38h – 35,2%**), và Chi phí Sai hỏng bên ngoài (*External Failure*: **0h thực tế**, kèm phân tích rủi ro giả định cho 4 lỗi trọng yếu `SQA-BUG-02, 03, 05, 04`).
- **Quy trình & Cải tiến liên tục:** Ánh xạ thực hành của nhóm với **CMMI-DEV** (`REQM`, `PP/PMC`, `CM`, `PPQA`, `VER/VAL`, `RSKM/CAR`) và hướng dẫn **ISO/IEC/IEEE 90003:2018** theo 3 trạng thái *(Đã làm – Chưa làm – Hướng cải tiến)*, gắn với chu trình **PDCA** (`v1.0 Beta → v2.0`).

---

## 4. Danh mục Hồ sơ Minh chứng Kỹ thuật & Kiểm thử (`docs/`)

| STT | Tệp tin trong Kho mã nguồn | Nội dung & Vai trò minh chứng |
|---|---|---|
| 1 | [`docs/sqa-defense/01_SRS_LotusShop_B2A2C_v1.0.md`](docs/sqa-defense/01_SRS_LotusShop_B2A2C_v1.0.md) | Đặc tả Yêu cầu Phần mềm (IEEE 830), mô hình B2A2C, 4 tác nhân & phân quyền |
| 2 | [`docs/sqa-defense/02_Test_Plan_RTM_and_Inspection.md`](docs/sqa-defense/02_Test_Plan_RTM_and_Inspection.md) | Test Plan v1.0, tiêu chí Entry/Exit, RACI, RTM hai chiều & hồ sơ Inspection (`15/15` Checklist, `14/14` `F01–F14`) |
| 3 | [`docs/sqa-defense/03_ACM_and_Full_Defect_Catalog.md`](docs/sqa-defense/03_ACM_and_Full_Defect_Catalog.md) | Ma trận phân quyền ACM & Danh mục chi tiết `16` khiếm khuyết (`SQA-BUG-01..06` + `DEF-AC-001..010`) kèm truy vết Commit/PR |
| 4 | [`docs/sqa-defense/04_WhiteBox_CFG_and_Automation_Report.md`](docs/sqa-defense/04_WhiteBox_CFG_and_Automation_Report.md) | Phân tích hộp trắng CFG & McCabe $V(G)$, kết quả JUnit 5, bảng đo SLA API thực nghiệm & CI/CD |
| 5 | [`docs/sqa-defense/05_Cam_Nang_Bao_Ve_Do_An_SQAQC_Nhom09.md`](docs/sqa-defense/05_Cam_Nang_Bao_Ve_Do_An_SQAQC_Nhom09.md) | Kịch bản trình bày, đối chiếu `v1.0 Beta ↔ v2.0` và giải đáp chuyên môn SQA/QC |
| 6 | [`docs/MinhTrieu_SQA_Evidence.md`](docs/MinhTrieu_SQA_Evidence.md) | Hồ sơ minh chứng SQA, Checklist TPR 15 tiêu chí, RTM, Rủi ro & tổng hợp chỉ số đo lường |
| 7 | [`docs/postman/LotusShop-AccessControl.postman_collection.json`](docs/postman/LotusShop-AccessControl.postman_collection.json) | Bộ 6 kịch bản kiểm thử hồi quy bảo mật API & Anti-IDOR chạy tự động qua Newman CLI |
| 8 | [`backend/src/test/java/com/lotusshop/`](backend/src/test/java/com/lotusshop/) | Bộ kiểm thử tự động `LotusShopIntegrationTest.java` & `AccessControlSecurityTest.java` |
| 9 | [`.github/workflows/ci-sqa.yml`](.github/workflows/ci-sqa.yml) | Pipeline CI/CD 4 Jobs tự động trên GitHub Actions |

---

## 5. Hướng dẫn Khởi chạy Hệ thống & Thực thi Kiểm thử Tự động

### 5.1. Chạy Backend & Bộ kiểm thử JUnit 5 (Cổng `8080`)
```powershell
cd backend

# Chạy toàn bộ bộ kiểm thử tích hợp & bảo mật JUnit 5 (H2 profile test):
.\mvnw.cmd -B test

# Khởi chạy máy chủ Backend chế độ H2 In-Memory (nạp sẵn DataSeeder):
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=h2"

# Hoặc chạy với MariaDB 11 (cần thiết lập biến môi trường DB_PASSWORD và JWT_SECRET):
.\mvnw.cmd spring-boot:run
```

### 5.2. Chạy Frontend & Kiểm tra kiểu tĩnh TypeScript (Cổng `5173`)
```powershell
cd frontend
npm ci
npx tsc --noEmit
npm run build
npm run dev
```
Truy cập ứng dụng tại: `http://localhost:5173`.

### 5.3. Chạy Bộ kiểm thử API Bảo mật Postman/Newman CLI
Khi Backend đang chạy ở cổng `8080`, thực thi tại thư mục gốc dự án:
```powershell
npx --yes newman run "docs/postman/LotusShop-AccessControl.postman_collection.json" `
  --env-var "baseUrl=http://localhost:8080" `
  --env-var "adminPassword=$env:LOTUS_TEST_ADMIN_PASSWORD" `
  --env-var "customerPassword=$env:LOTUS_TEST_CUSTOMER_PASSWORD"
```

### 5.4. Chuyển đổi giữa hai mốc phiên bản đối chứng
```powershell
# Mốc nền v1.0 Beta (Tag v1.0.0-beta, commit 529b622):
git checkout v1.0.0-beta

# Phiên bản sau cải tiến v2.0 (nhánh v2.0-production):
git checkout v2.0-production
```

---

## 6. Giới hạn Công bố Trung thực & Lộ trình Cải tiến (`v2.1 – v3.0`)

Nhóm 09 tách bạch rõ giữa các cải tiến **đã triển khai trên `v2.0`** và các giới hạn **chưa được kiểm chứng ở quy mô thương mại**:
1. **Cơ sở dữ liệu H2 vs MariaDB 11:** Kết quả kiểm thử tự động và đo độ trễ API (`Avg 27,8 ms`) thực hiện trên H2 In-Memory đơn luồng; cần kiểm thử chịu tải (`k6` / `JMeter`) trực tiếp trên MariaDB 11 trước khi mở rộng quy mô.
2. **Tranh chấp đồng thời (Race Condition) trên tồn kho thấp (`stock = 1`):** Hiện dùng `@Transactional` nhưng chưa bổ sung khóa lạc quan `@Version` (*Optimistic Locking*) để chặn bán vượt tồn kho khi có nhiều giao dịch đồng thời.
3. **Lưu trữ phiên JWT phía trình duyệt:** Frontend hiện lưu JWT tại `localStorage`; ở phiên bản `v2.1` cần nâng cấp sang `HttpOnly + Secure + SameSite Cookie` kết hợp `CSRF Token`.
4. **Quy trình SCM & Đo độ phủ mã nguồn:** Ở quy mô nhóm 5 sinh viên chưa bật `Branch Protection ≥ 2 reviewers` trên GitHub và chưa tích hợp `JaCoCo` / `SonarCloud` / `Playwright E2E`.
5. **Thanh toán thực tế:** Chưa tích hợp cổng thanh toán ngân hàng thật (`VietQR` / `VNPay Webhook`).

---

## 7. Tập Dữ liệu Biên Khởi tạo Mẫu (`DataSeeder`)

- **8 Sản phẩm Sen & Thiên nhiên** (3 danh mục) kèm 3 điểm biên tồn kho: `stock = 0` (*Bộ Khuếch Tán Hương Sen & Đá Thạch Anh*), `stock = 1` (*Nến Thơm Sáp Đậu Nành Bạch Liên*), `stock = 3` (*Hạt Sen Sấy Mộc & Mật Ong Hoa Rừng* — cảnh báo `< 5`).
- **3 Đại sứ B2A2C:** `AMB-UEHGREEN` (`12%`), `AMB-LOTUSLIFE` (`15%`), `AMB-SENVIET` (`10%`) — đồng mức ưu đãi khách `-5%` (tối đa `50.000đ`).
- **2 Voucher:** `UEH10` (giảm `10%`, tối đa `50.000đ` cho đơn `≥ 200.000đ`) và `FREESHIP` (giảm `30.000đ`).
- **4 Đơn hàng mẫu** (`ORD-1001..1004` đủ 4 trạng thái), **2 Dự án Set Quà Sen** (`GIFT-2001`, `GIFT-2002`) và **6 Tài khoản mẫu** (mã hóa BCrypt, 3 vai trò `ADMIN`, `AMBASSADOR`, `CUSTOMER`).
