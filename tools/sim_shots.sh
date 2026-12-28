#!/bin/bash
set -u
APP="$1"; OUT="$2"; mkdir -p "$OUT"
BUNDLE=uk.co.mark1apps.daybook
URL=https://app.mymedicaldaybook.co.uk/
TABS="today meds chemo exercise vitals more"

xcrun simctl list devices available > "$OUT/devices.txt"
shot() { # shot UDID FILE: the default display; a device with two (the iPhone Duo) names them by number, so each is taken
  xcrun simctl io "$1" screenshot "$2" 2>"$OUT/err.txt" && return 0
  local ok=; for D in $(grep -oE -- '--display=[0-9]+' "$OUT/err.txt" | cut -d= -f2); do
    NAME_D=$(grep -E -- "--display=$D " "$OUT/err.txt" | grep -oE '[0-9]+x[0-9]+' | head -1)
    xcrun simctl io "$1" screenshot --display="$D" "${2%.png}-display$D-$NAME_D.png" 2>/dev/null && ok=1
  done
  [ "$ok" = 1 ] || echo "screenshot failed on $1: $(head -c 300 "$OUT/err.txt")"
}
pick() { grep -E "$1" "$OUT/devices.txt" | grep -v -i "ipad" | head -1 | sed -E 's/^ *(.*) \(([0-9A-F-]{36})\).*/\2|\1/'; }
DEVICES=$( { pick 'iPhone SE'; pick 'iPhone 1[0-9]e \('; pick 'iPhone 1[0-9] \('; pick 'Pro Max'; pick 'Duo'; } | grep -v '^$' | sort -u )
[ -n "${ONLY:-}" ] && DEVICES=$(echo "$DEVICES" | grep -i -E "$ONLY")
echo "Devices:"; echo "$DEVICES" | cut -d'|' -f2

echo "$DEVICES" | while IFS='|' read -r UDID NAME; do
  [ -z "$UDID" ] && continue
  SLUG=$(echo "$NAME" | tr 'A-Z ' 'a-z-' | sed 's/[^a-z0-9-]//g')
  xcrun simctl boot "$UDID" 2>/dev/null; xcrun simctl bootstatus "$UDID" -b >/dev/null
  xcrun simctl status_bar "$UDID" override --time 09:41 --batteryState charged --batteryLevel 100 --wifiBars 3 2>/dev/null
  xcrun simctl install "$UDID" "$APP"
  for START in 1 2 3 4 5 6; do
    [ $((START % 2)) = 1 ] && xcrun simctl ui "$UDID" appearance light || xcrun simctl ui "$UDID" appearance dark
    xcrun simctl launch "$UDID" "$BUNDLE"; sleep 12
    shot "$UDID" "$OUT/$SLUG-start$START-12s.png"; sleep 23
    shot "$UDID" "$OUT/$SLUG-start$START-35s.png"
    xcrun simctl spawn "$UDID" launchctl list | grep -c "$BUNDLE" | sed "s/^/start $START, app running: /"
    xcrun simctl terminate "$UDID" "$BUNDLE" 2>/dev/null; sleep 2
  done
  ls "$HOME/Library/Logs/DiagnosticReports" 2>/dev/null | sed 's/^/crash report: /'
  [ -n "${STARTS_ONLY:-}" ] && { xcrun simctl shutdown "$UDID"; continue; }
  for LOOK in light dark; do
    xcrun simctl ui "$UDID" appearance "$LOOK"
    xcrun simctl launch "$UDID" "$BUNDLE" >/dev/null; sleep 12
    shot "$UDID" "$OUT/$SLUG-$LOOK-app.png"
    xcrun simctl terminate "$UDID" "$BUNDLE" 2>/dev/null
    xcrun simctl openurl "$UDID" "${URL}?preview=cancer"; sleep 15 # Safari's first open, so the first picture is not its Start Page
    for TAB in $TABS; do
      xcrun simctl openurl "$UDID" "${URL}?preview=cancer&tab=$TAB"; sleep 10
      shot "$UDID" "$OUT/$SLUG-$LOOK-$TAB.png"
    done
    xcrun simctl terminate "$UDID" com.apple.mobilesafari 2>/dev/null
  done
  xcrun simctl ui "$UDID" appearance light
  for SIZE in extra-extra-extra-large accessibility-large accessibility-extra-extra-extra-large; do
    xcrun simctl ui "$UDID" content_size "$SIZE"
    xcrun simctl launch "$UDID" "$BUNDLE" >/dev/null; sleep 12
    shot "$UDID" "$OUT/$SLUG-text-$SIZE-app.png"
    xcrun simctl terminate "$UDID" "$BUNDLE" 2>/dev/null
    xcrun simctl openurl "$UDID" "${URL}?preview=cancer"; sleep 15
    for TAB in $TABS; do
      xcrun simctl openurl "$UDID" "${URL}?preview=cancer&tab=$TAB"; sleep 10
      shot "$UDID" "$OUT/$SLUG-text-$SIZE-$TAB.png"
    done
    xcrun simctl terminate "$UDID" com.apple.mobilesafari 2>/dev/null
  done
  xcrun simctl ui "$UDID" content_size large
  xcrun simctl shutdown "$UDID"
  echo "$NAME: done"
done
ls "$OUT" | grep -c png | sed 's/^/Screenshots: /'
