#!/usr/bin/env node
/**
 * recolor-theme.mjs: chuyển MỌI màu xanh lá/emerald/teal viết cứng (mã hex, rgb/rgba) trong
 * src/ thành biến theme var(--brand-*), để đổi màu chủ đạo chỉ bằng <html data-theme="...">.
 *
 * Cách dùng (chạy ở thư mục frontend, nơi có package.json và thư mục src):
 *     node recolor-theme.mjs --dry     xem trước, KHÔNG ghi file
 *     node recolor-theme.mjs           ghi thật
 *
 * Nên git commit trước khi chạy để hoàn tác được: git checkout .
 * An toàn khi chạy lại nhiều lần (lần 2 sẽ báo 0 thay đổi).
 * Class Tailwind (bg-emerald-500, text-teal-300 ...) KHÔNG cần sửa: styles/theme.css đã gắn lại bảng màu.
 */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative, extname, sep } from 'node:path'

const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const rootArg = args.find((a) => a.startsWith('--dir='))
const SRC = rootArg ? rootArg.slice(6) : 'src'
const EXT = new Set(['.css', '.jsx', '.js', '.tsx', '.ts'])
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.git'])

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
const SCALES = {
  emerald: ['ecfdf5', 'd1fae5', 'a7f3d0', '6ee7b7', '34d399', '10b981', '059669', '047857', '065f46', '064e3b', '022c22'],
  green: ['f0fdf4', 'dcfce7', 'bbf7d0', '86efac', '4ade80', '22c55e', '16a34a', '15803d', '166534', '14532d', '052e16'],
  teal: ['f0fdfa', 'ccfbf1', '99f6e4', '5eead4', '2dd4bf', '14b8a6', '0d9488', '0f766e', '115e59', '134e4a', '042f2e'],
}
// mã hex → bậc thương hiệu
const EXACT = new Map()
for (const list of Object.values(SCALES)) list.forEach((hex, i) => EXACT.set(hex, `var(--brand-${STEPS[i]})`))
// xanh lá kiểu cũ/Material thường gặp
for (const [hex, step] of [['2e7d32', 700], ['1b5e20', 900], ['388e3c', 600], ['4caf50', 500], ['66bb6a', 400], ['a5d6a7', 200], ['e8f5e9', 50]]) EXACT.set(hex, `var(--brand-${step})`)
// chữ đậm đặt trên nền emerald (#041f17) → màu chữ theo theme
EXACT.set('041f17', 'var(--brand-ink)')

const SLATE = { 50: 'f8fafc', 100: 'f1f5f9', 200: 'e2e8f0', 300: 'cbd5e1', 400: '94a3b8', 500: '64748b', 600: '475569', 700: '334155', 800: '1e293b', 900: '0f172a', 950: '020617' }
for (const [step, hex] of Object.entries(SLATE)) EXACT.set(hex, `var(--slate-${step})`)

function hexToRgb(h) {
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  const l = (max + min) / 2
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  let h
  if (max === r) h = ((g - b) / d) % 6
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return { h: (h * 60 + 360) % 360, s, l }
}
const EMERALD_L = SCALES.emerald.map((hex) => rgbToHsl(...hexToRgb(hex)).l)

// Màu xanh lá/teal chưa có trong bảng: ước lượng bậc theo độ sáng
function estimate(r, g, b) {
  const { h, s, l } = rgbToHsl(r, g, b)
  if (h < 138 || h > 178 || s < 0.25) return null
  let best = 0
  EMERALD_L.forEach((el, i) => { if (Math.abs(el - l) < Math.abs(EMERALD_L[best] - l)) best = i })
  return `var(--brand-${STEPS[best]})`
}
const SLATE_L = Object.entries(SLATE).map(([step, hex]) => [step, rgbToHsl(...hexToRgb(hex)).l])
// Xám/xanh-navy kiểu slate (nền tối, chữ xám) chưa có trong bảng: quy về bậc slate gần nhất theo độ sáng
function estimateNeutral(r, g, b) {
  const { h, s, l } = rgbToHsl(r, g, b)
  if (l > 0.985 || l < 0.012) return null // trắng/đen thuần: giữ nguyên
  const slateHue = h >= 195 && h <= 265
  if (!(s < 0.1 || (slateHue && s < 0.55))) return null
  let best = SLATE_L[0]
  for (const e of SLATE_L) if (Math.abs(e[1] - l) < Math.abs(best[1] - l)) best = e
  return `var(--slate-${best[0]})`
}
function brandFor(r, g, b) {
  const hex = [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
  if (EXACT.has(hex)) return { v: EXACT.get(hex), est: false }
  const e = estimate(r, g, b)
  if (e) return { v: e, est: true }
  const n = estimateNeutral(r, g, b)
  return n ? { v: n, est: true } : null
}
const withAlpha = (v, a) => (a >= 0.999 ? v : `color-mix(in srgb, ${v} ${Math.round(a * 1000) / 10}%, transparent)`)

const HEX_RE = /(?<![\w&#])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g
const RGB_RE = /rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+%?)\s*)?\)/g

