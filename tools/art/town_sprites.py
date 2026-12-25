"""機械小鎮精靈圖：樓層模組、屋頂、鎮公所、人車。用法 town_sprites.py b|p|i|all [名稱開頭]"""
import sys,json,os; from lib import *; import bld
reset(); bld.build_all(); H=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.normpath(H+'/../../art-raw/town')+'/'; os.makedirs(OUT,exist_ok=True)
M('roofT','#D9694A',.7,noise=.08); M('roofG','#3F8F80',.65,noise=.08); M('roofB','#4F7FA8',.65,noise=.07); M('roofY','#E8A93C',.65,noise=.07); M('roofP','#8C5B6E',.7,noise=.07)
M('wA','#FBEFD6',.7,noise=.03); M('wB','#F3D9B4',.7,noise=.04); M('wC','#CFE6DA',.7,noise=.03); M('wD','#F2C3A2',.7,noise=.04); M('wE','#DDE6EC',.7,noise=.03); M('wP','#E4CBD6',.7,noise=.03); M('wY','#F6DC9C',.7,noise=.03)
M('skin','#F2C39B',.7); M('timber','#8A5A36',.8); M('soil','#A8743F',.95,noise=.1); M('crop','#7DB84C',.9,noise=.1); M('lf','#4E9A4B',.85,noise=.12); M('lf2','#6FB553',.85,noise=.12); M('stoneL','#C9BEA6',.9,noise=.08)
PPU=128/2**.5; FH=.92; co=setup(100,100,1,(0,0,0),20,transparent=True,sun=3.9); sc=bpy.context.scene; bpy.context.view_layer.update(); base=co.location.copy(); q=co.matrix_world.to_quaternion(); meta={}
job=sys.argv[1]; only=sys.argv[2] if len(sys.argv)>2 else ''
g=B(); g.box(0,0,-.02,60,60,.02,'white',0); go=put(g.mesh('g'),0,0); go.is_shadow_catcher=True
def shot(objs,name,w,h,right=0,up=0,ppu=PPU):
    if not name.startswith(only): [bpy.data.objects.remove(o) for o in objs]; return
    sc.render.resolution_x=w; sc.render.resolution_y=h; co.data.ortho_scale=max(w,h)/ppu; co.location=base+q@Vector((right,up,0)); render(OUT+name+'.png'); meta[name]=[w,h,round(w/2-right*ppu,1),round(h/2+up*ppu,1)]
    for o in objs: bpy.data.objects.remove(o)
def ms(me,name,n,H,sh=True,rot=0,sc_=1): # n=佔地 H=高
    go.hide_render=not sh; ex=(H*.92+.3) if sh else .3; w=int((n*1.4142+.6+ex)*PPU); top=H*.866; h=int((n*.7071+.7+top)*PPU); shot([put(me,0,0,0,rot,sc_)],name,w,h,ex/2 if sh else 0,top/2)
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
WALL=dict(smelt='brick',tube='wC',gear='wY',tire='wP',bike='wA',h0='wA',h1='wD',h2='wC',h3='wE')
SHUT=dict(tube='teal',gear='mustD',tire='roofP',bike='red',h0='roofT',h1='roofB',h2='mustD',h3='teal')
def emblem(b,k,x,z,s=1):  # 掛在右側牆面，認得出這層在做什麼
    if k=='gear': b.gear(x+.07,-.12*s,z+.42,.33,.1,'must','X',12); b.gear(x+.07,.36*s,z+.62,.19,.1,'copper','X',8)
    if k=='tire': b.torus(x+.08,-.2*s,z+.38,.25,.085,'rubber','X'); b.torus(x+.12,.28*s,z+.36,.23,.08,'rubber','X')
    if k=='tube': [b.cyl(x+.06+.09*(j%2),0,z+.2+.13*j,.06,1.05,'steel','Y',bev=.01,seg=14) for j in range(4)]; [b.box(x+.12,t*.32,z+.08,.2,.06,.62,'must',.01) for t in(-1,1)]
    if k=='bike': wheel(b,x+.1,-.42,z+.32,.25); wheel(b,x+.1,.42,z+.32,.25); b.tube([(x+.1,-.42,z+.32),(x+.1,-.05,z+.3),(x+.1,.26,z+.62),(x+.1,-.14,z+.62),(x+.1,-.42,z+.32)],.035,'red',6); b.tube([(x+.1,.42,z+.32),(x+.1,.24,z+.76),(x+.1,.12,z+.78)],.035,'red',6); b.box(x+.1,-.2,z+.7,.1,.2,.05,'dark',.01)
    if k=='smelt': [b.box(x+.03,t*.62,z+.2,.07,.36,.42,'glow',.03) for t in(-1,0,1)]; [b.box(x+.04,t*.62,z+.62,.1,.5,.06,'dark',.01) for t in(-1,0,1)]
