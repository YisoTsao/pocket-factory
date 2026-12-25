"""機械小鎮精靈圖：樓層模組、屋頂、鎮公所、人車。用法 town_sprites.py b|p|i|all [名稱開頭]"""
import sys,json,os; from lib import *; import bld
reset(); bld.build_all(); H=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.normpath(H+'/../../art-raw/town')+'/'; os.makedirs(OUT,exist_ok=True)
M('roofT','#D9694A',.7,noise=.08); M('roofG','#3F8F80',.65,noise=.08); M('roofB','#4F7FA8',.65,noise=.07); M('roofY','#E8A93C',.65,noise=.07); M('roofP','#8C5B6E',.7,noise=.07)
M('wA','#FBEFD6',.7,noise=.03); M('wB','#F3D9B4',.7,noise=.04); M('wC','#CFE6DA',.7,noise=.03); M('wD','#F2C3A2',.7,noise=.04); M('wE','#DDE6EC',.7,noise=.03); M('wP','#E4CBD6',.7,noise=.03); M('wY','#F6DC9C',.7,noise=.03)
M('skin','#F2C39B',.7); M('timber','#8A5A36',.8); M('soil','#A8743F',.95,noise=.1); M('crop','#7DB84C',.9,noise=.1); M('lf','#4E9A4B',.85,noise=.12); M('lf2','#6FB553',.85,noise=.12); M('stoneL','#C9BEA6',.9,noise=.08)
R_=random.Random(4); PPU=128/2**.5; FH=.92; co=setup(100,100,1,(0,0,0),20,transparent=True,sun=3.9); sc=bpy.context.scene; bpy.context.view_layer.update(); base=co.location.copy(); q=co.matrix_world.to_quaternion(); meta={}
job=sys.argv[1]; only=sys.argv[2] if len(sys.argv)>2 else ''
g=B(); g.box(0,0,-.02,60,60,.02,'white',0); go=put(g.mesh('g'),0,0); go.is_shadow_catcher=True
def shot(objs,name,w,h,right=0,up=0,ppu=PPU):
    if not name.startswith(only): [bpy.data.objects.remove(o) for o in objs]; return
    sc.render.resolution_x=w; sc.render.resolution_y=h; co.data.ortho_scale=max(w,h)/ppu; co.location=base+q@Vector((right,up,0)); render(OUT+name+'.png'); meta[name]=[w,h,round(w/2-right*ppu,1),round(h/2+up*ppu,1)]
    for o in objs: bpy.data.objects.remove(o)
def ms(me,name,n,H,sh=True,rot=0,sc_=1): # n=佔地 H=高
    go.hide_render=not sh; ex=(H*.92+.3) if sh else .3; w=int((n*1.4142+.6+ex)*PPU); top=H*.866; h=int((n*.7071+.7+top)*PPU); shot([put(me,0,0,0,rot,sc_)],name,w,h,ex/2 if sh else 0,top/2)
_prism=B.prism
def tiled(b,x,y,z,sx,sy,h,mat,axis='X',over=0):
    # 雙斜屋頂加上一排排屋瓦、屋脊與封簷板
    _prism(b,x,y,z,sx,sy,h,mat,axis,over)
    if not mat.startswith('roof') or max(sx,sy)<.7: return
    a,c=(sx/2+over,sy/2+over) if axis=='X' else (sy/2+over,sx/2+over); L=math.hypot(c,h); n=max(3,round(L/.17)); th=math.atan2(h,c)
    for s in(-1,1):
        for i in range(n):
            t=(i+.5)/n; u=s*c*(1-t); v=h*t+.028; ln=2*a+.02
            if axis=='X': b.box(x,y+u,z+v-.02,ln,L/n*1.12,.04,mat,.012,tilt=('X',-s*th+s*.09))
            else: b.box(x+u,y,z+v-.02,L/n*1.12,ln,.04,mat,.012,tilt=('Y',s*th-s*.09))
        for e in(-1,1): # 封簷板
            P=[(x+e*(a+.01),y+s*c,z),(x+e*(a+.01),y,z+h+.02)] if axis=='X' else [(x+s*c,y+e*(a+.01),z),(x,y+e*(a+.01),z+h+.02)]; b.tube(P,.035,'white',6)
    b.tube([(x-a,y,z+h+.03),(x+a,y,z+h+.03)] if axis=='X' else [(x,y-a,z+h+.03),(x,y+a,z+h+.03)],.055,mat,8)
B.prism=tiled
def win(b,x,y,z,face,w=.26,h=.42,m='glassW',shut=None):
    if face=='y': b.box(x,y,z,w+.09,.05,h+.09,'white',.01); b.box(x,y-.02,z+.045,w,.05,h,m,.01); b.box(x,y-.04,z-.03,w+.16,.09,.05,'white',.01)
    else: b.box(x,y,z,.05,w+.09,h+.09,'white',.01); b.box(x+.02,y,z+.045,.05,w,h,m,.01); b.box(x+.04,y,z-.03,.09,w+.16,.05,'white',.01)
    if shut:
        for s in(-1,1):
            if face=='y': b.box(x+s*(w/2+.11),y-.02,z+.02,.1,.04,h+.05,shut,.01)
            else: b.box(x+.02,y+s*(w/2+.11),z+.02,.04,.1,h+.05,shut,.01)
def awn(b,x,y,z,L,m='red'):
    n=max(3,int(L/.22))
    for i in range(n): b.box(x+(i+.5)/n*L-L/2,y-.2,z,L/n,.46,.05,m if i%2==0 else 'white',.005,tilt=('X',.38))
def wheel(b,x,y,z,r,ax='X',m='dark',hub='must'):
    b.torus(x,y,z,r,r*.17,m,ax); b.cyl(x-(.03 if ax=='X' else 0),y+(.03 if ax=='Y' else 0),z,r*.2,.06,hub,ax,bev=0,seg=12)
    for k in range(4):
        a=k*PI/4; c,s=math.cos(a)*r*.9,math.sin(a)*r*.9; b.tube([(x,y+c,z+s),(x,y-c,z-s)] if ax=='X' else [(x+c,y,z+s),(x-c,y,z-s)],r*.045,'steel',5)
