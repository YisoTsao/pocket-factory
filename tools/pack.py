"""把算好的原圖整理成遊戲用圖集：public/a/*.webp 與 src/data/atlas.json"""
import json,os,glob,sys,numpy as np
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; S=R+'art-raw/s/'; A=R+'public/a/'; os.makedirs(A,exist_ok=True)
mt=json.load(open(S+'meta_t.json')); mb=json.load(open(S+'meta_b.json'))
def soft(im):  # 影子調淡、偏藍綠
    a=np.asarray(im.convert('RGBA')).astype('f4')/255; al=a[...,3]; sh=(a[...,:3].max(-1)<.06)&(al<.97); o=a.copy(); o[...,3]=np.where(sh,np.clip(al-.07,0,1)*.62,al); o[sh,:3]=(.07,.20,.24); return Image.fromarray((o*255).round().astype('u1'))
def save(im,n,q=90): im.save(A+n,quality=q,method=4,exact=False); print(n,im.size,os.path.getsize(A+n)//1024,'KB')
# 輸送帶：12 列（直 0-3、左轉 0-3、右轉 0-3）× 8 格
B=Image.new('RGBA',(8*152,12*112))
for r,n in enumerate([f'{k}_{d}' for k in('belt','turnL','turnR') for d in range(4)]):
    for f in range(8): B.paste(Image.open(f'{S}{n}_{f}.png'),(f*152+2,r*112+1))
w,h,ax,ay=mt['belt_0_0']; save(B,'belts.webp',92)
IT=['oreI','oreC','coal','stone','ingot','cu','brick','plate','gear','wire','screw','chassis','sci1']; I=Image.new('RGBA',(512,512))
for k,n in enumerate(IT):
    im=Image.open(f'{S}it_{n}.png').convert('RGBA'); bb=im.getbbox(); s=max(bb[2]-bb[0],bb[3]-bb[1]); q=Image.new('RGBA',(s,s)); q.paste(im.crop(bb),((s-bb[2]+bb[0])//2,(s-bb[3]+bb[1])//2)); q=q.resize((108,108),Image.LANCZOS); I.paste(q,((k%4)*128+10,(k//4)*128+10))
    q.save(A+f'i_{n}.webp',quality=90)
save(I,'items.webp',92)
# 建築與樹石：裁邊後排進 2048 圖集
L=[]
for n,(w,h,ax,ay) in mb.items():
    im=soft(Image.open(S+n+'.png')); bb=im.getchannel('A').point(lambda v:255*(v>4)).getbbox(); L.append((n,im.crop(bb),ax-bb[0],ay-bb[1]))
    if n in('miner_0','furnace_0','press_0','mill_0','assembler_0','warehouse_0','split1_0','core_0'):
        a=np.asarray(im).copy(); a[...,3][(a[...,:3].max(-1)<70)&(a[...,3]<200)]=0; u=Image.fromarray(a); u=u.crop(u.getchannel('A').point(lambda v:255*(v>90)).getbbox()); u.thumbnail((120,104),Image.LANCZOS); u.save(A+f'u_{n[:-2]}.webp',quality=90)
u=Image.open(S+'belt_0_2.png').convert('RGBA'); u=u.crop(u.getbbox()); u.thumbnail((120,104)); u.save(A+'u_belt.webp',quality=90)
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
# 地形：菱形外緣漸層成同一種海色，和頁面背景接起來
def edge(im,x,y):
    X=np.abs((np.arange(1024)+x*1024+.5)-7680)/7680; Y=np.abs((np.arange(1024)+y*1024+.5)-4096)/3840; d=X[None]+Y[:,None]; k=np.maximum(np.clip((d-.88)/.045,0,1),np.clip(((np.arange(1024)+y*1024+.5-4096)/3840-.765)/.03,0,1)[:,None]); k=(k*k*(3-2*k))[...,None]
    if k.max()==0: return im
    return Image.fromarray((np.asarray(im)*(1-k)+np.array(sea)*k).round().astype('u1'))
D=R+'art-raw/terrain/'; CW,CH=15,8; sea=[]
for f in glob.glob(D+'*.png'):  # 取島外圍一圈的海水顏色
    x,y=map(int,os.path.basename(f)[:-4].split('_')); a=np.asarray(Image.open(f).convert('RGB'))[::16,::16]; X=np.abs(np.arange(0,1024,16)+x*1024-7680)/7680; Y=np.abs(np.arange(0,1024,16)+y*1024-4096)/3840; d=X[None]+Y[:,None]; sea.append(a[(d>.9)&(d<.96)])
sea=tuple(int(v) for v in np.median(np.concatenate(sea),0)); print('sea',sea); O=Image.new('RGB',(CW*256,CH*256)); O.paste(sea,(0,0,*O.size)); ch=[]
for y in range(CH):
    for x in range(CW):
        f=f'{D}{x}_{y}.png'
        if not os.path.exists(f): continue
        im=edge(Image.open(f),x,y); O.paste(im.resize((256,256),Image.BOX),(x*256,y*256))
        a=np.asarray(im.resize((64,64))).astype(int)
        if abs(a-np.array(sea)).max()<7: continue
        im.save(A+f't{x}_{y}.webp',quality=82,method=4); ch.append([x,y])
save(O,'map.webp',84); O.resize((480,256),Image.LANCZOS).save(A+'mini.webp',quality=86)
json.dump(dict(belt=[ax+2,ay+1],pages=len(pages),frames=fr,chunks=ch,sea=int('%02x%02x%02x'%sea,16)),open(R+'src/data/atlas.json','w'),separators=(',',':'))
print(len(ch),'chunks; total MB',sum(os.path.getsize(f) for f in glob.glob(A+'*'))/1e6)
