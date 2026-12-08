<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-horizontal-dark.png">
    <img src=".github/assets/logo-horizontal.png" alt="LoadMaster" width="380">
  </picture>
</p>
<p align="center"><b>Plan smarter. Load further.</b></p>
<p align="center">App di động của LoadMaster cho tài xế, nhân viên kho, điều phối viên và quản lý công ty.</p>
<p align="center">
  <a href="https://github.com/SEP490-GFA26SE68/LoadMaster_Mobile/actions/workflows/ci.yml"><img src="https://github.com/SEP490-GFA26SE68/LoadMaster_Mobile/actions/workflows/ci.yml/badge.svg?branch=developer" alt="CI"></a>
  <img src="https://img.shields.io/badge/Expo_SDK-57-006F81?style=flat-square&logo=expo&logoColor=white&labelColor=02222D" alt="Expo SDK 57">
  <img src="https://img.shields.io/badge/React_Native-0.86-006F81?style=flat-square&logo=react&logoColor=white&labelColor=02222D" alt="React Native 0.86">
  <img src="https://img.shields.io/badge/TypeScript-strict-006F81?style=flat-square&logo=typescript&logoColor=white&labelColor=02222D" alt="TypeScript">
  <img src="https://img.shields.io/badge/TanStack_Query-5-006F81?style=flat-square&logo=reactquery&logoColor=white&labelColor=02222D" alt="TanStack Query 5">
</p>
<p align="center">
  <a href="https://loadmastervn.online">Bản chạy thật</a> ·
  <a href="https://github.com/SEP490-GFA26SE68/LoadMaster_FE">Web</a> ·
  <a href="https://github.com/SEP490-GFA26SE68/LoadMaster_BE">Backend</a> ·
  <a href="https://github.com/SEP490-GFA26SE68/LoadMaster_Mobile">Mobile</a>
</p>

<p align="center">
  <img src=".github/assets/mobile-tai-xe-chuyen.jpg" alt="Chuyến của tôi của tài xế" width="220">
  <img src=".github/assets/mobile-tai-xe-diem-giao.jpg" alt="Màn điểm giao của tài xế" width="220">
  <img src=".github/assets/mobile-kho-xep.jpg" alt="Bước xếp của nhân viên kho" width="220">
  <img src=".github/assets/mobile-dieu-phoi-chuyen.jpg" alt="Danh sách chuyến của điều phối viên" width="220">
</p>
<p align="center"><sub>Chuyến của tôi · điểm giao (đối chiếu từng kiện hoặc dỡ cả điểm) · bước xếp ở kho (sơ đồ lòng thùng 2D) · chuyến hàng của điều phối viên. Dữ liệu kho mẫu.</sub></p>

## LoadMaster là gì

LoadMaster là hệ thống lập kế hoạch và tối ưu chất xếp hàng hoá 3D cho doanh nghiệp vận tải vừa và nhỏ ở Việt Nam. Một chuyến đi
qua bốn người: điều phối viên lập chuyến, chạy tối ưu và duyệt phương án; nhân viên kho soạn và xếp hàng lên xe theo phương án;
tài xế giao từng điểm, đối chiếu từng kiện khi dỡ; quản lý công ty theo dõi số liệu và tính lương.

App này phục vụ phần việc ngoài bàn giấy: tài xế và nhân viên kho làm trọn việc của mình trên điện thoại; điều phối viên và quản lý
theo dõi, duyệt và xem số liệu khi rời bàn. Lập chuyến, nhập file, chỉnh tay phương án và quản trị vẫn ở bản web. App thiết kế cho
điện thoại trước; máy tính bảng dùng cùng bố cục.

## Hệ thống gồm ba repo