WALL=dict(smelt='brick',tube='wC',gear='wY',tire='wP',bike='wA',wire='wB',cabin='wA',h0='wA',h1='wD',h2='wC',h3='wE')
SHUT=dict(tube='teal',gear='mustD',tire='roofP',bike='red',wire='roofT',cabin='roofB',h0='roofT',h1='roofB',h2='mustD',h3='teal')
def emblem(b,k,x,z,s=1):  # 掛在右側牆面，認得出這層在做什麼
    if k=='gear': b.gear(x+.07,-.12*s,z+.42,.33,.1,'must','X',12); b.gear(x+.07,.36*s,z+.62,.19,.1,'copper','X',8)
    if k=='tire': b.torus(x+.08,-.2*s,z+.38,.25,.085,'rubber','X'); b.torus(x+.12,.28*s,z+.36,.23,.08,'rubber','X')
    if k=='tube': [b.cyl(x+.06+.09*(j%2),0,z+.2+.13*j,.06,1.05,'steel','Y',bev=.01,seg=14) for j in range(4)]; [b.box(x+.12,t*.32,z+.08,.2,.06,.62,'must',.01) for t in(-1,1)]
    if k=='bike': wheel(b,x+.1,-.42,z+.32,.25); wheel(b,x+.1,.42,z+.32,.25); b.tube([(x+.1,-.42,z+.32),(x+.1,-.05,z+.3),(x+.1,.26,z+.62),(x+.1,-.14,z+.62),(x+.1,-.42,z+.32)],.035,'red',6); b.tube([(x+.1,.42,z+.32),(x+.1,.24,z+.76),(x+.1,.12,z+.78)],.035,'red',6); b.box(x+.1,-.2,z+.7,.1,.2,.05,'dark',.01)
    if k=='smelt': [b.box(x+.03,t*.62,z+.2,.07,.36,.42,'glow',.03) for t in(-1,0,1)]; [b.box(x+.04,t*.62,z+.62,.1,.5,.06,'dark',.01) for t in(-1,0,1)]
def beam(b,p,q,t=.07,m='timber'): b.tube([p,q],t*.6,m,4)
def flowers(b,x,y,z,L,face='y'):
    b.box(x,y,z,L if face=='y' else .12,.12 if face=='y' else L,.09,'timber',.01); n=int(L/.1)
    for i in range(n): t=(i+.5)/n*L-L/2; b.sph(x+(t if face=='y' else 0),y+(0 if face=='y' else t),z+.12,.06,('lf','red','lf2','white','must')[i%5],ico=1,jit=.1,seed=i)
def lampw(b,x,y,z): b.box(x,y,z,.05,.05,.05,'dark',.01); b.box(x,y-.07,z-.1,.09,.09,.13,'glassW',.02); b.box(x,y-.07,z+.03,.12,.12,.03,'dark',.01)
def alpine(n,k,gnd):
    # 礦山區的山城樣式：石砌牆基、木桁架、花台、外推木陽台
    b=B(); w=n-.16; z=.1 if gnd else 0; W=w+(0 if gnd else .06); H=W/2
    if gnd: b.box(0,0,0,n-.04,n-.04,.1,'concD',.02); b.box(0,0,.08,w+.06,w+.06,.3,'stoneL',.03); [b.box(((i*37)%100/100-.5)*(w-.3),-H-.035,.12+.09*(i%3),.24,.03,.07,'concD',.015) for i in range(int(n*4))]; [b.box(H+.035,((i*53)%100/100-.5)*(w-.3),.12+.09*(i%3),.03,.24,.07,'concD',.015) for i in range(int(n*4))]
    b.box(0,0,z,W,W,FH,WALL[k],.03); b.box(0,0,z+FH-.08,W+.12,W+.12,.1,'timber',.02); m=2 if n==2 else 4
    for sx,sy in((-1,-1),(1,-1),(1,1)): b.box(sx*H,sy*H,z,.13,.13,FH-.04,'timber',.02)
    for i in range(m+1):
        t=i/m*W-H; b.box(t,-H-.01,z,.075,.05,FH-.05,'timber',.01); b.box(H+.01,t,z,.05,.075,FH-.05,'timber',.01)
    b.box(0,-H-.01,z+.12,W,.05,.06,'timber',.01); b.box(H+.01,0,z+.12,.05,W,.06,'timber',.01)
    for i in range(m):
        t=(i+.5)/m*W-H; q=W/m/2-.04; door=gnd and (i in(1,2) if n==3 else i==0)
        if door:
            if n==3:
                if i==1: b.box(0,-H-.03,.1,1.2,.07,.74,'white',.02); [b.box(v*.29,-H-.06,.1,.53,.05,.68,'teal',.02) for v in(-1,1)]; [b.box(v*.29,-H-.09,.42,.4,.03,.26,'glassW',.01) for v in(-1,1)]; [b.box(v*.05,-H-.1,.38,.03,.03,.12,'must',.005) for v in(-1,1)]; [lampw(b,v*.7,-H-.03,.72) for v in(-1,1)]
            else: b.box(t,-H-.03,.1,.52,.07,.7,'white',.02); b.box(t,-H-.06,.1,.42,.05,.64,'teal',.02); b.box(t,-H-.09,.42,.28,.03,.22,'glassW',.01); lampw(b,t+.36,-H-.03,.68)
        elif (i+gnd)%2 or n==2: win(b,t,-H-.01,z+.27,'y',.28,.4,'glassW' if (i+gnd)%2 else 'glass',SHUT[k]); flowers(b,t,-H-.12,z+.17,.42)
        else: beam(b,(t-q,-H-.03,z+.16),(t+q,-H-.03,z+FH-.1)); beam(b,(t+q,-H-.03,z+.16),(t-q,-H-.03,z+FH-.1))
    if not gnd: # 陽台
        b.box(0,-H-.2,z,W*.96,.34,.05,'timber',.01); b.box(0,-H-.36,z+.24,W*.96,.04,.04,'wood',.01); [b.box((i+.5)/(n*5)*W*.94-W*.47,-H-.36,z+.04,.045,.025,.21,'wood',.005) for i in range(n*5)]
    if k=='wire': # 銅線捲
        for j,y,Z,R_ in((0,-.42,.4,.27),(1,.4,.42,.24)): b.cyl(H+.05,y,z+Z,.09,.26,'timber','X',bev=.01); b.cyl(H+.06,y,z+Z,R_+.06,.05,'wood','X',bev=.01,seg=24); [b.torus(H+.11+.05*v,y,z+Z,R_*q,.03,'copper','X') for v in range(4) for q in(.95,.78,.61)]; b.cyl(H+.2,y,z+Z,.1,.14,'timber','X',bev=.01)
        b.tube([(H+.18,-.18,z+.5),(H+.2,0,z+.3),(H+.18,.2,z+.5)],.02,'copper',6)
    else: # 掛在外牆的車廂招牌
        b.box(H+.3,0,z+.84,.62,.09,.07,'timber',.01); gond(b,H+.34,-.62,z+.1,'must',.72); gond(b,H+.34,.62,z+.1,'red',.72); [b.tube([(H+.34,v*.62,z+.6),(H+.34,v*.62,z+.85),(H,v*.62,z+.85)],.03,'dark',6) for v in(-1,1)]
    return b.mesh('al')
def gond(b,x,y,z,m,s=1):
    # 纜車車廂：圓角車身、整圈玻璃、車頂吊臂
    b.box(x,y,z,.78*s,.6*s,.3*s,m,.09*s); b.box(x,y,z+.2*s,.72*s,.54*s,.36*s,'glassW',.05*s); [b.box(x+u*.35*s,y+v*.26*s,z+.18*s,.05*s,.05*s,.4*s,'white',.01) for u in(-1,1) for v in(-1,1)]; [b.box(x,y+v*.27*s,z+.18*s,.045*s,.04*s,.4*s,'white',.01) for v in(-1,1)]; [b.box(x+u*.36*s,y,z+.18*s,.04*s,.045*s,.4*s,'white',.01) for u in(-1,1)]
    b.box(x,y,z+.55*s,.84*s,.66*s,.1*s,m,.045*s); b.box(x,y,z+.12*s,.8*s,.62*s,.045*s,'white',.01)