const WHITE_A = /rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([\d.]+)\s*\)/g
// Trong .css: rgba(255,255,255,a) → lớp phủ theo --c-white; "color: #fff" → --c-white,
// trừ khi cùng khối có nền thương hiệu (nút) thì giữ trắng.
function whiteCss(text, stats) {
  let out = text.replace(WHITE_A, (m, a) => { stats.count++; return `color-mix(in srgb, var(--c-white) ${Math.round(parseFloat(a) * 1000) / 10}%, transparent)` })
  out = out.replace(/\{([^{}]*)\}/g, (blk, body) => {
    if (/background[^;]*(var\(--brand|gradient)/i.test(body)) return blk
    // nền là màu đặc khác (xanh dương, đỏ, cam...) thì chữ trắng phải giữ nguyên
    const bgm = body.match(/background(?:-color)?\s*:\s*([^;]+)/i)
    if (bgm && !/var\(--slate|var\(--c-white|transparent|inherit|none/i.test(bgm[1])) return blk
    const nb = body.replace(/(^|[;\s])color\s*:\s*(#fff(?:fff)?|white)\b/gi, (mm, pre) => { stats.count++; return `${pre}color: var(--c-white)` })
    return `{${nb}}`
  })
  return out
}

function transform(text, stats, file) {
  let out = text.replace(HEX_RE, (m, h) => {
    let a = 1
    let six = h
    if (h.length === 8) { a = parseInt(h.slice(6), 16) / 255; six = h.slice(0, 6) }
    const [r, g, b] = hexToRgb(six.toLowerCase())
    const hit = brandFor(r, g, b)
    if (!hit) return m
    stats.count++
    if (hit.est) stats.estimated.push(`${file}: ${m} → ${hit.v}`)
    return withAlpha(hit.v, a)
  })
  out = out.replace(RGB_RE, (m, r, g, b, al) => {
    const hit = brandFor(+r, +g, +b)
    if (!hit) return m
    let a = al === undefined ? 1 : al.endsWith('%') ? parseFloat(al) / 100 : parseFloat(al)
    if (Number.isNaN(a)) a = 1
    stats.count++
    if (hit.est) stats.estimated.push(`${file}: ${m} → ${hit.v}`)
    return withAlpha(hit.v, a)
  })
  if (file.endsWith('.css')) out = whiteCss(out, stats)
  return out
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) { if (!SKIP_DIRS.has(name)) yield* walk(p) }
    else if (EXT.has(extname(name))) yield p
  }
}

if (!existsSync(SRC)) {
  console.error(`Không thấy thư mục "${SRC}". Hãy chạy lệnh ở thư mục frontend (nơi có package.json), hoặc dùng --dir=đường_dẫn.`)
  process.exit(1)
}

let changedFiles = 0, total = 0
const estimated = []
const rows = []
for (const file of walk(SRC)) {
  const rel = relative('.', file)
  if (rel.split(sep).join('/').endsWith('styles/theme.css')) continue
  const before = readFileSync(file, 'utf8')
  const stats = { count: 0, estimated }
  const after = transform(before, stats, rel)
  if (after !== before) {
    changedFiles++; total += stats.count
    rows.push([rel, stats.count])
    if (!DRY) writeFileSync(file, after, 'utf8')
  }
}

// 1) index.css phải nạp theme.css ngay sau @import "tailwindcss"
const indexCss = join(SRC, 'index.css')
let importNote = ''
if (existsSync(indexCss)) {
  const css = readFileSync(indexCss, 'utf8')
  if (!/styles\/theme\.css/.test(css)) {
    const re = /(@import\s+["']tailwindcss["'];?[ \t]*\r?\n)/
    if (re.test(css)) {
      if (!DRY) writeFileSync(indexCss, css.replace(re, `$1@import "./styles/theme.css";\n`), 'utf8')
      importNote = (DRY ? 'Sẽ thêm' : 'Đã thêm') + '  @import "./styles/theme.css";  vào src/index.css.'
    } else {
      importNote = 'CẦN LÀM TAY: không thấy dòng  @import "tailwindcss";  trong src/index.css. Hãy thêm  @import "./styles/theme.css";  ngay dưới dòng import Tailwind.'
    }
  } else importNote = 'src/index.css đã nạp theme.css.'
} else importNote = 'CẦN LÀM TAY: không thấy src/index.css. Hãy import styles/theme.css sau khi import Tailwind.'

// 2) index.html: thêm data-theme mặc định nếu chưa có
let htmlNote = ''
if (existsSync('index.html')) {
  const html = readFileSync('index.html', 'utf8')
  if (!/<html[^>]*data-theme=/.test(html)) {
    if (!DRY) writeFileSync('index.html', html.replace(/<html(\s|>)/, '<html data-theme="sky"$1'), 'utf8')
    htmlNote = (DRY ? 'Sẽ thêm' : 'Đã thêm') + ' data-theme="sky" vào index.html (đổi thành violet | rose | amber | orange nếu muốn).'
  } else htmlNote = 'index.html đã có data-theme.'
}

console.log(DRY ? '=== CHẠY THỬ (không ghi file) ===' : '=== ĐÃ GHI FILE ===')
for (const [f, n] of rows) console.log(`  ${String(n).padStart(3)} chỗ  ${f}`)
console.log(`Tổng: ${total} màu ở ${changedFiles} file.`)
if (estimated.length) {
  console.log(`\nCó ${estimated.length} màu (xanh lá hoặc xám/navy) không nằm trong bảng chuẩn, đã quy về bậc gần nhất theo độ sáng. Xem lại nếu thấy lệch:`)
  for (const e of estimated) console.log('  ~ ' + e)
}
console.log('\n' + importNote)
if (htmlNote) console.log(htmlNote)
if (!existsSync(join(SRC, 'styles', 'theme.css'))) console.log('\nCẢNH BÁO: thiếu src/styles/theme.css. Hãy chép file theme.css vào đúng chỗ đó.')
