# AGENTS.md — LoadMaster Mobile

Đọc file này trước khi viết bất kỳ dòng code nào trong repo.

File này là **luật sống**: khi thực tế cho thấy một luật sai hoặc thiếu, sửa luật ở đây cùng lúc với sửa code. Luật mô tả code
đang có, không ghi lịch sử thay đổi — lịch sử nằm ở `docs/progress.md`.

## 1. Sản phẩm và phạm vi

LoadMaster là hệ thống lập kế hoạch và tối ưu chất xếp hàng hoá 3D cho doanh nghiệp vận tải. Repo này là **app mobile**
(Android, iOS), viết bằng React Native + Expo, **thiết kế cho điện thoại trước**: chưa có bố cục riêng cho máy tính bảng (mục 7). Bản
web (repo `LoadMaster_FE`) và app dùng **chung một backend** (Spring Boot + Keycloak, cộng một service FastAPI cho tối ưu).

App không ôm hết việc bàn giấy. Phạm vi theo vai trò (tám vai trò, mã ở `src/types/user.ts`):

| Vai trò | Trên app | Ghi chú |
|---|---|---|
| Tài xế (`driver`) | Đầy đủ | Điện thoại ngoài trời: nắng, một tay, mạng yếu |
| Nhân viên kho (`warehouse`) | Đầy đủ | Điện thoại tại kho (máy tính bảng dùng cùng bố cục): đeo găng, nhìn xa, một thao tác mỗi màn. Kho kiện: thêm, sửa, in nhãn, loại kiện, xem khách gửi hàng; nhập file và gỡ cờ ở lại web |
| Điều phối viên (`dispatcher`) | Chuyến, giám sát, duyệt xác nhận tay và kiện báo thiếu, thông báo, xem 3D, phiếu lương của mình, trợ lý Lumo | Lập chuyến, nhập file, chỉnh tay phương án ở lại web |
| Quản lý công ty (`manager`) | Chuyến, giám sát, số liệu, thông báo, xem 3D, yêu cầu giao, đội xe, kho bãi, kho kiện, bảng lương (tài xế, điều phối, kho) | Chỉ đọc (cả quyền ghi có ở web như thêm kho, phân công nhân viên kho cũng không có ở app), trừ bảng lương (chủ sản phẩm duyệt kho 29/11/2026, tài xế và điều phối 30/11/2026): đặt mức lương, tính, chốt, mở chốt, xoá bản nháp, lương cứng riêng; tài xế thêm tiền phạt, điều phối thêm chấm ngày tăng ca và KPI. Chia tài xế cho chuyến ở lại web |
| Quản trị công ty, ba vai trò nền tảng | Chỉ Tài khoản, Thông tin cá nhân, Cài đặt | Việc của họ ở web |

Màn nào đã có, màn nào chưa: xem `docs/progress.md`. **Đăng nhập được ở app: tài xế, nhân viên kho, quản lý công ty, điều phối viên** (`MOBILE_ROLES` ở
`src/types/user.ts`, file chép từ web — sửa ở web rồi `pnpm sync:web`; quản lý công ty mở 29/11/2026, điều phối viên 01/12/2026). Vai trò
khác — quản trị công ty, ba vai trò nền tảng — bị từ chối `ROLE_NOT_SUPPORTED` ở cả kho mẫu lẫn Keycloak.

**Trạng thái dữ liệu:** mặc định app chạy trên **kho dữ liệu mẫu trong máy** (cùng logic và seed với bản web). Kho mẫu không thay
backend: bản web và máy khác không thấy gì trong đó. Mỗi feature nối backend riêng, khi backend có phần đó (mục 5). Đã nối được:
đăng nhập (`auth`, Keycloak của backend — mục 6); màn tài xế (`driver`, trọn luồng như web: xuất phát ở thẻ chuyến và màn chi tiết chuyến, đã đến, dỡ,
xác nhận tay, sự cố, nhận kiện ở điểm nhận, hoàn tất điểm, GPS); màn kho (`warehouse`, như `ServerWarehouseTripsPage` /
`ServerLoadingSession` của web: danh sách `GET /api/warehouse/tasks`, bắt đầu kèm bước soạn, soạn — đối chiếu, xác nhận tay, báo
thiếu —, xếp — đối chiếu, xác nhận tay, sai lệch vị trí, kiện hỏng —, hoàn tất; máy chủ giữ phiên nên mọi lệnh ghi đọc lại phiên; đối chiếu
gửi cách và đúng mã đã quét / gõ `{ method, code }` — gõ mã chỉ khớp Package Code, quét khớp mã QR hoặc mã vạch, như máy chủ —, lệnh của
một chỗ xếp gửi kèm mã số chuyến; chuông ở danh sách chuyến đọc `GET /api/notifications`; bước xếp có khung 3D vị trí kiện
(`Warehouse3D`: WebView chạy bản nhúng `PositionViewer` của web, mục 4) kèm công tắc sang sơ đồ lòng thùng 2D `ServerHoldSketch` —
khung không vẽ được (không WebGL, mất ngữ cảnh đồ hoạ, phiên thiếu số đo, quá giờ) thì tự về 2D kèm một câu, giữ tới hết phiên; nút
phụ "Xem 3D" ở thẻ chuyến (trừ chuyến chờ tối ưu lại) và ở bước xếp (khi phiên có kích thước thùng) mở màn chỉ đọc
`/plan-3d/[tripId]` — `GET /api/warehouse/tasks/{tripId}/plan`, đọc lại mỗi 10 giây trong 20 phút, chọn kiện trên khung hay ở danh
sách, không ghi gì lên máy chủ; kho mẫu không có màn đó; phiên và màn Xếp xong hỏi xe của chuyến có ở kho xuất phát không và cho xác nhận khi máy chủ chưa biết; màn **Xe ở
kho** `/vehicle-presence` — `/api/warehouse/vehicle-presence`: xe của kho được phân công, ghi nhận có ở kho, lịch sử; tab **Lương** —
`GET /api/warehouse/payroll`, cùng bố cục với phiếu lương tài xế); phiếu lương của chính điều phối viên (tab **Lương**,
`GET /api/dispatcher/payroll`, có cả bản nháp);
bảng lương của quản lý công ty (`payroll`, tài xế `/api/company/payroll/*`, điều phối `/api/company/dispatcher-payroll/*`, kho
`/api/company/warehouse-payroll/*` — mục 3 `payroll/company/`);
chuyến, giám sát và Tổng quan của điều phối viên, quản lý (`trips`, `monitoring`, `dashboard`). Ba màn chỉ đọc mở từ chuyến, chỉ có khi
chuyến của máy chủ (kho mẫu không có lối vào, mở thẳng đường dẫn thì về tab Chuyến hàng): **Phương án 3D** `/trip-plan/[tripId]` (từ lúc đã
lập kế hoạch; phương án đã duyệt, vẽ trong đúng xe của phương án; lỗi thời thì không vẽ), **Báo cáo chuyến** `/trip-report/[tripId]` (đã giao,
hoặc huỷ lúc đang vận chuyển), **Phiếu xin chuyến** `/trip-claims` (tài xế xin, điều phối viên duyệt ở web; app chỉ xem).
**Thứ tự điểm giao** (Chi tiết chuyến, `trips/stop-order/`): điều phối viên (`trips.edit` và `routes.optimize`) sửa được khi chuyến Nháp hoặc
Đã lập kế hoạch; ai khác, trạng thái khác chỉ xem. Ba cách, cách nào cũng đưa chuyến Nháp thành Đã lập kế hoạch — **tối ưu tuyến là tuỳ chọn,
không màn, câu hay nút nào đòi phải có tuyến**: (1) giữ thứ tự đang có; (2) tự sắp lại bằng nút lên / xuống 56 px ở từng điểm (không kéo thả) —
cả hai chốt bằng **một nút chính ở chân màn**, `POST /api/trips/{id}/confirm-stop-order` gửi mã số của mọi điểm theo thứ tự giao, chờ tối đa 30
giây, bấm lại an toàn; hết giờ chờ thì đọc lại chuyến: **Đã lập kế hoạch** và đúng thứ tự vừa gửi là đã chốt (đọc lại cả danh sách phương án
xếp hàng để nói đúng có lỗi thời hay không; chỉ nói khi biết chắc — lúc bấm còn phương án dùng được, hoặc lúc bấm chưa
đọc được mà đọc lại thấy mọi cái đã lỗi thời), đã huỷ hay đã sang kho thì nói tình trạng đó; (3) "Tối ưu tuyến" (nút phụ): job nền ra ba đề xuất A ·
B · C (chỉ hiện đề xuất có nhãn của lần tối ưu mới nhất, thêm đề xuất đang dùng), duyệt một đề xuất. Chốt hay duyệt làm **đổi thứ tự** trong
khi chuyến có phương án xếp hàng chưa lỗi thời thì hỏi lại đúng một lần (`Sheet`, liệt kê thứ tự cũ → mới); duyệt đề xuất cùng thứ tự cũng hỏi
khi còn phương án đó, vì máy chủ có thể đánh dấu lỗi thời. Chưa đọc được danh sách phương án
(`unknown` của `LoadPlanState`) thì coi như còn và hỏi trước, kể cả chuyến Nháp, bằng câu "Nếu chuyến đang có…".
Duyệt hết giờ chờ mà đề xuất đọc lại đã duyệt là duyệt xong, không báo lỗi. `loadPlansMarkedStale` đọc riêng, không suy từ `orderChanged`. **Chuyến không
có tuyến là bình thường**: 404 `ROUTE_PLAN_NOT_FOUND` và `routeAvailable: false` không phải lỗi; màn nào cũng bỏ giờ đến dự kiến, quãng đường,
thời gian, mức hạn — không thay bằng 0 hay dấu gạch, không đoán số —, giờ đã đến thật và hạn giao vẫn hiện (tài xế, Giám sát, báo cáo).
  Tìm tuyến khác bị từ chối `MISSING_STOP_COORDINATES`: `errors.stopIds` đổi sang số điểm (`REROUTE_STOPS_UNLOCATED`), không đổi được thì câu
  không có số; câu cần tham số mà lỗi không mang thì `dataErrorMessage` dùng câu chung, không bao giờ in `{tham số}`.
  Điểm có hạn mà chưa có giờ đến thì không có chip mức hạn, không ghi "Không có hạn" (`readDeadline` ở `monitoring-chips.tsx`).
Các màn **chỉ xem của quản lý công ty**, mở từ lưới lối tắt đầu tab Tổng quan (mục 6): **Yêu cầu giao** `/company-requirements`
(`requirements`, `GET /api/delivery-requirements`), **Đội xe** `/fleet` (`fleet`, `GET /api/vehicles`), **Kho bãi** `/company-warehouses`
(`companyWarehouses`, chỉ nguồn máy chủ: kho mẫu không có kho bãi nên không có ô, mở thẳng đường dẫn thì về Tổng quan), **Kho kiện**
`/company-packages` (`packages`, `GET /api/packages`, lịch sử `…/{id}/history`).
**Kho kiện của nhân viên kho** (cùng feature `packages`, cùng màn danh sách và chi tiết) là tab `/packages`: thêm kiện
(`/company-packages/new`, một hay nhiều kiện giống nhau: `POST /api/packages/batch`), sửa kiện
(`/company-packages/edit/[packageId]`, `PUT /api/packages/{id}`) và in nhãn (mục 7 "In nhãn"). Nút ghi cần `packages.manage` **và**
nguồn sửa được trạng thái của kiện (`capabilities.editableStatuses`), nên quản lý công ty vẫn chỉ xem. App không xoá kiện (như web: việc
của điều phối viên), không nhập file, không gỡ cờ.
**Luật xếp của kiện** ở form (chỉ nguồn máy chủ) còn ba ô: Luôn giữ thẳng đứng, Hàng dễ vỡ có / không (gửi `fragilityLevel` 3 / 0, đọc từ
`FRAGILE_LEVEL_MIN` là có — không đặt gì lên trên) và Tải trên tối đa: **để trống là không giới hạn, 0 là không đặt gì lên trên**, không bao giờ
đổi trống thành 0. Kiện có loại thì để trống là theo loại, và loại dễ vỡ thì công tắc của kiện không gỡ được — gợi ý dưới ô nói vậy. Lúc sửa
chỉ gửi luật vừa đổi (`packageEditOf`), xoá số đã lưu bằng `clearFields`. Không gửi xếp chồng, bắt buộc xếp, ưu tiên, số lớp, nhóm kiện, sức
chịu nén: vắng là máy chủ giữ.
**Loại kiện** (`features/packages/types`, `/company-packages/types`, quyền `packages.manage` nên chỉ nhân viên kho) mở bằng nút "Loại kiện" ở
đầu Kho kiện (đang chọn kiện để in nhãn thì không có nút): danh mục có ô tìm, thêm (`…/types/new`), sửa và xoá (`…/types/[typeId]`) —
`/api/package-types`. Trường nguồn không có thì ẩn (`packageTypesCapabilities`): mã loại và từng trục xoay là của máy
chủ. Máy chủ chỉ nhận số cm nguyên. Tải trên theo cùng luật với kiện (`null` là không giới hạn, xoá số đã lưu bằng `clearFields`); không hỏi,
không gửi sức chịu nén. Form sửa đọc lại loại trước khi dựng. Mọi lần ghi làm mới `['packages']`.
**Khách gửi hàng** (`features/warehouse/customers`, `/warehouse-customers`, quyền `warehouse.operate`, chỉ nguồn máy chủ —
`shippingCustomersCapabilities`) mở bằng nút "Khách gửi hàng" ở đầu Kho kiện (đang chọn kiện thì không có nút). Chỉ đọc: yêu cầu giao của
công ty (`GET /api/delivery-requirements`) gom theo khách, hạn gần nhất trước; yêu cầu không ghi khách đứng riêng một thẻ. Trạng thái đọc bằng
`requirementStatusOf` như màn Yêu cầu giao; thanh tiến độ nhận kiện chỉ có khi yêu cầu ghi số kiện dự kiến.
Việc backend chưa có thì màn ẩn theo bảng
`capabilities` của từng feature (mục 5, luật 11), không lấy kho mẫu điền vào: yêu cầu giao và dòng phụ phương án của chuyến; của tài xế: số liệu
tổng kết — màn ẩn phần đó. Chuông và "đã đọc" của mọi vai trò đọc máy chủ (`GET /api/notifications`, `POST /api/notifications/read`).
**Trợ lý AI Lumo** (`features/assistant`, cả bốn vai trò đăng nhập được app, chỉ khi đăng nhập bằng máy chủ): nút 56 px trên dải trời của
"Chuyến của tôi", danh sách chuyến của kho, hai bước soạn / xếp của phiên kho máy chủ, và các màn của quản lý, điều phối viên (Tổng quan, Chuyến hàng, Chi tiết
chuyến, Giám sát, giám sát một chuyến, Bảng lương); màn điểm giao không có — thanh đã đủ bốn điều khiển ở 360 px. Nút mở màn trò chuyện toàn màn hình `/assistant` — `POST /api/assistant/messages` như bản web (mục 5). Câu trả lời hiện sau
2–6 giây tính từ lúc gửi, theo độ dài câu hỏi và câu trả lời (`thinkingDelayMs`, chép từ web; đặt ở `sendQuestion` của
`assistant-session.ts`), để "Lumo đang trả lời…" chạy đủ; câu về muộn hơn đích thì hiện ngay, lỗi báo ngay; test đặt nhịp 0 ở
`src/test/setup.ts`. Màn chào của quản lý công ty có thêm nút phụ **"Tóm tắt hôm nay"** (`briefingAvailable`): bấm mới gọi
`GET /api/assistant/briefing`, bản tin vào cuộc trò chuyện như một câu trả lời (gạch đầu dòng, "Số liệu lúc HH:mm", nút mở màn), không chờ nhịp.
Nhận hàng dọc đường đã bỏ khỏi sản phẩm (web, backend, app): điểm `stopType: PICKUP` cũ máy chủ còn trả đọc như một điểm không có kiện
phải dỡ — "Đã đến" rồi hoàn tất.
Cách chạy với backend: README.

