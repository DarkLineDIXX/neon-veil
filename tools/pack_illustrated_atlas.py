from PIL import Image
import sys
from pathlib import Path
source=Path(sys.argv[1])
destination=Path(sys.argv[2])
im=Image.open(source).convert("RGBA")
w,h=im.size
assert w%2==h%2==0
cells=[im.crop((x*w//2,y*h//2,(x+1)*w//2,(y+1)*h//2)) for y in range(2) for x in range(2)]
top=min(c.getchannel('A').point(lambda i:255 if i>30 else 0).getbbox()[1] for c in cells)-10
frames=[]
for c in cells:
    c=c.crop((0,top,c.width,c.height))
    c.thumbnail((480,300),Image.Resampling.LANCZOS)
    frame=Image.new('RGBA',(480,300))
    frame.paste(c,(480-c.width,300-c.height))
    frames.append(frame)
sheet=Image.new('RGBA',(3840,300))
for i,j in enumerate([0,0,1,1,2,2,3,3]):sheet.paste(frames[j],(i*480,0))
sheet.save(destination,'WEBP',quality=83,method=6)
print(destination, sheet.size, destination.stat().st_size)
