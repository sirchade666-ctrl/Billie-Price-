#!/bin/sh
# Builds a signed APK with Debian's Android tools only. Usage: KEY=/path/key.jks PASS=... android/build.sh out.apk
set -e
cd "$(dirname "$0")"; OUT=$(realpath "$1"); JAR=${JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}; T=$(mktemp -d)
mkdir -p "$T/assets" "$T/cls"; cp -r ../web "$T/assets/web"
aapt package -f -M AndroidManifest.xml -S res -A "$T/assets" -0 mp3 -0 webp -0 woff2 -I "$JAR" -F "$T/a.apk"
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d "$T/cls" src/com/tidebell/game/*.java 2>&1 | grep -v warning || true
dalvik-exchange --dex --min-sdk-version=24 --output="$T/classes.dex" "$T/cls"
(cd "$T" && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 "$T/a.apk" "$T/b.apk"
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias tidebell -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Tidebell" 2>/dev/null
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --out "$OUT" "$T/b.apk"
apksigner verify --verbose "$OUT" | grep -i "verif\|scheme"; rm -rf "$T"; ls -la "$OUT"