Luật chung, giữ từ bản web:

- Giao diện **tiếng Việt**, chuyển được sang tiếng Anh; tiếng Việt là nguồn chuẩn của từ điển.
- Đơn vị nghiệp vụ: **cm và kg**; không trộn đơn vị trong state và payload.
- Mọi kết quả đến từ mock tối ưu mang nhãn **MOCK RESULT** (không dịch). Không có chữ kiểu "AI optimized".
- **Không nút giả, không số bịa:** không hiện nút hay mục chưa có chức năng; mọi con số trên màn truy được về dữ liệu.
- Không dùng màu tím ở đâu trong app; "đang chạy" dùng xanh lam (`azure`).

## 2. Tech stack

Dùng **pnpm**. Version khoá trong lockfile; không tự nâng major, không tự nâng Expo SDK.

```
expo SDK 57 · react-native 0.86 · react 19 · typescript (strict)
expo-router                 — điều hướng theo file, route ở src/app
@tanstack/react-query       — đọc / ghi dữ liệu, cache
react-hook-form + zod v4    — mọi form
lucide-react-native         — icon, không dùng bộ khác (nét 1,5; cỡ 20 / 24)
expo-secure-store           — phiên đăng nhập, ngôn ngữ (không lưu dữ liệu nghiệp vụ)
expo-crypto                 — polyfill crypto.getRandomValues cho logic chép từ web
expo-camera                 — quét mã QR trên nhãn kiện
expo-image-picker, expo-image-manipulator — ảnh đính kèm yêu cầu hỗ trợ: chọn từ thư viện (bộ chọn của máy, không xin quyền), thu về cạnh
                              dài 1.280 px, JPEG (module native — cần dựng lại development build)
react-native-svg            — hình 2D của màn kho (sơ đồ thùng nhìn từ trên, hình hướng đặt)
expo-location, expo-task-manager — vị trí xe khi chuyến đang giao (tự bật GPS lúc xuất phát, tài xế tắt được; đọc ~1 s cho camera bám xe; gửi máy chủ vẫn 30 s; gửi cả khi khoá màn hình hay chuyển ứng dụng — mục 5 luật 15, module native). HUD chỉ đường nằm trên/dưới WebView. Phóng lớn: gỡ WebView thu nhỏ, chỉ Modal; Đóng thì gỡ Modal (Android hai WebView phần cứng kẹt overlay, che nút chân màn).
expo-speech                 — TTS đọc bước chỉ đường trên HUD (giọng máy, không bằng Google Maps). Module native:
                              chỉ `require` khi `requireOptionalNativeModule('ExpoSpeech')` có (tránh LogBox dù try/catch).
                              bản dev-client cũ: HUD chạy, nút loa ẩn; `pnpm android` lại thì có giọng.
expo-file-system, expo-print, expo-sharing — tệp PDF: nhãn kiện máy chủ dựng, báo cáo của Tổng quan máy dựng từ HTML
                              (`htmlToPdf`); ghi vào bộ nhớ đệm, mở hộp in, hộp chia sẻ của máy (chỉ qua
                              `src/lib/pdf-file.ts`, `require` khi bản cài có module; dev client cũ thì nút in ẩn — module native, cần dựng lại
                              development build)
expo-local-authentication   — khoá ứng dụng: hỏi vân tay, khuôn mặt hoặc mã của máy (mục 6; module native — cần dựng lại development build)
expo-notifications          — thông báo đẩy (luật 19; module native — cần dựng lại development build)
@react-native-community/netinfo — máy có mạng hay không: `onlineManager` của Query và dải "Mất kết nối" (module native — cần dựng lại development build)
react-native-webview        — bản đồ tuyến của tài xế: MapLibre GL JS trong WebView, nền Goong; khung 3D của màn kho: bản nhúng
                              `PositionViewer` của web (mục 4), chèn thẳng vào trang HTML, không gọi CDN
maplibre-gl (devDependency) — khoá đúng một version; `scripts/vendor-maplibre.mjs` (postinstall, đầu `check` / `start`…) chép JS + CSS thành chuỗi trong
                              `features/driver/maplibre-dist.generated.ts` (không commit) và trang HTML của bản đồ chèn thẳng chuỗi đó:
                              không gọi CDN — mạng yếu chỉ mất nền Goong, tuyến và mốc vẫn vẽ. Bundle tăng khoảng 0,85 MB

Chỉ đường tài xế (Goong + MapLibre, không nhúng Google Maps): tuyến + mốc, HUD bước rẽ / “Sau đó”, camera bám xe + heading-up + “Về giữa”, ETA / km còn lại / tốc độ, TTS. **Chưa làm — bàn lại sau:** overlay giao thông live (“chậm hơn N phút”), trạm thu phí, tìm kiếm dọc đường, lớp bản đồ, dark navigation, lane guidance. Goong Directions không có Navigation SDK.
jest-expo + @testing-library/react-native v14 — test
```

**Không dùng:** Redux, Zustand, thư viện i18n, axios (chỉ `fetch` trong `src/data/http`), moment, bộ UI kit, NativeWind / Tailwind
(giao diện viết bằng `StyleSheet` + token ở `src/theme/tokens.ts`).

### Expo đổi theo từng SDK — đừng tin trí nhớ

Expo có thay đổi phá vỡ ở mỗi bản SDK: API bạn nhớ có thể đã đổi tên, đổi chỗ hoặc bị gỡ. Trước khi viết code đụng tới API của
Expo, EAS hay React Native:

1. Đọc số major của `expo` trong `package.json`.
2. Đọc tài liệu đúng bản: `https://docs.expo.dev/versions/v<major>.0.0/`.
3. Ngoài ra, mở `https://docs.expo.dev/llms.txt` (mục lục toàn bộ tài liệu) rồi theo liên kết tới đúng trang. Không trả lời từ trí nhớ.

Khi tài liệu chưa rõ, đọc khai báo kiểu trong `node_modules/<gói>/build/*.d.ts` của đúng bản đang cài.

### Lệnh

```bash
pnpm expo install <gói>   # LUÔN dùng lệnh này để thêm gói — nó chọn bản hợp với SDK; gói dev: thêm "-- --save-dev"
pnpm start                # dev server cho development build (dự án có expo-dev-client nên đây là chế độ mặc định); bấm a / w
pnpm start:go             # dev server cho Expo Go (expo start --go) — chỉ chạy được khi không cần module native ngoài bộ của Expo Go
pnpm android              # build bản debug rồi cài lên máy / máy ảo Android (expo run:android; JDK 17 + Android SDK, mục "Xuất file APK")
pnpm web                  # xem thử trên trình duyệt — chỉ để dev, không phải sản phẩm
pnpm check                # dấu file chép từ web + lint + kiểm kiểu + test: chạy trước khi báo xong việc
pnpm sync:web             # chép lại logic từ bản web (mục 4)
pnpm vendor:maplibre      # sinh lại MapLibre đóng gói vào app (tự chạy sau pnpm install; chạy tay khi đổi version maplibre-gl)
pnpm dlx expo-doctor      # kiểm cấu hình và version các gói
```

- `pnpm-workspace.yaml` đặt `nodeLinker: hoisted` (thư mục `node_modules` phẳng). **Không bỏ:** với cấu trúc lồng mặc định của pnpm,
  đường dẫn file khi biên dịch phần native vượt 260 ký tự và build Android trên Windows hỏng ở bước `ninja`
  ("manifest 'build.ninja' still dirty").
- Thư mục `android/`, `ios/` không có trong repo: chúng được sinh ra khi build (Continuous Native Generation). Không tạo hay sửa
  tay — cấu hình native đặt ở `app.json` và config plugin.
- Expo Go chỉ chạy được module native nó có sẵn. Thêm thư viện có code native (bản đồ, GPS chạy nền, thông báo đẩy…) thì app cần
  **development build** (`eas build --profile development`), và phải ghi điều đó vào issue của việc thêm thư viện.
- Build và phát hành dùng EAS (`pnpm dlx eas-cli@latest <lệnh>`): build iOS không cần máy Mac.

### Xuất file APK

Hai đường, cùng ra một file cài được lên máy Android:

```bash
# 1. Trên cloud của Expo (cần tài khoản Expo; không cần Android Studio)
pnpm dlx eas-cli@latest build --platform android --profile preview     # hồ sơ "preview" ở eas.json: buildType apk

# 2. Trên máy (cần JDK 17 và Android SDK: platform 36, build-tools 36.0.0, NDK 27.1; JAVA_HOME và ANDROID_HOME đã đặt)
pnpm exec expo prebuild --platform android      # sinh thư mục android/ (không commit)
cd android && ./gradlew assembleRelease          # → android/app/build/outputs/apk/release/app-release.apk
```

- Bản build trên máy ký bằng khoá debug của mẫu dự án: cài thử được, **không** nộp lên store được. Khoá phát hành do EAS giữ.
- Thêm `-PreactNativeArchitectures=arm64-v8a` khi chỉ cần chạy trên điện thoại thật (file nhỏ hơn, build nhanh hơn); máy ảo trên
  máy tính cần thêm `x86_64`.
- JDK 24 không dùng được cho build Android; phải là JDK 17.
- Tên gói `com.loadmaster.mobile` ở `app.json` là giá trị tạm: đổi tự do trước lần đầu lên store, sau đó không đổi được.
- **Expo Go không phải cách chạy chính của dự án.** Bản Expo Go trên store không phải lúc nào cũng theo kịp SDK mới nhất, và nó
  không chạy được thư viện native ngoài bộ có sẵn. Chạy trên máy bằng bản APK ở trên hoặc development build.

## 3. Cấu trúc thư mục

