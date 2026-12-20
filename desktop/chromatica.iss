; Chromatica for Windows - per-user installer (no admin rights). build.py compiles it with:
;   iscc /DAppVersion=1.0.0 /DSourceDir=<dist\Chromatica> /DOutputDir=<dist> /DIconFile=<build\chromatica.ico> chromatica.iss
; Installs to %LOCALAPPDATA%\Programs\Chromatica, adds Chromatica to the Start menu (and optionally the desktop) and lists it
; in Settings > Apps. The window keeps its data (what you saved in it) in %LOCALAPPDATA%\Chromatica, which
; uninstalling leaves in place so a reinstall finds it again.

#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif
#ifndef SourceDir
  #define SourceDir "dist\Chromatica"
#endif
#ifndef OutputDir
  #define OutputDir "dist"
#endif
#ifndef IconFile
  #define IconFile "build\chromatica.ico"
#endif

[Setup]
AppId={{1082FD0F-48C8-5E80-BCE4-155BC5E811A6}
AppName=Chromatica
AppVersion={#AppVersion}
AppVerName=Chromatica {#AppVersion}
AppPublisher=Juwen Lie
AppPublisherURL=https://juw12.github.io/chromatica/
AppSupportURL=https://github.com/juw12/chromatica
DefaultDirName={autopf}\Chromatica
DisableDirPage=yes
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir={#OutputDir}
OutputBaseFilename=Chromatica-Windows-Setup
SetupIconFile={#IconFile}
UninstallDisplayIcon={app}\Chromatica.exe
UninstallDisplayName=Chromatica
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=no
SetupLogging=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "{#SourceDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{userprograms}\Chromatica"; Filename: "{app}\Chromatica.exe"; Comment: "A calm 3D story game: walk three story roads with companions"
Name: "{userdesktop}\Chromatica"; Filename: "{app}\Chromatica.exe"; Comment: "A calm 3D story game: walk three story roads with companions"; Tasks: desktopicon

[Run]
Filename: "{app}\Chromatica.exe"; Description: "{cm:LaunchProgram,Chromatica}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{app}\Chromatica.exe"; Parameters: "--stop"; Flags: runhidden waituntilterminated; RunOnceId: "StopChromatica"

[Code]
function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  ResultCode: Integer;
begin
  Result := '';
  { Updating: close an open Chromatica window first so its files can be replaced. }
  if FileExists(ExpandConstant('{app}\Chromatica.exe')) then
    Exec(ExpandConstant('{app}\Chromatica.exe'), '--stop', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  Attempt: Integer;
  Folder: String;
begin
  { Chromatica.exe ran from this folder a moment ago (--stop above, or a window that was just closed). Windows can
    hold its runtime files for a second or two after it ends, and they would stay behind. Try again for up to
    ten seconds. Only the app's own _internal folder is removed this way, never anything else in the folder;
    what a person saved is kept outside this folder and stays. }
  if CurUninstallStep <> usPostUninstall then
    Exit;
  Folder := ExpandConstant('{app}');
  for Attempt := 1 to 20 do
  begin
    if not DirExists(Folder) then
      Break;
    Sleep(500);
    DelTree(Folder + '\_internal', True, True, True);
    RemoveDir(Folder);
  end;
end;