def floor(n,k,gnd):
    if k in('wire','cabin'): return alpine(n,k,gnd)
    b=B(); w=n-.16; z=0
    if gnd: b.box(0,0,0,n-.04,n-.04,.1,'concD',.02); z=.1
    W=w+(0 if gnd else .05); b.box(0,0,z,W,W,FH,WALL[k],.03); b.box(0,0,z+FH-.07,W+.08,W+.08,.09,'timber' if k!='smelt' else 'concD',.02); hs=k[0]=='h' and k[1].isdigit()
    if k=='smelt': [b.box(s*W/2*.985,-W/2*.985,z,.14,.14,FH-.05,'concD',.02) for s in(-1,1)]; b.box(W/2*.985,W/2*.985,z,.14,.14,FH-.05,'concD',.02)
    m=max(2,round(w/.72))
    for i in range(m):
        t=(i+.5)/m*w-w/2; y=-W/2
        if gnd and (i==m//2 if n==3 else i==0):
            if hs: b.box(t,y-.01,z,.32,.06,.6,'teal',.02); b.sph(t+.09,y-.05,z+.3,.025,'must')
            else: b.box(t,y-.02,z,.62,.06,.66,'timber',.02); [b.box(t,y-.05,z+.08+.15*j,.56,.03,.03,'wood',.005) for j in range(4)]
        elif gnd and not hs and k!='smelt': b.box(t,y-.01,z+.14,.54,.06,.46,'white',.01); b.box(t,y-.03,z+.18,.46,.06,.38,'glassW',.01)
        else: win(b,t,y,z+.24,'y',shut=SHUT.get(k),m='glow' if k=='smelt' and i%2 else ('glassW' if (i+gnd)%2 else 'glass'))
    if hs or k=='gear' and 0:
        for i in range(m): win(b,W/2,(i+.5)/m*w-w/2,z+.24,'x',shut=SHUT[k],m='glass' if (i+gnd)%2 else 'glassW')
    else: emblem(b,k,W/2,z+.04,1 if n==2 else 1.3)
    if gnd and not hs and k!='smelt': awn(b,0,-W/2,z+.74,W*.96,dict(tube='roofG',gear='must',tire='roofP',bike='red')[k])
    return b.mesh('f')
def roof(n,k):
    b=B(); w=n-.1
    if k=='wire':
        h=w*.52; b.box(0,-w/2+.12,0,w*.98,.1,.04,'timber',.01); b.prism(0,0,0,w,w,h,'roofT','X',.17); b.box(-w*.28,.2,h*.5,.24,.24,h*.8,'stoneL',.02); b.box(-w*.28,.2,h*1.28,.32,.32,.06,'concD',.01)
        b.box(.28,-w*.27,h*.3,.5,.55,.42,'wB',.02); b.prism(.28,-w*.27,h*.3+.42,.5,.62,.3,'roofT','Y',.1); win(b,.28,-w*.27-.28,h*.3+.06,'y',.24,.28); flowers(b,.28,-w*.27-.36,h*.3-.03,.36); [b.tube([(u*w*.62,-w/2-.17,-.02),(u*w*.62,0,h+.02)],.04,'white',6) for u in(1,)]; return b.mesh('r')
    if k=='cabin':
        h=w*.42; b.prism(0,0,0,w,w,h,'roofB','X',.16)
        for t in(-1,1): b.box(t*.82,-w*.27,h*.28,.62,.6,.5,'wE',.02); b.prism(t*.82,-w*.27,h*.28+.5,.62,.68,.34,'roofB','Y',.1); win(b,t*.82,-w*.27-.31,h*.28+.08,'y',.32,.32); flowers(b,t*.82,-w*.27-.4,h*.28-.02,.46)
        b.box(0,0,h*.72,.72,.72,.62,'wA',.02); [win(b,0,-.36,h*.72+.2,'y',.34,.3),win(b,.36,0,h*.72+.2,'x',.34,.3)]; b.cyl(0,0,h*.72+.62,.66,.55,'roofB',r2=.03,seg=4,rot=PI/4,bev=0); b.sph(0,0,h*.72+1.2,.06,'must'); b.cyl(0,0,h*.72+1.2,.014,.42,'dark',seg=6,bev=0); b.box(.14,0,h*.72+1.44,.26,.02,.15,'red',.005)
        b.box(-w*.33,.5,h*.4,.26,.26,h*.95,'stoneL',.02); b.box(-w*.33,.5,h*1.32,.34,.34,.06,'concD',.01); return b.mesh('r')
    if k=='smelt':
        b.box(0,0,0,w+.08,w+.08,.1,'concD',.02); b.box(0,0,.1,w-.16,w-.16,.03,'conc',.01)
        for s in(-1,1): b.box(0,s*(w/2-.03),.1,w+.06,.1,.16,'brick',.02); b.box(s*(w/2-.03),0,.1,.1,w+.06,.16,'brick',.02)
        for x,h in((-.75,1.75),(.15,1.35)): b.cyl(x,.6,.1,.24,h,'brick',r2=.18); b.cyl(x,.6,.1+h-.22,.215,.13,'white'); b.cyl(x,.6,.08+h,.14,.04,'coal',bev=0)
        b.box(.75,-.5,.12,.8,.7,.42,'wB',.03); b.prism(.75,-.5,.54,.8,.7,.28,'roofT','X',.08); b.pipe([(-.75,-.7,.12),(-.75,-.7,.5),(.1,-.7,.5)],.09,'copper')
    elif k=='tube':
        for i in(0,1): x=(i-.5)*w/2; b.prism(x,0,0,w/2,w+.1,.52,'roofG','Y',0); b.box(x+w/4*.52,0,.12,.04,w*.8,.26,'glass',.01,tilt=('Y',-.8))
    else:
        rm=dict(gear='roofY',tire='roofP',bike='roofT',h0='roofT',h1='roofB',h2='roofY',h3='roofG')[k]; h=w*(.4 if n==2 else .33); b.prism(0,0,0,w,w,h,rm,'X',.12)
        b.box(-w*.26,.12,h*.45,.2,.2,h*.85,'brick',.02); b.box(-w*.26,.12,h*1.28,.27,.27,.06,'white',.01)
        if k=='bike': [ (b.box(t*.62,-w*.25,h*.3,.42,.5,.42,'wA',.02), b.prism(t*.62,-w*.25,h*.3+.42,.42,.55,.24,'roofT','Y',.06), win(b,t*.62,-w*.25-.25,h*.3+.06,'y',.18,.24)) for t in(-1,1)]
        if k=='gear': b.box(.42,-.42,h*.38,.4,.4,.3,'white',.02); b.gear(.42,-.66,h*.38+.2,.24,.08,'copper','Y',10)
        if k=='tire': [b.torus(.34,-.4,h*.62+.13*j,.22,.075,'rubber') for j in(0,1,2)]
    return b.mesh('r')
def rtree(b,x,y,z,s=1,m='lf'):
    b.cyl(x,y,z,.045*s,.5*s,'timber',seg=8,bev=0); b.sph(x,y,z+.72*s,.3*s,m,ico=2,jit=.05,seed=int(x*9+y*31)); b.sph(x+.13*s,y-.1*s,z+.58*s,.2*s,'lf2',ico=2,jit=.05,seed=3); b.cyl(x+.05*s,y-.07*s,z+.2*s,.045*s,.07*s,'white',seg=8,bev=0)
def rubber(l):
    b=B(); b.box(0,0,0,2.92,2.92,.08,'timber',.02); b.box(0,0,.05,2.76,2.76,.07,'soil',.02)
    for j in(-1,0,1):
        for i in(-1,0,1):
            if (i,j)!=(1,-1): rtree(b,i*.9,j*.9,.1,1.0 if l==1 else .92,'lf' if (i+j)%2 else 'lf2')
    b.box(.95,-.95,.08,.85,.8,.62,'wA',.03); b.prism(.95,-.95,.7,.85,.8,.36,'roofG','X',.09); b.box(.95,-1.36,.1,.34,.05,.44,'timber',.01); [b.cyl(.3+.2*i,-1.25,.1,.09,.2,'white',seg=12) for i in(0,1)]
    for f in range(1,l):
        z=.1+f*1.22-.1; [b.cyl(s*1.32,t*1.32,z-1.12,.06,1.15,'white',seg=8,bev=0) for s in(-1,1) for t in(-1,1)]
        b.box(-.0,0,z,2.8,2.8,.1,'timber',.02); b.box(0,0,z+.06,2.6,2.6,.1,'soil',.02)
        for j in(-1,0,1):
            for i in(-1,0,1): rtree(b,i*.85,j*.85,z+.12,.8,'lf2' if (i+j+f)%2 else 'lf')
        for s in(-1,1): b.box(0,s*1.38,z+.28,2.8,.04,.05,'white',.005); b.box(s*1.38,0,z+.28,.04,2.8,.05,'white',.005)
    return b.mesh('rb')
def mine(l):
    b=B(); b.box(0,0,0,2.92,2.92,.12,'conc',.03); T=2.1+.75*(l-1)
    for a in(-1,1):
        for c in(-1,1): b.tube([(-.35+a*.9,.35+c*.9,.1),(-.35+a*.3,.35+c*.3,T)],.075,'timber',8)
    for k in range(1,l+1): r=.9-.6*(k*.75)/T; z=k*.75; [b.box(-.35,.35+s*r,z,2*r,.06,.07,'timber',.01) for s in(-1,1)]; [b.box(-.35+s*r,.35,z,.06,2*r,.07,'timber',.01) for s in(-1,1)]
    b.box(-.35,.35,T-.05,1.0,1.0,.12,'timber',.02); b.gear(-.35,.2,T+.42,.38,.12,'must','Y',12); b.prism(-.35,.35,T+.78,1.35,1.35,.48,'roofT','X',.05); [b.box(-.35+s*.55,.35,T+.05,.08,.95,.74,'timber',.01) for s in(-1,1)]; b.tube([(-.35,.35,T),(-.35,.35,.2)],.02,'dark',5); b.cyl(-.35,.35,.1,.42,.06,'dark',bev=0)
    for f in range(l): b.box(.88,-.85,.1+f*.78,1.05,1.1,.78,('wB','wC','wA')[f],.03); b.box(.88,-.85,.84+f*.78,1.12,1.17,.07,'timber',.01); (b.box(.88,-1.42,.12,.5,.05,.56,'timber',.02) if f==0 else win(b,.88,-1.41,.3+f*.78,'y')); win(b,1.41,-.85,.3+f*.78,'x')
    b.prism(.88,-.85,.12+l*.78,1.05,1.1,.42,'roofG','X',.1)
    b.box(-.6,-1.05,.12,1.1,.55,.12,'timber',.01); [b.sph(-.95+.24*i,-1.05+.1*(i%2),.34,.17,'oreI',ico=1,jit=.12,seed=i) for i in range(4)]
    return b.mesh('mn')
def cmine(l):
    # 銅礦場：石砌基座、木造井塔、水車輪式捲揚機、輸礦滑道
    b=B(); b.box(0,0,0,2.92,2.92,.1,'stoneL',.03); X,Y=-.45,.45; T=2.25+.7*(l-1)
    b.box(X,Y,.1,1.5,1.5,.55,'stoneL',.05); [b.box(X+((i*41)%100/100-.5)*1.3,Y-.77,.16+.13*(i%4),.26,.04,.1,'concD',.02) for i in range(9)]; [b.box(X+.77,Y+((i*47)%100/100-.5)*1.3,.16+.13*(i%4),.04,.26,.1,'concD',.02) for i in range(9)]; b.box(X,Y-.78,.1,.5,.06,.46,'coal',.02); b.box(X,Y-.8,.54,.66,.08,.08,'timber',.01)
    P=lambda u,v,z:(X+u*(.66-.26*(z-.6)/T),Y+v*(.66-.26*(z-.6)/T),z)
    for u in(-1,1):
        for v in(-1,1): beam(b,P(u,v,.6),P(u,v,T),.13)
    n=2+l
    for i in range(n):
        z0,z1=.6+(T-.6)*i/n,.6+(T-.6)*(i+1)/n
        for u,v,q,w_ in((-1,-1,1,-1),(1,-1,1,1),(-1,1,1,1),(-1,-1,-1,1)): beam(b,P(u,v,z1),P(q,w_,z1),.085)
        beam(b,P(-1,-1,z0),P(1,-1,z1),.06); beam(b,P(1,-1,z0),P(1,1,z1),.06)
    b.box(X,Y,T,1.15,1.15,.1,'timber',.02); [b.box(X+u*.5,Y+v*.5,T+.08,.09,.09,.82,'timber',.01) for u in(-1,1) for v in(-1,1)]; [b.box(X,Y+v*.55,T+.36,1.1,.04,.05,'wood',.01) for v in(-1,1)]; b.box(X+.55,Y,T+.36,.04,1.1,.05,'wood',.01)
    wheel(b,X,Y,T+.5,.36,'Y','copper','must'); b.tube([(X,Y,T+.1),(X,Y,.5)],.02,'dark',5); b.prism(X,Y,T+.9,1.15,1.15,.52,'roofT','X',.14); b.cyl(X,Y,T+1.4,.014,.42,'dark',seg=6,bev=0); b.box(X+.14,Y,T+1.64,.26,.02,.15,'must',.005)
    x,y=.88,-.86 # 分選屋
    for f in range(l):
        z=.1+f*.8; b.box(x,y,z,1.06,1.08,.8,('wB','wA','wC')[f],.03); b.box(x,y,z+.74,1.16,1.18,.08,'timber',.01); [b.box(x+u*.53,y+v*.54,z,.1,.1,.76,'timber',.01) for u,v in((-1,-1),(1,-1),(1,1))]; win(b,x+.53,y,z+.26,'x',.3,.36,'glassW' if f%2==0 else 'glass','teal')
        if f==0: b.box(x,y-.56,.1,.46,.06,.62,'white',.02); b.box(x,y-.59,.1,.38,.04,.57,'teal',.02); lampw(b,x+.34,y-.56,.68)
        else: win(b,x,y-.55,z+.26,'y',.3,.36,'glassW','teal'); flowers(b,x,y-.65,z+.16,.44)
    b.prism(x,y,.14+l*.8,1.06,1.08,.55,'roofG','X',.13); b.box(x-.3,y+.24,.3+l*.8,.17,.17,.5,'stoneL',.02)
    b.box(-.12,-.35,.7,.34,1.2,.05,'timber',.01,rot=.6,tilt=('X',.42)); [b.box(-.12+u*.17,-.35-u*.1,.74,.04,1.2,.13,'wood',.01,rot=.6,tilt=('X',.42)) for u in(-1,1)]
    b.box(-.75,-1.05,.1,1.0,.62,.3,'timber',.02,taper=1.08); [b.sph(-.75+R_.uniform(-.38,.38),-1.05+R_.uniform(-.2,.2),.42+R_.uniform(0,.1),.15,'oreC',ico=1,jit=.14,seed=i) for i in range(13)]
    return b.mesh('cm')
def stat(top):
    # 纜車站：石拱底層、二樓開放月台、大轉盤、玻璃尖頂
    b=B(); H=1.36
    P=[(u,v) for u in(-1,1) for v in(-1,1)]; front=lambda u,v:(u>0 or v<0) and not(u<0 and v>0)
    if not top:
        b.box(0,0,0,2.94,2.94,.1,'concD',.03); b.box(0,0,.1,2.7,2.7,.95,'wA',.04); b.box(0,0,.08,2.78,2.78,.3,'stoneL',.03); b.box(0,0,1.02,3.0,3.0,.12,'timber',.02); b.box(0,0,1.12,2.86,2.86,.04,'wood',.01)
        for t in(-1,0,1):
            for f in 'yx':
                if f=='y':
                    if t==0: b.box(0,-1.36,.1,.92,.08,.8,'white',.03); [b.box(v*.21,-1.39,.1,.38,.05,.72,'red',.02) for v in(-1,1)]; [b.box(v*.21,-1.42,.4,.26,.03,.32,'glassW',.01) for v in(-1,1)]; [lampw(b,v*.6,-1.36,.8) for v in(-1,1)]
                    else: win(b,t*.95,-1.35,.42,'y',.42,.42,'glassW','red'); flowers(b,t*.95,-1.47,.32,.6)
                else: win(b,1.35,t*.88,.42,'x',.42,.42,'glassW' if t else 'glass','red'); flowers(b,1.47,t*.88,.32,.6,'x')
        b.cyl(0,0,1.12,.16,1.2,'steelD',seg=16); b.torus(0,0,2.25,.92,.075,'must',seg=40); b.torus(0,0,2.25,.92,.04,'dark',seg=40); [b.box(0,0,2.22,1.84,.09,.07,'must',.01,rot=k*PI/3) for k in range(3)]; b.cyl(0,0,2.18,.24,.18,'red',seg=18)
        [b.box(u*1.0,-1.0,1.14,.5,.18,.16,'wood',.02) for u in(-1,)]; b.box(-H,H,1.12,.14,.14,2.0,'white',.02)
        b.box(-.0,H,1.42,2.6,.04,.05,'white',.01); b.box(-H,0,1.42,.04,2.6,.05,'white',.01)
    else:
        for u,v in P:
            if front(u,v): b.box(u*H,v*H,1.12,.14,.14,2.0,'white',.02)
        for v in(-1,1): b.box(v*1.0,-H,1.42,.62,.04,.05,'white',.01); b.box(H,v*1.0,1.42,.04,.62,.05,'white',.01); [b.box(v*(.75+.17*i),-H,1.14,.035,.03,.3,'white',.005) for i in range(4)]; [b.box(H,v*(.75+.17*i),1.14,.03,.035,.3,'white',.005) for i in range(4)]
        for u in(-1,1): [b.tube([(u*H,-H,2.75),(u*(H-.36),-H,3.09)],.035,'white',6),b.tube([(H,u*H,2.75),(H,u*(H-.36),3.09)],.035,'white',6)]
        b.box(0,0,3.11,3.04,3.04,.12,'timber',.02); b.prism(0,0,3.23,2.94,2.94,1.0,'roofT','X',.16)
        b.prism(0,-.62,3.23,1.1,1.75,.86,'roofT','Y',.1); b.box(0,-1.42,3.23,.98,.1,.4,'wA',.01); b.cyl(0,-1.64,3.53,.27,.06,'must','Y',bev=.01); b.cyl(0,-1.67,3.53,.21,.06,'white','Y',bev=.01); b.box(0,-1.74,3.53,.03,.02,.16,'dark',0); b.box(.05,-1.74,3.52,.12,.02,.03,'dark',0)
        b.box(0,.1,4.05,.62,.62,.42,'wA',.02); [win(b,0,-.21,4.13,'y',.26,.22),win(b,.31,.1,4.13,'x',.26,.22)]; b.cyl(0,.1,4.47,.56,.6,'roofG',r2=.03,seg=4,rot=PI/4,bev=0); b.sph(0,.1,5.09,.07,'must')
        for u in(-1,1): b.cyl(u*1.3,-1.3,3.25,.02,1.0,'white',seg=6,bev=0); b.box(u*1.3+.2,-1.3,3.95,.36,.02,.24,('red' if u<0 else 'must'),.005)
    return b.mesh('stn')
def pylon(h):
    b=B(); b.box(0,0,0,.85,.85,.22,'stoneL',.04); n=max(3,round(h/.95)); Q=lambda u,v,z:(u*(.3-.18*z/h),v*(.3-.18*z/h),z)
    for u in(-1,1):
        for v in(-1,1): beam(b,Q(u,v,.15),Q(u,v,h),.085,'red')
    for i in range(n):
        z0,z1=.2+(h-.2)*i/n,.2+(h-.2)*(i+1)/n
        for u,v,q,w_ in((-1,-1,1,-1),(1,-1,1,1),(-1,1,1,1),(-1,-1,-1,1)): beam(b,Q(u,v,z1),Q(q,w_,z1),.055,'red'); beam(b,Q(u,v,z0),Q(q,w_,z1),.04,'red')
    b.box(0,0,h-.02,.16,1.15,.13,'white',.02); [b.cyl(0,v*.42+.03,h+.14,.1,.06,'dark','Y',seg=14) for v in(-1,1)]; b.sph(0,0,h+.17,.07,'must'); return b.mesh('py')
def cabm(i): b=B(); gond(b,0,0,-.86,('red','must','teal','blue')[i]); b.tube([(0,0,-.28),(0,0,-.12),(0,0,.02)],.035,'dark',8); b.box(0,0,-.02,.34,.09,.07,'dark',.015); return b.mesh('gd')
def balloon(i):
    b=B(); C=[('red','white'),('must','teal'),('blue','cream')][i]; bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=18,radius=1)
    for v in bm.verts:
        if v.co.z<0: k=1+v.co.z*.55; v.co.x*=k; v.co.y*=k; v.co.z*=1.25
    a,c=b.mi(C[0]),b.mi(C[1])
    for f in bm.faces: q=f.calc_center_median(); f.material_index=a if int((math.atan2(q.y,q.x)+PI)/(PI/6))%2 else c
    bm.transform(Matrix.Translation((0,0,2.3))); me=bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); b.bm.from_mesh(me)
    b.box(0,0,0,.44,.44,.36,'wood',.04); b.box(0,0,.34,.5,.5,.05,'timber',.02); [b.tube([(u*.2,v*.2,.36),(u*.33,v*.33,1.15)],.014,'timber',5) for u in(-1,1) for v in(-1,1)]; return b.mesh('bl')