```
src/
  app/                 route của Expo Router — MỎNG: mỗi file chỉ export màn lấy từ features/
    _layout.tsx        provider + hai nhóm route theo phiên (sign-in | (app))
    +not-found.tsx     địa chỉ không khớp route nào: màn "Không có màn này", nút về màn chính
    (app)/_layout.tsx  Stack: thanh tab `(tabs)` và các màn mở chồng có lối quay lại (`trip/[tripId]` của tài xế, `loading/[tripId]`
                       — phiên soạn → xếp của kho, `trip-detail/[tripId]` và `live/[tripId]` của điều phối viên, quản lý,
                       `company-payroll-rates?group=`, `company-payroll-driver/[driverId]`, `company-payroll-dispatcher/[dispatcherId]`,
                       `company-payroll-worker/[workerId]`, `company-requirements`, `fleet`, `company-warehouses`,
                       `company-packages` (danh sách và `[id]` chi tiết) của quản lý công ty và nhân viên kho, `company-packages/new` và
                       `company-packages/edit/[packageId]`, `company-packages/types` (`index`, `new`, `[typeId]`) và
                       `warehouse-customers` của nhân viên kho, `notifications`,
                       `assistant` — trò chuyện với Lumo, `support`, `support/new`, `support/[ticketId]` — yêu cầu hỗ trợ), sau quyền; `profile` và `settings` thì ai đăng nhập cũng mở được; export `ErrorBoundary` cho cả nhóm (`sign-in.tsx`, `+not-found.tsx` cũng export)
    (app)/(tabs)/      thanh tab đáy; mỗi tab nằm sau `hasTab` (mục 6): tài xế Chuyến của tôi; kho Kho, Tra cứu kiện, Kho kiện, Lương; quản lý Tổng
                       quan, Chuyến hàng, Giám sát, Bảng lương; điều phối viên Chuyến hàng, Giám sát, Lương; ai cũng có Tài khoản
  features/<tên>/      màn, component, hook, <tên>-api.ts của một feature
    auth/              đăng nhập (kho mẫu, Keycloak), phiên, quyền; màn Tài khoản `AccountScreen` (ai đang dùng máy, lối vào hai
                       trang dưới, đăng xuất có hỏi lại), Thông tin cá nhân `ProfileScreen` (liên hệ, công ty, mật khẩu; luật form ở
                       `account-forms.ts`, gọi máy chủ ở `account-api.ts`)
    app-lock/          khoá ứng dụng (mục 6): thẻ ở Cài đặt `AppLockCard`, lớp phủ `AppLockGate` + màn khoá `AppLockScreen`, hỏi máy
                       `device-lock.ts`, lựa chọn theo từng người `app-lock-store.ts`
    settings/          trang Cài đặt: ngôn ngữ, giao diện sáng / tối (`ThemeCard`), khoá ứng dụng, quyền camera / vị trí theo vai trò (chỉ đọc, đổi ở cài đặt của máy), rung khi quét mã
                       (`ScanCard`: tài xế, nhân viên kho), trang pháp lý và
                       Hỏi đáp mở ở bản web (`EXPO_PUBLIC_WEB_URL`, `src/lib/web-url.ts`; trống thì không có thẻ), phiên bản; nguồn
                       dữ liệu chỉ ở bản phát triển
    assistant/         trợ lý AI Lumo của cả bốn vai trò đăng nhập được app: nút `AssistantButton` (dải trời; cùng chuông ở `WorkActions`), màn
                       `AssistantScreen` (cuộc trò chuyện `AssistantLog`, câu trả lời `AssistantAnswer`, bản tin `AssistantBriefing`,
                       nút mở màn `AssistantLinks`, ô gõ `AssistantComposer`), cuộc trò chuyện trong bộ nhớ
                       `assistant-session.ts`, điều kiện hiện nút `assistant-visibility.ts`, liên kết → màn của app `app-links.ts`;
                       adapter assistant-http.ts (kho mẫu: không có trợ lý); ← chép từ web: `features/marketing/assistant/
                       app-starters.ts` (câu hỏi gợi ý theo vai trò), `assistant-text.ts` (chữ trả lời → đoạn / danh sách),
                       `assistant-pace.ts` (nhịp "đang trả lời" 2–6 giây)
    support/           yêu cầu hỗ trợ của chính người dùng (`support.create`: tài xế, kho, quản lý công ty): danh sách
                       `SupportListScreen`, form gửi `SupportNewScreen`, trao đổi `SupportThreadScreen` (trả lời, ảnh đính kèm tối đa năm
                       ảnh mỗi lần — `lib/pick-images.ts`, xem ảnh `components/ImageViewer`); luật form `support-form.ts`, ghi chú mang ảnh của máy chủ
                       `support-note.ts`; adapter support-mock.ts, support-http.ts
    bell/              chuông theo vai trò (`NotificationBell`) và màn thông báo `NotificationsScreen` của tài xế, kho, điều phối
                       viên, quản lý (dòng của văn phòng: `office-rows.ts`)
    driver/            màn của tài xế: chuyến của tôi, một chuyến (điểm giao, dỡ, hoàn tất, sự cố, GPS, tờ "Thêm" — sự cố trên
                       đường), tổng kết; chi tiết chuyến `detail/` (mỗi thẻ một file). Adapter driver-mock.ts (kho mẫu; chuyến, chi tiết, thông
                       báo ở `driver-mock-*.ts`) và driver-http.ts (backend; phần đọc và lần đọc gần nhất ở `driver-http-session.ts`, lệnh
                       ghi ở điểm giao ở `driver-http-stop-writes.ts`); kiểu ở `driver-model.ts` + `driver-model-trip.ts`,
                       `driver-model-stop.ts`; làm việc khi mất mạng `offline/` (luật 18)
    proof/             bằng chứng giao hàng: tài xế lưu ảnh, chữ ký, tên người nhận ở điểm đang giao (`ProofAction` → `ProofSheet`,
                       ô ký `SignaturePad`, ảnh PNG của chữ ký dựng bằng JS `signature-png.ts`), văn phòng xem ở Chi tiết chuyến
                       (`ProofCard`); adapter proof-mock.ts, proof-http.ts
    push/              thông báo đẩy (luật 19): thẻ của Cài đặt `PushCard`, đăng ký lại và cú bấm `PushSync`, phiên đăng ký
                       `push-session.ts`, phần của máy `push-device.ts`; adapter push-mock.ts, push-http.ts
    trips/             Chuyến hàng (điều phối viên, quản lý): danh sách theo ngày chạy (`list/`), chi tiết chuyến (`detail/`:
                       tiến trình, điểm giao, hàng, yêu cầu giao, xe, duyệt xác nhận tay, kiện báo thiếu); adapter trips-mock.ts.
                       `stop-order/`: thứ tự điểm giao và tuyến của chuyến (đoạn "Thứ tự điểm giao" ở mục 1), adapter riêng
                       stop-order-mock.ts, stop-order-http.ts.
                       Chỉ nguồn máy chủ: `claims/` (phiếu xin chuyến), `report/` (báo cáo chuyến), `plan/` (phương án 3D, dùng
                       lại khung `Warehouse3D` và thẻ kiện của `warehouse/viewer3d/`)
    manager/           Tổng quan của quản lý (`overview/`: lối tắt, kỳ kèm kỳ tuỳ chọn, ô số liệu kèm nguồn, ba biểu đồ, đội xe, chuyến
                       gần đây, xuất báo cáo PDF); danh sách lối tắt `shortcuts.ts`; adapter dashboard-mock.ts
    requirements/      Yêu cầu giao (danh sách cuộn, chi tiết), chỉ xem; adapter requirements-mock.ts, requirements-http.ts
    fleet/             Đội xe (danh sách, thông số và trạng thái một xe), chỉ xem; adapter fleet-mock.ts, fleet-http.ts
    company-warehouses/ Kho bãi và nhân viên kho được phân công, chỉ xem; chỉ nguồn máy chủ
    packages/          Kho kiện (danh sách cuộn, chi tiết, lịch sử): quản lý chỉ xem; nhân viên kho thêm, sửa (`form/`: luật form thuần,
                       ô chọn yêu cầu giao, loại kiện), in nhãn (`labels/`: nút in, tờ in và chia sẻ PDF, chọn kiện) và danh mục loại
                       kiện (`types/`: adapter, luật form thuần, màn danh sách, thêm, sửa kèm xoá); khác
                       `lookup/` (Tra cứu kiện của kho)
    monitoring/        Giám sát (danh sách chuyến đang chạy, tab sự cố cần xử lý của quản lý) và Giám sát chuyến (vị trí bằng chữ,
                       điểm giao, sự cố: báo, chuyển quản lý, tìm tuyến khác, xử lý, gia hạn); adapter monitoring-mock.ts. Chưa có
                       bản đồ — chờ đợt bản đồ native
    warehouse/         màn của nhân viên kho: danh sách chuyến (`WarehouseTripsScreen`, `trips/`) và phiên soạn → xếp một chuyến
                       (`LoadingSessionScreen` chọn bước: `staging/` soạn hàng, `loading/` xếp, `finished/` xếp xong);
                       adapter warehouse-mock.ts; nguồn máy chủ ở `server/` (`ServerWarehouseTripsScreen`,
                       `ServerLoadingSessionScreen`) với hợp đồng riêng `warehouse-server-api.ts` → warehouse-http.ts — route chọn màn
                       theo `useWarehouseCapabilities().backend`; `customers/`: khách gửi hàng (chỉ xem, chỉ nguồn máy chủ); ← chép từ web: `warehouse-trips.ts`, `loading-session.ts`,
                       `describe-step.ts`, `server-loading.ts`. `presence/`: xe có ở kho (chỉ nguồn máy chủ) — màn
                       `VehiclePresenceScreen` và khối `VehiclePresenceCheck` của phiên
    payroll/           phiếu lương: tài xế (`PayrollScreen`, `/api/driver/payroll`), nhân viên kho (`WarehousePayrollScreen`,
                       `/api/warehouse/payroll`) và điều phối viên (`DispatcherPayrollScreen`, `/api/dispatcher/payroll`) dùng chung bộ chọn tháng `usePayrollPeriod`, khung tổng `PayrollHero`, khung chi tiết
                       `PayrollBreakdownShell`, danh sách chuyến `PayrollLineList`, thẻ "Chưa có phiếu lương"; adapter payroll-mock.ts,
                       payroll-http.ts. `company/`: bảng lương của quản lý công ty (như `/bang-luong` web) — tab `CompanyPayrollScreen`
                       (ba nhóm Tài xế · Điều phối · Kho; chọn kỳ, tính, tính lại, xoá bản nháp, chốt, đổi về bản nháp; ba việc sau hỏi
                       lại bằng `ConfirmPeriodSheet`), `CompanyPayrollRatesScreen` (`?group=`; phiên bản mức lương: mới từ tháng sau, chưa
                       có mức nào thì tháng này; phiên bản của tháng đã chốt không sửa — trừ điều phối, máy chủ cho sửa; tờ `RateSheet`),
                       phiếu một người kể cả kỳ nháp: `CompanyDriverPayrollScreen` (tiền phạt `PenaltySheet`),
                       `CompanyDispatcherPayrollScreen` (ngày tăng ca và KPI `DispatcherLineSheet`, sửa được cả kỳ đã chốt; công ty giữ
                       một tháng điều phối đã chốt), `CompanyWorkerPayrollScreen`; lương cứng riêng từ tháng sau, `BaseSalarySheet`. Nút
                       của tờ ẩn khi kỳ đã chốt nhưng tờ đang mở ở lại: lần lưu bị từ chối giữ nguyên số đã nhập kèm câu lỗi. Hàm của
                       từng nhóm ghép ở `company-payroll-sources.ts`; luật số của form `rate-form.ts`, `rate-forms.ts`, `person-forms.ts`; adapter company-{driver,dispatcher,warehouse}-payroll-{mock,http}.ts;
                       chữ ở nhánh `payrollCompany`. Phiếu của chính người đó và phiếu quản lý xem dùng chung
                       `WarehousePayrollCards`, `DispatcherPayrollCards`; kho mẫu giữ trạng thái kỳ ở `{driver,dispatcher,warehouse}-payroll-state.ts`
    lookup/            Tra cứu kiện: quét hoặc gõ mã, thẻ kiện, báo đã tìm thấy kiện; adapter lookup-mock.ts, lookup-http.ts (máy chủ)
    errors/            màn lỗi chung `RouteErrorScreen` (là `ErrorBoundary` của route) và màn không tìm thấy `NotFoundScreen`
    notifications/     ← chép từ web: sự kiện nào báo cho ai
    viewer3d/          ← chép từ web: phần thuần (kiện theo điểm giao, thứ tự dỡ) — không có Three.js
  components/          component dùng từ hai feature trở lên: AppText, Button, IconButton, TextField, Screen, Card, Chip,
                       ChoiceGroup, FilterChips (hàng tab / công tắc lọc cuộn ngang), Sheet, Banner, StateView, Skeleton (khung xương), LanguageSwitch,
                       TripStatus, StopDot, SkyActions (hàng điều khiển bên phải dải trời), SkyBackdrop (nền dải trời), SkyStat (ô số trên
                       dải trời), SkyTabs (tab chọn một trên dải trời), Amount (số kèm đơn vị nhỏ), ShareBar (thanh tỷ trọng)
    map/               ← chép từ web: phần thuần của ô chọn toạ độ (`coordinates.ts`, `place-search.ts`)
    verify/            đối chiếu kiện ba mức của tài xế và kho (mục 7): `PackageVerifySheet`, `QrScanner`, `ManualConfirmForm`,
                       `CandidatePicker`
  data/                lớp dữ liệu (mục 5): config.ts, adapter.ts, mock-db.ts, http/
  theme/               `tokens.ts` bảng màu sáng, khoảng cách, bo góc, thang chữ; `dark.ts` bảng màu tối; `theme.tsx` `ThemeProvider`, `useTheme`,
                       `createStyles` (mục 7); `preference.ts` lựa chọn Sáng / Tối / Theo máy; `stop-ink.ts` màu chữ trên màu điểm giao;
                       `fonts.ts` bộ font (Archivo, Be Vietnam Pro, JetBrains Mono — TTF tĩnh ở `assets/fonts/`, giấy phép OFL cùng thư mục)
  lib/
    i18n/              từ điển vi/en và hạ tầng dịch
    format.ts          số, đơn vị, ngày giờ theo ngôn ngữ
    storage.ts         nơi lưu nhỏ của app (kho khoá của máy); `stored-preference.ts` một lựa chọn của máy giữ ở đó (giá trị lạ hay kho từ chối thì
                       dùng mặc định), `useStoredPreference` đọc nó
    scan-feedback.ts   rung của máy sau mỗi lần quét / gõ mã; `useReduceMotion.ts` cài đặt giảm chuyển động của máy
    paged.ts           một trang của danh sách dài; `useInfiniteList` đọc trang kế khi cuộn tới cuối (`components/PagedList`), `useManualRefresh` kéo để
                       đọc lại, `useDebouncedValue` cho ô tìm
    mock-db/           ← chép từ web
  domain/              ← chép từ web: logic nghiệp vụ thuần (hình học, ràng buộc, tuyến…)
  services/optimization/ ← chép từ web (trừ phần Web Worker)
  types/               ← chép từ web
  providers/           Providers.tsx: mọi provider của app
  polyfills.ts         nạp đầu tiên ở src/app/_layout.tsx
  test/                global-setup.js (cố định múi giờ test `Asia/Ho_Chi_Minh`, như bản web: máy CI chạy UTC), setup.ts (giả module
                       native), render.tsx (vẽ màn trong đủ provider), native-mocks.ts (camera, vị trí và
                       việc nền, khoá màn hình của máy, tệp và hộp in / chia sẻ, router giả), driver-flow.tsx (chuyến mẫu của tài xế), warehouse-flow.tsx (chuyến mẫu và phiên của kho),
                       office-flow.tsx (tài khoản mẫu của điều phối viên, quản lý; vẽ màn sau khi đăng nhập);
                       ← chép từ web: trip-flow.ts (đưa chuyến qua các bước bằng hàm của kho), mock-db-samples.ts (chuyến nhỏ dựng tay)
  web-mirror.json      danh sách file chép từ web và dấu nội dung của chúng
scripts/
  sync-from-web.mjs    chép logic từ bản web
  web-overrides/       file mobile viết đè lên bản web (cùng đường dẫn)
docs/                  PRD, issue, nhật ký, ảnh chụp — KHÔNG commit (mục 10)
```

