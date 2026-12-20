from PIL import Image, ImageDraw
import random, math, os
S=1024; navy=(10,26,74)
im=Image.new('RGB',(S,S),navy); d=ImageDraw.Draw(im,'RGBA')
# wood court vertical
x0,y0,x1,y1=170,90,854,934
random.seed(3)
wood=Image.new('RGB',(x1-x0,y1-y0),(214,168,110)); wd=ImageDraw.Draw(wood)
for yy in range(0,y1-y0,42):
    t=random.randint(-13,13)
    wd.rectangle([0,yy,x1-x0,yy+42],fill=(214+t,168+t,110+t))
    wd.line([0,yy,x1-x0,yy],fill=(172,127,77),width=3)
for _ in range(240):
    yy=random.randint(0,y1-y0); xx=random.randint(0,x1-x0)
    wd.line([xx,yy,xx+random.randint(40,180),yy],fill=(190,143,90),width=2)
mask=Image.new('L',(x1-x0,y1-y0),0); ImageDraw.Draw(mask).rounded_rectangle([0,0,x1-x0,y1-y0],radius=44,fill=255)
im.paste(wood,(x0,y0),mask); d=ImageDraw.Draw(im,'RGBA')
d.rounded_rectangle([x0-12,y0-12,x1+12,y1+12],radius=52,outline=(255,255,255),width=18)
white=(255,255,255)
d.rectangle([x0+36,y0+36,x1-36,y1-36],outline=white,width=9)
d.rectangle([412,y0+36,612,y0+300],outline=white,width=9)          # paint
d.ellipse([412,y0+200,612,y0+400],outline=white,width=9)           # FT circle
d.arc([212,y0-90,812,y0+510],start=18,end=162,fill=white,width=9) # 3pt arc
# hoop
d.rectangle([432,y0+62,592,y0+84],fill=white)
d.ellipse([466,y0+96,558,y0+150],outline=(230,81,0),width=13)
for i in range(-2,3):
    d.line([512+i*20,y0+142,512+i*11,y0+208],fill=white,width=6)
def player(cx,cy,color,dark,spread):
    d.ellipse([cx-62,cy+58,cx+62,cy+92],fill=(0,0,0,70))
    d.line([cx-38,cy,cx-spread,cy-58],fill=dark,width=30)
    d.line([cx+38,cy,cx+spread,cy-58],fill=dark,width=30)
    d.ellipse([cx-72,cy-72,cx+72,cy+72],fill=color,outline=white,width=9)
    d.ellipse([cx-36,cy-58,cx+36,cy+14],fill=(242,199,155))
    d.pieslice([cx-36,cy-58,cx+36,cy+14],180,360,fill=(38,50,56))
player(512,470,(229,57,53),(142,20,20),150)   # CPU defender, arms spread
player(430,730,(30,136,229),(13,71,161),86)   # you
# ball
bx,by,br=610,700,74
d.ellipse([bx-br,by-br,bx+br,by+br],fill=(239,108,0),outline=(78,38,0),width=7)
d.line([bx-br,by,bx+br,by],fill=(78,38,0),width=6)
d.line([bx,by-br,bx,by+br],fill=(78,38,0),width=6)
d.arc([bx-br,by-br,bx+br,by+br],start=55,end=125,fill=(78,38,0),width=6)
im.save('/home/hatch/workspace/the-basketball-android/icon-1024.png')
proj='/home/hatch/workspace/the-basketball-android'
im.resize((512,512),Image.LANCZOS).save(proj+'/store-icon-512.png')
sizes={'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}
for name,sz in sizes.items():
    base=f'{proj}/app/src/main/res/mipmap-{name}'
    im.resize((sz,sz),Image.LANCZOS).save(base+'/ic_launcher.png')
    round_im=Image.new('RGBA',(sz,sz),(0,0,0,0))
    m=Image.new('L',(sz,sz),0); ImageDraw.Draw(m).ellipse([0,0,sz,sz],fill=255)
    round_im.paste(im.resize((sz,sz),Image.LANCZOS),(0,0),m)
    round_im.save(base+'/ic_launcher_round.png')
fg=Image.new('RGBA',(432,432),(0,0,0,0))
fg.paste(im.resize((311,311),Image.LANCZOS),(60,60))
fg.save(proj+'/app/src/main/res/drawable-nodpi/ic_launcher_foreground.png')
print('icon ok')