def hall():
    b=B(); b.box(0,0,0,3.92,3.92,.14,'conc',.03); b.box(0,-1.75,.1,1.5,.5,.1,'stoneL',.02); z=.14
    b.box(0,.15,z,3.5,3.2,1.75,'wA',.04); b.box(0,.15,z+.9,3.58,3.28,.09,'white',.02); b.box(0,.15,z+1.7,3.66,3.36,.12,'white',.02); b.prism(0,.15,z+1.8,3.5,3.2,1.0,'roofG','X',.16)
    for f in(0,1):
        for i in range(5):
            t=(i-2)*.68
            if f==0 and i==2: b.box(t,-1.46,z,.66,.08,.78,'timber',.03); b.box(t,-1.5,z+.78,.9,.2,.1,'white',.02)
            else: win(b,t,-1.45,z+.25+f*.85,'y',.3,.46,shut='teal')
        for i in range(4): win(b,1.75,.15+(i-1.5)*.74,z+.25+f*.85,'x',.3,.46,shut='teal',m='glass' if i%2 else 'glassW')
    b.box(0,-.75,z+1.7,1.25,1.25,2.0,'wB',.03); b.box(0,-.75,z+3.65,1.4,1.4,.1,'white',.02); b.cyl(0,-.75,z+3.75,.95,1.05,'roofG',r2=.03,seg=4,rot=PI/4,bev=0); b.sph(0,-.75,z+4.85,.09,'must')
    for ax in 'YX':
        if ax=='Y': b.gear(0,-1.4,z+3.0,.44,.08,'must','Y',14,hole='white'); b.cyl(0,-1.4,z+3.0,.33,.12,'white','Y',bev=.01); b.box(0,-1.52,z+3.0,.035,.03,.24,'dark',0); b.box(.08,-1.52,z+2.985,.17,.03,.035,'dark',0)
        else: b.gear(.65,-.75,z+3.0,.44,.08,'must','X',14,hole='white'); b.cyl(.68,-.75,z+3.0,.33,.12,'white','X',bev=.01); b.box(.77,-.75,z+3.0,.03,.035,.24,'dark',0); b.box(.77,-.67,z+2.985,.03,.17,.035,'dark',0)
    [ (b.cyl(s*1.6,-1.72,.1,.16,.2,'terra',r2=.2,seg=14), b.sph(s*1.6,-1.72,.42,.2,'lf',ico=2,jit=.06)) for s in(-1,1)]
    return b.mesh('hall')
