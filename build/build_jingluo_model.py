#!/usr/bin/env python3
"""Embed the local skin.glb (Acu361 / Z-Anatomy) into a JS string for offline WebView loading."""
import base64, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(ROOT, 'build', 'jingluo_skin.glb')
out = os.path.join(ROOT, 'app', 'www', 'jingluo_model.js')
b64 = base64.b64encode(open(src, 'rb').read()).decode('ascii')
with open(out, 'w', encoding='utf-8') as f:
    f.write('/* generated from build/jingluo_skin.glb — sources: Acu361 (CC BY-SA 4.0), Z-Anatomy / BodyParts3D */\n')
    f.write('window.JINGLUO_MODEL_B64="' + b64 + '";\n')
print('wrote', out, os.path.getsize(out), 'bytes')