Mỗi feature tự chứa màn, hook và lớp dữ liệu của nó. Chỉ đưa lên `components/`, `lib/` khi có từ hai feature trở lên dùng.
File có logic không dài quá 250 dòng; từ điển và dữ liệu phẳng được dài hơn.

## 4. Code chép từ bản web

Phần logic thuần của web được **chép nguyên văn** sang đây bằng `pnpm sync:web`, để app và web tính cùng một kết quả mà không viết
hai lần. Bản web là nguồn chuẩn.

- Danh sách file nằm ở `src/web-mirror.json`: `src/domain`, `src/types`, `src/services/optimization`, `src/lib/mock-db`, cùng các file
  lẻ khai ở `MIRRORED_FILES` của `scripts/sync-from-web.mjs` — quyền và hồ sơ backend (`features/auth/permissions.ts`,
  `backend-user.ts`), phần thuần của màn tài xế (`features/driver/`: tiến độ giao, giờ đến, hoàn tất điểm, form sự cố…), của màn kho
  (`features/warehouse/`: nhóm chuyến của kho, bước và tiến độ của phiên soạn → xếp, chỉ dẫn đặt từng kiện — vật cản gần,
  lưu ý, hướng đặt; tiến độ của phiên máy chủ `server-loading.ts`, nó import kiểu từ `./warehouse-server-api` của mobile), của viewer
  3D và chuông,
  `lib/stops.ts`, `lib/calendar-date.ts`, `lib/isometric.ts` + `lib/tokens.ts` (phép chiếu đẳng cự của hình hướng đặt; ngoài trình
  duyệt `readToken` trả chuỗi rỗng), `lib/i18n/types.ts`, `lib/i18n/hardcoded-strings.ts` (bộ dò chữ viết cứng của cổng i18n, mục 8),
  phần thuần của màn chuyến và số liệu của điều phối viên, quản lý (`features/trips/`: dòng danh sách chuyến, tab trạng thái, "cần bạn
  xử lý", điểm giao và hàng, lý do lỗi thời, tiến trình; `features/manager/`: số liệu bảng điều khiển, kỳ), của giám sát
  (`features/monitoring/monitoring-view.ts` — nó import kiểu từ `./monitoring-api` của mobile, nên `monitoring-api.ts` phải giữ bốn kiểu
  `LiveMonitoring`, `MonitoringBoard`, `MonitoringStop`, `MonitoringTrip`), `lib/list-filter.ts` (tìm bỏ dấu), `components/map/coordinates.ts` + `place-search.ts` (phần thuần của
  ô chọn toạ độ: chữ → toạ độ, tìm địa danh mẫu; bản đồ của web không chép),
  phần thuần của trợ lý (`features/marketing/assistant/app-starters.ts`, `assistant-text.ts`, `assistant-pace.ts`),
  các nhánh từ điển `assistant`, `dataErrors`, `issues`, `language`, `lookup`, `manager`, `monitoring`, `roles`, `serverWarehouse`,
  `status`, `trips`, `warehouse`, và hai file test dùng chung `test/trip-flow.ts`, `test/mock-db-samples.ts`.
- Khung 3D của màn kho là **bản nhúng** của web: `sync:web` chạy `pnpm build:embed` ở repo web rồi viết JS + CSS thành chuỗi trong
  `features/warehouse/viewer3d/position-embed.generated.ts` (khoảng 3 MB, có commit, nằm trong danh sách nên `sync:web:verify` chặn sửa
  tay). App gửi lệnh `render` qua `window.__lmEmbed`, trang báo `ready` / `shown` / `select` / `unavailable` — hợp đồng nằm ở
  `src/embed/position` của web; đổi hợp đồng thì sửa web trước rồi chép lại.
  Mỗi lúc chỉ một WebView khung 3D: bước xếp gỡ khung khi màn khác chồng lên (`useIsFocused`), như luật một WebView phần cứng của
  bản đồ tài xế. `Warehouse3D` chờ hai chặng (`LOAD_TIMEOUT_MS` 45 giây tới `ready`, rồi `FALLBACK_TIMEOUT_MS` 15 giây tới `shown`),
  hết giờ thì về sơ đồ 2D. Dòng "Đang mở khung 3D…" nằm **trong trang** (`embedHtml(câu)`, mã `&#x…;`), không là lớp native đè lên
  WebView (Android vẽ WebView phần cứng đè lên nó); app gỡ dòng đó khi trang báo `shown`. Trang không điều hướng đi đâu
  (`allowsEmbedNavigation`: chỉ trang nhúng và `about:`); mã kiện của tin `select` chỉ được nhận khi thuộc phương án đang xem.
- Hàm chép từ web mà dựng đường dẫn của web thì không dùng: `loadingSessionPath` (`warehouse-trips.ts`) ra `/kho?chuyen=`; app mở
  phiên bằng `loadingPath` của `features/warehouse/session-routes.ts`.
- **Không sửa các file đó ở mobile.** Cần đổi thì sửa ở bản web (qua quy trình của web), rồi chạy `pnpm sync:web`.
  `pnpm sync:web:verify` (nằm trong `pnpm check` và CI) đỏ khi có file trong danh sách bị sửa tay.
- Thêm một file logic thuần của web vào app: thêm đường dẫn vào `MIRRORED_FILES` của `scripts/sync-from-web.mjs`, không chép tay.
  Chỉ chép file **không import React, DOM, router hay component** của web.
- Web dùng thứ Hermes không có (`import.meta`, Web Worker, `BroadcastChannel`): file như vậy bị bỏ qua (`SKIPPED_FILES`), hoặc
  mobile viết bản riêng ở `scripts/web-overrides/<cùng đường dẫn>`. `features/monitoring/monitoring-view.ts` cũng là bản viết đè:
  chỉ khác bản web ở kiểu của điểm chưa giao (giờ đến có thể vắng); web đổi file đó thì chép lại phần còn lại.
- `pnpm sync:web:check` cho biết bản web đã đổi so với bản đang có chưa (cần repo web nằm cạnh: `../LoadMaster`, hoặc biến
  `WEB_SRC`). Sau mỗi lần chép lại: chạy `pnpm check`.
- Code của mobile **được** import từ các thư mục đó (`@/domain/...`, `@/lib/mock-db`); chiều ngược lại không bao giờ có.

Test của phần logic này chạy ở bản web. Ở đây chỉ có test chứng minh nó chạy được trong bộ công cụ của app (`data/mock-db.test.ts`).

## 5. Lớp dữ liệu: kho mẫu hôm nay, backend về sau

Đây là luật quan trọng nhất của repo: nó quyết định việc nối backend sau này chỉ là **thêm adapter**, không sửa màn.

```
màn / component  →  hook Query của feature  →  features/<tên>/<tên>-api.ts  →  adapter mock  →  src/data/mock-db.ts (kho mẫu)
                                                                             →  adapter http  →  src/data/http (backend)
```

1. **Màn chỉ gọi hook.** Hook chỉ gọi hàm của `-api.ts`. Không component nào gọi `getMockDb()`, `api()` hay `fetch`.
2. **`-api.ts` khai một hợp đồng** (`type DriverApi = { … }`) bằng kiểu của app (`src/types`, `@/lib/mock-db`), không bằng DTO của
   backend. Hai adapter cùng thoả hợp đồng đó; chọn adapter bằng `createAdapter('<feature>', { mock, http })`.
3. **Adapter `http` đổi DTO của backend sang kiểu của app** ngay tại chỗ (hàm `fromDto` trong cùng feature). Kiểu DTO không đi ra
   khỏi adapter. Mã vai trò của backend đổi qua `BACKEND_ROLE_CODES`.
4. **Nguồn theo từng feature** (`src/data/config.ts`): `EXPO_PUBLIC_DATA_SOURCE` là mặc định, `EXPO_PUBLIC_HTTP_FEATURES` liệt kê
   feature đã nối backend. Đăng nhập bằng Keycloak thì màn của ba vai trò đăng nhập được luôn đọc backend dù danh sách không liệt kê
   (`KEYCLOAK_HTTP_FEATURES`: `driver`, `payroll`, `warehouse`, `packages`, `trips`, `monitoring`, `dashboard`, `assistant`, `support`,
   `requirements`, `fleet`, `companyWarehouses`; `payroll` gồm cả bảng lương của quản lý công ty, `packages` gồm cả kho kiện của quản lý công ty và nhân viên kho) — hôm nay là mọi feature, nên tài khoản thật không thấy dữ liệu mẫu ở màn nào. Feature chưa có
   adapter `http` mà bị chọn `http` thì báo lỗi `HTTP_NOT_WIRED`, **không** âm thầm dùng kho mẫu. Feature mới: thêm tên vào `FEATURES`.
5. **Mọi lỗi mang mã + tham số**: `MockDbError` (kho mẫu) và `ApiError` (backend) hiện bằng cùng một hàm `dataErrorMessage(error, t)`.
   Mã nghiệp vụ trùng tên giữa hai nguồn dùng chung câu ở nhánh `dataErrors`; lỗi mạng / phiên / máy chủ ở nhánh `apiErrors`.
   Không hiện thông điệp thô của máy chủ. Mã backend app chưa có câu hiện câu của mã HTTP như phản hồi không kèm mã (`codeOfStatus` của
   `api-error.ts`, dùng chung với client), không về câu chung.
6. **Chỉ `src/data/http/api-client.ts` gọi `fetch`.** Nó gắn token của phiên, giới hạn thời gian, mở phong bì
   `{ success, code, message, data, errors }` của backend và báo cho `AuthProvider` khi backend trả 401. Lượt gọi chờ lâu hơn giới
   hạn chung (trợ lý AI: 45 giây) truyền `timeoutMs` của riêng lượt đó.
7. **Lọc theo công ty và kiểm quyền là việc của nguồn dữ liệu** (kho mẫu làm như server; backend làm thật). Màn không tự lọc theo
   công ty. Ẩn nút theo quyền (`useCan`) chỉ là lớp giao diện.
8. Mỗi hàm export của `-api.ts` có một dòng chú thích ghi endpoint ngay trên nó (`// GET /api/driver/trips`), đầu file có bảng
   hàm → endpoint; endpoint backend chưa có ghi "chưa có ở BE". Chú thích chỉ gồm phương thức + đường dẫn và nhãn ngắn — không chép
   luật nghiệp vụ hay nội dung tài liệu nội bộ vào code.
9. Khoá Query của một feature nằm dưới tên feature (`['driver', …]`, `['warehouse', …]`); Tra cứu kiện đọc dưới `['packages', …]`
   — khoá của kho kiện, lệnh ghi đổi trạng thái hay cờ của kiện làm mới cả nhánh đó. Khoá không cần mang người dùng: `AuthProvider`
   xoá sạch cache lúc đăng nhập và đăng xuất. Ghi dữ liệu bằng `useMutation` rồi làm mới khoá liên quan. Lệnh ghi của kho làm mới ở
   `onSettled` (kể cả khi lỗi — máy khác có thể vừa ghi trước) và **chỉ chờ phần của phiên**: lệnh xong khi chuyến đang xếp (và nhãn,
   lúc bắt đầu phiên) đã đọc lại — màn không có lúc còn hiện kiện vừa ghi như chưa ghi. Phần còn lại của `['warehouse']` (danh sách
   chuyến, chuông) và cả `['packages']` làm mới không chờ, sau mọi lần ghi: người xếp không phải đợi chúng giữa hai lần quét. Nhãn không
   đọc lại sau từng bước (không đổi trong phiên xếp).
   Màn của điều phối viên và quản lý đọc dưới ba gốc (`OFFICE_QUERY_ROOTS` ở `src/data/query-roots.ts`): `['trips', …]` (danh sách, chi
   tiết chuyến, việc chờ duyệt), `['monitoring', …]` (giám sát, sự cố, thông báo của hai vai trò), `['dashboard', …]`
   (số liệu). Một lệnh ghi ở màn này đổi thứ màn kia đang hiện, nên lệnh ghi của hai vai trò **chờ** khoá của chính màn đang hiện (cả
   khi lỗi) và làm mới **không chờ** các gốc còn lại.
10. Không thêm store phía client cho dữ liệu nghiệp vụ. Không lưu dữ liệu nghiệp vụ vào `expo-secure-store`. Cất dữ liệu nghiệp vụ xuống
    máy chỉ có ở một chỗ: hàng chờ và bản sao để xem lúc mất mạng của tài xế (luật 18), qua `data/device-files.ts`.
11. **Hợp đồng nói nguồn làm được gì** (`capabilities`: `DriverCapabilities`, `WarehouseCapabilities`, `LookupCapabilities`, `TripsCapabilities`,
    `MonitoringCapabilities`, `DashboardCapabilities`;
    màn đọc qua hook `use…Capabilities`). Việc nguồn chưa làm được (backend chưa có
    endpoint, vai trò chưa có quyền ở backend) thì màn **ẩn** nút — không nút giả; gọi tới vẫn là lỗi `NOT_SUPPORTED`, không âm thầm bỏ
    qua. Backend thêm endpoint: viết hàm ở adapter `http` rồi bật cờ, màn không đổi.
12. Backend gắn tên `ErrorCode` vào lỗi `AppException`; lỗi có handler riêng (dỡ trùng, sai điểm, điểm chưa xong…) — và mọi lỗi của
    backend trước bản đó — về tay là `SERVER_ERROR` kèm mã HTTP. Adapter `http` đổi lỗi sang mã của app theo từng lệnh, **nhận cả hai
    dạng**: `refused(error, status, mã?)` khớp mã HTTP khi không kèm mã hoặc kèm đúng mã đó (400 lúc gửi vị trí, không mã hoặc
    `GPS_TRIP_NOT_IN_TRANSIT` = chuyến không còn chạy), câu ở nhánh `backendErrors`; lỗi kèm mã khác đi thẳng.
13. Endpoint cần mã người dùng (backend hiện nhận mã tài xế ở tham số) đọc `currentUserId()` của `src/data/http`, nối với
    `backendUserId()` của adapter đăng nhập — **không** đọc từ state React: query của màn con chạy trước effect của `AuthProvider`.
14. Tiến độ (giờ đến, kiện đã dỡ, xác nhận tay, sự cố) đọc lại từ backend sau mỗi lệnh ghi — adapter `http` không tự giữ tiến độ.
    Nó chỉ giữ lần đọc gần nhất (để đổi mã quét được thành mã kiện) trong bộ nhớ của lần mở app, theo người đang đăng nhập — đổi người
    là xoá; chỉ cất xuống máy khi máy chủ nhận được việc gửi lại sau (luật 18). Máy chủ không báo nhịp đọc lại, nên màn điểm giao và "Chuyến của tôi" (khi còn chuyến đang soạn, xếp
    hoặc giao) tự đọc lại mỗi 30 giây (`SERVER_REFRESH_MS`) để thấy việc ghi từ nơi khác.
15. GPS thật: gửi vị trí lỗi vì mất mạng, hết giờ hay máy chủ lỗi (`isTransientGpsError`) thì giữ bật, báo "đang thử lại" và gửi lại
    giãn dần 30 → 60 → 120 giây; lỗi khác (chuyến không còn chạy, nguồn từ chối) mới tắt kèm lý do.
    **Gửi ở nền** (`driver/background-location.ts`, việc `DRIVER_GPS_TASK`): khoá màn hình hay chuyển ứng dụng vẫn gửi — Android chạy
    dịch vụ tiền cảnh kèm thông báo thường trực, iOS chế độ nền `location`. App chỉ xin quyền vị trí "khi dùng ứng dụng", **không** xin
    quyền nền; đóng hẳn app là dừng, và lượt theo dõi còn lại từ lần mở trước bị dừng ngay lúc mở app. Thẻ GPS nói đúng máy có gửi ở nền
    hay không. Phiên GPS (`gps-session.ts`) sống theo màn chuyến: rời chuyến, tắt GPS hay chuyến không còn chạy thì cũng dừng phần nền.
    Bản cài thiếu `expo-task-manager` thì chỉ gửi khi mở app.
16. **Mất mạng** (`src/data/network.ts`, `src/data/query-client.ts`): NetInfo báo cho `onlineManager` của Query — chỉ tin `isConnected`
    (máy chủ có thể nằm trong mạng nội bộ không ra Internet). Truy vấn đọc gặp lỗi tạm thời (`isTransientError`: mất mạng, hết giờ, 5xx,
    408, 429) thử lại tối đa 2 lần; lỗi nghiệp vụ, phiên, quyền thì không. Khoá của feature đọc backend chạy `networkMode: 'online'` —
    mất mạng thì truy vấn dừng, giữ dữ liệu đã tải, có mạng lại thì đọc lại; khoá của kho mẫu chạy `always`. **Lệnh ghi không thử lại
    và không có hàng đợi ghi khi mất mạng** — trừ việc ở điểm giao của tài xế (luật 18). Màn làm việc của tài xế, kho, Tra cứu kiện và Kho kiện bọc trong `OfflineGate` (ở file route): feature
    đọc ghi backend mà máy mất mạng thì `Screen` hiện dải "Mất kết nối" dưới dải trời và mọi `Button write` (nút gửi lệnh ghi hoặc mở
    bước ghi, kể cả trong tờ trượt) mờ, gợi ý cho trình đọc màn hình nói lý do. Nút ghi mới ở các màn đó phải mang `write`. Chống ghi
    trùng giữ như cũ: nút khoá trong lúc gửi, và 409 "đã làm rồi" (đã đến, đã dỡ, đã nhận) tính là xong.
17. **Bằng chứng giao hàng** (`proof`, theo nguồn của `driver` và `trips`): nút "Ảnh và chữ ký" chỉ có khi máy chủ nhận
    (`GET /api/driver/capabilities` → `useDriverSupport().deliveryProof`; máy chủ cũ 404 là không). Lưu là **thay cả bộ** của điểm
    (`POST /api/driver/stops/{id}/proof`, multipart: tối đa ba ảnh, một chữ ký, tên người nhận), chỉ khi xe đã tới và điểm chưa hoàn tất;
    **không bắt buộc** — hộp hoàn tất chỉ nhắc khi điểm chưa có gì. Ảnh thu nhỏ trên máy trước khi gửi (`lib/pick-images.ts`); đọc
    ảnh qua `GET /api/trips/{id}/proofs/files/{fileId}` kèm token, không có URL công khai.
18. **Tài xế mất mạng ở điểm giao** (`driver/offline/`; chỉ nguồn `http`, chỉ khi `useDriverSupport().offlineReplay` — máy chủ cũ thì mọi
    thứ như luật 16). Hai phần trên máy, theo người đăng nhập (`desk.ts`): **bản sao** lần đọc gần nhất (`read-copies.ts`: danh sách
    chuyến, điểm đang giao, giờ các điểm, phương án; màn nói "Dữ liệu đọc lúc …" — `SavedAt`) và **hàng chờ** (`outbox.ts`: đến, dỡ, xác
    nhận tay, sự cố của kiện, bằng chứng, hoàn tất — không gồm Xuất phát, sự cố cấp chuyến, GPS). Việc vào hàng chờ khi không tới được
    máy chủ (`connection.ts`: mất mạng, hết giờ, máy chủ không trả lời) hoặc khi chuyến còn việc chờ trước nó; máy chủ từ chối ngay thì
    báo lỗi như thường. Mỗi việc mang `Idempotency-Key` và `X-Occurred-At` (giờ tài xế làm) **giữ nguyên qua mọi lần gửi**, kể cả lần
    gửi đầu bị mất phản hồi. Màn dựng từ bản sao cộng việc đang chờ (`overlaid`); việc máy chủ đã từ chối thì không cộng. Gửi lại
    (`flush.ts`, `OfflineSync` ở layout): đúng thứ tự trong từng chuyến, khi có mạng lại, khi có việc mới, hoặc sau 30 → 120 giây; một
    việc bị từ chối thì các việc sau của chuyến đó đứng lại chờ tài xế "Gửi lại" hoặc "Bỏ việc này" (`OutboxSheet`). Xác nhận tay chờ
    gửi vẫn chặn hoàn tất điểm. Màn có hàng chờ bọc `DriverOfflineGate`; nút của việc vào được hàng chờ mang `write="queued"`, nút ghi khác
    vẫn `write`. Đăng xuất xoá bản sao, **giữ** hàng chờ. Thêm một việc vào hàng chờ: `StopCommand`, `stop-send.ts`, `applied`, nhãn
    `driverOffline.commands` — và máy chủ phải nhận khoá chống ghi trùng ở endpoint đó.
19. **Thông báo đẩy** (`push/`; nguồn `push`, kho mẫu không có). Chỉ hiện khi bản cài có module native, `app.json` có mã dự án EAS
    (`extra.eas.projectId`) và máy chủ bật (`GET /api/notifications/push` → `enabled`; máy chủ cũ 404 là không). Lựa chọn là **của máy**,
    mặc định tắt; **chỉ công tắc ở Cài đặt được hỏi quyền** thông báo (`enablePush`), `PushSync` chỉ đăng ký lại (`syncPush`: mở app, đổi
    ngôn ngữ, có mạng lại). Máy chủ gửi đúng những gì chuông của vai trò có; app không tự dựng nội dung thông báo. Bấm thông báo: đọc lại
    chuông rồi mở `/notifications?open=<mã>`, màn Thông báo tự đi tiếp tới việc của dòng đó **một lần** và đánh dấu đã đọc — thêm loại
    thông báo chỉ cần dòng của chuông mở được. Đăng xuất gọi `leavePush()` **trước khi** adapter đóng phiên (lệnh bỏ máy mang token của
    phiên đó); không báo được máy chủ thì máy tự thôi nhận, đăng xuất không bao giờ chờ quá 3 giây hay thất bại vì nó.

**Trợ lý AI** (`assistant`; `assistant-http.ts`, DTO ở `assistant-http-dto.ts`): `POST /api/assistant/messages` gửi `message`,
`locale`, `conversationId` (giữ trong bộ nhớ của lần mở app, theo người đăng nhập — đổi người hay "Bắt đầu lại" là hội thoại mới; không
cất xuống máy) và `page` (route web của màn đã mở trợ lý — `/tai-xe`, `/kho`, `/tong-quan`, `/chuyen/<mã>`… — kèm tên màn). Hội thoại máy chủ không còn (404 khi gửi kèm
`conversationId`) thì gửi lại một lần không kèm mã; 404 khác là `ASSISTANT_UNAVAILABLE`. Lỗi `ASSISTANT_*` hiện bằng câu của nhánh
`backendErrors` ngay trong cuộc trò chuyện. Kho mẫu không có trợ lý (`capabilities.available` sai): không có nút. Nút chỉ hiện khi
nguồn có trợ lý, vai trò đăng nhập được app (`isMobileRole`) và tài khoản không bị khoá (`accountLockOf`: không gắn cờ, công ty còn
gói). `links` của câu trả lời thành nút mở màn của app (`appLinksOf`: `/tai-xe` → `/trips`, `/kho` → `/warehouse`, `/tra-cuu-kien` →
`/lookup`, `/phieu-luong` → tab Lương của vai trò, `/tong-quan`, `/chuyen`, `/giam-sat`, `/bang-luong` → tab của quản lý, điều phối viên, `/chuyen/<mã>` → Chi tiết
chuyến, `/ho-so` → `/profile`, chỉ tab vai trò có — `hasTab`); route web khác bị bỏ, không mở trình duyệt. Bản tin: `GET
/api/assistant/briefing?locale=` trả `generatedAt`, `bullets`, `links` (cùng luật liên kết); lỗi hiện trong cuộc trò chuyện. `handoff.ticketCode` hiện mã yêu cầu hỗ trợ đã tạo; `uiActions` (lệnh cho khung 3D của web) bị bỏ qua.

**Yêu cầu hỗ trợ** (`support`; `support-http.ts`, DTO ở `support-dto.ts`): `GET /api/support-tickets` chỉ trả yêu cầu của người gọi; gửi
`POST /api/support-tickets` (Kỹ thuật → `SYSTEM_BUG`, Thanh toán → `BILLING`); trao đổi `GET` / `POST /api/support-tickets/{id}/replies`. Ảnh đi
như bản web: data URL nằm trong nội dung, lần trả lời kèm ảnh ghi vào ghi chú của yêu cầu bằng `PATCH /api/support-tickets/{id}`. Yêu cầu đã
đóng là 409 `SUPPORT_TICKET_CLOSED`; trả lời yêu cầu đã giải quyết thì máy chủ mở lại. Mở từ Tài khoản, dòng chuông (thông báo chỉ nêu mã
của yêu cầu nên mở danh sách) và nút dưới câu trả lời của Lumo. Form và ô trả lời mang `write`; mất mạng thì màn vẫn đọc bản đã tải.

Trước khi viết adapter `http` cho một feature: đọc controller và DTO thật ở repo backend (nhánh `develop`), không đoán dạng dữ
liệu. Backend lệch với hợp đồng của app thì ghi vào issue và hỏi nhóm backend, không uốn màn theo.

## 6. Đăng nhập và phân quyền

- `features/auth/auth-adapter.ts` là hợp đồng đăng nhập: `signIn(email, mật khẩu)` — form email và mật khẩu **ngay trong app** cho cả
  kho mẫu lẫn Keycloak của backend, không mở trình duyệt. Phần còn lại của app chỉ biết `useAuth()`.
- Phiên cất trong kho khoá của máy (`expo-secure-store`) dưới dạng một chuỗi do adapter quyết định. Token không bao giờ nằm trong
  state của màn, log hay cache Query. Đọc / ghi phiên chỉ qua `features/auth/session-store.ts`; kho khoá từ chối thì ghi log và báo
  người dùng: không đọc được lúc mở app → câu trên màn đăng nhập; không cất được → hộp báo "mở lại app sẽ phải đăng nhập lại".
- **Khoá ứng dụng** (`features/app-lock`): người dùng tự bật ở Cài đặt, mặc định tắt, lưu **theo từng người trên máy này** (kho khoá của
  máy). `AppLockGate` phủ cả nhóm `(app)`: mở app bằng phiên đã cất (`useAuth().restored`) và quay lại sau `RELOCK_MINUTES` (5) phút ở
  nền thì hỏi vân tay, khuôn mặt hoặc mã của máy; vừa nhập mật khẩu thì không hỏi, kéo thanh thông báo hay hộp hỏi của máy thì không khoá.
  Màn bên dưới vẫn sống (không mất việc đang nhập) nhưng không đọc được. Bật **và** tắt đều hỏi máy. Lối ra duy nhất khi không mở được
  là đăng xuất. Máy chưa có khoá màn hình thì công tắc mờ kèm lý do; bản cài thiếu phần native thì không có thẻ và không khoá ai. Khoá
  này chỉ chắn người cầm máy — nó không thay phiên hay quyền, máy chủ không biết tới nó.
- Ma trận quyền chép từ web (`features/auth/permissions.ts`): hỏi quyền bằng `useCan()`. Tab và route làm việc nằm sau quyền
  (`Tabs.Protected` / `Stack.Protected`); backend vẫn kiểm lại ở máy chủ.
- **Tab theo vai trò** (`features/auth/landing.ts`, như `NAV_ITEMS` của web): `ROLE_TABS` là phạm vi app của từng vai trò, theo thứ tự
  trên thanh, màn chính đứng đầu — tài xế Chuyến của tôi `/trips` · Chuyến đang mở `/open-trips` · Lương `/payroll`; nhân viên kho Kho
  `/warehouse` · Tra cứu kiện `/lookup` · Kho kiện `/packages` · Lương `/warehouse-payroll`; quản lý công
  ty Tổng quan `/overview` · Chuyến hàng `/trip-list` (nhãn tab "Chuyến": năm tab phải vừa màn 360) · Giám sát `/monitoring` · Bảng lương `/company-payroll`; điều phối viên Chuyến hàng · Giám sát · Lương `/dispatcher-payroll`; ai cũng có Tài
  khoản. `hasTab` đòi cả hai: tab nằm trong `ROLE_TABS` của vai trò **và** vai trò có quyền của màn (`TAB_PERMISSION`). Có quyền mà màn
  của vai trò đó ở web thì không có tab: điều phối viên có `dashboard.view`, `packages.lookup` nhưng bảng điều khiển và tra cứu kiện của
  họ ở web. Tab mà nguồn dữ liệu chưa làm được việc của nó thì ẩn ở `(tabs)/_layout.tsx`: Tra cứu kiện khi
  `useLookupCapabilities().available` sai (hiện cả hai nguồn đều có). Màn mới thêm tên vào `WORK_TABS` / `ROLE_TABS` và một dòng ở
  `(tabs)/_layout.tsx`.
- **Màn chồng theo vai trò** (`WORK_SCREENS`, `hasScreen` ở `landing.ts`): thanh tab đã đủ năm nên màn thêm của quản lý công ty là màn
  mở chồng. Như `hasTab`, `hasScreen` đòi cả phạm vi app của vai trò lẫn quyền của màn: điều phối viên có quyền xem yêu cầu
  giao, xe hay kho kiện nhưng màn đó của họ ở web; nhân viên kho chỉ có kho kiện (danh sách là tab, chi tiết và form là màn chồng). Lối vào là lưới lối tắt ở Tổng quan (`SHORTCUTS`, `features/manager/shortcuts.ts`): ô
  chỉ hiện khi người xem có quyền **và** nguồn đang dùng có màn đó. Màn mới: một dòng ở `WORK_SCREENS`, `SCREEN_PERMISSION`,
  `SHORTCUTS`, nhãn `overview.shortcuts`, và route sau cổng ở `(app)/_layout.tsx`.
- Sau khi đăng nhập mở màn chính của vai trò (`landingOf`: tab làm việc đầu tiên; vai trò không có tab làm việc nào — quản trị công ty,
  ba vai trò nền tảng — mở `/account`, kèm câu `scopeNote`). Màn đó phải là màn vai trò mở được (`landing.test.ts`).
- Quyền của từng route chồng: `trip/[tripId]` sau `driver.operate`; phiên `loading/[tripId]` và `vehicle-presence` sau
  `warehouse.operate` (`vehicle-presence` chỉ có ở nguồn máy chủ; kho mẫu thì về danh sách chuyến);
  `trip-detail/[tripId]` (chi tiết chuyến của điều phối viên, quản lý) sau `trips.view`; `live/[tripId]` (giám sát một chuyến đang
  chạy) sau `monitoring.view`; `notifications` sau `driver.operate`, `warehouse.operate` hoặc `trips.view`. Liên kết sâu tới route vai
  trò không mở được thì về màn chính của vai trò (`warehouse-routes.test.tsx`, `error-routes.test.tsx`).
- Mọi lối ra khỏi phiên soạn → xếp (nút thoát, "Về danh sách chuyến") đi qua `useLeaveSession` — `router.dismissTo('/warehouse')`,
  không `router.back()`: phiên mở từ thông báo hay liên kết sâu vẫn về đúng danh sách chuyến của kho.
- Danh sách tài khoản dùng thử chỉ hiện khi feature `auth` chạy trên kho mẫu.
- **Màn khoá** (`account-lock.ts`, như `AppShell` của web; chỉ khi đăng nhập bằng backend): hồ sơ `/api/users/me` mang `status` `FLAGGED`
  (dùng thử chưa ký thoả thuận — mọi vai trò) hoặc `subscriptionExpired` (gói cước của công ty hết hạn — nhân sự công ty trừ quản trị công ty)
  thì `(app)/_layout.tsx` vẽ `AccountLockedScreen` thay cả nhóm: lý do, ai mở lại được trên web, đổi ngôn ngữ, nút chính Đăng xuất. Lượt gọi
  backend bị 403 `SUBSCRIPTION_EXPIRED` / `ACCOUNT_FLAGGED` (`ACCOUNT_LOCK_CODES`) giữa lúc dùng thì `AuthProvider` đọc lại hồ sơ
  (`refresh` của adapter); đọc không được thì tin mã vừa nhận.
- Khoá cất phiên (`SESSION_KEY`), `backendUserId()`, `renewAccessToken()` và mã `PASSWORD_CHANGE_REQUIRED` khai ở `auth-adapter.ts`.

### Đăng nhập bằng Keycloak (`auth` dùng backend)

- `keycloak-oauth.ts` là nơi duy nhất nói chuyện với Keycloak, bằng `fetch` tới hai endpoint chuẩn dựng từ `issuer`
  (`…/protocol/openid-connect/token`, `…/logout`), form-urlencoded, mỗi lệnh tối đa 15 giây. Đăng nhập là password grant (`scope=openid`;
  client `loadmaster-mobile` phải bật Direct access grants). `invalid_grant` đổi theo `error_description`: "Invalid user credentials" →
  `INVALID_CREDENTIALS` (cả khi bị khoá tạm vì gõ sai nhiều lần — một câu "sai email hoặc mật khẩu"), "Account disabled" →
  `ACCOUNT_SUSPENDED`, "Account is not fully set up" → `PASSWORD_CHANGE_REQUIRED` (mật khẩu tạm: màn mời đặt mật khẩu mới); 5xx →
  `SERVER_ERROR`, mất mạng → `NETWORK_ERROR` / `TIMEOUT`, lý do khác → `SIGN_IN_FAILED`. Làm mới bị từ chối (400 / 401) → `UNAUTHENTICATED`.
- `keycloak-auth.ts` giữ phiên, không import thư viện Expo nào (test bằng client giả). Token chỉ nằm trong bộ nhớ; chuỗi cất là
  `{ v: 1, refreshToken, profile }`. Token còn dưới 20 giây thì làm mới; các lượt gọi cùng lúc chung một lần làm mới; refresh token mới
  được cất lại. Backend trả 401 thì `api-client` gọi `renewAccessToken` (chung lần làm mới đang chạy) rồi gọi lại **một** lần; vẫn 401 thì
  đăng xuất. Keycloak không nhận refresh token nữa → `UNAUTHENTICATED`, app đăng xuất; không tới được Keycloak → lỗi mạng, giữ phiên.
  Mở app lúc mất sóng thì vào bằng hồ sơ đã cất.
- Hồ sơ `GET /api/users/me` đổi sang người dùng của app bằng `backend-user.ts` (chép từ web). Vai trò app chưa biết: `ROLE_UNKNOWN`;
  tài khoản bị khoá: `ACCOUNT_SUSPENDED` (trừ `FLAGGED` — vào app để thấy màn khoá); backend trả 401 cho token vừa cấp: `SIGN_IN_REJECTED` (địa chỉ Keycloak của app khác địa chỉ
  backend tin, hoặc client thiếu audience `loadmaster-api`); 404 (tài khoản Keycloak chưa gắn người dùng nào, kèm `USER_NOT_FOUND` hoặc
  không): `PROFILE_NOT_FOUND`. Bị từ
  chối thì phiên vừa mở ở Keycloak được đóng luôn (logout) — không để lại phiên Keycloak không dùng được; mở lại phiên đã cất mà gặp
  `SIGN_IN_REJECTED` / `PROFILE_NOT_FOUND` / vai trò không dùng được thì cũng vậy.
- **Đặt lại mật khẩu** (`password-reset-api.ts` → `password-reset-http.ts`, endpoint mở `/api/auth/password-reset/request|verify|reset`
  qua `publicApi()` — không gửi token): chỉ có khi `auth` dùng backend (kho mẫu `supported: false`, màn không có nút "Quên mật khẩu?").
  Ba bước ngay trong màn đăng nhập (`ForgotPasswordFlow`, không route riêng): email → mã 6 số → mật khẩu mới (ít nhất 8 ký tự, nhập hai
  lần); xong về form với email đã điền và câu báo đã đặt. Máy chủ kèm mã thì giữ mã để nói đúng lý do (`OTP_RESEND_COOLDOWN`,
  `OTP_REQUEST_LIMIT_EXCEEDED`, `OTP_EXPIRED`, `OTP_INCORRECT`, `OTP_ATTEMPTS_EXCEEDED`); 400 / 429 không kèm mã hoặc kèm mã lạ là mã chung
  của bước: `RESET_REQUEST_REFUSED`, `RESET_CODE_INVALID`. Bước đặt mật khẩu bị từ chối (`RESET_TOKEN_INVALID`, `USER_NOT_FOUND`, 400
  không mã) là `RESET_SESSION_EXPIRED` (về bước email kèm lý do). "Gửi lại mã" mờ kèm số giây trong 60 giây sau lần gửi.
  Nút "Đặt mật khẩu mới" hiện khi đăng nhập gặp `PASSWORD_CHANGE_REQUIRED`; vừa đặt lại mà máy chủ vẫn đòi thì chỉ báo liên hệ quản trị,
  không mời làm lại vòng đó. Nút quay lại của Android lùi về bước email, rồi về form. Không gọi `/request` vào backend thật trong test.
- Đăng xuất quên phiên **ngay** (trước `await` đầu tiên, để lượt làm mới đang chạy không cất lại phiên), rồi gọi endpoint logout của
  Keycloak bằng refresh token. Không dùng endpoint thu hồi token: thu hồi refresh token cắt phiên của client đó trên mọi máy.
- `auth` dùng backend mà feature khác còn ở kho mẫu (chỉ feature mới chưa vào `KEYCLOAK_HTTP_FEATURES`): kho mẫu mở phiên của tài khoản dùng thử **cùng vai trò** — mã và công ty của
  người dùng là của tài khoản mẫu, tên và email của backend; kho / chi nhánh của tài khoản mẫu không chép sang (backend không có trường
  đó, Thông tin cá nhân không hiện kho của người khác); `backendUserId()` vẫn là mã backend.

## 7. Giao diện

Token ở `src/theme/tokens.ts`, lấy đúng giá trị của bản web (V2.3 "Cyan kính"). Không viết mã màu, cỡ chữ, bo góc rời trong component.

- **Sáng và tối**: component đọc màu qua `useTheme()` (`colors`, `badgeTones`) và khai style có màu bằng `createStyles(({ colors }) => ({ … }))` ở
  cấp module rồi gọi `useStyles()` — **không** import `colors` / `badgeTones` từ `tokens.ts` trong component, trừ hình luôn một màu
  (sơ đồ thùng, HTML của bản đồ và báo cáo); style không có màu vẫn `StyleSheet.create`. `tokens.ts` là bảng sáng, `dark.ts` là bảng tối cùng tên token, giá trị chọn riêng; thêm hay đổi màu thì sửa cả hai,
  `theme.test.tsx` đo tương phản của cả hai. Dải trời, nền khung 3D và màu điểm giao giữ một giá trị; bản đồ tuyến vẫn nền sáng.
  Số trên màu điểm giao lấy màu chữ từ `stopInk` (trắng ở điểm 5 và 8), không dùng `stopForeground` chép từ web.
  Lựa chọn ở Cài đặt lưu trên máy này, mặc định **Sáng** (màn kho và tài xế đọc ngoài nắng); màn chờ giữ tới khi đọc xong lựa chọn
  (`useAppReady`) để không nháy sáng rồi tối. Nền của mọi màn đặt một chỗ ở theme điều hướng (`src/app/_layout.tsx`), route không tự đặt
  `contentStyle` / `sceneStyle`. `userInterfaceStyle: automatic` ở `app.json` là cấu hình native — đổi thì dựng lại development build.
- **Vùng chạm tối thiểu 56** (`TOUCH`) cho mọi nút, ô nhập, dòng bấm được, tab.
- **Chữ nội dung tối thiểu 16.** Cỡ 14 (`meta`) chỉ cho chip, nhãn tab, mốc thời gian. Chữ dùng `AppText` với `variant`.
- **Font như bản web** (`src/theme/fonts.ts`): tiêu đề (`display`, `title`, `heading`) Archivo — 700 ở độ rộng 112 %, 600 ở 106 % (bản
  tĩnh, React Native không đọc trục độ rộng); chữ thân Be Vietnam Pro 400 / 500 / 600; mã (mã chuyến, biển số, mã kiện) JetBrains Mono —
  `AppText font="mono"`, `Fact code`, ô `TextField code`. `AppText` chọn file theo độ đậm cuối cùng của style và đặt `fontWeight` về
  `normal` (không làm đậm giả); không đặt `fontFamily` rời trong component — chỗ vẽ chữ không qua `AppText` (ô nhập, logo, thanh tab)
  dùng `useFontFamily(role, weight)`. Font nạp lúc mở app bằng `expo-font` dưới splash (`useAppReady`, chờ tối đa `FONT_WAIT_MS`); chưa
  nạp xong hay nạp lỗi thì chữ dùng font hệ thống. Thêm file font thì kiểm đủ chữ tiếng Việt (U+1EA0–U+1EF9, đ, ơ, ư, dấu kết hợp) và ₫.
- **Mỗi màn đúng một nút `primary`.** Việc khác dùng `secondary`; trên dải trời dùng `skySolid`.
- Nút chính: gradient dọc cyan như web (`primaryFillFrom → primaryFillTo`, vẽ bằng `react-native-svg` trong `Button`, vệt sáng 1 px ở mép
  trên, quầng cyan rất nhẹ), chữ tối (`onPrimary`); nút mờ không gradient. Nhấn chỉ trượt gradient xuống một bậc: không phóng to, không
  nhấc lên.
- **Dải trời** đầu màn (`Screen`): tiêu đề là header của màn và chỉ chứa chữ tiêu đề. Nền là chất liệu của web `--sky` (`SkyBackdrop`,
  SVG): gradient `sky → skyEnd`, hai vệt sáng cyan ở mép trên, lưới chấm như sàn kho mờ dần về đáy — gradient chỉ ở đây và ở nút chính.
  Điều khiển trên dải trời nền đặc — **không kính, không blur** (Liquid Glass chỉ có ở iOS 26, Apple cấm ở lớp nội dung, chưa đo ngoài nắng).
- **Phần tổng trên dải trời** (`Screen hero`, chỉ khi `scroll`): màn có một con số chính (phiếu lương) đặt nó trên nền `skyEnd` nối liền dải
  trời, cuộn cùng nội dung: nhãn `skyText2`, số `Amount variant="figure"` trắng, các ô `SkyStat` nền đặc `skySolid`, chip `onSky`. Cảnh
  báo (`Banner`) vẫn nằm ở nội dung bên dưới. Màn danh sách giữ dải trời thấp, không đặt số lên đó. Tab đổi chính con số đó (nhóm lương
  của bảng lương quản lý) nằm cùng nó trên dải trời: `SkyTabs` (rãnh nền đặc, tab chọn có dấu tích, cao 56).
- **Số kèm đơn vị** dùng `Amount`: số đều cột, ký hiệu tiền / đơn vị nhỏ và nhạt hơn số (`splitAffix` tách chuỗi đã định dạng, không tự
  ghép đơn vị).
- **Thanh tỷ trọng** (`ShareBar`, `useShareColors`): các khoản cộng của một tổng (cơ cấu thu nhập) theo thứ tự dòng, màu `share1…4` (thang
  cyan), khe 2 px; dòng chú thích bên dưới có ô màu khớp thanh, tên và số — thanh ẩn với trình đọc màn hình. Dưới hai khoản dương thì không vẽ.
- Thanh tab dưới: tab đang mở có viên nền `primaryBg` sau icon (`TabIcon`), ngoài màu chữ.
- Card nền `bg` (trắng ở bảng sáng), viền 1 px, bóng rất nhẹ (`shadow.card`); không nâng card khi nhấn.
- **Không dải màu nhấn** (viền trái dày hơn 1 px, thanh màu dọc mép thẻ) để phân loại thẻ hay dòng: thẻ nào cũng như nhau, trạng thái
  nằm ở chip có chữ. Ngoại lệ duy nhất là màu điểm giao kèm số điểm.
- **Số cùng một màu chữ** (`text`): tiền, khối lượng, số đếm không tô màu theo loại khoản — màu không nói số tốt hay xấu (như `KpiTile`
  của web). Màu ngữ nghĩa (`success`, `warning`, `danger`) chỉ cho chữ là một trạng thái hay một khoản trừ ("Đạt chỉ tiêu", tiền phạt),
  luôn kèm chữ. Hổ phách nghĩa là cần chú ý — không dùng để trang trí.
- **Không lồng hộp**: trong thẻ, nhóm bằng tiêu đề, khoảng trắng và đường kẻ mảnh (`lineSoft`); không đặt ô tô nền pastel hay khung viền
  con trong thẻ chỉ để trang trí. Danh sách trong thẻ là các dòng ngăn bằng đường mảnh, dòng không có khung riêng. Ô tô nền chỉ cho
  cảnh báo (`Banner`) và chip.
- Icon cạnh nhãn chỉ khi nó giúp nhận ra việc (nút, mục điều hướng, cảnh báo); không đặt icon trong ô màu ở đầu mỗi dòng dữ liệu.
- Màu luôn đi kèm chữ hoặc icon: chip trạng thái có chữ, điểm giao có số. Tám màu điểm giao chỉ dùng cho điểm giao.
- Không emoji, không viết hoa toàn bộ, không giãn chữ trang trí. Độ đậm chữ: 400, 500, 600 (tiêu đề được 700).
- **Điện thoại trước:** bố cục thiết kế cho điện thoại một tay; chưa có bố cục riêng cho máy tính bảng. Trên máy rộng, nội dung dừng ở
  `CONTENT_MAX_WIDTH`, căn giữa; lề nằm trong cột để tiêu đề và thẻ thẳng một mép.
- Nút chính của bước nằm ở **chân màn** (`Screen` `footer`, dính đáy, trong tầm ngón cái). Danh sách dài dùng `FlatList` /
  `SectionList` (`Screen` không bật `scroll`), không `.map` trong `ScrollView`.
- App **không có toast**: kết quả hiện ngay trên màn (dòng kết quả trong tờ, banner, số tiến độ, dòng kiện đổi trạng thái) trong vùng
  `accessibilityLiveRegion`; lỗi mang `accessibilityRole="alert"` và hiện cạnh chỗ vừa bấm.
- Luôn chừa vùng an toàn (tai thỏ, thanh điều hướng của máy) bằng `useSafeAreaInsets`.
- Hành động bị chặn vì luật hiện mờ kèm lý do ngay tại chỗ, không để bấm rồi mới báo lỗi.
- Hộp thoại là **tờ trượt từ đáy** `Sheet`: tiêu đề là header của tờ, nội dung cuộn, hàng nút ở `footer` (dính đáy, trong tầm ngón
  cái); `busy` khi đang ghi thì tờ không đóng được.
- Mọi `ScrollView` / `SectionList` chứa ô nhập **hoặc chứa một `Sheet`** đặt `keyboardShouldPersistTaps="handled"` (`Screen` đã đặt).
  Lần chạm đi theo cây React xuyên qua `Modal`: thiếu nó thì khi bàn phím đang mở, mọi nút của tờ trượt phải bấm hai lần — lần đầu
  chỉ đóng bàn phím. Jest không bắt được lỗi này, chỉ thấy trên máy.
- Icon của nút đặt bằng `icon` / `trailingIcon` của `Button` (Lucide), không đặt trong `children` — chữ của nút nằm trong một `Text`.
  Nút chỉ có icon dùng `IconButton` (56 × 56, `label` là tên đọc được).
- Màn đọc dữ liệu có đủ ba trạng thái: đang tải, lỗi kèm nút thử lại, chưa có gì (`StateView`). **Đang tải cả trang là khung xương**:
  `LoadingState` với `shape="list"` (danh sách) hoặc `shape="detail"` (chi tiết, form); chữ chỉ còn là tên của phần tử cho trình đọc màn
  hình. Màn đặt nó thẳng trong `Screen` không cuộn thì thêm `fill` (thân đó không có lề). Vòng quay (không `shape`) ở lại cho việc đang
  làm ("Đang bắt đầu…"), trong thẻ, trong tờ trượt và chỗ chờ khung 3D. Danh sách kéo xuống để đọc lại. Lần
  đọc lại lỗi khi màn đã có dữ liệu thì dữ liệu ở lại, câu lỗi là `Banner` ở đầu danh sách — không thay cả màn bằng màn lỗi.
- Màn ném lỗi lúc vẽ nhường chỗ cho **màn lỗi chung** (`features/errors/RouteErrorScreen`): `(app)/_layout.tsx` bắt cho cả nhóm nên
  route mới trong nhóm không tự bắt lỗi; route mới ngang hàng `sign-in` export `ErrorBoundary` như `sign-in.tsx`. Layout gốc không bắt
  lỗi (màn lỗi ở đó nằm ngoài `Providers`, không có ngôn ngữ). "Thử lại" dựng lại cả nhóm: màn mở trong lúc dùng không tự mở lại.
  "Về màn chính" chỉ hiện khi màn chính khác route đang mở (màn đăng nhập lỗi thì không có); người đã đăng nhập luôn có "Đăng xuất" —
  lối ra duy nhất khi chính màn chính hay thanh tab lỗi mãi, vì nút đăng xuất của màn Tài khoản nằm trong nhóm đang lỗi. Màn lỗi về màn
  chính bằng `replace` (route mới, nhóm dựng lại); màn không tìm thấy bằng `dismissAll` + `dismissTo` (`useReturnHome`): liên kết lạ mở
  lúc app đang chạy chồng nó lên nhóm đang mở, và `replace` ở đó dựng thêm một bản thứ hai của nhóm.
- Chuyển động ngắn (dưới 300 ms), tôn trọng cài đặt giảm chuyển động của máy (`useReduceMotion`). Ngoại lệ: nhịp mờ chậm của khung xương
  (900 ms một chiều, chỉ opacity) — máy bật giảm chuyển động thì đứng yên.
- **Rung khi quét mã** (`lib/scan-feedback.ts`, `scanBuzz`): mỗi lần quét hay gõ mã ở hộp đối chiếu và ở Tra cứu kiện, máy rung một nhịp khi
  ghi được, hai nhịp khi không; xác nhận tay không rung. Rung chỉ báo thêm — câu kết quả trên màn vẫn đủ. Công tắc ở Cài đặt (của máy này,
  mặc định bật) chỉ có với tài xế và nhân viên kho. Dùng `Vibration` của React Native, không thêm module native.

### Đối chiếu kiện và màn kho

- **Đối chiếu kiện ba mức** dùng chung cho tài xế và kho: `components/verify/PackageVerifySheet` — quét QR (`QrScanner` tự lo quyền
  camera), gõ mã, xác nhận tay (chọn kiện + lý do; chờ điều phối viên duyệt ở web). Tờ không biết kiện nào đúng: hook điều khiển của màn
  (`useUnloadVerify` của tài xế, `useStagingVerify`, `useLoadVerify` của kho — kiểu `VerifyController`) gửi mã cho nguồn rồi trả kết
  quả về tờ; tờ bỏ mã quét trùng và mã đến lúc đang ghi. Mức xác nhận tay chỉ có khi `capabilities.manualConfirm` của nguồn.
- Phiên soạn → xếp (`LoadingSessionScreen`) chọn bước từ dữ liệu: bản duyệt lỗi thời, chuyến huỷ, chưa có phương án là một màn báo kèm
  "Về danh sách chuyến"; soạn đủ thì màn tự sang bước xếp, xếp kiện cuối thì tự sang Xếp xong — tờ đang mở của bước cũ đóng theo.
- Bước xếp chưa có 3D: thẻ chỉ dẫn kèm **sơ đồ thùng 2D nhìn từ trên** (`HoldSketch`) và hình hướng đặt. Sơ đồ ẩn với trình đọc màn
  hình — chỗ đặt nằm ở chữ của thẻ; hình hướng đặt là `image` có tên. Xếp đúng một kiện thì bảng "Đã xếp" hiện ít nhất 1,2 giây
  (`CONFIRMED_OVERLAY_MS`) rồi mới sang kiện kế tiếp.
- Phiên máy chủ: bước xếp vẽ `ServerHoldSketch` (nhìn từ trên và từ cửa sau, đúng tỉ lệ, kiện theo màu điểm giao kèm số, chú giải bằng
  chữ; ẩn với trình đọc màn hình như `HoldSketch`). Phiên đang xếp và màn Xếp xong có khối `VehiclePresenceCheck`: phiên (và nhiệm vụ)
  mang `vehicleId`, `originWarehouseId`, `vehiclePresence` (`ServerVehiclePresence`; vắng ở máy chủ cũ là `null`). Có thì dùng thẳng:
  xe ở kho xuất phát là một dòng xác nhận; chưa ghi nhận, đang trên đường hay ở kho khác đều có nút phụ "Xác nhận xe có ở kho" (máy chủ
  nhận cả ba); máy chủ còn từ chối (đang điều chuyển, bận chuyến khác) thì câu lỗi của máy chủ hiện trên nút; nhân viên không được phân
  công kho xuất phát là cảnh báo, không nút. Máy chủ cũ: tìm xe theo biển số ở các kho được phân công, đúng xe đang xếp cho chuyến
  (`loading_trip_id`); chỉ xe chưa ghi nhận có nút, trạng thái khác là cảnh báo nhờ điều phối viên. Màn "Xe ở kho" cho ghi nhận xe của
  chuyến Đang xếp hàng xuất phát từ kho đang xem (máy chủ coi là xác nhận xe ở kho xuất phát); xe ở chuyến khác vẫn mờ kèm lý do.
  Lệnh ghi có mặt gửi header `Idempotency-Key` (một khoá mỗi việc, giữ nguyên khi bấm lại sau lỗi, bỏ khi ghi xong).
- **Biểu đồ và báo cáo của Tổng quan** (`features/manager/overview`; cùng số với bảng điều khiển của web, không số nghĩ ra): kỳ tuỳ chọn là
  tờ hai ô ngày `dd/mm/yyyy` (tối đa `MAX_PERIOD_DAYS` ngày). Biểu đồ một chuỗi một màu `--primary`, không chú giải, vẽ bằng `View` (không
  thư viện): lấp đầy theo ngày là cột, ngày không có số để trống; chạm cột hay bấm hai nút để đọc từng ngày, kèm bảng số mở được; số của kho
  mẫu mang MOCK RESULT. "Xuất báo cáo" (`reports.export`, bản cài có `supportsPdf`) là nút phụ cuối màn: máy dựng HTML A4 ngang
  (`reportHtml`, mọi chữ qua `escapeHtml`) thành PDF, không gọi mạng, rồi mở tờ `PdfSheet` — nút chính Chia sẻ, máy không có hộp chia sẻ thì In.
- **In nhãn** (`features/packages/labels`, quyền `labels.print`): app không vẽ nhãn — tải đúng tệp PDF máy chủ dựng
  (`POST /api/packages/export/labels`, tối đa 200 kiện một lần; cả chuyến `GET /api/packages/export/labels/trip/{tripId}`) rồi mở hộp in hoặc
  hộp chia sẻ của máy (`LabelButton` → `LabelSheet` → `PdfSheet`). Nút chỉ có khi nguồn dựng được nhãn (`capabilities.labels`: kho mẫu thì không) và
  bản cài có module in (`supportsPdf`). Lối vào: chân chi tiết kiện, chế độ "Chọn để in nhãn" của Kho kiện, sau khi thêm kiện, và thẻ
  chuyến ở tab Kho (trừ chuyến chờ tối ưu lại). Mã QR không đổi khi in lại.
- App không ghi số seal niêm phong thùng: màn Xếp xong chỉ báo kết quả và đưa về danh sách.

### Khả năng truy cập

- Mọi điều khiển có `accessibilityRole` và tên đọc được (`accessibilityLabel` khi chữ trên nút không đủ nghĩa).
- Ô nhập: tên truy cập là chữ nhãn; lỗi hiện dưới ô với `accessibilityRole="alert"`.
- Lỗi và cảnh báo vừa xuất hiện được trình đọc màn hình đọc: `accessibilityRole="alert"` **một mình không được đọc** (Android chỉ
  đặt tên vai trò, iOS bỏ qua vai trò này) — luôn kèm `accessibilityLiveRegion`, như `Banner`, `ErrorState`, `EmptyState alert`.
  `accessibilityLiveRegion` chỉ có ở Android: trên iOS app **chưa tự đọc** câu vừa hiện (cần `AccessibilityInfo.announceForAccessibility`,
  việc còn tồn).
- Mỗi màn có lối quay lại hoặc lối thoát nhìn thấy được.

## 8. Ngôn ngữ

- Chuỗi hiển thị viết qua `t()` (`useT()`), kể cả `accessibilityLabel`. Số, đơn vị, ngày giờ qua `useFormat()` — không tự nối chuỗi số.
- **Cổng i18n** `src/lib/i18n/no-hardcoded-vietnamese.test.ts` (cùng cách với bản web): chữ có dấu tiếng Việt viết thẳng trong code của
  mobile (`src/**/*.ts`, `*.tsx`: chữ JSX, `accessibilityLabel`, chuỗi thường; chú thích không tính) làm test đỏ, kèm file và số dòng.
  Không quét: file chép từ web (`src/web-mirror.json` — bản web có cổng riêng; file mobile viết đè ở `scripts/web-overrides` vẫn quét),
  nhánh từ điển `lib/i18n/vi/`, `lib/i18n/en/`, test và `src/test/`. Lỗi bất biến cho lập trình viên (`throw new Error(...)`, thông điệp
  cùng dòng) được viết tiếng Việt. Ngoại lệ khác ghi vào `ALLOWED` của test: file, đúng đoạn chữ và một dòng lý do — chỉ cho chữ không phải
  giao diện (dòng nhật ký `[LoadMaster] lỗi không có mã`, tên ngôn ngữ); ngoại lệ giữ đoạn chữ chứ không cả file, và ngoại lệ không còn
  khớp dòng nào cũng làm test đỏ.
- Từ điển ở `src/lib/i18n/vi/<nhánh>.ts` và `en/<nhánh>.ts`; `en` khai `satisfies Dictionary<…>` nên thiếu hoặc thừa key là lỗi kiểm
  kiểu. Màn mới thêm nhánh bằng file mới và một dòng ghép ở `vi.ts`, `en.ts`. Mỗi nhánh có chú thích nói nó phục vụ màn nào.
- Các nhánh chép từ web (mục 4) không sửa ở đây. Màn kho viết câu riêng ở nhánh của từng màn (`warehouseTrips`, `warehouseSession`,
  `warehouseStaging`, `warehouseLoading`, `warehouseFinished`, `warehouseServer` — câu riêng của màn kho máy chủ, `packageLookup`; tờ
  đối chiếu ở `verify`), và dùng lại câu của web ở `warehouse.*`, `serverWarehouse.*`, `lookup.*` khi câu đó đã có. Trợ lý AI dùng câu của
  web ở `assistant.*` (câu riêng của app mang hậu tố `App`: `labelApp`, `introHintApp`, `disclaimerAiApp`, `appStarters`) và câu riêng ở
  nhánh `lumo`.
- Câu số nhiều là object `{ one, other }` với `{count}`; hai dạng của câu tiếng Việt giống hệt nhau.
- Không dịch: **MOCK RESULT**, LoadMaster, tên riêng trong dữ liệu.
- Logic thuần trả mã, component dịch. Schema zod dùng key từ điển làm message.
- Hermes **không có** `Intl.PluralRules`, `Intl.ListFormat`, `Intl.RelativeTimeFormat`, `Intl.Segmenter` (đã đo trên máy):
  `translate.ts` tự chọn dạng số nhiều, `format.ts` tự ghép danh sách (liên từ lấy ở `common.listAnd` của từ điển). Đừng gọi bốn thứ
  đó trực tiếp. `Intl.NumberFormat` (kể cả đơn vị, tiền) và `Intl.DateTimeFormat` dùng được.

## 9. Kiểm thử

`pnpm test` chạy Jest (`jest-expo`): `src/**/*.test.ts(x)`.

- Test qua hành vi người dùng: tìm bằng role và tên (`findByRole('button', { name })`), không bằng testID hay cấu trúc cây.
- `@testing-library/react-native` v14 **bất đồng bộ**: `await renderApp(...)`, `await fireEvent.press(...)`. Quên `await` là lỗi
  "overlapping act() calls".
- Vẽ màn bằng `renderApp` (`src/test/render.tsx`) để có đủ provider; đầu mỗi test gọi `resetMockDb()` và `clearStored()`.
- Giá trị kỳ vọng lấy từ nguồn độc lập (kho mẫu, chữ trong từ điển), không tính lại theo cách code tính.
- Mỗi adapter `http` có test với `fetch` giả: đường dẫn, phong bì, đổi DTO, mã lỗi (`driver-http.test.ts` định tuyến backend giả theo
  `"PHƯƠNG THỨC đường dẫn"`).
- Màn dùng camera, vị trí, router: `src/test/native-mocks.ts` thay module native (nối ở `setup.ts`); test điều khiển bằng
  `setCameraPermission`, `setLocation`, `emitPosition`, `failPosition`… Luồng tài xế: `src/test/driver-flow.tsx` (`renderTrip`, chuyến
  mẫu đã xếp xong `TRIP-010`, `labelsAt`, `departLoadedTrip`…) đưa chuyến tới đúng bước bằng hàm của kho; chỉ bấm qua màn đúng việc
  đang test. Luồng kho: `src/test/warehouse-flow.tsx` — `renderWarehouseScreen` (đăng nhập tài khoản kho rồi vẽ màn), `renderSession`
  (vẽ phiên của một chuyến, chờ qua lúc đang tải / đang bắt đầu), chuyến mẫu `READY_TRIP`, `LOADING_TRIP`, `LOADED_TRIP`, `STALE_TRIP`,
  `startSession`, `stageAllBut`, `loadUpTo`, `asDispatcher` (làm việc của điều phối viên như duyệt xác nhận tay), `stagedTwoCartonTrip`.
  Kho trên máy chủ giả: `src/test/warehouse-backend.ts` (`warehouseBackend`, `sessionDto`, `loadingDto`, `step`, `TASKS`; dùng chung máy
  chủ giả của tài xế). Chi tiết chuyến trên máy chủ giả: `src/test/trip-server.ts` (`tripServer(patch)`, `TRIP_CODE`).
- `FlatList` / `SectionList` trong Jest chỉ vẽ mấy ô đầu: test cần ô phía dưới thì bắn `layout` và `contentSizeChange` lên danh sách
  trước (`WarehouseTripsScreen.test.tsx`).
- Test đi qua router thật (màn lỗi, màn không tìm thấy: `src/features/errors/error-routes.test.tsx`): `jest.unmock('expo-router')` rồi
  `renderRouter('src/app', { initialUrl })` của `expo-router/testing-library`; màn cần ném lỗi thay bằng `jest.mock`. `act` của RNTL v14
  luôn bất đồng bộ: `await act(async () => { router.push(…) })`; không dùng `testRouter` (nó gọi `act` không `await`, sau đó các lần vẽ
  lại không chạy nữa). `renderRouter` bật đồng hồ giả: `afterEach` gọi `await cleanup()` rồi mới `jest.useRealTimers()`. Ngăn xếp
  kiểm bằng `getRouterState()` (route `__root` bọc stack của layout gốc); `Href` chỉ nhận route có thật nên địa chỉ lạ đi qua `string`.
- Jest bật `clearMocks`: số lần gọi của `jest.fn` về 0 trước mỗi test.
- Hạn mức: test đúng việc của issue; không viết test trùng với test đã có ở bản web cho logic chép sang.
- Jest chạy trên Node, **không phải Hermes**: nó không chứng minh được hiệu năng, `Intl` của máy, bàn phím ảo, camera, GPS. Việc như
  vậy ghi vào danh sách "chưa kiểm trên thiết bị" ở `docs/progress.md` và không được báo là đã kiểm.
- **Hermes thiếu một số hàm JavaScript mới mà Node có** — đã gặp: 31 test xanh nhưng đăng nhập hỏng trên máy vì thiếu
  `Array.prototype.toSorted`. Danh sách đã đo và các bản bù nằm ở `src/polyfills.ts`; `Object.groupBy`, `Array.fromAsync` không có
  và không được bù — đừng dùng. Việc đụng tới logic chạy lúc mở app hoặc đăng nhập phải được chạy thử trên máy (bản APK) trước khi
  báo xong.
- Lỗi không mang mã (lỗi lập trình, máy thiếu tính năng) hiện câu chung cho người dùng và được ghi vào nhật ký của máy
  (`adb logcat -s ReactNativeJS`, dòng `[LoadMaster] lỗi không có mã`).
- `pnpm web` + trình duyệt chỉ để xem bố cục nhanh; không thay cho chạy trên máy thật.

## 10. Git và bộ mặt repo

- Trước commit đầu tiên ở mỗi bản checkout: kiểm `git config user.email`. Repo ký bằng `tankhang6a6@gmail.com`.
- Commit theo Conventional Commits, tiếng Việt, chỉ nói việc đã làm và vì sao. **Không** dòng đồng tác giả, không tên công cụ,
  không "Generated with". Tên nhánh đặt theo việc.
- Nhánh: `main` (bản đã nghiệm thu, vào bằng PR), `developer` (phát triển hằng ngày), `feat/**`, `fix/**` (một việc một nhánh, gộp
  về `developer` rồi xoá). CI (`.github/workflows/ci.yml`) chạy cho cả bốn kiểu; thêm kiểu tên nhánh mới thì thêm vào trigger.
- **`docs/` nằm trong `.gitignore`**: PRD, issue, nhật ký, ảnh chụp chỉ lưu trên máy. Test và script chỉ được ghi vào `docs/`,
  không đọc từ đó. Không chép nội dung tài liệu nội bộ vào commit, PR hay chú thích trong code.
- Gốc repo chỉ giữ file cấu hình, `README.md`, `AGENTS.md`, `CLAUDE.md`. Tài liệu mới đặt trong `docs/`.
- `.env*` không commit, trừ `.env.example`. Khoá và mật khẩu không bao giờ nằm trong repo.
- Tài liệu không dẫn chứng bằng mã commit: dẫn bằng mã issue, ngày, tên file hoặc tên test.
- Mỗi việc xong: ghi kết quả vào issue của nó và thêm một mục có ngày vào `docs/progress.md`.

## 11. Làm việc tiết kiệm

- Trạng thái code hiện tại là nguồn chuẩn. Đọc đúng phần liên quan; không đọc lại cả repo.
- Không refactor ngoài phạm vi issue; không thêm abstraction hay thư viện khi chưa có nhu cầu đã chứng minh.
- Dùng lại component và hàm đã có trước khi viết mới. Trước khi viết một phép tính nghiệp vụ, tìm nó trong `src/domain` và
  `src/lib/mock-db` — phần lớn đã có ở đó.
- `pnpm check` chạy một lần cuối việc, không lặp lại sau từng thay đổi nhỏ.