def fount():
    b=B(); b.cyl(0,0,0,.98,.26,'stoneL'); b.cyl(0,0,.2,.84,.08,'glass',bev=0); b.cyl(0,0,.2,.17,.75,'white',r2=.12); b.cyl(0,0,.72,.42,.1,'stoneL',r2=.46); return b.mesh('fo')
def geart(f): b=B(); b.gear(0,0,1.02,.5,.15,'must','Z',12,rot=f/8*PI/6); return b.mesh('gt')
def limb(b,P,r,m): b.tube(P,r,m,8); [b.sph(*q,r*1.02,m) for q in(P[0],P[-1])]
HAIR=['timber','coal','must','woodD','terra','coal']
def body(b,x,z,c,hat,i,lean=0,arms=None,s=1):
    # z＝腰的高度；臉朝 +X
    P=lambda u,v,w:(x+(u+lean*w)*s,v*s,z+w*s); hx=lean*.42*s
    b.cyl(x,0,z-.03*s,.098*s,.1*s,'blue' if c!='blue' else 'cream',seg=16,bev=.02); b.cyl(x+lean*.1*s,0,z+.04*s,.105*s,.2*s,c,r2=.08*s,seg=16,bev=.03); b.cyl(x+lean*.24*s,0,z+.225*s,.05*s,.05*s,'white',seg=12,bev=.01)
    b.sph(x+hx,0,z+.37*s,.118*s,'skin',(1,.97,1.02)); b.sph(x+hx-.02*s,0,z+.395*s,.124*s,HAIR[i%6],(1,1,.94),cut=.0); b.sph(x+hx-.055*s,0,z+.37*s,.105*s,HAIR[i%6])
    [b.sph(x+hx+.108*s,v*.047*s,z+.372*s,.0155*s,'coal') for v in(-1,1)]; [b.sph(x+hx+.095*s,v*.07*s,z+.337*s,.018*s,'red',(.5,1,.7)) for v in(-1,1)]
    if i%3!=1: b.cyl(x+hx,0,z+.435*s,.158*s,.02*s,hat,seg=20,bev=.005); b.cyl(x+hx,0,z+.445*s,.108*s,.075*s,hat,r2=.085*s,seg=18,bev=.02)
    elif i==1: b.sph(x+hx-.13*s,0,z+.4*s,.06*s,HAIR[i%6])
    else: b.sph(x+hx,0,z+.42*s,.128*s,hat,(1,1,.75),cut=.0); b.box(x+hx+.12*s,0,z+.42*s,.12*s,.16*s,.02*s,hat,.008)
    for v,(ex,ez,hx2,hz2) in zip((-1,1),arms): limb(b,[P(0,v*.1,.2),P(ex,v*.135,ez),P(hx2,v*.12,hz2)],.032*s,c); b.sph(*P(hx2,v*.12,hz2),.038*s,'skin')