def floor(n,k,gnd):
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
def peepB(b,c,x,s=1,hat='must',ride=0):
    b.cyl(x,0,ride,.095*s,.27*s,c,r2=.07*s,seg=12,bev=.01); b.sph(x,0,ride+.355*s,.085*s,'skin'); b.cyl(x,0,ride+.395*s,.1*s,.05*s,hat,seg=12,bev=.01)
C4=[('red','must'),('blue','dark'),('teal','must'),('must','teal')]
def cart(i):
    c,h=C4[i]; b=B(); peepB(b,c,-.27,1.35,h); b.box(.2,0,.17,.56,.44,.07,'timber',.01); [b.box(.2,s*.21,.22,.56,.03,.13,'wood',.005) for s in(-1,1)]; [b.box(.2+s*.27,0,.22,.03,.44,.13,'wood',.005) for s in(-1,1)]; [b.cyl(.2,s*.25+.025,.16,.16,.05,'dark','Y',seg=16) for s in(-1,1)]; [b.tube([(-.06,s*.15,.24),(-.22,s*.12,.33)],.022,'timber',5) for s in(-1,1)]; return b.mesh('ca')
def bike(i):
    c,h=C4[i]; b=B(); [b.torus(x,0,.17,.15,.028,'dark','Y') for x in(-.17,.36)]; b.tube([(-.17,0,.17),(.08,0,.16),(.26,0,.42),(.0,0,.4),(-.17,0,.17)],.026,'red',6); b.tube([(.36,0,.17),(.27,0,.5)],.026,'red',6); b.tube([(.26,-.12,.52),(.26,.12,.52)],.02,'dark',5); peepB(b,c,.03,1.2,h,.38); b.box(-.42,0,.2,.42,.42,.06,'timber',.01); [b.box(-.42,s*.2,.25,.42,.03,.12,'wood',.005) for s in(-1,1)]; [b.box(-.42+s*.2,0,.25,.03,.42,.12,'wood',.005) for s in(-1,1)]; [b.cyl(-.42,s*.24+.02,.13,.13,.04,'dark','Y',seg=14) for s in(-1,1)]; return b.mesh('bi')
def peep(i): c,h=(('red','must'),('blue','dark'),('must','teal'),('teal','must'),('white','red'),('purple','must'))[i]; b=B(); peepB(b,c,0,1.35,h); return b.mesh('pp')
def ride(i): c,h=C4[i]; b=B(); [b.torus(x,0,.17,.15,.028,'dark','Y') for x in(-.2,.3)]; b.tube([(-.2,0,.17),(.04,0,.16),(.2,0,.42),(-.04,0,.4),(-.2,0,.17)],.026,('teal','red','must','blue')[i],6); b.tube([(.3,0,.17),(.21,0,.5)],.026,'teal',6); peepB(b,c,-.02,1.2,h,.38); return b.mesh('rd')
def item(k):
    b=B()
    if k=='ore': [b.sph(x,y,z,.13,'oreI',ico=1,jit=.12,seed=i) for i,(x,y,z) in enumerate(((0,.1,.09),(.15,-.06,.09),(-.13,-.06,.09),(.02,0,.24)))]
    if k=='ingot': b.box(-.12,0,0,.2,.4,.13,'steel',.02,taper=.78); b.box(.12,0,0,.2,.4,.13,'steel',.02,taper=.78); b.box(0,0,.13,.2,.4,.13,'steel',.02,taper=.78)
    if k=='tube': [b.cyl(0,y,z,.068,.5,'mint','X',seg=16,bev=.01) for y,z in((-.14,.07),(0,.07),(.14,.07),(-.07,.19),(.07,.19))]; [b.cyl(.25,y,z,.045,.012,'dark','X',seg=14,bev=0) for y,z in((-.14,.07),(0,.07),(.14,.07),(-.07,.19),(.07,.19))]
    if k=='gear': b.gear(0,0,.07,.25,.13,'must',teeth=9)
    if k=='rubber': b.box(0,0,0,.4,.3,.16,'cream',.05); b.box(.02,0,.16,.34,.26,.13,'white',.05)
    if k=='tire': b.torus(0,0,.075,.19,.075,'rubber'); b.torus(.02,0,.21,.19,.075,'rubber'); b.torus(.02,0,.27,.19,.018,'steelD')
    if k=='bike': [b.torus(x,0,.15,.13,.03,'dark','Y') for x in(-.22,.22)]; b.tube([(-.22,0,.15),(0,0,.14),(.15,0,.38),(-.08,0,.36),(-.22,0,.15)],.03,'red',6); b.tube([(.22,0,.15),(.14,0,.46),(.2,0,.5)],.03,'red',6); b.box(-.09,0,.38,.15,.09,.045,'dark',.01)
    return b.mesh('it')
