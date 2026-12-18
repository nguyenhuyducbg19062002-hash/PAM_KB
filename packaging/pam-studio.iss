; Bá»™ cÃ i PAM Studio Seedance 3D (Inno Setup 6; AppId vÃ  thÆ° má»¥c riÃªng, cÃ i song song vá»›i PAM Studio cÅ©). Dá»±ng tá»« dist\PAM-Studio (make-package.mjs) â†’ dist\PAM-Studio-Setup.exe
; CÃ i cho riÃªng ngÆ°á»i dÃ¹ng (khÃ´ng cáº§n quyá»n admin) vÃ o %LOCALAPPDATA%\Programs\PAM-Studio; gá»¡ trong Settings â†’ Apps.

#define AppName "PAM Studio Seedance 3D"
#ifndef AppVersion
  #define AppVersion "2.4.1"
#endif
#define Src "..\dist\PAM-Studio"

[Setup]
AppId={{5B7C2E41-9A3D-4F6B-8E12-3D4C5A6B7E90}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=PAM Studio
DefaultDirName={localappdata}\Programs\PAM-Studio-Seedance-3D
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=PAM-Studio-Seedance-3D-Setup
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
Name: "desktopicon"; Description: "Táº¡o lá»‘i táº¯t trÃªn Desktop"; GroupDescription: "Lá»‘i táº¯t:"

[Files]
Source: "{#Src}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs; Excludes: "data\*"
; quy chuáº©n máº·c Ä‘á»‹nh: chá»‰ chÃ©p khi chÆ°a cÃ³ (cÃ i láº¡i / nÃ¢ng cáº¥p khÃ´ng ghi Ä‘Ã¨ bá»™ quy chuáº©n ngÆ°á»i dÃ¹ng Ä‘Ã£ sá»­a)
Source: "{#Src}\data\rules.json"; DestDir: "{app}\data"; Flags: onlyifdoesntexist uninsneveruninstall
Source: "files\icon.ico"; DestDir: "{app}"; Flags: ignoreversion
; dá»n báº£n cÅ© khi cáº­p nháº­t (giá»¯ data\ vÃ  phim Ä‘Ã£ cháº¡y) â€” chá»‰ giáº£i nÃ©n táº¡m, khÃ´ng cÃ i
Source: "files\don-ban-cu.ps1"; Flags: dontcopy

[Icons]
Name: "{group}\{#AppName}"; Filename: "{app}\tools\java\bin\javaw.exe"; Parameters: "-Dstudio.home=""{app}"" -jar ""{app}\app\pam-studio.jar"" --desktop"; WorkingDir: "{app}"; IconFilename: "{app}\icon.ico"
Name: "{group}\ÄÄƒng nháº­p Claude (láº§n Ä‘áº§u)"; Filename: "{app}\Dang-nhap-Claude.bat"; WorkingDir: "{app}"
Name: "{group}\HÆ°á»›ng dáº«n sá»­ dá»¥ng (PDF)"; Filename: "{app}\HuongDan-PAMStudio.pdf"
Name: "{group}\HÆ°á»›ng dáº«n nhanh"; Filename: "{app}\HUONG-DAN-DONG-NGHIEP.md"
Name: "{group}\Gá»¡ cÃ i Ä‘áº·t {#AppName}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\tools\java\bin\javaw.exe"; Parameters: "-Dstudio.home=""{app}"" -jar ""{app}\app\pam-studio.jar"" --desktop"; WorkingDir: "{app}"; IconFilename: "{app}\icon.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\Dang-nhap-Claude.bat"; Description: "CÃ i / Ä‘Äƒng nháº­p Claude Code (báº¯t buá»™c láº§n Ä‘áº§u trÃªn mÃ¡y nÃ y)"; Flags: postinstall shellexec; Check: NeedClaude
Filename: "{app}\tools\java\bin\javaw.exe"; Parameters: "-Dstudio.home=""{app}"" -jar ""{app}\app\pam-studio.jar"" --desktop"; WorkingDir: "{app}"; Description: "Má»Ÿ {#AppName}"; Flags: postinstall nowait skipifsilent; Check: not NeedClaude
Filename: "{app}\HuongDan-PAMStudio.pdf"; Description: "Má»Ÿ hÆ°á»›ng dáº«n sá»­ dá»¥ng (PDF)"; Flags: postinstall shellexec skipifsilent unchecked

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

{ táº¯t app Ä‘ang cháº¡y tá»« thÆ° má»¥c cÃ i (javaw cá»§a chÃ­nh gÃ³i nÃ y) trÆ°á»›c khi cÃ i Ä‘Ã¨ / gá»¡ }
procedure StopRunningApp();
var rc: Integer; dir: String;
begin
  dir := ExpandConstant('{app}');
  Exec('powershell.exe', '-NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name=''javaw.exe''\" | Where-Object { $_.ExecutablePath -like ''' + dir + '\*'' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"',
       '', SW_HIDE, ewWaitUntilTerminated, rc);
end;

{ cáº­p nháº­t: xÃ³a báº£n cÅ© (mÃ£ app, tools, mÃ£ engine) rá»“i má»›i chÃ©p báº£n má»›i; giá»¯ data\ vÃ  phim Ä‘Ã£ cháº¡y }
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
      if SuppressibleMsgBox('XÃ³a luÃ´n dá»¯ liá»‡u dá»± Ã¡n (thÆ° má»¥c data: dá»± Ã¡n, ká»‹ch báº£n, sá»• chi phÃ­, cÃ i Ä‘áº·t)?' #13#10 +
                'Chá»n No Ä‘á»ƒ giá»¯ láº¡i, cÃ i láº¡i app sáº½ tháº¥y Ä‘á»§ dá»± Ã¡n cÅ©.', mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES then
        DelTree(ExpandConstant('{app}'), True, True, True);
end;