| Repo | Dành cho | Công nghệ |
|---|---|---|
| [LoadMaster_FE](https://github.com/SEP490-GFA26SE68/LoadMaster_FE) | Web cho 8 vai trò, trang công khai | React 19 · Vite · Three.js |
| [LoadMaster_BE](https://github.com/SEP490-GFA26SE68/LoadMaster_BE) | API nghiệp vụ và bộ tối ưu xếp hàng 3D | Spring Boot 4 · FastAPI |
| **[LoadMaster_Mobile](https://github.com/SEP490-GFA26SE68/LoadMaster_Mobile) (repo này)** | **App tài xế, nhân viên kho, điều phối, quản lý** | **Expo · React Native** |

```mermaid
flowchart LR
    web["Web<br/>LoadMaster_FE"]
    mobile["App di động<br/>LoadMaster_Mobile"]
    lms["LoadMasterService<br/>Spring Boot · Java 21"]
    opt["OptimizeService<br/>FastAPI · Python 3.12"]
    kc["Keycloak<br/>realm loadmaster"]
    pg[("PostgreSQL")]
    redis[("Redis")]
    kafka[["Kafka<br/>tối ưu tuyến chạy nền"]]
    goong["Goong<br/>địa chỉ, chỉ đường"]
    brevo["Brevo<br/>email"]
    vnpay["VNPay<br/>thanh toán"]
    expo["Expo Push<br/>thông báo đẩy"]
    ai["Mô hình AI<br/>của trợ lý Lumo"]

    web -- "đăng nhập" --> kc
    mobile -- "đăng nhập" --> kc
    web -- "REST + token" --> lms
    mobile -- "REST + token" --> lms
    lms -- "job tối ưu xếp hàng" --> opt
    opt -- "trừ, hoàn credit" --> lms
    lms -. "kiểm token, quản lý tài khoản" .-> kc
    opt -. "kiểm token" .-> kc
    lms --> pg
    opt --> pg
    lms --> redis
    lms <--> kafka
    lms --> goong
    lms --> brevo
    lms --> vnpay
    lms --> expo
    lms --> ai
    classDef repo fill:#E7FCFD,stroke:#006F81,stroke-width:2px
    class mobile repo
```

App nói chuyện với Keycloak (đăng nhập bằng form của app) và LoadMasterService (REST kèm token). Chỉ đường, thông báo đẩy và trợ
lý Lumo đều đi qua máy chủ; riêng nền bản đồ của tài xế (map tiles Goong) tải thẳng từ Goong.

## Làm được gì

Đăng nhập được ở app: **tài xế, nhân viên kho, điều phối viên, quản lý công ty**. Quản trị công ty và ba vai trò nền tảng bị từ
chối ở màn đăng nhập — việc của họ ở web.

| Vai trò | Tab | Việc chính |
|---|---|---|
| Tài xế | Chuyến của tôi · Chuyến đang mở · Lương · Tài khoản | Xuất phát, đã đến điểm, dỡ từng kiện bằng quét QR / gõ mã / xác nhận tay, **dỡ cả điểm** bằng một nhãn, báo sự cố theo kiện và sự cố trên đường, ảnh và chữ ký người nhận, hoàn tất điểm, tổng kết |
| Nhân viên kho | Kho · Tra cứu · Kho kiện · Lương · Tài khoản | Soạn hàng (đối chiếu, báo thiếu), xếp theo thứ tự phương án với khung 3D hoặc sơ đồ 2D, **soạn / xếp cả điểm** bằng một nhãn, kiện hỏng, sai lệch vị trí, hoàn tất xếp; xe có ở kho; thêm, sửa kiện, in nhãn QR, loại kiện, khách gửi hàng |
| Điều phối viên | Chuyến hàng · Giám sát · Lương · Tài khoản | Danh sách và chi tiết chuyến, duyệt xác nhận tay, quyết kiện kho báo thiếu; sự cố cấp chuyến, tìm tuyến khác, chuyển quản lý; xem phương án 3D, báo cáo chuyến, phiếu xin chuyến |
| Quản lý công ty | Tổng quan · Chuyến hàng · Giám sát · Lương · Tài khoản | Số liệu theo kỳ, ba biểu đồ, xuất báo cáo PDF; xem yêu cầu giao, đội xe, kho bãi, kho kiện; gia hạn sự cố đã chuyển lên; bảng lương tài xế, điều phối, kho (đặt mức, tính, chốt) |

<details>
<summary>Chi tiết theo vai trò</summary>

**Tài xế**

- "Chuyến của tôi" chia nhóm theo trạng thái; "Lịch sử giao" cho chuyến đã giao. "Chuyến đang mở" (chỉ khi nối máy chủ): xin nhận chuyến.
- Màn điểm giao: danh sách kiện theo thứ tự dỡ, lúc mở hiện 10 kiện, lướt xuống thêm 10. "Dỡ cả điểm": quét hoặc gõ mã một nhãn
  của điểm để dỡ hết kiện còn lại.
- Bản đồ tuyến (MapLibre + nền Goong trong WebView), chỉ đường từng bước kèm giọng đọc; GPS tự bật lúc xuất phát, gửi vị trí 30 giây
  một lần, kể cả khi khoá màn hình.
- Khi máy chủ bật: làm việc lúc mất mạng (giữ việc trên máy, tự gửi đúng thứ tự khi có mạng lại, không ghi trùng).
- Phiếu lương theo tháng.

**Nhân viên kho**

- Tab Kho chia nhóm: đang xếp, chờ soạn, xếp xong — chờ xuất phát, chờ điều phối tối ưu lại.
- Phiên soạn → xếp ở máy chủ, mở lại ở máy nào cũng được. Bước xếp có khung 3D vị trí kiện (bản nhúng của web), không vẽ được thì
  về sơ đồ lòng thùng 2D; nút "Xem 3D" mở phương án chỉ đọc. Danh sách kiện cũng hiện 10 kiện một lần, lướt xuống thêm 10.
- Màn "Xe ở kho": xe của kho được phân công, ghi nhận có ở kho, lịch sử.
- Tra cứu kiện bằng quét hoặc gõ mã, báo đã tìm thấy kiện mang cờ "Không tìm thấy".
- Kho kiện: tìm, lọc, chi tiết và lịch sử; thêm một hay nhiều kiện giống nhau, sửa kiện; in hoặc chia sẻ nhãn QR (PDF của máy chủ);
  danh mục loại kiện; khách gửi hàng (chỉ xem).

**Điều phối viên và quản lý công ty**

- Chuyến hàng: danh sách theo ngày chạy, tab trạng thái, tìm bỏ dấu; chi tiết chuyến chỉ đọc kèm bằng chứng giao hàng.
- Giám sát: chuyến đang chạy, vị trí và giờ đến bằng chữ, sự cố cần xử lý.
- Tổng quan (quản lý): lối tắt tới yêu cầu giao, đội xe, kho bãi, kho kiện — đều chỉ xem.

**Mọi vai trò đăng nhập được app**

- Chuông và màn thông báo; thông báo đẩy khi máy chủ bật.
- Trợ lý AI Lumo khi đăng nhập bằng máy chủ; điều phối viên và quản lý có thêm "Tóm tắt hôm nay".
- Yêu cầu hỗ trợ kèm ảnh, trao đổi với đội hỗ trợ.
- Cài đặt: tiếng Việt / tiếng Anh, giao diện Sáng / Tối / Theo máy, khoá ứng dụng bằng vân tay / khuôn mặt / mã của máy, rung khi quét mã.
- Đặt lại mật khẩu qua mã gửi tới email (khi đăng nhập bằng máy chủ).

</details>

## Kiến trúc của repo này

```
src/
  app/          route của Expo Router, mỏng: mỗi file export màn từ features/
  features/     màn, hook và lớp dữ liệu của từng việc (driver, warehouse, trips, monitoring, payroll, assistant…)
  components/   component dùng chung; verify/ là tờ đối chiếu kiện của tài xế và kho
  data/         chọn nguồn dữ liệu (config.ts), adapter, fetch tới backend (http/)
  domain/, lib/mock-db/, services/optimization/, types/   logic chép nguyên văn từ bản web
  theme/, lib/i18n/    token giao diện, từ điển vi / en
scripts/        sync-from-web.mjs (chép logic từ web), vendor-maplibre.mjs
```

Màn gọi hook TanStack Query; hook gọi `<feature>-api.ts`; lớp đó chọn adapter `*-mock.ts` (kho mẫu trong máy) hoặc `*-http.ts`
(backend) theo `src/data/config.ts`. Việc backend chưa có thì màn ẩn theo bảng `capabilities` của feature, không lấy kho mẫu điền vào.

## Chạy trên máy

Cần Node 22 và pnpm 11.

```bash
pnpm install
pnpm start        # dev server cho development build; bấm "a" để mở trên máy ảo Android
pnpm android      # build bản debug và cài lên máy Android (JDK 17 + Android SDK)
pnpm web          # xem bố cục nhanh trên trình duyệt (chỉ để dev)
pnpm check        # dấu file chép từ web + lint + kiểm kiểu + test
```

App dùng module native ngoài bộ của Expo Go (GPS chạy nền, thông báo đẩy, in PDF…), nên chạy bằng development build hoặc bản APK.
Xuất file APK: mục "Xuất file APK" trong [AGENTS.md](AGENTS.md#xuất-file-apk) (EAS hồ sơ `preview`, hoặc Gradle trên máy).

**Kho mẫu** (mặc định): màn đăng nhập có danh sách "Tài khoản dùng thử", bấm một dòng để điền sẵn — tài xế `taixe@loadmaster.vn`,
nhân viên kho `kho@loadmaster.vn`, điều phối viên `dieuphoi@loadmaster.vn`, quản lý `quanly@loadmaster.vn`. Kho mẫu sống trong bộ
nhớ của app tới khi app đóng và không thay backend; kết quả tối ưu của nó mang nhãn MOCK RESULT.

### Chạy với backend

Cần backend và Keycloak của [LoadMaster_BE](https://github.com/SEP490-GFA26SE68/LoadMaster_BE) chạy trên máy tính (cổng 8080 và 8180).

1. **Client Keycloak cho app** (realm `loadmaster`, client `loadmaster-mobile`): công khai, bật **Direct access grants** (app gửi
   email và mật khẩu từ form của nó, không cần redirect URI) và có mapper audience `loadmaster-api` — thiếu mapper thì backend trả 401
   và app báo "Máy chủ không nhận phiên vừa đăng nhập".
2. **`.env`** (chép từ `.env.example`):

   ```bash
   EXPO_PUBLIC_HTTP_FEATURES=auth   # các chức năng còn lại tự dùng backend
   EXPO_PUBLIC_API_URL=http://localhost:8080
   EXPO_PUBLIC_KEYCLOAK_URL=http://localhost:8180
   EXPO_PUBLIC_KEYCLOAK_REALM=loadmaster
   EXPO_PUBLIC_KEYCLOAK_CLIENT_ID=loadmaster-mobile
   ```

3. **Điện thoại gọi qua `localhost` của máy tính.** Backend chỉ nhận token do `http://localhost:8180/realms/loadmaster` cấp, nên app
   gọi Keycloak đúng địa chỉ đó. Cắm cáp (bật gỡ lỗi USB) hoặc dùng máy ảo, rồi chạy lại mỗi lần cắm máy:

   ```bash
   adb reverse tcp:8180 tcp:8180
   adb reverse tcp:8080 tcp:8080
   ```

4. `pnpm android` (bản debug). Bản release chặn `http://`.

Tài khoản `DRIVER`, `WAREHOUSE_WORKER`, `DISPATCHER`, `MANAGER` của realm vào đúng màn của vai trò; vai trò khác không đăng nhập
được ở app.

### Thông báo đẩy

Thiếu một bước thì app vẫn chạy, chỉ không có thẻ "Thông báo đẩy" ở Cài đặt (hoặc bật lên thì báo máy chưa nhận được):

1. `npx eas init` để `app.json` có `extra.eas.projectId`.
2. Firebase: tạo app Android cùng `package` như `app.json`, tải `google-services.json`, khai `android.googleServicesFile`; đưa khoá
   FCM V1 lên EAS bằng `npx eas credentials`. iOS cần khoá APNs của tài khoản Apple Developer.
3. Backend: `PUSH_ENABLED=true` (mặc định tắt), thêm `EXPO_ACCESS_TOKEN` nếu dự án Expo bật bảo mật push.
4. Dựng lại development build (`expo-notifications` là module native).

## Cấu hình

Chép `.env.example` thành `.env` khi cần đổi. Mặc định mọi chức năng dùng kho mẫu.

| Biến | Nghĩa | Mặc định |
|---|---|---|
| `EXPO_PUBLIC_DATA_SOURCE` | `mock` hoặc `http` cho mọi chức năng | `mock` |
| `EXPO_PUBLIC_HTTP_FEATURES` | Chức năng dùng backend khi mặc định là `mock`, cách nhau bằng dấu phẩy (tên ở `src/data/config.ts`). `auth` dùng backend thì mọi chức năng còn lại luôn dùng backend | trống |
| `EXPO_PUBLIC_API_URL` | Địa chỉ backend | `http://localhost:8080` |
| `EXPO_PUBLIC_KEYCLOAK_URL` · `_REALM` · `_CLIENT_ID` | Keycloak của backend; bắt buộc khi `auth` dùng backend | `http://localhost:8180` · `loadmaster` · `loadmaster-mobile` |
| `EXPO_PUBLIC_GOONG_MAPTILES_KEY` | Khoá map tiles Goong. Trống: bản đồ nền trống, vẫn vẽ tuyến và mốc | trống |
| `EXPO_PUBLIC_WEB_URL` | Địa chỉ bản web, để Cài đặt mở Chính sách bảo mật, Điều khoản, Hỏi đáp. Trống: không có các liên kết đó | trống |

Cột mặc định là giá trị trong [`.env.example`](.env.example).

## Logic dùng chung với bản web

Phần tính toán nghiệp vụ (hình học, ràng buộc, tuyến, kho mẫu, quyền, tiến độ kho và giao hàng…) được **chép nguyên văn** từ repo web
bằng script, không viết lại. Danh sách file và dấu nội dung nằm ở [`src/web-mirror.json`](src/web-mirror.json). Khung 3D của màn kho
cũng là bản nhúng dựng từ web.

```bash
pnpm sync:web          # chép lại (cần repo web nằm cạnh: ../LoadMaster)
pnpm sync:web:check    # bản web đã đổi so với bản đang có chưa
pnpm sync:web:verify   # chặn sửa tay file chép từ web (chạy trong pnpm check và CI)
```

Cần đổi một file trong danh sách thì sửa ở bản web rồi chép lại.

## Kiểm thử

```bash
pnpm test         # Jest (jest-expo) + Testing Library, src/**/*.test.ts(x)
pnpm check        # sync:web:verify + lint + typecheck + test
```

08/12/2026, nhánh `developer`: **244 suite, 1.857 test** đều đạt (`pnpm test` chạy trên máy dev). Test đi qua hành vi người dùng; mỗi
adapter backend có test với `fetch` giả. Jest chạy trên Node, không phải Hermes: camera, GPS, bàn phím ảo và hiệu năng phải kiểm trên
máy.

## Triển khai

- CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) chạy cho `main`, `developer`, `feat/**`, `fix/**`: `sync:web:verify`,
  lint, kiểm kiểu, test, rồi đóng gói JS cho Android (`expo export --platform android`).
- Chưa có bước phát hành tự động. File cài đặt dựng bằng EAS ([`eas.json`](eas.json): `development`, `preview` ra APK, `production`)
  hoặc Gradle trên máy — xem [AGENTS.md](AGENTS.md#xuất-file-apk).

## Làm việc trên repo

| Nhánh | Dùng làm gì |
|---|---|
| `main` | bản đã nghiệm thu, vào bằng PR |
| `developer` | phát triển hằng ngày |
| `feat/**`, `fix/**` | một việc một nhánh, gộp về `developer` |

- Commit theo Conventional Commits, tiếng Việt, nói việc đã làm và vì sao.
- Luật viết code, cấu trúc thư mục, lớp dữ liệu và giao diện: [AGENTS.md](AGENTS.md).

<p align="center"><sub>LoadMaster · SEP490 · GFA26SE68</sub></p>
