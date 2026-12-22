#!/usr/bin/env python3
"""Builds dist/PKMN-Wallpaper-mac.zip: a universal (Apple silicon + Intel) app, ad-hoc signed.
Usage: python3 tools/build_mac.py          (needs macOS 13+ and the Xcode command line tools)"""
import os, shutil, subprocess, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME, BUNDLE_ID, VERSION = 'PKMN Wallpaper', 'com.pkmnwallpaper.app', '1.0.0'
app = os.path.join(root, 'build', NAME + '.app')
shutil.rmtree(os.path.join(root, 'build'), ignore_errors=True)
os.makedirs(app + '/Contents/MacOS'); os.makedirs(app + '/Contents/Resources')
res = app + '/Contents/Resources'
for folder in ['src', 'sprite-data']:
    d = os.path.join(root, folder)
    for f in sorted(os.listdir(d)):
        if f.endswith(('.js', '.html')): shutil.copy(os.path.join(d, f), res)
if not os.path.exists(res + '/sprites.js'): print('note: no sprite sheets in sprite-data/, so this build will show no Pokémon', file=sys.stderr)
shutil.copy(os.path.join(root, 'mac', 'AppIcon.icns'), res)
open(app + '/Contents/Info.plist', 'w').write(f'''<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>PKMNWallpaper</string>
<key>CFBundleIdentifier</key><string>{BUNDLE_ID}</string>
<key>CFBundleName</key><string>{NAME}</string>
<key>CFBundleIconFile</key><string>AppIcon</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>{VERSION}</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>LSUIElement</key><true/>
</dict></plist>''')
src = os.path.join(root, 'mac', 'main.swift'); parts = []
for arch in ['arm64', 'x86_64']:
    out = os.path.join(root, 'build', 'bin-' + arch)
    subprocess.run(['swiftc', '-O', '-target', arch + '-apple-macos13.0', src, '-o', out], check=True); parts.append(out)
subprocess.run(['lipo', '-create', '-output', app + '/Contents/MacOS/PKMNWallpaper'] + parts, check=True)
subprocess.run(['xattr', '-cr', app], check=True)   # drop Finder metadata, which codesign refuses
subprocess.run(['codesign', '--force', '--sign', '-', app], check=True)
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
zipf = os.path.join(root, 'dist', 'PKMN-Wallpaper-mac.zip')
if os.path.exists(zipf): os.remove(zipf)
subprocess.run(['ditto', '-c', '-k', '--keepParent', app, zipf], check=True)
print('built', zipf)
