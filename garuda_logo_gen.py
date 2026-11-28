#!/usr/bin/env python3
import base64
import subprocess

# Recreate the Garuda logo from the invoice photo:
# - Multiple sweeping curved strokes forming a bird/eagle silhouette
# - Colors: light sky blue to dark navy/black gradient
# - The strokes sweep from bottom-left up and to the right
# - Resembles feathers of a soaring Garuda (eagle)

svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 110" width="130" height="110">
  <defs>
    <linearGradient id="stroke1" x1="0%" y1="80%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#87CEEB;stop-opacity:1"/>
      <stop offset="100%" style="stop-color:#4682B4;stop-opacity:1"/>
    </linearGradient>
    <linearGradient id="stroke2" x1="0%" y1="80%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#5B9BD5;stop-opacity:1"/>
      <stop offset="100%" style="stop-color:#2255A4;stop-opacity:1"/>
    </linearGradient>
    <linearGradient id="stroke3" x1="0%" y1="80%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#2255A4;stop-opacity:1"/>
      <stop offset="100%" style="stop-color:#0A2060;stop-opacity:1"/>
    </linearGradient>
    <linearGradient id="stroke4" x1="0%" y1="80%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#0A2060;stop-opacity:1"/>
      <stop offset="100%" style="stop-color:#050E30;stop-opacity:1"/>
    </linearGradient>
  </defs>

  <!-- The Garuda logo: stacked sweeping feather/wing curves -->
  <!-- Each stroke is a curved line, stacked from bottom to top -->
  <!-- Bottom feather - widest, lightest blue -->
  <path d="M5,95 Q40,55 95,20 Q110,12 125,10" 
        stroke="url(#stroke1)" stroke-width="11" fill="none" 
        stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Second feather -->
  <path d="M5,80 Q38,50 90,22 Q106,15 122,13" 
        stroke="url(#stroke2)" stroke-width="10" fill="none" 
        stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Third feather - mid blue -->
  <path d="M5,65 Q35,42 86,24 Q102,18 118,16" 
        stroke="url(#stroke2)" stroke-width="9.5" fill="none" 
        stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Fourth feather -->
  <path d="M5,50 Q32,36 80,24 Q97,20 112,19" 
        stroke="url(#stroke3)" stroke-width="9" fill="none" 
        stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Fifth feather - darker -->
  <path d="M5,37 Q28,28 72,22 Q90,19 106,18" 
        stroke="url(#stroke3)" stroke-width="8.5" fill="none" 
        stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Sixth feather - very dark, uppermost -->
  <path d="M10,26 Q32,20 66,20 Q83,20 100,19" 
        stroke="url(#stroke4)" stroke-width="8" fill="none" 
        stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Top two strokes form the head/beak curve (narrower, darkest) -->
  <path d="M18,18 Q40,14 65,14 Q78,14 92,13" 
        stroke="#0A1840" stroke-width="7" fill="none" 
        stroke-linecap="round" stroke-linejoin="round"/>

  <path d="M28,12 Q48,8 70,9 Q80,9 88,8" 
        stroke="#050E30" stroke-width="6" fill="none" 
        stroke-linecap="round" stroke-linejoin="round"/>
</svg>'''

with open('/home/claude/billing-app/src/garuda-logo.svg', 'w') as f:
    f.write(svg)
print("SVG written")

result = subprocess.run(
    ['rsvg-convert', '-w', '260', '-h', '220',
     '-o', '/home/claude/billing-app/src/garuda-logo.png',
     '/home/claude/billing-app/src/garuda-logo.svg'],
    capture_output=True, text=True
)
print("rsvg-convert:", result.returncode, result.stderr)

import os
if os.path.exists('/home/claude/billing-app/src/garuda-logo.png'):
    with open('/home/claude/billing-app/src/garuda-logo.png', 'rb') as f:
        b64 = base64.b64encode(f.read()).decode()
    data_url = f"data:image/png;base64,{b64}"
    with open('/home/claude/billing-app/src/garuda-logo-b64.txt', 'w') as f:
        f.write(data_url)
    print(f"PNG base64 ready ({len(b64)} chars)")
