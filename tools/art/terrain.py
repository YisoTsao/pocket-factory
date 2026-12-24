"""把整張島算成地形底圖。用法：terrain.py 開始塊 結束塊；每塊 1024×1024，比例 64px／格寬。"""
import sys,time; from world import *; import bld, worldgen as W
from PIL import Image
RES=4; reset(); PAL=dict(snow=dict(g1='#EAF3F8',g2='#FFFFFF',g3='#D3E6F0',rock='#7F93A6',rock2='#A5B8C6'),desert=dict(g1='#E9C27A',g2='#F2D592',g3='#DDA862',rock='#C77B4E',rock2='#E0A069'),volcano=dict(g1='#6B5558',g2='#80666A',g3='#A07A6A',rock='#46383D',rock2='#6A4B48'),marsh=dict(g1='#5E8C8A',g2='#7BAE9B',g3='#8E7FC0',rock='#5C5488',rock2='#7E74B0'))
def biome(X,Y,H,c,n1,n2):
    chk=((np.floor(X)+np.floor(Y))%2); base=mix(C(GRASS['g1'])[None,None],C(GRASS['g2'])[None,None],ss(.38,.62,n1)); base=mix(base,C(GRASS['g3'])[None,None],ss(.56,.7,n2)*.55)
    for k,w in W.biome_w(X,Y).items():
        p=PAL[k]; q=mix(C(p['g1'])[None,None],C(p['g2'])[None,None],ss(.38,.62,n1)); q=mix(q,C(p['g3'])[None,None],ss(.56,.7,n2)*.55); base=mix(base,q,ss(.35,.65,w+(n2-.5)*.5))
    return base*(1+(chk-.5)*.085)[...,None]
OC=dict(iron='#A39C92',copper='#E5A26B',coal='#6A6470',stone='#E4DCC6')
E=126
pal=dict(GRASS); ter=terrain(W.hf,-E,E,-E,E,RES,pal,None,-.35,[(x,y,r+.6,OC[k]) for x,y,r,k in W.ORES],biome)
CACHE.update({('o_'+m):bld.ore(m,5) for m in('oreI','oreC','coal','conc')}); CACHE['r_rock']=bld.rockm('rock',3)
X,Y,z,ok,ore,lo=W.tiles(); R=random.Random(3); K={1:'o_oreI',2:'o_oreC',3:'o_coal',4:'o_conc'}
for j,i in zip(*np.nonzero(ore)):
    if R.random()<.8: put(K[ore[j,i]],X[j,i]+R.uniform(-.2,.2),Y[j,i]+R.uniform(-.2,.2),float(z[j,i])-.02,R.uniform(0,6),R.uniform(.7,1.05))
P=1024; PPU=64/2**.5; CW,CH=15,8   # 15360×8192，中心對齊
co=setup(P+32,P+32,(P+32)/PPU,(0,0,0),8,sun=3.7); sc=bpy.context.scene; sc.render.use_persistent_data=True; base=co.location.copy(); bpy.context.view_layer.update(); q=co.matrix_world.to_quaternion()
a,b=int(sys.argv[1]),int(sys.argv[2]); t=time.time()
for n in range(a,min(b,CW*CH)):
    cx,cy=n%CW,n//CW; mx=(cx+.5-CW/2)*P; my=(cy+.5-CH/2)*P  # 像素，y 向下
    if (abs(mx)-P/2)/7680+(abs(my)-P/2)/3840>.93: continue
    co.location=base+q@Vector((mx/PPU,-my/PPU,0)); f=f'/root/game/art-raw/terrain/{cx}_{cy}.png'; render(f); im=Image.open(f).convert('RGB').crop((16,16,16+P,16+P)); im.save(f); print('CH',cx,cy,round(time.time()-t),flush=True)
