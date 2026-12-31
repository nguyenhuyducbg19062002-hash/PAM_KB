; Bộ cài PAM Studio (Inno Setup 6). Dựng từ dist\PAM-Studio (make-package.mjs) → dist\PAM-Studio-Setup.exe
; Cài cho riêng người dùng (không cần quyền admin) vào %LOCALAPPDATA%\Programs\PAM-Studio; gỡ trong Settings → Apps.

#define AppName "PAM Studio"
#ifndef AppVersion
  #define AppVersion "2.5.0"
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
; dọn bản cũ khi cập nhật (giữ data\ và phim đã chạy) — chỉ giải nén tạm, không cài
Source: "files\don-ban-cu.ps1"; Flags: dontcopy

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
; tự cập nhật (UpdateService): app chạy bộ cài với /VERYSILENT /RELAUNCH — cài xong thì mở lại app
Filename: "{app}\tools\java\bin\javaw.exe"; Parameters: "-Dstudio.home=""{app}"" -jar ""{app}\app\pam-studio.jar"" --desktop"; WorkingDir: "{app}"; Flags: nowait; Check: IsRelaunch

[UninstallDelete]
Type: filesandordirs; Name: "{app}\engines"
Type: filesandordirs; Name: "{app}\tools"
Type: filesandordirs; Name: "{app}\app"

[Code]
function IsRelaunch(): Boolean;
begin
  Result := Pos('/RELAUNCH', UpperCase(GetCmdTail())) > 0;
end;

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
  Exec('powershell.exe', '-NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name=''javaw.exe''\" | Where-Object { $_.ExecutablePath -like ''' + dir + '\*'' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"',
       '', SW_HIDE, ewWaitUntilTerminated, rc);
end;

{ cập nhật: xóa bản cũ (mã app, tools, mã engine) rồi mới chép bản mới; giữ data\ và phim đã chạy }
procedure RemoveOldVersion();
var rc: Integer;
begin
  if not FileExists(ExpandConstant('{app}\app\pam-studio.jar')) then exit;
  ExtractTemporaryFile('don-ban-cu.ps1');
  Exec('powershell.exe', '-NoProfile -ExecutionPolicy Bypass -File "' + ExpandConstant('{tmp}\don-ban-cu.ps1') + '" -AppDir "' + ExpandConstant('{app}') + '"',
       '', SW_HIDE, ewWaitUntilTerminated, rc);
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssInstall then
  begin
    StopRunningApp();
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
