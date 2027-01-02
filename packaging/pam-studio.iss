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
; trang chọn thư mục chỉ hiện khi cài lần đầu hoặc khi bản đang cài nằm ở chỗ không chạy được (ShouldSkipPage)
DisableDirPage=no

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

{ đường dẫn đưa vào lệnh PowerShell bằng mã từng chữ: PowerShell coi cả nháy cong là dấu nháy, mọi cách viết trong dấu nháy đều có lúc hỏng }
function PsText(S: String): String;
var i: Integer;
begin
  Result := '';
  for i := 1 to Length(S) do Result := Result + ',' + IntToStr(Ord(S[i]));
  Delete(Result, 1, 1);
  Result := '(-join [char[]](' + Result + '))';
end;

{ tắt app đang chạy từ thư mục cài (và node / python / java con của nó) trước khi cài đè / gỡ }
procedure StopRunningApp(Home: String);
var rc: Integer;
begin
  Exec('powershell.exe', '-NoProfile -Command "$d = ' + PsText(Home + '\tools\') + '; Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($d, ''OrdinalIgnoreCase'') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"',
       '', SW_HIDE, ewWaitUntilTerminated, rc);
end;

function WideCharToMultiByte(CodePage, Flags: Cardinal; Text: String; Len: Integer; Out_: Cardinal; OutLen: Integer; DefaultChar: Cardinal; var Lost: Integer): Integer;
  external 'WideCharToMultiByte@kernel32.dll stdcall';
function GetACP(): Cardinal; external 'GetACP@kernel32.dll stdcall';

{ bản đang cài nằm ở thư mục mà bản mới không chạy được: cài sang chỗ khác và chép phim theo; '' = không phải trường hợp đó }
var OldDir: String;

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
  if Result <> '' then Result := Result + #13#10 + Dir;
end;

function KeepOldNote(): String;
begin
  Result := 'ĐỪNG gỡ bản cũ: gỡ bản cũ là mất phim trong đó.';
end;

{ chỗ gợi ý: thư mục mặc định, hoặc gốc ổ đĩa khi tên tài khoản Windows cũng có chữ không đọc được }
function GoodDir(): String;
begin
  Result := ExpandConstant('{localappdata}\Programs\PAM-Studio');
  if FolderProblem(Result) <> '' then Result := ExpandConstant('{sd}\PAM-Studio');
end;

procedure InitializeWizard();
var prev: String;
begin
  prev := RemoveBackslashUnlessRoot(WizardForm.PrevAppDir);
  if (prev <> '') and DirExists(prev) and (FolderProblem(prev) <> '') then OldDir := prev;
  if WizardSilent() or (FolderProblem(WizardDirValue()) = '') then exit;
  WizardForm.DirEdit.Text := GoodDir();
  if OldDir <> '' then
    SuppressibleMsgBox(FolderProblem(OldDir) + #13#10#13#10 + 'Bộ cài sẽ cài bản mới sang thư mục khác (trang sau, đã điền sẵn) rồi CHÉP phim và dự án sang đó. Thư mục cũ vẫn giữ nguyên.' + #13#10#13#10 +
      'App đang mở sẽ được đóng lại. ' + KeepOldNote(), mbInformation, MB_OK, IDOK);
end;

{ đang cập nhật ở thư mục bình thường thì không hỏi lại thư mục }
function ShouldSkipPage(PageID: Integer): Boolean;
begin
  Result := (PageID = wpSelectDir) and (WizardForm.PrevAppDir <> '') and DirExists(WizardForm.PrevAppDir) and (OldDir = '');
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var why: String;
begin
  Result := True;
  if (CurPageID <> wpSelectDir) or WizardSilent() then exit; { cài im lặng cũng gọi hàm này: để PrepareToInstall báo }
  why := FolderProblem(WizardDirValue());
  Result := why = '';
  if Result then exit;
  why := why + #13#10#13#10 + 'Hãy chọn thư mục tên không dấu, ví dụ ' + GoodDir() + '.';
  if OldDir <> '' then why := why + #13#10 + KeepOldNote();
  SuppressibleMsgBox(why, mbError, MB_OK, IDOK);
end;

{ bản cũ đang được giữ trong ban-cu-<giờ>, chưa biết bản mới chạy được không }
var OldVersionKept, Installing, NewVersionRuns: Boolean;

{ don-ban-cu.ps1: prepare / finish / restore / copy / moved; trả mã thoát (0 = xong) }
function SwapVersion(Phase: String): Integer;
var more: String; show: Integer;
begin
  more := '';
  show := SW_HIDE;
  if OldDir <> '' then more := ' -From "' + OldDir + '"';
  if (Phase = 'copy') and not WizardSilent() then show := SW_SHOWNORMAL; { phim có thể nhiều GB: cho thấy đang chép }
  ExtractTemporaryFile('don-ban-cu.ps1');
  if not Exec('powershell.exe', '-NoProfile -ExecutionPolicy Bypass -File "' + ExpandConstant('{tmp}\don-ban-cu.ps1') + '" -AppDir "' + ExpandConstant('{app}') + '" -Phase ' + Phase + more,
       '', show, ewWaitUntilTerminated, Result) then Result := 1;
end;

{ chép phim và data từ thư mục cũ sang thư mục vừa chọn; '' = đủ từng file }
function CopyFilms(): String;
var code: Integer;
begin
  repeat
    code := SwapVersion('copy');
    case code of
      0: Result := '';
      3: Result := 'Thư mục vừa chọn đã có phim hoặc dự án khác nên không chép đè. Chạy lại bộ cài và chọn một thư mục trống.';
      4: Result := 'Ổ đĩa của thư mục vừa chọn không đủ chỗ trống để chép phim sang. Dọn bớt, hoặc chạy lại bộ cài và chọn ổ khác.';
    else
      Result := 'Chưa chép đủ phim và dữ liệu sang thư mục mới (có file đang được chương trình khác dùng, hoặc không đọc được).';
    end;
    if code <> 0 then
      Result := Result + #13#10#13#10 + 'Phim và dự án vẫn còn nguyên ở:' + #13#10 + OldDir + #13#10 + KeepOldNote();
  until (code = 0) or (code = 3) or (SuppressibleMsgBox(Result + #13#10#13#10 + 'Thử chép lại?', mbError, MB_RETRYCANCEL, IDCANCEL) <> IDRETRY);
end;

{ cập nhật: dời mã bản cũ sang một bên rồi mới chép bản mới; data và phim đã chạy không bị đụng }
function PrepareToInstall(var NeedsRestart: Boolean): String;
var rc: Integer;
begin
  { cài im lặng / cập nhật không đi qua trang chọn thư mục }
  Result := FolderProblem(ExpandConstant('{app}'));
  if Result <> '' then begin
    if DirExists(ExpandConstant('{app}\app')) then Result := Result + #13#10 + 'Bản đang cài ở đó được giữ nguyên. ' + KeepOldNote();
    { app bản cũ gọi bộ cài im lặng: không hiện hộp này thì người dùng bấm Cập nhật mà không thấy gì }
    if IsRelaunch() then
      if MsgBox(Result + #13#10#13#10 + 'Mở bộ cài để chuyển sang thư mục khác và chép phim theo ngay bây giờ?', mbConfirmation, MB_YESNO) = IDYES then
        { bộ cài đang chạy giữ file của chính nó, mở lại ngay thì bị từ chối: đợi nó thoát }
        Exec('powershell.exe', '-NoProfile -Command "$f = ' + PsText(ExpandConstant('{srcexe}')) + '; foreach ($i in 1..40) { Start-Sleep -Milliseconds 500; try { Start-Process -FilePath $f -ErrorAction Stop; break } catch { } }"',
             ExpandConstant('{sys}'), SW_HIDE, ewNoWait, rc);
    exit;
  end;
  if OldDir <> '' then begin
    StopRunningApp(OldDir);
    Result := CopyFilms();
    if Result <> '' then exit;
  end;
  Installing := True;
  StopRunningApp(ExpandConstant('{app}'));
  if SwapVersion('prepare') = 0 then OldVersionKept := True
  else Result := 'Không thay được bản cũ: có file trong thư mục cài đang được chương trình khác dùng. Bản cũ vẫn còn nguyên. Khởi động lại máy rồi cài lại.';
end;

{ chép xong: bản mới chạy được thì bỏ bản cũ, không thì trả bản cũ về }
procedure FinishUpdate();
begin
  OldVersionKept := False;
  Installing := False;
  case SwapVersion('finish') of
    0: NewVersionRuns := True;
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

{ đã chuyển sang thư mục mới: từ đây khóa gỡ trong Windows trỏ tới bản mới, bộ gỡ cũ không dùng nữa }
procedure CurStepChanged(CurStep: TSetupStep);
begin
  if (CurStep <> ssPostInstall) or (OldDir = '') or not NewVersionRuns then exit;
  if not WizardIsTaskSelected('desktopicon') then DeleteFile(ExpandConstant('{autodesktop}\{#AppName}.lnk')); { lối tắt còn lại trỏ về bản cũ }
  if SwapVersion('moved') <> 0 then
    SuppressibleMsgBox('Đã chuyển xong, phim đã chép đủ. Thư mục cũ còn bộ gỡ của bản cũ, đừng chạy nó:' + #13#10 + OldDir, mbInformation, MB_OK, IDOK);
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usUninstall then StopRunningApp(ExpandConstant('{app}'));
  if CurUninstallStep = usPostUninstall then
    if DirExists(ExpandConstant('{app}\data')) then
      if SuppressibleMsgBox('Xóa luôn dữ liệu dự án (thư mục data: dự án, kịch bản, sổ chi phí, cài đặt)?' #13#10 +
                'Phim đã làm trong thư mục engines luôn được giữ lại.' #13#10 +
                'Chọn No để giữ lại, cài lại app sẽ thấy đủ dự án cũ.', mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES then
        DelTree(ExpandConstant('{app}\data'), True, True, True);
end;
