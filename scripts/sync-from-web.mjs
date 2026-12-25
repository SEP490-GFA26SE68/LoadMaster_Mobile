// Chép phần logic thuần của bản web sang app mobile. Bản web là nguồn chuẩn: file liệt kê ở `src/web-mirror.json` KHÔNG sửa ở mobile.
//
//   pnpm sync:web           chép lại từ ../LoadMaster/src (hoặc biến WEB_SRC); từ chối khi bản web chậm hơn nhánh của nó trên máy chủ
//                           (theo lần fetch gần nhất) — thêm `--force` để vẫn chép
//   pnpm sync:web:check     chỉ so với bản web, thoát mã 1 khi bản web đã khác bản đang có
//   pnpm sync:web:verify    không cần repo web: thoát mã 1 khi có file trong danh sách bị sửa tay (chạy trong `pnpm check` và CI)
//
// File mobile phải viết riêng (web dùng `import.meta`, Web Worker, BroadcastChannel) nằm ở scripts/web-overrides/<cùng đường dẫn>
// và được chép đè sau cùng.
//
// Khung 3D của màn kho là bản nhúng của web: `sync:web` và `sync:web:check` chạy `pnpm build:embed` ở repo web rồi viết hai file đã dựng
// thành chuỗi trong src/features/warehouse/viewer3d/position-embed.generated.ts (có commit, nằm trong danh sách như mọi file chép).
import { execFileSync, execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const WEB_SRC = resolve(process.env.WEB_SRC ?? join(ROOT, '..', 'LoadMaster', 'src'))
const OVERRIDES = join(ROOT, 'scripts', 'web-overrides')
const MANIFEST = join(ROOT, 'src', 'web-mirror.json')

/** Thư mục chép nguyên từ web, đường dẫn tính từ `src/`. */
const MIRRORED_DIRS = ['domain', 'types', 'services/optimization', 'lib/mock-db']

/** File lẻ: logic thuần nằm trong một feature của web mà mobile dùng lại nguyên văn. */
const MIRRORED_FILES = [
  'features/auth/permissions.ts',
  // Hồ sơ `GET /api/users/me` của backend → vai trò và người dùng của app (đăng nhập bằng Keycloak)
  'features/auth/backend-user.ts',
  // Màn điểm giao của tài xế: tiến độ giao, kiện của từng điểm, giờ đến, hoàn tất điểm, form báo sự cố
  ...['delivery-progress', 'driver-plan', 'issue-form.schema', 'my-trips', 'stop-completion', 'stop-timing'].map(
    (name) => `features/driver/${name}.ts`,
  ),
  // Phương án đã duyệt → kiện theo điểm giao và thứ tự dỡ (phần thuần của viewer 3D, không có Three.js)
  ...['scene-input', 'scene-types', 'viewer-types', 'operations/unloading'].map((name) => `features/viewer3d/${name}.ts`),
  // Kiểu lý do đặt của chỗ xếp (`ScenePlacement.why`): `scene-types` của web lấy qua `load-plans-backend-api`, mobile có bản chỉ re-export
  // kiểu ở web-overrides — không chép lớp gọi máy chủ của web
  ...['placement-why-dto', 'decimal-dto'].map((name) => `features/optimization/${name}.ts`),
  // Chuông: sự kiện nào báo cho ai, câu riêng của tài xế
  'features/notifications/notifications.ts',
  // Màn kho: nhóm chuyến của danh sách kho, phiên soạn → xếp theo bản duyệt, số liệu hướng dẫn đặt từng kiện; tiến độ soạn, xếp của phiên
  // máy chủ và số kiện tựa lên kiện hỏng (`server-loading`)
  ...['warehouse-trips', 'loading-session', 'describe-step', 'server-loading'].map((name) => `features/warehouse/${name}.ts`),
  // Điều phối viên, quản lý: dòng của danh sách chuyến, tab trạng thái, "cần bạn xử lý"; điểm giao và hàng, lý do lỗi thời, tiến trình
  // của chi tiết chuyến; thứ tự điểm giao đang sắp mà chưa chốt (`stop-order-draft`)
  ...['trip-list', 'trip-summary', 'trip-packages', 'trip-detail', 'trip-progress', 'trip-dates', 'stop-order-draft'].map(
    (name) => `features/trips/${name}.ts`,
  ),
  // Số liệu chính của bảng điều khiển (quản lý công ty)
  ...['dashboard-summary', 'dashboard-period', 'trip-facts'].map((name) => `features/manager/${name}.ts`),
  // Giám sát: tóm tắt chuyến đang chạy (điểm kế tiếp, mức hạn xấu nhất, sự cố), bộ lọc, sự cố đã chuyển quản lý
  'features/monitoring/monitoring-view.ts',
  // Tìm bỏ dấu, so chữ, khoảng ngày của danh sách
  'lib/list-filter.ts',
  // Nhịp đọc lại giãn dần khi máy chủ lỗi liên tiếp, dừng sau năm lần (`refetchInterval`)
  'lib/polling.ts',
  // Chữ của hai ô vĩ độ / kinh độ → toạ độ, tìm địa danh mẫu — phần thuần của ô chọn toạ độ (bản web có thêm bản đồ)
  ...['coordinates', 'place-search'].map((name) => `components/map/${name}.ts`),
  // Phép chiếu đẳng cự cho hình vẽ tĩnh (hướng đặt kiện ở màn kho) và token nó đọc — ngoài trình duyệt `readToken` trả chuỗi rỗng
  'lib/isometric.ts',
  'lib/tokens.ts',
  // Màu định danh điểm giao và màu chữ tương phản trên từng màu
  'lib/stops.ts',
  // Ngày lịch `YYYY-MM-DD` (ngày chạy) → giữa trưa giờ máy, để ngày hiện đúng ở mọi múi giờ
  'lib/calendar-date.ts',
  // Trợ lý AI Lumo của tài xế và nhân viên kho: câu hỏi gợi ý theo vai trò, chữ của mô hình thành đoạn / danh sách, nhịp "đang trả lời" (thuần)
  ...['app-starters', 'assistant-text', 'assistant-pace'].map((name) => `features/marketing/assistant/${name}.ts`),
  'lib/i18n/types.ts',
  ...['assistant', 'dataErrors','issues', 'language', 'lookup', 'manager', 'monitoring', 'roles', 'serverWarehouse', 'status', 'trips', 'warehouse'].flatMap((branch) => [
    `lib/i18n/vi/${branch}.ts`,
    `lib/i18n/en/${branch}.ts`,
  ]),
  // Dò chữ tiếng Việt viết cứng ngoài từ điển (hàm thuần): test `lib/i18n/no-hardcoded-vietnamese.test.ts` của mobile dùng như bản web
  'lib/i18n/hardcoded-strings.ts',
  // Test: đưa chuyến của kho mẫu qua soạn, xếp, dỡ bằng đúng lối của app (mọi kiện qua đối chiếu), và chuyến hai thùng nhỏ dựng tay
  'test/trip-flow.ts',
  'test/mock-db-samples.ts',
]

/** Không chép: test, bench và phần chỉ chạy được trong trình duyệt. */
const SKIPPED_NAMES = [/\.test\.tsx?$/, /\.test-d\.ts$/, /\.bench\.ts$/, /^__snapshots__$/]
const SKIPPED_FILES = new Set([
  'services/optimization/index.ts',
  'services/optimization/create-service.ts',
  'services/optimization/WorkerOptimizationService.ts',
  'services/optimization/optimization.worker.ts',
  'services/optimization/worker-protocol.ts',
  'lib/mock-db/app-db.ts',
  'lib/mock-db/tab-sync.ts',
  'lib/mock-db/tab-sync-tables.ts',
])

/** File chép kèm một sửa đổi nhỏ, tất định: bỏ dòng xuất phần chỉ có ở trình duyệt. */
const TRANSFORMS = {
  'lib/mock-db/index.ts': (text) =>
    text
      .split('\n')
      .filter((line) => !line.includes("from './app-db'"))
      .join('\n'),
}

const slash = (path) => path.split('\\').join('/')
const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n')

function listFiles(dir, base = dir) {
  const found = []
  for (const name of readdirSync(dir)) {
    if (SKIPPED_NAMES.some((pattern) => pattern.test(name))) continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) found.push(...listFiles(full, base))
    else found.push(slash(relative(base, full)))
  }
  return found
}

