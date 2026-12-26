"""Color-grade existing authorized game sprites and overlay a subtle, genuine ASCII character raster.
Each frame preserves the original alpha mask, anatomy and composition; no geometry changes.
Run: python tools/ascii_viewmodel_art.py [assets directory] [preview path]
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
import sys
root=Path(__file__).resolve().parent.parent
assets=Path(sys.argv[1]) if len(sys.argv)>1 else root/'assets'
preview=Path(sys.argv[2]) if len(sys.argv)>2 else Path('/tmp/neon-v6-ascii-preview.png')
W,H=480,300
CELLW,CELLH=5,7
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',8)
ramp='.:;+=*#%@'
def render(im,id):
    p=np.array(im.convert('RGBA'),dtype=np.float32)
    rgb=p[:,:,:3];a=p[:,:,3]
    L=rgb@np.array([.2126,.7152,.0722])
    n=L/255
    # Keep existing photographic shading, but grade to the steel-indigo palette.
    yy,xx=np.mgrid[0:H,0:W]
    # Gentle cool side lighting in the shaded room, avoiding bright uniform overlays.
    cyan=np.clip(1-(xx-220)/260,0,1)*np.clip(1-yy/H,0,1)
    violet=np.clip((xx-200)/280,0,1)*(.75+.25*(yy/H))
    m=np.clip(n*1.08+.025,0,1)
    base=np.stack((m*180+violet*(9+20*n),m*190+cyan*(9+15*n),m*216+violet*(19+15*n)+cyan*6),axis=-1)
    # Preserve original warm/cool accents instead of erasing the material identity.
    base=base*.84+rgb*.16
    # Fine text raster with variable actual characters sized to the coarse world typography.
    mask=Image.new('L',(W,H));pen=ImageDraw.Draw(mask)
    colors=np.zeros_like(base)
    for y in range(0,H,CELLH):
      for x in range(0,W,CELLW):
        sl=np.s_[y:y+CELLH,x:x+CELLW]
        al=a[sl]/255
        if al.mean()<.20:continue
        lum=(L[sl]*al).sum()/max(1e-6,al.sum())
        # Most dark cloth shows punctuation, metal uses denser chars; slight stable variation prevents banding.
        idx=np.clip(int((lum/210)**.70*7.8)+((x*19+y*31)%11==1),0,8)
        char=ramp[idx]
        pen.text((x,y-1),char,font=font,fill=255)
        tint=np.array([132+violet[y,x]*48,148+cyan[y,x]*64,183+violet[y,x]*32+cyan[y,x]*16])
        light=np.clip((lum+45)/155,.26,1.24)
        colors[sl]=tint*light
    M=np.asarray(mask,dtype=np.float32)/255
    # Dimming between glyphs preserves the real folds, knuckle and decorative exterior shading.
    texture=base*(.80+.18*M[:,:,None]) + M[:,:,None]*colors*.68
    # Preserve brighter authentic specular edges and avoid a monochrome sticker look.
    texture=np.clip(texture,0,255).astype('uint8')
    return Image.fromarray(np.dstack((texture,a.astype('uint8'))),'RGBA')
sheet=Image.new('RGB',(W*3,H),(15,12,22))
for k,id in enumerate(('pistol','scattergun','carbine')):
    ref=Image.open(assets/f'{id}.webp').convert('RGBA')
    if ref.size!=(8*W,H):raise ValueError(f'Unexpected atlas {id}: {ref.size}')
    out=Image.new('RGBA',ref.size)
    for i in range(8):
      frame=render(ref.crop((i*W,0,(i+1)*W,H)),id)
      out.paste(frame,(i*W,0))
      if i==0:sheet.paste(frame,(k*W,0),frame)
    out.save(assets/f'{id}-ascii.webp',quality=76,method=6)
    ImageDraw.Draw(sheet).text((k*W+12,12),id,fill=(200,198,220))
sheet.save(preview)
