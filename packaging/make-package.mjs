// Đóng gói PAM Studio để gửi đồng nghiệp: một thư mục chạy được ngay, không cần cài Java / Node / Python.
// Chạy bằng build-package.bat (sau build.bat). Kết quả: dist/PAM-Studio/ và dist/PAM-Studio.zip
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
const RUNTIME = /^(omni-flash-b[\\/](production-(?!template$)[^\\/]+|input-[^\\/]+|work|output|inbox)|seedance25[\\/]films[\\/](?!README\.md$)[^\\/]+)$/;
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

log('Nén zip…');
const zip = path.join(ROOT, 'dist', 'PAM-Studio.zip');
fs.rmSync(zip, { force: true });
execFileSync('powershell', ['-NoProfile', '-Command',
  `Compress-Archive -Path '${OUT.replace(/'/g, "''")}' -DestinationPath '${zip.replace(/'/g, "''")}' -CompressionLevel Optimal`], { stdio: 'inherit' });
const mb = (fs.statSync(zip).size / 1048576).toFixed(0);
log(`Xong: ${OUT}\n      ${zip} (${mb} MB)`);

// bộ cài .exe (Inno Setup 6) nếu máy có ISCC
const iscc = [
  path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Inno Setup 6', 'ISCC.exe'),
  'C:\\Program Files (x86)\\Inno Setup 6\\ISCC.exe',
  'C:\\Program Files\\Inno Setup 6\\ISCC.exe',
].find((p) => fs.existsSync(p));
const exe = path.join(ROOT, 'dist', 'PAM-Studio-Seedance-3D-Setup.exe');
if (!iscc) {
  log('Không thấy Inno Setup 6 (ISCC.exe) — bỏ qua bộ cài .exe; vẫn gửi được file zip.');
} else {
  log('Dựng bộ cài .exe (Inno Setup)…');
  execFileSync(iscc, ['/Q', path.join(ROOT, 'packaging', 'pam-studio.iss')], { stdio: 'inherit' });
  log(`      ${exe} (${(fs.statSync(exe).size / 1048576).toFixed(0)} MB)`);
}

// thư mục gửi người dùng: chỉ bộ cài + hướng dẫn (gửi cả thư mục hoặc file zip của nó)
const SEND = path.join(ROOT, 'dist', 'Gui-cho-nguoi-dung');
log('Thư mục gửi người dùng…');
fs.rmSync(SEND, { recursive: true, force: true });
fs.mkdirSync(SEND, { recursive: true });
if (iscc && fs.existsSync(exe)) fs.copyFileSync(exe, path.join(SEND, path.basename(exe)));
else fs.copyFileSync(zip, path.join(SEND, 'PAM-Studio.zip')); // không có bộ cài thì gửi bản giải nén chạy ngay
if (fs.existsSync(GUIDE)) fs.copyFileSync(GUIDE, path.join(SEND, 'HuongDan-PAMStudio.pdf'));
fs.copyFileSync(path.join(ROOT, 'packaging', 'files', 'DOC-TRUOC.txt'), path.join(SEND, 'DOC-TRUOC.txt'));
const sendZip = path.join(ROOT, 'dist', 'PAM-Studio-Gui-cho-nguoi-dung.zip');
fs.rmSync(sendZip, { force: true });
execFileSync('powershell', ['-NoProfile', '-Command',
  `Compress-Archive -Path '${SEND.replace(/'/g, "''")}\\*' -DestinationPath '${sendZip.replace(/'/g, "''")}' -CompressionLevel Optimal`], { stdio: 'inherit' });
for (const f of fs.readdirSync(SEND)) log(`      ${f} (${(fs.statSync(path.join(SEND, f)).size / 1048576).toFixed(1)} MB)`);
log(`Gửi người dùng: ${SEND}\n             hoặc ${sendZip} (${(fs.statSync(sendZip).size / 1048576).toFixed(0)} MB)`);
