"""Dec 18 2026, Mohamed: the bottle of "Bouteille a la mer" must arrive cinematically rolling.
roll.mp4 is a Canva AI film (create-video, H3 Max, 9:16, 8 s, take 2 "rolls like a rolling pin, the gold ribbon
going under and back on top"; Canva video VAHeE5TTvMU, copy in /mnt/project-files/design/flowers-diversified/).
  ffmpeg -i roll2.mp4 -an -vf scale=540:-2 -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart roll.mp4
  first frame -> roll-poster.webp; last frame (-sseof -0.05) -> this script.
The bottle is cut with rembg BiRefNet (bottle_full.png); the outer cork (brown, right of the glass lip, x >= 672 in
the 768 x 1344 frame) goes to cork-end.webp on the full canvas and is inpainted out of view-end.webp.
Usage: python bottle_film.py last.png bottle_full.png out_dir"""
import sys
import numpy as np
import cv2

last_p, cut_p, out = sys.argv[1:4]
last = cv2.imread(last_p)
b = cv2.imread(cut_p, cv2.IMREAD_UNCHANGED)
a = b[..., 3]
hsv = cv2.cvtColor(b[..., :3], cv2.COLOR_BGR2HSV)
cork = (a > 100) & (hsv[..., 0] > 4) & (hsv[..., 0] < 26) & (hsv[..., 1] > 80) & (hsv[..., 2] > 40)
cork[:, :560] = False
cork = cv2.morphologyEx(cork.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(cork)
cork = lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
cork = cv2.dilate(cork.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & (a > 30)
cork[:, :672] = False
m = cv2.dilate(cork.astype(np.uint8) * 255, np.ones((7, 7), np.uint8))
cv2.imwrite(f"{out}/view-end.webp", cv2.inpaint(last, m, 9, cv2.INPAINT_TELEA), [cv2.IMWRITE_WEBP_QUALITY, 84])
ck = np.dstack([last, np.where(cork, 255, 0).astype(np.uint8)])
ck[..., 3] = cv2.GaussianBlur(ck[..., 3], (3, 3), 0)
cv2.imwrite(f"{out}/cork-end.webp", ck, [cv2.IMWRITE_WEBP_QUALITY, 90])
