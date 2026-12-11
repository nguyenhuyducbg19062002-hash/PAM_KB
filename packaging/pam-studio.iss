; Bộ cài PAM Studio (Inno Setup 6). Dựng từ dist\PAM-Studio (make-package.mjs) → dist\PAM-Studio-Setup.exe
; Cài cho riêng người dùng (không cần quyền admin) vào %LOCALAPPDATA%\Programs\PAM-Studio; gỡ trong Settings → Apps.

#define AppName "PAM Studio"
#ifndef AppVersion
  #define AppVersion "2.0.0"
#endif
#define Src "..\dist\PAM-Studio"

[Setup]
AppId={{8D4F1A9E-3C2B-4E91-A72D-9C6E1B4F8D10}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=PAM Studio
DefaultDirName={localappdata}\Programs\PAM-Studio
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=PAM-Studio-Setup
SetupIconFile=files\icon.ico
UninstallDisplayIcon={app}\icon.ico
UninstallDisplayName={#AppName}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=no

[Tasks]
Name: "desktopicon"; Description: "Tạo lối tắt trên Desktop"; GroupDescription: "Lối tắt:"

[Files]
Source: "{#Src}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs; Excludes: "data\*"
; quy chuẩn mặc định: chỉ chép khi chưa có (cài lại / nâng cấp không ghi đè bộ quy chuẩn người dùng đã sửa)
Source: "{#Src}\data\rules.json"; DestDir: "{app}\data"; Flags: onlyifdoesntexist uninsneveruninstall
Source: "files\icon.ico"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#AppName}"; Filename: "{app}\tools\java\bin\javaw.exe"; Parameters: "-Dstudio.home=""{app}"" -jar ""{app}\app\pam-studio.jar"" --desktop"; WorkingDir: "{app}"; IconFilename: "{app}\icon.ico"
Name: "{group}\Đăng nhập Claude (lần đầu)"; Filename: "{app}\Dang-nhap-Claude.bat"; WorkingDir: "{app}"
Name: "{group}\Hướng dẫn sử dụng (PDF)"; Filename: "{app}\HuongDan-PAMStudio.pdf"
Name: "{group}\Hướng dẫn nhanh"; Filename: "{app}\HUONG-DAN-DONG-NGHIEP.md"
Name: "{group}\Gỡ cài đặt {#AppName}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\tools\java\bin\javaw.exe"; Parameters: "-Dstudio.home=""{app}"" -jar ""{app}\app\pam-studio.jar"" --desktop"; WorkingDir: "{app}"; IconFilename: "{app}\icon.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\Dang-nhap-Claude.bat"; Description: "Cài / đăng nhập Claude Code (bắt buộc lần đầu trên máy này)"; Flags: postinstall shellexec; Check: NeedClaude
Filename: "{app}\tools\java\bin\javaw.exe"; Parameters: "-Dstudio.home=""{app}"" -jar ""{app}\app\pam-studio.jar"" --desktop"; WorkingDir: "{app}"; Description: "Mở {#AppName}"; Flags: postinstall nowait skipifsilent; Check: not NeedClaude
Filename: "{app}\HuongDan-PAMStudio.pdf"; Description: "Mở hướng dẫn sử dụng (PDF)"; Flags: postinstall shellexec skipifsilent unchecked

[UninstallDelete]
Type: filesandordirs; Name: "{app}\engines"
Type: filesandordirs; Name: "{app}\tools"
Type: filesandordirs; Name: "{app}\app"

[Code]
function NeedClaude(): Boolean;
var p: String;
begin
  p := ExpandConstant('{%USERPROFILE}\.local\bin\claude.exe');
  Result := not FileExists(p)
    and not FileExists(ExpandConstant('{userappdata}\npm\node_modules\@anthropic-ai\claude-code\bin\claude.exe'))
    and (FileSearch('claude.exe', GetEnv('PATH')) = '');
end;

{ tắt app đang chạy từ thư mục cài (javaw của chính gói này) trước khi cài đè / gỡ }
procedure StopRunningApp();
var rc: Integer; dir: String;
begin
  dir := ExpandConstant('{app}');
  Exec('powershell.exe', '-NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name=''javaw.exe''\" | Where-Object { $_.ExecutablePath -like ''' + dir + '\*'' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; Wait-Process -Id $_.ProcessId -Timeout 20 -ErrorAction SilentlyContinue }"',
       '', SW_HIDE, ewWaitUntilTerminated, rc);
end;

{ Cài bản mới = xóa bản cũ trước (11/12/2026): file thừa của bản cũ (engine đã bỏ, jar .bak, thư mục backup-*) không còn sót lại trộn với bản mới.
  GIỮ NGUYÊN dữ liệu người dùng: thư mục data (dự án, kịch bản, sổ chi phí, cài đặt, quy chuẩn) và các phim trong engines\omni-flash-b
  (production-<phim> trừ production-template, input-*, output, work, inbox) — đúng những thứ make-package.mjs không đóng gói. }
function IsUserFilm(const name: String): Boolean;
var n: String;
begin
  n := Lowercase(name);
  Result := ((Pos('production-', n) = 1) and (n <> 'production-template'))
    or (Pos('input-', n) = 1) or (n = 'output') or (n = 'work') or (n = 'inbox');
end;

procedure DeleteEntry(const path: String; isDir: Boolean);
begin
  if isDir then DelTree(path, True, True, True) else DeleteFile(path);
end;

{ xóa mọi mục trong dir, trừ phim người dùng khi keepFilms }
procedure ClearDir(const dir: String; keepFilms: Boolean);
var fr: TFindRec;
begin
  if FindFirst(dir + '\*', fr) then
  try
    repeat
      if (fr.Name <> '.') and (fr.Name <> '..') then
        if not (keepFilms and IsUserFilm(fr.Name)) then
          DeleteEntry(dir + '\' + fr.Name, (fr.Attributes and FILE_ATTRIBUTE_DIRECTORY) <> 0);
    until not FindNext(fr);
  finally
    FindClose(fr);
  end;
end;

procedure RemoveOldVersion();
var app: String; fr: TFindRec;
begin
  app := ExpandConstant('{app}');
  if not FileExists(app + '\app\pam-studio.jar') then exit; { máy chưa cài: không có gì để xóa }
  Log('Xóa bản cũ trong ' + app + ' (giữ data\ và các phim)');
  DelTree(app + '\app', True, True, True);
  DelTree(app + '\tools', True, True, True);
  { engines: mọi thứ trừ omni-flash-b; trong omni-flash-b chỉ giữ các phim }
  if FindFirst(app + '\engines\*', fr) then
  try
    repeat
      if (fr.Name <> '.') and (fr.Name <> '..') and (CompareText(fr.Name, 'omni-flash-b') <> 0) then
        DeleteEntry(app + '\engines\' + fr.Name, (fr.Attributes and FILE_ATTRIBUTE_DIRECTORY) <> 0);
    until not FindNext(fr);
  finally
    FindClose(fr);
  end;
  if DirExists(app + '\engines\omni-flash-b') then ClearDir(app + '\engines\omni-flash-b', True);
  { thư mục backup-* (bản engine cũ do sync-install cất) và file lẻ của bản cũ ở thư mục gốc; data\ và trình gỡ cài đặt giữ nguyên }
  if FindFirst(app + '\*', fr) then
  try
    repeat
      if (fr.Name <> '.') and (fr.Name <> '..') then
        if (Pos('backup-', Lowercase(fr.Name)) = 1) and ((fr.Attributes and FILE_ATTRIBUTE_DIRECTORY) <> 0) then
          DelTree(app + '\' + fr.Name, True, True, True)
        else if ((fr.Attributes and FILE_ATTRIBUTE_DIRECTORY) = 0) and (Pos('unins', Lowercase(fr.Name)) <> 1) then
          DeleteFile(app + '\' + fr.Name);
    until not FindNext(fr);
  finally
    FindClose(fr);
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssInstall then
  begin
    StopRunningApp();
    Sleep(3000); { cho javaw và Edge của app nhả file (11/12: lần cài lúc app đang mở bị hủy giữa chừng vì file còn bị giữ) }
    RemoveOldVersion();
  end;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usUninstall then StopRunningApp();
  if CurUninstallStep = usPostUninstall then
    if DirExists(ExpandConstant('{app}\data')) then
      if SuppressibleMsgBox('Xóa luôn dữ liệu dự án (thư mục data: dự án, kịch bản, sổ chi phí, cài đặt)?' #13#10 +
                'Chọn No để giữ lại, cài lại app sẽ thấy đủ dự án cũ.', mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES then
        DelTree(ExpandConstant('{app}'), True, True, True);
end;
