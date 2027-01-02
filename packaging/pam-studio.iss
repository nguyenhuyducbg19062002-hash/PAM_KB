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
; mặc định Inno ghi NỐI vào sổ gỡ của bản đã cài: bản trước 01/2027 có lệnh xóa {app}\engines (phim của người dùng) và lệnh đó vẫn chạy khi gỡ bản mới
UninstallLogMode=overwrite

[Tasks]
Name: "desktopicon"; Description: "Tạo lối tắt trên Desktop"; GroupDescription: "Lối tắt:"

[Files]
Source: "{#Src}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs; Excludes: "data\*"
; quy chuẩn mặc định: chỉ chép khi chưa có (cài lại / nâng cấp không ghi đè bộ quy chuẩn người dùng đã sửa)
Source: "{#Src}\data\rules.json"; DestDir: "{app}\data"; Flags: onlyifdoesntexist uninsneveruninstall
; PHẢI là file chép cuối cùng: chép xong thì kiểm bản mới ngay (mục [Run] chạy trước ssPostInstall nên không đợi tới đó được)
Source: "files\icon.ico"; DestDir: "{app}"; Flags: ignoreversion; AfterInstall: FinishUpdate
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

; không có engines ở đây: trong đó có phim của người dùng; mã engine do bộ cài chép thì Inno tự gỡ theo sổ cài
[UninstallDelete]
Type: filesandordirs; Name: "{app}\tools"
Type: filesandordirs; Name: "{app}\app"
; lối tắt do lần cài trước tạo mà lần cập nhật này không chọn tạo lại thì không còn trong sổ gỡ
Type: files; Name: "{autodesktop}\{#AppName}.lnk"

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

{ tắt app đang chạy từ thư mục cài (và node / python / java con của nó) trước khi cài đè / gỡ }
procedure StopRunningApp();
var rc, i: Integer; dir, codes: String;
begin
  { đưa đường dẫn vào lệnh bằng mã từng chữ: PowerShell coi cả nháy cong là dấu nháy, mọi cách viết trong dấu nháy đều có lúc hỏng }
  dir := ExpandConstant('{app}\tools\');
  codes := '';
  for i := 1 to Length(dir) do codes := codes + ',' + IntToStr(Ord(dir[i]));
  Delete(codes, 1, 1);
  Exec('powershell.exe', '-NoProfile -Command "$d = -join [char[]](' + codes + '); Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($d, ''OrdinalIgnoreCase'') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"',
       '', SW_HIDE, ewWaitUntilTerminated, rc);
end;

function WideCharToMultiByte(CodePage, Flags: Cardinal; Text: String; Len: Integer; Out_: Cardinal; OutLen: Integer; DefaultChar: Cardinal; var Lost: Integer): Integer;
  external 'WideCharToMultiByte@kernel32.dll stdcall';
function GetACP(): Cardinal; external 'GetACP@kernel32.dll stdcall';

{ vì sao không đặt app ở thư mục này được; '' = được. Java nhận đường dẫn theo bảng mã của Windows: chữ ngoài bảng mã thì app không mở lên }
function FolderProblem(Dir: String): String;
var lost: Integer;
begin
  Result := '';
  lost := 0;
  if GetACP() <> 65001 then WideCharToMultiByte(0, $400, Dir, Length(Dir), 0, 0, 0, lost);
  if lost <> 0 then
    Result := 'App không chạy được ở thư mục này vì đường dẫn có chữ mà Windows trên máy không đọc được (thường là chữ tiếng Việt có dấu như ư, ở, Đ):'
  else if (Pos(') ', Dir) > 0) or (Pos('),', Dir) > 0) then
    Result := 'App không làm phim được ở thư mục này vì đường dẫn có dấu ngoặc ")" đứng trước dấu cách hoặc dấu phẩy:';
  if Result <> '' then Result := Result + #13#10 + Dir + #13#10#13#10 + 'Hãy chọn thư mục tên không dấu, ví dụ C:\PAM-Studio.';
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var why: String;
begin
  Result := True;
  if CurPageID <> wpSelectDir then exit;
  why := FolderProblem(WizardDirValue());
  Result := why = '';
  if not Result then SuppressibleMsgBox(why, mbError, MB_OK, IDOK);
end;

{ bản cũ đang được giữ trong ban-cu-<giờ>, chưa biết bản mới chạy được không }
var OldVersionKept, Installing: Boolean;

{ don-ban-cu.ps1: prepare / finish / restore; trả mã thoát (0 = xong) }
function SwapVersion(Phase: String): Integer;
begin
  ExtractTemporaryFile('don-ban-cu.ps1');
  if not Exec('powershell.exe', '-NoProfile -ExecutionPolicy Bypass -File "' + ExpandConstant('{tmp}\don-ban-cu.ps1') + '" -AppDir "' + ExpandConstant('{app}') + '" -Phase ' + Phase,
       '', SW_HIDE, ewWaitUntilTerminated, Result) then Result := 1;
end;

{ cập nhật: dời mã bản cũ sang một bên rồi mới chép bản mới; data và phim đã chạy không bị đụng }
function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  { cài im lặng / cập nhật không đi qua trang chọn thư mục }
  Result := FolderProblem(ExpandConstant('{app}'));
  if Result <> '' then begin
    if DirExists(ExpandConstant('{app}\app')) then Result := Result + #13#10 + 'Bản đang cài ở đó được giữ nguyên.';
    exit;
  end;
  Installing := True;
  StopRunningApp();
  if SwapVersion('prepare') = 0 then OldVersionKept := True
  else Result := 'Không thay được bản cũ: có file trong thư mục cài đang được chương trình khác dùng. Bản cũ vẫn còn nguyên. Khởi động lại máy rồi cài lại.';
end;

{ chép xong: bản mới chạy được thì bỏ bản cũ, không thì trả bản cũ về }
procedure FinishUpdate();
begin
  OldVersionKept := False;
  Installing := False;
  case SwapVersion('finish') of
    0: ;
    2: SuppressibleMsgBox('App không chạy được trên máy này: bộ cài thiếu file hoặc bị phần mềm diệt virus chặn. Tải lại bộ cài rồi cài lại.', mbError, MB_OK, IDOK);
  else
    SuppressibleMsgBox('Bản mới không chạy được trên máy này nên app đã trả lại bản cũ. Dự án và phim vẫn còn nguyên.', mbError, MB_OK, IDOK);
  end;
end;

{ bị hủy hoặc hỏng giữa chừng: trả bản cũ về; đang tự cập nhật thì mở lại app }
procedure DeinitializeSetup();
var rc: Integer;
begin
  if OldVersionKept then SwapVersion('restore');
  if Installing and IsRelaunch() then
    Exec(ExpandConstant('{app}\tools\java\bin\javaw.exe'), ExpandConstant('-Dstudio.home="{app}" -jar "{app}\app\pam-studio.jar" --desktop'), ExpandConstant('{app}'), SW_SHOW, ewNoWait, rc);
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usUninstall then StopRunningApp();
  if CurUninstallStep = usPostUninstall then
    if DirExists(ExpandConstant('{app}\data')) then
      if SuppressibleMsgBox('Xóa luôn dữ liệu dự án (thư mục data: dự án, kịch bản, sổ chi phí, cài đặt)?' #13#10 +
                'Phim đã làm trong thư mục engines luôn được giữ lại.' #13#10 +
                'Chọn No để giữ lại, cài lại app sẽ thấy đủ dự án cũ.', mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES then
        DelTree(ExpandConstant('{app}\data'), True, True, True);
end;
