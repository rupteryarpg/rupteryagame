; Instalador do Rupterya para Windows: só para o usuário atual, sem pedir administrador. Montado por monta.cjs.
Unicode true
SetCompressor /SOLID lzma
!include "MUI2.nsh"
Name "Rupterya"
OutFile "${SAIDA}"
InstallDir "$LOCALAPPDATA\Programs\Rupterya"
RequestExecutionLevel user
BrandingText "Rupterya ${VERSAO}"
VIProductVersion "${VERSAO}.0"
VIAddVersionKey /LANG=1046 "ProductName" "Rupterya"
VIAddVersionKey /LANG=1046 "FileDescription" "Instalador do Rupterya"
VIAddVersionKey /LANG=1046 "FileVersion" "${VERSAO}"
VIAddVersionKey /LANG=1046 "ProductVersion" "${VERSAO}"
VIAddVersionKey /LANG=1046 "LegalCopyright" "Rupterya"
!define MUI_ICON "icone.ico"
!define MUI_UNICON "icone.ico"
!define MUI_ABORTWARNING
!define CHAVE "Software\Microsoft\Windows\CurrentVersion\Uninstall\Rupterya"
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Rupterya.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir o Rupterya agora"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"

Section
  nsExec::Exec 'taskkill /IM Rupterya.exe /F'
  Sleep 600
  SetOutPath "$INSTDIR"
  File /r "${PASTA}/*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortCut "$SMPROGRAMS\Rupterya.lnk" "$INSTDIR\Rupterya.exe"
  CreateShortCut "$DESKTOP\Rupterya.lnk" "$INSTDIR\Rupterya.exe"
  WriteRegStr HKCU "${CHAVE}" "DisplayName" "Rupterya"
  WriteRegStr HKCU "${CHAVE}" "DisplayVersion" "${VERSAO}"
  WriteRegStr HKCU "${CHAVE}" "Publisher" "Rupterya"
  WriteRegStr HKCU "${CHAVE}" "DisplayIcon" "$INSTDIR\Rupterya.exe"
  WriteRegStr HKCU "${CHAVE}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${CHAVE}" "NoModify" 1
  WriteRegDWORD HKCU "${CHAVE}" "NoRepair" 1
SectionEnd

; Tira o programa e os atalhos. A pasta só é apagada inteira se for mesmo a do Rupterya. O login guardado fica, para quem instalar de novo.
Section "Uninstall"
  nsExec::Exec 'taskkill /IM Rupterya.exe /F'
  Sleep 600
  IfFileExists "$INSTDIR\Rupterya.exe" 0 +2
  RMDir /r "$INSTDIR"
  Delete "$SMPROGRAMS\Rupterya.lnk"
  Delete "$DESKTOP\Rupterya.lnk"
  DeleteRegKey HKCU "${CHAVE}"
SectionEnd