def leg(b,x,y,z,a,s=1,m='dark',L=.27): # a＝往前擺的角度；後擺時膝蓋彎
    k=(x+math.sin(a)*L*.5*s+max(0,-a)*.05*s,y,z-math.cos(a)*L*.5*s); q=a-max(0,-a)*.9-.05; f=(k[0]+math.sin(q)*L*.5*s,y,k[2]-math.cos(q)*L*.5*s); limb(b,[(x,y,z),k,f],.04*s,m); b.box(f[0]+.03*s,y,f[2]-.05*s,.13*s,.075*s,.055*s,'woodD',.02)
SW=(.62,0,-.62,0); LIFT=(0,.012,0,.012)
def walkB(b,x,c,hat,i,f,lean=0,arms=None,s=1.0):
    z=(.315+LIFT[f]-(.02 if f%2==0 else 0))*s; a=SW[f]; leg(b,x,-.052*s,z,a if f%2==0 else .02,s,('dark','woodD','blue')[i%3]); leg(b,x,.052*s,z,-a if f%2==0 else (-.35 if f==1 else .25),s,('dark','woodD','blue')[i%3])
    w=a*.17; body(b,x,z,c,hat,i,lean,arms or [(-w*.5,.1,-w*1.1+.03,.005),(w*.5,.1,w*1.1+.03,.005)],s)