/** Mọi file sẽ có ở mobile: đường dẫn (tính từ `src/`) → nội dung, xuống dòng kiểu LF. */
function plan() {
  const files = new Map()
  const fromWeb = (path) => {
    const text = read(join(WEB_SRC, path))
    files.set(path, TRANSFORMS[path]?.(text) ?? text)
  }
  for (const dir of MIRRORED_DIRS) {
    for (const file of listFiles(join(WEB_SRC, dir))) if (!SKIPPED_FILES.has(`${dir}/${file}`)) fromWeb(`${dir}/${file}`)
  }
  for (const path of MIRRORED_FILES) fromWeb(path)
  for (const path of existsSync(OVERRIDES) ? listFiles(OVERRIDES) : []) files.set(path, read(join(OVERRIDES, path)))
  files.set(EMBED_KEY, embedModule())
  return files
}

/** Bản nhúng khung 3D kho: mã chạy trong WebView (Chromium), không chạy trên Hermes — `assertRunsOnDevice` không xét. */
const EMBED_KEY = 'features/warehouse/viewer3d/position-embed.generated.ts'

// Hermes cất chuỗi có ký tự ngoài ASCII thành UTF-16 (gấp đôi số byte): đổi các ký tự đó (chữ tiếng Việt của từ điển) sang `\uXXXX` —
// cùng nghĩa trong mã JS — như scripts/vendor-maplibre.mjs
const toAscii = (code) => code.replace(/[^\x00-\x7f]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`)

/** Dựng bản nhúng ở repo web và trả nội dung file sinh; dừng hẳn khi không dựng được hay bản dựng không chèn thẳng vào trang được. */
function embedModule() {
  const webRoot = resolve(WEB_SRC, '..')
  try {
    execSync('pnpm build:embed', { cwd: webRoot, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 })
  } catch (error) {
    console.error(`Không dựng được bản nhúng khung 3D ở ${webRoot} (pnpm build:embed):`)
    console.error(`${error.stdout ?? ''}${error.stderr ?? ''}`)
    process.exit(1)
  }
  const out = join(webRoot, 'dist-embed')
  const js = toAscii(readFileSync(join(out, 'position-embed.js'), 'utf8'))
  const css = readFileSync(join(out, 'position-embed.css'), 'utf8')
  const problem = embedProblem(js, css)
  if (problem) {
    console.error(`Bản nhúng khung 3D không dùng được: ${problem}`)
    process.exit(1)
  }
  return [
    '// File sinh bởi pnpm sync:web — không sửa tay. Bản nhúng khung 3D kho của web (pnpm build:embed, src/embed/position).',
    `export const EMBED_JS = ${JSON.stringify(js)}`,
    `export const EMBED_CSS = ${JSON.stringify(css)}`,
    '',
  ].join('\n')
}

/** Mã đã đổi vẫn phải là JS hợp lệ; CSS phải sẵn là ASCII (`\uXXXX` không phải cách thoát của CSS); hai chuỗi chèn thẳng vào thẻ của trang. */
function embedProblem(js, css) {
  try {
    new vm.Script(js)
  } catch (error) {
    return `mã JS không hợp lệ (${error.message})`
  }
  if (/[^\x00-\x7f]/.test(css)) return 'CSS có ký tự ngoài ASCII'
  if ([js, css].some((code) => /<\/(script|style)/i.test(code))) return 'có thẻ đóng </script> hay </style> trong mã, không chèn thẳng được'
  return null
}

/**
 * Thứ bộ máy JavaScript của điện thoại (Hermes) không có và app không bù (`src/polyfills.ts`): code chép từ web dùng tới là app hỏng
 * trên máy, trong khi test trên Node vẫn xanh. Đo trên Android, bản APK của SDK 57.
 */
const UNSUPPORTED = /Object\.groupBy|Map\.groupBy|Array\.fromAsync|Intl\.(PluralRules|ListFormat|RelativeTimeFormat|Segmenter)/

function assertRunsOnDevice(files) {
  const offenders = [...files].flatMap(([path, text]) => {
    if (path === EMBED_KEY) return []
    const found = text.match(UNSUPPORTED)
    return found ? [`${path}: ${found[0]}`] : []
  })
  if (offenders.length === 0) return
  console.error('Code chép từ web dùng thứ điện thoại không có:')
  for (const offender of offenders) console.error(`  ${offender}`)
  console.error('Đổi cách viết ở bản web, hoặc thêm bản bù vào src/polyfills.ts rồi bỏ nó khỏi UNSUPPORTED.')
  process.exit(1)
}

/** Dấu của nội dung, không phụ thuộc kiểu xuống dòng của máy. */
function digest(files) {
  const hash = createHash('sha256')
  for (const path of [...files.keys()].sort()) hash.update(`${path}\n${files.get(path)}\n`)
  return hash.digest('hex')
}

// Không cần repo web: tính lại dấu từ chính file của mobile. Lệch nghĩa là có file trong danh sách đã bị sửa tay.
if (process.argv.includes('--verify')) {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
  const local = new Map(manifest.files.map((path) => [path, read(join(ROOT, 'src', path))]))
  assertRunsOnDevice(local)
  if (digest(local) === manifest.digest) {
    console.log(`File chép từ bản web còn nguyên: ${local.size} file.`)
    process.exit(0)
  }
  console.error('Có file chép từ bản web đã bị sửa ở mobile (danh sách: src/web-mirror.json). Sửa ở bản web rồi chạy `pnpm sync:web`.')
  process.exit(1)
}

if (!existsSync(WEB_SRC)) {
  console.error(`Không thấy mã nguồn bản web ở ${WEB_SRC}. Đặt biến WEB_SRC trỏ tới thư mục src của repo web.`)
  process.exit(1)
}

/** Nhánh, commit và số commit bản web còn thiếu so với nhánh theo dõi; `null` khi WEB_SRC không nằm trong repo git. */
function webRevision() {
  const git = (...args) => execFileSync('git', ['-C', WEB_SRC, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  try {
    const revision = { branch: git('rev-parse', '--abbrev-ref', 'HEAD'), head: git('rev-parse', '--short', 'HEAD'), behind: 0 }
    try {
      revision.behind = Number(git('rev-list', '--count', 'HEAD..@{u}'))
    } catch {
      // nhánh không theo dõi nhánh nào trên máy chủ (worktree của một việc): không so được
    }
    return revision
  } catch {
    return null
  }
}

const revision = webRevision()
if (revision) console.log(`Bản web: ${revision.branch} @ ${revision.head} (${WEB_SRC})`)
if (revision?.behind && !process.argv.includes('--check') && !process.argv.includes('--force')) {
  console.error(
    `Bản web ở ${WEB_SRC} chậm ${revision.behind} commit so với nhánh trên máy chủ. Kéo bản web về (git pull) hoặc đặt WEB_SRC tới bản mới; thêm --force để vẫn chép.`,
  )
  process.exit(1)
}

const files = plan()
assertRunsOnDevice(files)
const next = digest(files)

if (process.argv.includes('--check')) {
  const current = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : null
  if (current?.digest === next) {
    console.log(`Khớp bản web: ${files.size} file.`)
    process.exit(0)
  }
  console.error('Bản web đã đổi so với bản đang có ở mobile. Chạy `pnpm sync:web`, rồi lint, kiểm kiểu và test.')
  process.exit(1)
}

for (const dir of MIRRORED_DIRS) rmSync(join(ROOT, 'src', dir), { recursive: true, force: true })
for (const [path, text] of files) {
  const target = join(ROOT, 'src', path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, text)
}
const manifest = { syncedOn: new Date().toISOString().slice(0, 10), digest: next, files: [...files.keys()].sort() }
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`Đã chép ${files.size} file từ ${WEB_SRC}.`)
