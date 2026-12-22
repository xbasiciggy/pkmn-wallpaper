#!/usr/bin/env python3
"""Builds dist/PKMN-Wallpaper-windows.zip (64-bit Windows). Needs Node 18+; works from macOS, Linux or Windows.
Usage: python3 tools/build_windows.py"""
import glob, os, shutil, subprocess, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(root)
for d in ['build/win-app', 'build/win-out']: shutil.rmtree(d, ignore_errors=True)
os.makedirs('build/win-app'); os.makedirs('dist', exist_ok=True)
for pattern in ['src/*.js', 'src/*.html', 'sprite-data/*.js', 'windows/main.js', 'windows/package.json', 'windows/tray.png']:
    for f in glob.glob(pattern): shutil.copy(f, 'build/win-app')
if not os.path.exists('build/win-app/sprites.js'): print('note: no sprite sheets in sprite-data/, so this build will show no Pokémon', file=sys.stderr)
subprocess.run(['npx', '--yes', '@electron/packager', 'build/win-app', 'PKMN Wallpaper', '--electron-version=45.8.2', '--icon=windows/icon.ico', '--platform=win32', '--arch=x64', '--out=build/win-out', '--overwrite', '--no-prune'], check=True)
out = 'dist/PKMN-Wallpaper-windows'
shutil.make_archive(out, 'zip', 'build/win-out')
print('built', out + '.zip')