def rideB(b,x,c,hat,i,f,hub,s=.95):
    # 坐在車上踩踏板；hub＝踏板中心
    z=.44
    for v,o in((-1,0),(1,PI)):
        a=-f*PI/2+o; px,pz=hub[0]+.065*math.cos(a),hub[1]+.065*math.sin(a); mx,mz=(x+px)/2+.085,(z+pz)/2+.05; limb(b,[(x,v*.055,z),(mx,v*.065,mz),(px,v*.065,pz+.04)],.037*s,('dark','woodD','blue')[i%3]); b.box(px+.02,v*.068,pz,.12,.07,.05,'woodD',.02)
    body(b,x,z+.01,c,hat,i,.35,[(.12,.1,.235,.12)]*2,s)
C4=[('red','must'),('blue','dark'),('teal','must'),('must','teal')]
def cart(i,f):
    c,h=C4[i]; b=B(); walkB(b,-.36,c,h,i,f,.22,[(.07,.09,.17,.05)]*2,.98)
    b.box(.22,0,.17,.56,.44,.06,'timber',.01); [b.box(.22,t*.225,.22+.075*k,.6,.03,.062,'wood',.008) for t in(-1,1) for k in(0,1)]; [b.box(.22+t*.285,0,.22+.075*k,.03,.44,.062,'wood',.008) for t in(-1,1) for k in(0,1)]
    for t in(-1,1): b.torus(.22,t*.27,.165,.145,.024,'dark','Y'); b.cyl(.22,t*.27+.03,.165,.04,.06,'must','Y',seg=12,bev=0); [b.tube([(.22+math.cos(k*PI/3+f*.4)*.14,t*.27,.165+math.sin(k*PI/3+f*.4)*.14),(.22-math.cos(k*PI/3+f*.4)*.14,t*.27,.165-math.sin(k*PI/3+f*.4)*.14)],.011,'wood',5) for k in range(3)]; b.tube([(-.05,t*.16,.24),(-.2,t*.125,.36)],.02,'timber',6)
    return b.mesh('ca')
def cyc(b,x0,x1,m,f): # 有輻條、鏈盤與坐墊的車架
    for x in(x0,x1): b.torus(x,0,.175,.152,.022,'dark','Y'); b.cyl(x,.02,.175,.028,.04,'steel','Y',seg=10,bev=0); [b.tube([(x+math.cos(k*PI/4+f*.35)*.145,0,.175+math.sin(k*PI/4+f*.35)*.145),(x-math.cos(k*PI/4+f*.35)*.145,0,.175-math.sin(k*PI/4+f*.35)*.145)],.006,'steel',4) for k in range(4)]
    h=(x0*.55+x1*.45,.17); s=(h[0]-.09,.4); t=(x1-.1,.42); b.tube([(x0,0,.175),(h[0],0,h[1]),(t[0],0,t[1]),(s[0],0,s[1]),(x0,0,.175)],.02,m,8); b.tube([(h[0],0,h[1]),(s[0],0,s[1])],.02,m,8); b.tube([(x1,0,.175),(x1-.09,0,.52)],.02,m,8); b.tube([(x1-.08,-.13,.545),(x1-.08,.13,.545)],.016,'dark',6); b.cyl(h[0],.03,h[1],.05,.02,'must','Y',seg=14,bev=0); b.box(s[0],0,.425,.15,.09,.035,'dark',.015); b.cyl(x1-.03,0,.47,.03,.04,'glassW','X',seg=10,bev=0); return h,s
def bike(i,f):
    c,hh=C4[i]; b=B(); h,s=cyc(b,-.16,.38,'red',f); rideB(b,s[0]+.01,c,hh,i,f,h); X=-.47; b.box(X,0,.2,.42,.42,.05,'timber',.01)
    [b.box(X,t*.205,.245+.07*k,.44,.028,.058,'wood',.008) for t in(-1,1) for k in(0,1)]; [b.box(X+t*.205,0,.245+.07*k,.028,.42,.058,'wood',.008) for t in(-1,1) for k in(0,1)]; [b.torus(X,t*.25,.13,.11,.02,'dark','Y') for t in(-1,1)]; [b.cyl(X,t*.25+.02,.13,.03,.04,'must','Y',seg=10,bev=0) for t in(-1,1)]; b.tube([(X+.2,0,.22),(-.16,0,.2)],.018,'steelD',6); return b.mesh('bi')
def peep(i,f): c,h=(('red','must'),('blue','dark'),('must','teal'),('teal','must'),('white','red'),('purple','must'))[i]; b=B(); walkB(b,0,c,h,i,f); return b.mesh('pp')
def ride(i,f): c,h=C4[i]; b=B(); q,s=cyc(b,-.24,.3,('teal','red','must','blue')[i],f); rideB(b,s[0]+.01,c,h,i+2,f,q); b.box(.34,0,.36,.15,.2,.12,'wood',.02); return b.mesh('rd')
def item(k):
    b=B()
    if k=='ore': [b.sph(x,y,z,.13,'oreI',ico=1,jit=.12,seed=i) for i,(x,y,z) in enumerate(((0,.1,.09),(.15,-.06,.09),(-.13,-.06,.09),(.02,0,.24)))]
    if k=='ingot': b.box(-.12,0,0,.2,.4,.13,'steel',.02,taper=.78); b.box(.12,0,0,.2,.4,.13,'steel',.02,taper=.78); b.box(0,0,.13,.2,.4,.13,'steel',.02,taper=.78)
    if k=='tube': [b.cyl(0,y,z,.068,.5,'mint','X',seg=16,bev=.01) for y,z in((-.14,.07),(0,.07),(.14,.07),(-.07,.19),(.07,.19))]; [b.cyl(.25,y,z,.045,.012,'dark','X',seg=14,bev=0) for y,z in((-.14,.07),(0,.07),(.14,.07),(-.07,.19),(.07,.19))]
    if k=='gear': b.gear(0,0,.07,.25,.13,'must',teeth=9)
    if k=='rubber': b.box(0,0,0,.4,.3,.16,'cream',.05); b.box(.02,0,.16,.34,.26,.13,'white',.05)
    if k=='tire': b.torus(0,0,.075,.19,.075,'rubber'); b.torus(.02,0,.21,.19,.075,'rubber'); b.torus(.02,0,.27,.19,.018,'steelD')
    if k=='copper': [b.sph(x,y,z,.135,'oreC',ico=1,jit=.13,seed=i+3) for i,(x,y,z) in enumerate(((0,.1,.09),(.15,-.06,.09),(-.13,-.06,.09),(.02,0,.24)))]
    if k=='wire': [b.cyl(0,0,z,.2,.045,'timber',seg=24,bev=.01) for z in(0,.29)]; [b.torus(0,0,.075+.045*i,.145,.03,'copper') for i in range(5)]; b.cyl(0,0,.05,.13,.24,'copper')
    if k=='cabin': gond(b,0,0,0,'red',.62); b.tube([(0,0,.4),(0,0,.52)],.025,'dark',6)
    if k=='bike': [b.torus(x,0,.15,.13,.03,'dark','Y') for x in(-.22,.22)]; b.tube([(-.22,0,.15),(0,0,.14),(.15,0,.38),(-.08,0,.36),(-.22,0,.15)],.03,'red',6); b.tube([(.22,0,.15),(.14,0,.46),(.2,0,.5)],.03,'red',6); b.box(-.09,0,.38,.15,.09,.045,'dark',.01)
    return b.mesh('it')
