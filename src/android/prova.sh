#!/bin/bash
# Prova do APK no emulador (.github/workflows/app-android.yml). Uso: prova.sh <versão da API>   grava fotos/*.png e fotos/registro.txt
# No emulador do Android 8 o WebView é de fábrica e antigo: ali a prova é a do aviso para atualizar, e o voltar fecha direto.
cd "$(dirname "$0")/../.."; export PATH=$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH; mkdir -p fotos; A=com.rupterya.jogo; ruim=0
emulator -avd prova -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 >fotos/emulador.txt 2>&1 &
timeout 240 adb wait-for-device || { echo 'FALHOU: o emulador não ligou'; tail -20 fotos/emulador.txt; exit 1; }
for i in $(seq 1 90); do [ "$(timeout 10 adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && break; sleep 3; done; echo "ligou em $SECONDS s"
foto(){ adb exec-out screencap -p >"fotos/$1.png"; echo "$1 $(adb shell dumpsys activity activities | grep -m1 -E 'mResumedActivity|topResumedActivity' | tr -d '\r')" | tee -a fotos/registro.txt; }
espera(){ [ "$1" = "$2" ] || { echo "FALHOU: $3 ($1)" | tee -a fotos/registro.txt; ruim=1; }; }
naFrente(){ adb shell dumpsys activity activities | grep -E 'mResumedActivity|topResumedActivity' | grep -c "$A" | sed 's/[1-9].*/1/'; }
adb shell settings put secure immersive_mode_confirmations confirmed; adb shell settings put global window_animation_scale 0; adb shell input keyevent 82
adb install src/web/baixar/rupterya.apk | tee -a fotos/registro.txt; adb logcat -c
adb shell am start -W -n $A/.Jogo | tee -a fotos/registro.txt; sleep 2; foto 1-abrindo; sleep 40; foto 2-aberto; espera "$(naFrente)" 1 'o jogo não ficou na frente'
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 6; foto 3-deitado
adb shell input tap 1200 500; sleep 3; foto 4-toque
adb shell input keyevent 4; sleep 3; adb shell input keyevent 4; sleep 3; foto 5-voltar; [ "$1" -lt 30 ] || espera "$(naFrente)" 1 'o voltar fechou sem perguntar'
adb shell am force-stop $A; adb shell svc wifi disable; adb shell svc data disable; sleep 4
adb shell am start -W -n $A/.Jogo >/dev/null; sleep 8; foto 6-sem-internet
adb shell svc wifi enable; adb shell svc data enable; sleep 45; foto 7-voltou
adb shell settings put system user_rotation 0; sleep 4; foto 8-em-pe
adb shell input keyevent 3; sleep 4; adb shell am start -n $A/.Jogo >/dev/null; sleep 4; foto 9-de-volta
adb logcat -d >fotos/logcat.txt; grep -E "FATAL EXCEPTION|AndroidRuntime: |chromium.*(ERROR|Uncaught)" fotos/logcat.txt | grep -E "$A|rupterya|FATAL|Uncaught" | head -20 | tee -a fotos/registro.txt
grep -q "FATAL EXCEPTION" fotos/logcat.txt && grep -A3 "FATAL EXCEPTION" fotos/logcat.txt | grep -q "$A" && { echo 'FALHOU: o aplicativo caiu' | tee -a fotos/registro.txt; ruim=1; }
timeout 20 adb emu kill >/dev/null 2>&1; kill %1 2>/dev/null; exit $ruim
