#!/usr/bin/env bash
# Compila os dois apps e publica em Releases.
set -euo pipefail
gradle -p android assembleDebug --no-daemon
S=android/app/build/outputs/apk
cp "$S/giu/debug/app-giu-debug.apk" moneya-giu.apk
cp "$S/geral/debug/app-geral-debug.apk" moneya.apk
gh release view app >/dev/null 2>&1 || gh release create app --title "MoneYA" --notes "MoneYA"
gh release edit app --title "MoneYA" --notes "moneya-giu.apk: o app da Giu. moneya.apk: o app de todo mundo."
gh release upload app moneya-giu.apk moneya.apk --clobber
gh release delete-asset app meu-dinheiro.apk -y 2>/dev/null || true