def stall(c): b=B(); b.box(0,0,0,1.1,.7,.42,'timber',.02); [b.box(-.34+.34*i,-.05,.42,.28,.46,.12,('terra','crop','must')[i],.05) for i in range(3)]; [b.cyl(s*.52,t*.32,0,.025,1.15,'white',seg=6,bev=0) for s in(-1,1) for t in(-1,1)]; awn(b,0,.16,1.18,1.3,c); return b.mesh('st')
def lamp(): b=B(); b.cyl(0,0,0,.07,.1,'dark',seg=12); b.cyl(0,0,0,.032,1.05,'dark',seg=8,bev=0); b.box(0,0,1.05,.2,.2,.04,'dark',.01); b.box(0,0,1.09,.15,.15,.2,'glassW',.02); b.cyl(0,0,1.29,.15,.1,'dark',r2=.02,seg=4,rot=PI/4,bev=0); return b.mesh('lp')
def pole(): b=B(); b.cyl(0,0,0,.05,2.2,'white',seg=10); b.sph(0,0,2.25,.09,'must'); return b.mesh('po')
def rock(s):
    b=B(); r=random.Random(s)
    for i in range(5): a=r.uniform(0,6.3); d=r.uniform(.05,.3); b.sph(math.cos(a)*d,math.sin(a)*d,.06,r.uniform(.1,.2),'oreI',ico=1,jit=.16,seed=s*9+i)
    b.sph(.05,.02,.1,.23,'oreI',ico=1,jit=.16,seed=s); return b.mesh('rk')
def crock(s): b=B(); r=random.Random(s+40); [b.sph(math.cos(i*1.3+s)*r.uniform(.05,.28),math.sin(i*1.3+s)*r.uniform(.05,.28),.06,r.uniform(.1,.2),'oreC' if i%3 else 'rock',ico=1,jit=.16,seed=s*9+i) for i in range(6)]; b.sph(.05,.02,.1,.22,'rock',ico=1,jit=.16,seed=s); return b.mesh('ck')
def sap(s): b=B(); rtree(b,0,0,0,.62+.12*s,'lf' if s%2 else 'lf2'); return b.mesh('sp')
def bench(): b=B(); b.box(0,0,.16,.8,.26,.05,'wood',.01); b.box(0,.14,.24,.8,.04,.2,'wood',.01); [b.box(s*.32,0,0,.05,.24,.17,'dark',.01) for s in(-1,1)]; return b.mesh('be')
if job in('b','all'):
    for k,n in dict(smelt=3,bike=3,tube=2,gear=2,tire=2,h0=2,h1=2,h2=2,h3=2,wire=2,cabin=3).items(): ms(floor(n,k,1),f'g_{k}',n,FH+.1,0); ms(roof(n,k),f'r_{k}',n,1.9 if k=='smelt' else 1.2,0); ms(floor(n,k,0),f'u{n}_{k}',n,FH,0)
    for k in('tube','gear','tire','wire'): ms(floor(3,k,0),f'u3_{k}',3,FH,0)
    for n in(2,3):
        for f in(1,2,3): # 只有影子
            b=B(); t=.1+f*FH; b.box(0,0,0,n-.1,n-.1,t,'white',.02); b.prism(0,0,t,n-.1,n-.1,.75,'white','X',.1); go.hide_render=False; h=t+.75; ex=h*.92+.3; o=put(b.mesh('s'),0,0); o.visible_camera=False; w_=int((n*1.4142+.6+ex)*PPU); hh=int((n*.7071+.9)*PPU); shot([o],f'sh{n}_{f}',w_,hh,ex/2,0)
    for l in(1,2,3): ms(mine(l),f'mine_{l}',3,3.7+.75*(l-1)); ms(rubber(l),f'rubber_{l}',3,1.4+1.22*(l-1))
    for l in(1,2,3): ms(cmine(l),f'copper_{l}',3,4.2+.7*(l-1))
    ms(stat(0),'station',3,2.8); ms(stat(1),'stationT',3.2,5.2,0); ms(hall(),'hall',4,5.1); ms(fount(),'fount',2,1.0)
    for f in range(8): go.hide_render=True; shot([put(geart(f),0,0)],f'spin_{f}',128,128,0,.88)
if job in('p','all'):
    def two(fn,name,n,w,h,up):
        for i in range(n):
            for f in range(4):
                me=fn(i,f)
                for d in range(4): go.hide_render=False; shot([put(me,0,0,0,d*PI/2)],f'{name}{i}_{d}{f}',w,h,.12,up)
    two(cart,'cart',4,184,150,.28); two(bike,'cyc',4,190,156,.36); two(peep,'peep',6,130,122,.3); two(ride,'ride',4,150,148,.36)
    for i,c in enumerate(('red','must','roofG')): ms(stall(c),f'stall_{i}',1.3,1.3)
    ms(lamp(),'lamp',.5,1.45); ms(pole(),'pole',.4,2.4); ms(bench(),'bench',.9,.5)
    ms(pylon(5.2),'pyA',1,5.6); ms(pylon(3.0),'pyB',1,3.4)
    for i in range(4): go.hide_render=True; shot([put(cabm(i),0,0,0)],f'cab_{i}',120,130,0,-.42)
    for i in range(3): ms(balloon(i),f'balloon_{i}',2,3.6,0)
    for s in range(3): ms(crock(s),f'crock_{s}',.9,.35)
    for s in range(3): ms(rock(s),f'rock_{s}',.9,.35); ms(sap(s),f'sap_{s}',.8,1.0)
if job in('i','all'):
    go.hide_render=True
    for k in('ore','ingot','tube','gear','rubber','tire','bike','copper','wire','cabin'): shot([put(item(k),0,0,0,.35)],'it_'+k,192,192,0,.14,192/.78)
json.dump(meta,open(OUT+f'meta_{job}{only}.json','w')); print('done',len(meta))
