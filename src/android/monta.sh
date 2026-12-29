#!/bin/bash
# Monta ../web/baixar/rupterya.apk, assinado. Uso: src/android/monta.sh <chave.p12> <arquivo com a senha>
# Programas, do próprio Ubuntu: apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk-headless
# A chave não vai para o Git. Ela é a identidade do aplicativo: sem ela, nenhuma versão nova instala por cima da que já está no celular.
set -e; cd "$(dirname "$0")"; CHAVE=$(realpath "$1"); SENHA=$(realpath "$2"); KIT=/usr/lib/android-sdk/platforms/android-23/android.jar; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
NUMERO=1; VERSAO=$(sed -n 's/.*VERSAO = "\([^"]*\)".*/\1/p' java/com/rupterya/jogo/Jogo.java)
mkdir -p "$T/gen" "$T/falta" "$T/classes"
aapt package -f -m -J "$T/gen" -M AndroidManifest.xml -S res -I "$KIT" --min-sdk-version 24 --target-sdk-version 35 --version-code $NUMERO --version-name "$VERSAO" -0 arsc -F "$T/base.apk"
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$KIT" -d "$T/falta" falta/android/webkit/*.java
javac -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$KIT:$T/falta" -d "$T/classes" "$T"/gen/com/rupterya/jogo/R.java java/com/rupterya/jogo/*.java
dalvik-exchange --dex --min-sdk-version=24 --output="$T/classes.dex" "$T/classes"
(cd "$T" && aapt add base.apk classes.dex >/dev/null)
zipalign -f -p 4 "$T/base.apk" "$T/reto.apk"
mkdir -p ../web/baixar
apksigner sign --ks "$CHAVE" --ks-type PKCS12 --ks-key-alias rupterya --ks-pass "file:$SENHA" --min-sdk-version 24 --out ../web/baixar/rupterya.apk "$T/reto.apk"
rm -f ../web/baixar/rupterya.apk.idsig
apksigner verify --verbose --print-certs ../web/baixar/rupterya.apk | grep -E "Verified|SHA-256"
ls -l ../web/baixar/rupterya.apk