def stall(c): b=B(); b.box(0,0,0,1.1,.7,.42,'timber',.02); [b.box(-.34+.34*i,-.05,.42,.28,.46,.12,('terra','crop','must')[i],.05) for i in range(3)]; [b.cyl(s*.52,t*.32,0,.025,1.15,'white',seg=6,bev=0) for s in(-1,1) for t in(-1,1)]; awn(b,0,.16,1.18,1.3,c); return b.mesh('st')
def lamp(): b=B(); b.cyl(0,0,0,.07,.1,'dark',seg=12); b.cyl(0,0,0,.032,1.05,'dark',seg=8,bev=0); b.box(0,0,1.05,.2,.2,.04,'dark',.01); b.box(0,0,1.09,.15,.15,.2,'glassW',.02); b.cyl(0,0,1.29,.15,.1,'dark',r2=.02,seg=4,rot=PI/4,bev=0); return b.mesh('lp')
def pole(): b=B(); b.cyl(0,0,0,.05,2.2,'white',seg=10); b.sph(0,0,2.25,.09,'must'); return b.mesh('po')
def rock(s):
    b=B(); r=random.Random(s)
    for i in range(5): a=r.uniform(0,6.3); d=r.uniform(.05,.3); b.sph(math.cos(a)*d,math.sin(a)*d,.06,r.uniform(.1,.2),'oreI',ico=1,jit=.16,seed=s*9+i)
    b.sph(.05,.02,.1,.23,'oreI',ico=1,jit=.16,seed=s); return b.mesh('rk')
def sap(s): b=B(); rtree(b,0,0,0,.62+.12*s,'lf' if s%2 else 'lf2'); return b.mesh('sp')
def bench(): b=B(); b.box(0,0,.16,.8,.26,.05,'wood',.01); b.box(0,.14,.24,.8,.04,.2,'wood',.01); [b.box(s*.32,0,0,.05,.24,.17,'dark',.01) for s in(-1,1)]; return b.mesh('be')
if job in('b','all'):
    for k,n in dict(smelt=3,bike=3,tube=2,gear=2,tire=2,h0=2,h1=2,h2=2,h3=2).items(): ms(floor(n,k,1),f'g_{k}',n,FH+.1,0); ms(roof(n,k),f'r_{k}',n,1.9 if k=='smelt' else 1.2,0); ms(floor(n,k,0),f'u{n}_{k}',n,FH,0)
    for k in('tube','gear','tire'): ms(floor(3,k,0),f'u3_{k}',3,FH,0)
    for n in(2,3):
        for f in(1,2,3): # 只有影子
            b=B(); t=.1+f*FH; b.box(0,0,0,n-.1,n-.1,t,'white',.02); b.prism(0,0,t,n-.1,n-.1,.75,'white','X',.1); go.hide_render=False; h=t+.75; ex=h*.92+.3; o=put(b.mesh('s'),0,0); o.visible_camera=False; w_=int((n*1.4142+.6+ex)*PPU); hh=int((n*.7071+.9)*PPU); shot([o],f'sh{n}_{f}',w_,hh,ex/2,0)
    for l in(1,2,3): ms(mine(l),f'mine_{l}',3,3.7+.75*(l-1)); ms(rubber(l),f'rubber_{l}',3,1.4+1.22*(l-1))
    ms(hall(),'hall',4,5.1); ms(fount(),'fount',2,1.0)
    for f in range(8): go.hide_render=True; shot([put(geart(f),0,0)],f'spin_{f}',128,128,0,.88)
if job in('p','all'):
    def two(fn,name,n,w,h,up):
        for i in range(n):
            me=fn(i)
            for d in range(4): go.hide_render=False; shot([put(me,0,0,0,d*PI/2)],f'{name}{i}_{d}',w,h,.1,up)
    two(cart,'cart',4,156,120,.2); two(bike,'cyc',4,164,130,.3); two(peep,'peep',6,104,92,.22); two(ride,'ride',4,130,122,.3)
    for i,c in enumerate(('red','must','roofG')): ms(stall(c),f'stall_{i}',1.3,1.3)
    ms(lamp(),'lamp',.5,1.45); ms(pole(),'pole',.4,2.4); ms(bench(),'bench',.9,.5)
    for s in range(3): ms(rock(s),f'rock_{s}',.9,.35); ms(sap(s),f'sap_{s}',.8,1.0)
if job in('i','all'):
    go.hide_render=True
    for k in('ore','ingot','tube','gear','rubber','tire','bike'): shot([put(item(k),0,0,0,.35)],'it_'+k,192,192,0,.14,192/.78)
p=OUT+f'meta_{job}.json'; old=json.load(open(p)) if only and os.path.exists(p) else {}; old.update(meta); json.dump(old,open(p,'w')); print('done',len(meta))
