// Đóng gói Script Studio 2 để gửi đồng nghiệp: một thư mục chạy được ngay, không cần cài Java / Node / Python.
// Chạy bằng build-package.bat (sau build.bat). Kết quả: dist/Script-Studio-2/ và dist/Script-Studio-2.zip
// Chỉ còn cần: Windows + Edge (có sẵn) + Claude Code đăng nhập tài khoản riêng (Dang-nhap-Claude.bat tự cài nếu thiếu).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const OUT = path.join(ROOT, 'dist', 'Script-Studio-2');
const JAVA_HOME = process.env.JAVA_HOME || 'D:\\Dev\\Java';
const log = (s) => console.log(s);

const jar = path.join(ROOT, 'backend', 'target', 'script-studio.jar');
if (!fs.existsSync(jar)) { console.error('Chưa có backend/target/script-studio.jar — chạy build.bat trước.'); process.exit(1); }
for (const t of ['node/node.exe', 'python/python.exe']) {
  if (!fs.existsSync(path.join(ROOT, 'tools', t))) { console.error('Thiếu tools/' + t); process.exit(1); }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'app'), { recursive: true });

log('1/5 app (jar)');
fs.copyFileSync(jar, path.join(OUT, 'app', 'script-studio.jar'));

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
const RUNTIME = /^omni-flash-b[\\/](production-(?!template$)[^\\/]+|input-[^\\/]+|work|output|inbox)$/;
fs.cpSync(path.join(ROOT, 'engines'), path.join(OUT, 'engines'), {
  recursive: true,
  filter: (src) => !RUNTIME.test(path.relative(path.join(ROOT, 'engines'), src)),
});

log('5/5 data mẫu + file chạy + hướng dẫn');
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'data', 'rules.json'), path.join(OUT, 'data', 'rules.json'));
for (const f of ['Script Studio 2.bat', 'Dang-nhap-Claude.bat', 'HUONG-DAN-DONG-NGHIEP.md'])
  fs.copyFileSync(path.join(ROOT, 'packaging', 'files', f), path.join(OUT, f));

log('Nén zip…');
const zip = path.join(ROOT, 'dist', 'Script-Studio-2.zip');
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
if (!iscc) {
  log('Không thấy Inno Setup 6 (ISCC.exe) — bỏ qua bộ cài .exe; vẫn gửi được file zip.');
} else {
  log('Dựng bộ cài .exe (Inno Setup)…');
  execFileSync(iscc, ['/Q', path.join(ROOT, 'packaging', 'script-studio-2.iss')], { stdio: 'inherit' });
  const exe = path.join(ROOT, 'dist', 'Script-Studio-2-Setup.exe');
  log(`      ${exe} (${(fs.statSync(exe).size / 1048576).toFixed(0)} MB)`);
}
