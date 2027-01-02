// Đóng gói PAM Studio để gửi đồng nghiệp: một thư mục chạy được ngay, không cần cài Java / Node / Python.
// Chạy bằng build-package.bat (sau build.bat). Kết quả: đúng 1 file dist/PAM-Studio-Setup.exe (không có Inno Setup: dist/PAM-Studio.zip)
// Chỉ còn cần: Windows + Edge (có sẵn) + Claude Code đăng nhập tài khoản riêng (Dang-nhap-Claude.bat tự cài nếu thiếu).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const OUT = path.join(ROOT, 'dist', 'PAM-Studio');
const JAVA_HOME = process.env.JAVA_HOME || (fs.existsSync('D:\\Dev\\Java\\bin\\jlink.exe') ? 'D:\\Dev\\Java' : 'D:\\IT\\JDK 17');
const log = (s) => console.log(s);

const jar = path.join(ROOT, 'backend', 'target', 'pam-studio.jar');
if (!fs.existsSync(jar)) { console.error('Chưa có backend/target/pam-studio.jar — chạy build.bat trước.'); process.exit(1); }
for (const t of ['node/node.exe', 'python/python.exe']) {
  if (!fs.existsSync(path.join(ROOT, 'tools', t))) { console.error('Thiếu tools/' + t); process.exit(1); }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'app'), { recursive: true });

log('1/5 app (jar)');
fs.copyFileSync(jar, path.join(OUT, 'app', 'pam-studio.jar'));

log('2/5 tools: node, python');
fs.cpSync(path.join(ROOT, 'tools', 'node'), path.join(OUT, 'tools', 'node'), { recursive: true });
fs.cpSync(path.join(ROOT, 'tools', 'python'), path.join(OUT, 'tools', 'python'), { recursive: true });

log('3/5 tools/java (jlink, Java 17 cắt gọn)');
execFileSync(path.join(JAVA_HOME, 'bin', 'jlink.exe'), [
  '--add-modules', 'java.se,jdk.crypto.ec,jdk.unsupported,jdk.zipfs,jdk.management,jdk.charsets,jdk.localedata,jdk.net',
  '--strip-debug', '--no-man-pages', '--no-header-files', '--compress=2',
  '--output', path.join(OUT, 'tools', 'java'),
], { stdio: 'inherit' });

log('4/5 engines (bỏ phim đã chạy: production-<phim>, input-*, work, output, inbox)');
const RUNTIME = /^(omni-flash-b[\\/](production-(?!template$)[^\\/]+|input-[^\\/]+|work|output|inbox)|seedance25(-happywan)?[\\/]films[\\/](?!README\.md$)[^\\/]+|micro-drama[\\/]runs[\\/](?!FINGERPRINTS\.md$)[^\\/]+)$/;
fs.cpSync(path.join(ROOT, 'engines'), path.join(OUT, 'engines'), {
  recursive: true,
  filter: (src) => !RUNTIME.test(path.relative(path.join(ROOT, 'engines'), src)),
});

log('5/5 data mẫu + file chạy + hướng dẫn');
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'data', 'rules.json'), path.join(OUT, 'data', 'rules.json'));
for (const f of ['PAM Studio.bat', 'Dang-nhap-Claude.bat', 'Cap-nhat-app.bat', 'HUONG-DAN-DONG-NGHIEP.md'])
  fs.copyFileSync(path.join(ROOT, 'packaging', 'files', f), path.join(OUT, f));
// hướng dẫn đầy đủ (PDF có ảnh giao diện) — dựng lại bằng docs/huong-dan/pdf.js khi giao diện đổi
const GUIDE = path.join(ROOT, 'docs', 'HuongDan-PAMStudio.pdf');
if (fs.existsSync(GUIDE)) fs.copyFileSync(GUIDE, path.join(OUT, 'HuongDan-PAMStudio.pdf'));
else log('  (chưa có docs/HuongDan-PAMStudio.pdf — bộ cài sẽ thiếu hướng dẫn PDF)');

// danh sách đủ file của bản này (cỡ <tab> đường dẫn): cập nhật xong don-ban-cu.ps1 đối chiếu rồi mới bỏ bản cũ. Ghi sau cùng; data/ là của người dùng nên không kê
const files = fs.readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
  .map((e) => path.join(e.parentPath, e.name)).filter((f) => !path.relative(OUT, f).startsWith('data' + path.sep));
fs.writeFileSync(path.join(OUT, 'app', 'danh-sach-file.txt'), files.map((f) => `${fs.statSync(f).size}\t${path.relative(OUT, f).replaceAll('\\', '/')}\n`).join(''));

// 23/12/2026 (người dùng: "PAM có 3 4 cái không biết cái nào … chỉ làm 1 file thôi"): kết quả cuối chỉ còn MỘT file trong dist/:
// PAM-Studio-Setup.exe (đã kèm hướng dẫn PDF, Start Menu → Hướng dẫn sử dụng). Máy không có Inno Setup thì một file PAM-Studio.zip.
// Thư mục dựng dist/PAM-Studio/ chỉ là nguyên liệu cho bộ cài, xóa khi xong.
const exe = path.join(ROOT, 'dist', 'PAM-Studio-Setup.exe');
const zip = path.join(ROOT, 'dist', 'PAM-Studio.zip');
for (const old of [exe, zip, path.join(ROOT, 'dist', 'PAM-Studio-Gui-cho-nguoi-dung.zip')]) fs.rmSync(old, { force: true });
fs.rmSync(path.join(ROOT, 'dist', 'Gui-cho-nguoi-dung'), { recursive: true, force: true });
const iscc = [
  path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Inno Setup 6', 'ISCC.exe'),
  'C:\\Program Files (x86)\\Inno Setup 6\\ISCC.exe',
  'C:\\Program Files\\Inno Setup 6\\ISCC.exe',
].find((p) => fs.existsSync(p));
let result;
if (iscc) {
  log('Dựng bộ cài .exe (Inno Setup)…');
  // số bản do CI đặt (PAM_VERSION, .github/workflows/release.yml) để app so khi tự cập nhật; build tay giữ số trong .iss
  const ver = /^\d+\.\d+\.\d+$/.test(process.env.PAM_VERSION || '') ? [`/DAppVersion=${process.env.PAM_VERSION}`] : [];
  execFileSync(iscc, ['/Q', ...ver, path.join(ROOT, 'packaging', 'pam-studio.iss')], { stdio: 'inherit' });
  result = exe;
} else {
  log('Không thấy Inno Setup 6 (ISCC.exe) — làm file zip giải nén chạy ngay.');
  execFileSync('powershell', ['-NoProfile', '-Command',
    `Compress-Archive -Path '${OUT.replace(/'/g, "''")}' -DestinationPath '${zip.replace(/'/g, "''")}' -CompressionLevel Optimal`], { stdio: 'inherit' });
  result = zip;
}
fs.rmSync(OUT, { recursive: true, force: true });
log(`Xong — gửi người dùng đúng 1 file: ${result} (${(fs.statSync(result).size / 1048576).toFixed(0)} MB)`);
