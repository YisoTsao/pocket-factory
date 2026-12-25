"""把 art-raw 的原圖整理成遊戲用圖集：public/a/*.webp 與 src/data/atlas.json"""
import json,os,glob,numpy as np
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; T=R+'art-raw/town/'; S=R+'art-raw/s/'; A=R+'public/a/'; os.makedirs(A,exist_ok=True); [os.remove(f) for f in glob.glob(A+'*')]
mt={}; [mt.update(json.load(open(f))) for f in sorted(glob.glob(T+'meta_[bp]*.json'),key=os.path.getmtime)]; ms=json.load(open(S+'meta_b.json'))
def soft(im):  # 影子調淡、偏藍綠
    a=np.asarray(im.convert('RGBA')).astype('f4')/255; al=a[...,3]; sh=(a[...,:3].max(-1)<.06)&(al<.97); o=a.copy(); o[...,3]=np.where(sh,np.clip(al-.07,0,1)*.62,al); o[sh,:3]=(.07,.20,.24); return Image.fromarray((o*255).round().astype('u1'))
def save(im,n,q=90): im.save(A+n,quality=q,method=4); print(n,im.size,os.path.getsize(A+n)//1024,'KB')
L=[]
def add(n,im,ax,ay): bb=im.getchannel('A').point(lambda v:255*(v>4)).getbbox(); L.append((n,im.crop(bb),ax-bb[0],ay-bb[1]))
for n,(w,h,ax,ay) in mt.items(): add(n,soft(Image.open(T+n+'.png')),ax,ay)
for n,(w,h,ax,ay) in ms.items():
    if n[:6] in('t_leaf','t_pine','t_pink') and n not in mt: add(n,soft(Image.open(S+n+'.png')),ax,ay)
IT=['ore','ingot','tube','gear','rubber','tire','bike','copper','wire','cabin']
for n in IT:
    im=Image.open(f'{T}it_{n}.png').convert('RGBA'); bb=im.getbbox(); s=max(bb[2]-bb[0],bb[3]-bb[1]); q=Image.new('RGBA',(s,s)); q.paste(im.crop(bb),((s-bb[2]+bb[0])//2,(s-bb[3]+bb[1])//2)); q=q.resize((96,96),Image.LANCZOS); q.save(A+f'i_{n}.webp',quality=92); add('i_'+n,q,48,48)
# 工具列縮圖：把樓層和屋頂疊起來
def comp(p,name):
    B=Image.new('RGBA',(900,900)); 
    for n,z in p: w,h,ax,ay=mt[n]; im=Image.open(T+n+'.png').convert('RGBA'); a=np.asarray(im).copy(); a[...,3][(a[...,:3].max(-1)<40)&(a[...,3]<200)]=0; B.alpha_composite(Image.fromarray(a),(int(450-ax),int(600-ay-z*78.4)))
    B=B.crop(B.getchannel('A').point(lambda v:255*(v>90)).getbbox()); B.thumbnail((150,120),Image.LANCZOS); B.save(A+f'u_{name}.webp',quality=92)
for k in('smelt','tube','gear','tire','bike','wire','cabin'): comp([(f'g_{k}',0),(f'r_{k}',1.02)],k)
comp([('g_h1',0),('r_h1',1.02)],'house'); comp([('mine_1',0)],'mine'); comp([('rubber_1',0)],'rubber'); comp([('copper_1',0)],'copper'); comp([('station',0),('stationT',0)],'station'); comp([('hall',0)],'hall')
L.sort(key=lambda t:-t[1].height); P=2048; pages=[]; fr={}
for n,im,ax,ay in L:
    w,h=im.width+4,im.height+4
    for pi,p in enumerate(pages):
        sh=next((s for s in p['s'] if s[2]+w<=P and h<=s[1]),None)
        if not sh and p['y']+h<=P: sh=[p['y'],h,0]; p['s'].append(sh); p['y']+=h
        if sh: break
    else: sh=[0,h,0]; pages.append(dict(im=Image.new('RGBA',(P,P)),s=[sh],y=h)); pi=len(pages)-1
    pages[pi]['im'].paste(im,(sh[2]+2,sh[0]+2)); fr[n]=[pi,sh[2]+2,sh[0]+2,im.width,im.height,round(ax,1),round(ay,1)]; sh[2]+=w
for i,p in enumerate(pages): save(p['im'].crop((0,0,P,p['y'])),f's{i}.webp',90)
Image.MAX_IMAGE_PIXELS=None; GW,GH=7680,4320; G=Image.new('RGB',(GW,GH)); e=.006
for u in(0,1): # 四塊底圖拼回一張
    for v in(0,1): q=Image.open(T+f'ground_q{u}{v}.png').convert('RGB'); G.paste(q,(0 if u==0 else GW-q.width,GH-q.height if v==0 else 0))
C=1080; tot=0
G.resize((1920,1080),Image.LANCZOS).save(A+'g.webp',quality=82)
for y in range(0,GH,C):
    for x in range(0,GW,C): f=A+f'g{x//C}_{y//C}.webp'; G.crop((max(0,x-1),max(0,y-1),min(GW,x+C+1),min(GH,y+C+1))).save(f,quality=84,method=4); tot+=os.path.getsize(f)
json.dump(dict(pages=len(pages),frames=fr,gw=GW,gh=GH,gc=C),open(R+'src/data/atlas.json','w'),separators=(',',':'))
print('ground',tot//1024,'KB; total MB',sum(os.path.getsize(f) for f in glob.glob(A+'*'))/1e6)
