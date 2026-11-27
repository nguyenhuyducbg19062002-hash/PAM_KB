; Bộ cài Script Studio 2 (Inno Setup 6). Dựng từ dist\Script-Studio-2 (make-package.mjs) → dist\Script-Studio-2-Setup.exe
; Cài cho riêng người dùng (không cần quyền admin) vào %LOCALAPPDATA%\Programs\Script-Studio-2; gỡ trong Settings → Apps.

#define AppName "Script Studio 2"
#ifndef AppVersion
  #define AppVersion "2.0.0"
#endif
#define Src "..\dist\Script-Studio-2"

[Setup]
AppId={{B7A2C5E1-5D2F-4C7B-9E41-2B6D0F3A9C22}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=Script Studio
DefaultDirName={localappdata}\Programs\Script-Studio-2
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=Script-Studio-2-Setup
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
Name: "{group}\{#AppName}"; Filename: "{app}\tools\java\bin\javaw.exe"; Parameters: "-Dstudio.home=""{app}"" -jar ""{app}\app\script-studio.jar"" --desktop"; WorkingDir: "{app}"; IconFilename: "{app}\icon.ico"
Name: "{group}\Đăng nhập Claude (lần đầu)"; Filename: "{app}\Dang-nhap-Claude.bat"; WorkingDir: "{app}"
Name: "{group}\Hướng dẫn sử dụng (PDF)"; Filename: "{app}\HuongDan-ScriptStudio2.pdf"
Name: "{group}\Hướng dẫn nhanh"; Filename: "{app}\HUONG-DAN-DONG-NGHIEP.md"
Name: "{group}\Gỡ cài đặt {#AppName}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\tools\java\bin\javaw.exe"; Parameters: "-Dstudio.home=""{app}"" -jar ""{app}\app\script-studio.jar"" --desktop"; WorkingDir: "{app}"; IconFilename: "{app}\icon.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\Dang-nhap-Claude.bat"; Description: "Cài / đăng nhập Claude Code (bắt buộc lần đầu trên máy này)"; Flags: postinstall shellexec; Check: NeedClaude
Filename: "{app}\tools\java\bin\javaw.exe"; Parameters: "-Dstudio.home=""{app}"" -jar ""{app}\app\script-studio.jar"" --desktop"; WorkingDir: "{app}"; Description: "Mở {#AppName}"; Flags: postinstall nowait skipifsilent; Check: not NeedClaude
Filename: "{app}\HuongDan-ScriptStudio2.pdf"; Description: "Mở hướng dẫn sử dụng (PDF)"; Flags: postinstall shellexec skipifsilent unchecked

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
  Exec('powershell.exe', '-NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name=''javaw.exe''\" | Where-Object { $_.ExecutablePath -like ''' + dir + '\*'' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"',
       '', SW_HIDE, ewWaitUntilTerminated, rc);
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssInstall then StopRunningApp();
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
