#!/bin/bash
# Paket · iOS + Android projects on a Mac. Safe to run again: every step checks what is already done.
# Needs: Node 22+, Xcode 26+ (with its command line tools), CocoaPods or nothing (Capacitor 8 uses Swift
# Package Manager), and for Android: Android Studio.
set -euo pipefail
cd "$(dirname "$0")"

say(){ printf '\n\033[1;32m▸ %s\033[0m\n' "$1"; }
die(){ printf '\n\033[1;31m✕ %s\033[0m\n' "$1"; exit 1; }

command -v node >/dev/null || die "Node yok. https://nodejs.org adresinden Node 22 LTS kur, sonra tekrar çalıştır."
NODEV=$(node -p 'process.versions.node.split(".")[0]')
[ "$NODEV" -ge 22 ] || die "Node $NODEV kurulu; Capacitor 8 için Node 22 veya üstü gerekli."
command -v xcodebuild >/dev/null || die "Xcode bulunamadı. App Store'dan Xcode'u kur ve bir kez aç."

say "Paketler kuruluyor (npm install)"
npm install --no-fund --no-audit

say "Oyun dosyaları hazırlanıyor (www)"
node build-www.mjs

[ -d ios ] || { say "iOS projesi oluşturuluyor"; npx cap add ios; }
[ -d android ] || { say "Android projesi oluşturuluyor"; npx cap add android; }

say "İkon ve açılış ekranları üretiliyor"
npm run icons

say "iOS ayarları"
APPD=ios/App/App/AppDelegate.swift
if ! grep -q PaketViewController "$APPD"; then
  perl -0pi -e 's/^import Capacitor\n/import Capacitor\nimport GameKit\n/m' "$APPD"
  grep -v '^import GameKit' ios-extra/GameCenter.swift >> "$APPD"
fi
SB=ios/App/App/Base.lproj/Main.storyboard
perl -pi -e 's/customClass="CAPBridgeViewController" customModule="Capacitor"/customClass="PaketViewController" customModule="App" customModuleProvider="target"/' "$SB"
grep -q PaketViewController "$SB" || die "Main.storyboard güncellenemedi."

PL=ios/App/App/Info.plist
PB=/usr/libexec/PlistBuddy
setp(){ $PB -c "Delete :$1" "$PL" >/dev/null 2>&1 || true; $PB -c "Add :$1 $2 $3" "$PL"; }
setp CFBundleDisplayName string Paket
setp UIStatusBarHidden bool true
setp UIViewControllerBasedStatusBarAppearance bool true
setp UIRequiresFullScreen bool true
setp ITSAppUsesNonExemptEncryption bool false
for K in UISupportedInterfaceOrientations "UISupportedInterfaceOrientations~ipad"; do
  $PB -c "Delete :$K" "$PL" >/dev/null 2>&1 || true
  $PB -c "Add :$K array" "$PL"
  $PB -c "Add :$K:0 string UIInterfaceOrientationLandscapeRight" "$PL"
  $PB -c "Add :$K:1 string UIInterfaceOrientationLandscapeLeft" "$PL"
done
$PB -c "Delete :CFBundleLocalizations" "$PL" >/dev/null 2>&1 || true
$PB -c "Add :CFBundleLocalizations array" "$PL"
$PB -c "Add :CFBundleLocalizations:0 string tr" "$PL"
$PB -c "Add :CFBundleLocalizations:1 string en" "$PL"

# Game Center entitlement (the same as ticking "Game Center" under Signing & Capabilities)
ENT=ios/App/App/App.entitlements
if [ ! -f "$ENT" ]; then
cat > "$ENT" <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>com.apple.developer.game-center</key>
	<true/>
</dict>
</plist>
XML
fi
PBX=ios/App/App.xcodeproj/project.pbxproj
grep -q 'CODE_SIGN_ENTITLEMENTS = App/App.entitlements' "$PBX" || \
  perl -pi -e 's/(\s*)INFOPLIST_FILE = App\/Info.plist;/$1CODE_SIGN_ENTITLEMENTS = App\/App.entitlements;$1INFOPLIST_FILE = App\/Info.plist;/' "$PBX"
grep -q 'CODE_SIGN_ENTITLEMENTS = App/App.entitlements' "$PBX" || die "Xcode projesine Game Center eklenemedi; Xcode'da Signing & Capabilities → + Capability → Game Center ile ekle."

say "Android ayarları"
MAN=android/app/src/main/AndroidManifest.xml
grep -q 'screenOrientation' "$MAN" || perl -0pi -e 's/(<activity\b)/$1\n            android:screenOrientation="sensorLandscape"/' "$MAN"
MA=android/app/src/main/java/com/numanak/paket/MainActivity.java
mkdir -p "$(dirname "$MA")"
cat > "$MA" <<'JAVA'
package com.numanak.paket;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/* Paket plays full screen: status and navigation bars hide, a swipe from the edge shows them briefly. */
public class MainActivity extends BridgeActivity {
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    @Override
    public void onResume() {
        super.onResume();
        hideBars();
    }

    private void hideBars() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.hide(WindowInsetsCompat.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
JAVA

say "Senkronize ediliyor"
npx cap sync

say "Hazır."
cat <<'TXT'

Sıradaki adımlar:
  iOS     : npx cap open ios
            Xcode → App hedefi → Signing & Capabilities → Team: kendi hesabın
            iPhone'unu kabloyla bağla, üstten seç, ▶ ile dene.
            Yayın için: Product → Archive → Distribute App → App Store Connect.
  Android : npx cap open android
            Build → Generate Signed App Bundle → Android App Bundle (yeni bir anahtar oluştur
            ve .jks dosyasını ile şifresini güvenli bir yere yedekle).

Oyunu güncelledikten sonra yalnızca:  npm run sync
TXT
