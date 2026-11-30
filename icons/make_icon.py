from PIL import Image, ImageDraw, ImageFilter, ImageFont
import sys, os
S = 1024
out = sys.argv[1]
def lerp(a, b, t): return tuple(int(a[i] + (b[i]-a[i])*t) for i in range(3))
def hexc(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
# ombre background
bg = Image.new('RGB', (S, S))
stops = [(0, hexc('ff7f9f')), (.35, hexc('ffa3b5')), (.7, hexc('ffcfae')), (1, hexc('ffeccc'))]
px = bg.load()
for y in range(S):
    t = y / (S-1)
    for i in range(len(stops)-1):
        if stops[i][0] <= t <= stops[i+1][0]:
            k = (t-stops[i][0])/(stops[i+1][0]-stops[i][0]); c = lerp(stops[i][1], stops[i+1][1], k); break
    for x in range(S): px[x, y] = c
img = bg.convert('RGBA')
# soft sparkles in bg
sp = Image.new('RGBA', (S, S), (0,0,0,0)); d = ImageDraw.Draw(sp)
def sparkle(d, cx, cy, r, a):
    pts = []
    import math
    for i in range(8):
        rr = r if i % 2 == 0 else r*0.22
        ang = i/8*2*math.pi - math.pi/2
        pts.append((cx+math.cos(ang)*rr, cy+math.sin(ang)*rr))
    d.polygon(pts, fill=(255,255,255,a))
for (x,y,r,a) in [(150,170,46,230),(880,250,34,210),(860,860,40,200),(130,820,26,180),(560,90,20,170)]:
    sparkle(d,x,y,r,a)
img = Image.alpha_composite(img, sp)
# tile shadow
box = (192, 170, 832, 810)
sh = Image.new('RGBA', (S, S), (224,81,127,0)); ImageDraw.Draw(sh).rounded_rectangle((box[0]+10, box[1]+50, box[2]-10, box[3]+40), 170, fill=(224,81,127,120))
img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(36)))
# tile body with radial-ish gradient
tile = Image.new('RGBA', (S, S), (0,0,0,0))
mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rounded_rectangle(box, 170, fill=255)
grad = Image.new('RGBA', (S, S)); g = grad.load()
c0, c1, c2 = hexc('ffe8ef'), hexc('ffb3c8'), hexc('ff97b4')
for y in range(box[1], box[3]):
    for x in range(box[0], box[2]):
        dx = (x - (box[0]+180)) / 640; dy = (y - (box[1]+120)) / 640
        t = min(1, (dx*dx+dy*dy) ** .5 * 1.25)
        c = lerp(c0, c1, t/0.55) if t < .55 else lerp(c1, c2, (t-.55)/.45)
        g[x, y] = c + (255,)
tile.paste(grad, (0,0), mask)
# bottom jelly lip
lip = Image.new('RGBA', (S, S), (0,0,0,0)); ld = ImageDraw.Draw(lip)
ld.rounded_rectangle(box, 170, fill=(224,81,127,60))
inner = Image.new('L', (S, S), 0); ImageDraw.Draw(inner).rounded_rectangle((box[0], box[1], box[2], box[3]-34), 170, fill=255)
lip.putalpha(Image.composite(Image.new('L',(S,S),0), lip.getchannel('A'), inner))
tile = Image.alpha_composite(tile, lip)
img = Image.alpha_composite(img, tile)
# gloss
gl = Image.new('RGBA', (S, S), (255,255,255,0)); gd = ImageDraw.Draw(gl)
gd.ellipse((270, 215, 560, 335), fill=(255,255,255,190))
gd.ellipse((590, 255, 625, 290), fill=(255,255,255,230))
img = Image.alpha_composite(img, gl.filter(ImageFilter.GaussianBlur(5)))
# number
d = ImageDraw.Draw(img)
fp = None
for f in ['C:/Windows/Fonts/seguibl.ttf', 'C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf']:
    if os.path.exists(f): fp = f; break
font = ImageFont.truetype(fp, 360)
txt = '3'
bb = d.textbbox((0,0), txt, font=font); w = bb[2]-bb[0]
tx = S/2 - w/2 - bb[0]; ty = 250 - bb[1]
for off in range(1, 22, 2):
    d.text((tx, ty+off), txt, font=font, fill=hexc('e0517f'))
d.text((tx, ty), txt, font=font, fill=(255,255,255))
# face
fy = 690
d.ellipse((392-22, fy-30, 392+22, fy+30), fill=hexc('5b2a3f'))
d.ellipse((632-22, fy-30, 632+22, fy+30), fill=hexc('5b2a3f'))
d.ellipse((392-2, fy-22, 392+16, fy-4), fill='white'); d.ellipse((632-2, fy-22, 632+16, fy-4), fill='white')
bl = Image.new('RGBA', (S, S), (255,110,160,0)); ImageDraw.Draw(bl).ellipse((300, fy+12, 360, fy+46), fill=(255,110,160,140)); ImageDraw.Draw(bl).ellipse((664, fy+12, 724, fy+46), fill=(255,110,160,140))
img = Image.alpha_composite(img, bl.filter(ImageFilter.GaussianBlur(4)))
d = ImageDraw.Draw(img)
d.arc((470, fy-10, 512, fy+30), 0, 180, fill=hexc('5b2a3f'), width=12)
d.arc((512, fy-10, 554, fy+30), 0, 180, fill=hexc('5b2a3f'), width=12)
img = img.convert('RGB')
os.makedirs(out, exist_ok=True)
img.save(os.path.join(out, 'icon-master.png'))
for name, sz in [('apple-touch-icon.png', 180), ('icon-192.png', 192), ('icon-512.png', 512)]:
    img.resize((sz, sz), Image.LANCZOS).save(os.path.join(out, name))
print('ok')
