#!/bin/bash
# En un emulador: instala Anterior.apk, pulsa «Actualizar» y comprueba que queda la versión nueva abierta.
P=com.unimando
NUEVA=$(python3 -c 'import json;print(json.load(open("Unimando-version.json"))["version"])')
for _ in $(seq 40); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && break; sleep 2; done
adb shell input keyevent KEYCODE_WAKEUP; adb shell wm dismiss-keyguard
adb shell settings put global hide_error_dialogs 1

# toca <textos exactos separados por |> [intentos]: lo busca en pantalla
toca() {
  for _ in $(seq ${2:-15}); do
    adb exec-out uiautomator dump /dev/tty > p.xml 2>/dev/null
    XY=$(python3 - "$1" <<'Y'
import re,sys
for n in re.findall(r"<node [^>]*>", open("p.xml", errors="ignore").read()):
    if re.search(r'text="(%s)"' % sys.argv[1], n, re.I):
        a, b, c, d = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n).groups())
        print((a + c) // 2, (b + d) // 2)
        break
Y
)
    [ -n "$XY" ] && { adb shell input tap $XY; echo "toca «$1»"; return 0; }
    sleep 2
  done
  echo "no aparece «$1»"; grep -o 'text="[^"]\+"' p.xml | head -40; return 1
}
version() { adb shell dumpsys package $P | tr -d '\r' | sed -n 's/^ *versionName=//p' | head -1; }

probar() { # $1: opciones de instalación
  adb uninstall $P > /dev/null 2>&1
  adb install $1 Anterior.apk || return 1
  adb shell pm grant $P android.permission.POST_NOTIFICATIONS
  adb shell dumpsys deviceidle whitelist +$P > /dev/null
  adb shell appops set $P REQUEST_INSTALL_PACKAGES allow
  adb logcat -c
  echo "antes: $(version)"
  adb shell am start -W -n $P/.MainActivity > /dev/null
  toca Actualizar || return 1
  for _ in $(seq 12); do
    [ "$(version)" = "$NUEVA" ] && break
    toca "Update|Install" 1 > t.txt && { echo "Android pidió confirmar"; sleep 5; }
    sleep 2
  done
  echo "después: $(version)"
  [ "$(version)" = "$NUEVA" ] || return 1
  for _ in $(seq 15); do adb shell pidof $P > /dev/null && break; sleep 1; done
  adb shell dumpsys activity services $P | grep -q 'isForeground=true' || { echo "el servicio no volvió"; return 1; }
  echo "bien: abierta de nuevo en segundo plano"
}
R=0
echo "== instalada desde fuera"; probar "" || R=1
adb logcat -d -s Unimando:V AndroidRuntime:E | tail -25
echo "== instalada antes por Unimando"; probar "-i $P" || R=1
adb logcat -d -s Unimando:V AndroidRuntime:E | tail -25
exit $R
