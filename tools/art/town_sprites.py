"""機械小鎮精靈圖：樓層模組、屋頂、鎮公所、人車。用法 town_sprites.py b|p|i|all [名稱開頭]"""
import sys,json,os; from lib import *; import bld
reset(); bld.build_all(); H=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.normpath(H+'/../../art-raw/town')+'/'; os.makedirs(OUT,exist_ok=True)
M('roofT','#D9694A',.7,noise=.08); M('roofG','#3F8F80',.65,noise=.08); M('roofB','#4F7FA8',.65,noise=.07); M('roofY','#E8A93C',.65,noise=.07); M('roofP','#8C5B6E',.7,noise=.07)
M('wA','#FBEFD6',.7,noise=.03); M('wB','#F3D9B4',.7,noise=.04); M('wC','#CFE6DA',.7,noise=.03); M('wD','#F2C3A2',.7,noise=.04); M('wE','#DDE6EC',.7,noise=.03); M('wP','#E4CBD6',.7,noise=.03); M('wY','#F6DC9C',.7,noise=.03)
M('brickL','#CC7650',.8); M('brickD','#9C4C32',.8); M('fire','#FF8A1E',.6,emit=.85); M('aqua','#4FBFE0',.15,coat=.5); M('ivy','#4F8F45',.85,noise=.15); M('slate','#5B6F7C',.7,noise=.08); M('skin','#F2C39B',.7); M('timber','#8A5A36',.8); M('soil','#A8743F',.95,noise=.1); M('crop','#7DB84C',.9,noise=.1); M('lf','#4E9A4B',.85,noise=.12); M('lf2','#6FB553',.85,noise=.12); M('stoneL','#C9BEA6',.9,noise=.08)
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
    # 外框、窗格、窗楣、窗台、百葉窗
    def bx(u,out,dz,wu,d,hz,mat,bev=.008): b.box(x+(u if face=='y' else out),y+(-out if face=='y' else u),z+dz,wu if face=='y' else d,d if face=='y' else wu,hz,mat,bev)
    bx(0,0,0,w+.09,.05,h+.09,'white'); bx(0,.02,.045,w,.05,h,m); bx(0,.045,.045,.022,.02,h,'white',.003); bx(0,.045,.045+h*.6,w,.02,.022,'white',.003)
    bx(0,.045,-.035,w+.18,.1,.045,'white'); bx(0,.03,h+.09,w+.16,.09,.04,'white')
    if shut:
        for t in(-1,1): bx(t*(w/2+.115),.022,.02,.115,.035,h+.05,shut); [bx(t*(w/2+.115),.042,.07+j*(h-.03)/4,.08,.012,.022,'white' if 0 else shut,.003) for j in range(4)]
def awn(b,x,y,z,L,m='red'):
    n=max(3,int(L/.22))
    for i in range(n): b.box(x+(i+.5)/n*L-L/2,y-.2,z,L/n,.46,.05,m if i%2==0 else 'white',.005,tilt=('X',.38)); b.cyl(x+(i+.5)/n*L-L/2,y-.41,z-.09,L/n*.5,.03,m if i%2==0 else 'white','Y',bev=0,seg=14)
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
def plinth(b,n,w,h=.2):
    b.box(0,0,0,n-.04,n-.04,.1,'concD',.02); b.box(0,0,.08,w+.06,w+.06,h,'stoneL',.03); H=w/2+.035
    for i in range(int(n*5)): t=(i+.5)/int(n*5)*w-w/2; j=i%2; b.box(t,-H,.11+.09*j,w/n/5.5,.03,.07,'concD' if i%3 else 'white',.012); b.box(H,t,.11+.09*(1-j),.03,w/n/5.5,.07,'concD' if (i+1)%3 else 'white',.012)
def quoin(b,W,z,H_,m='white'):
    H=W/2
    for i in range(6):
        a,c=(.2,.12) if i%2 else (.12,.2); h=(H_-.12)/6
        for sx,sy in((-1,-1),(1,-1),(1,1)): b.box(sx*(H-a/2+.012),sy*(H-c/2+.012),z+i*h+.01,a+.02,c+.02,h-.015,m,.012)
def bricks(b,W,z,H_,n,sd=1):
    r=random.Random(sd); H=W/2
    for i in range(n): t=r.uniform(-.47,.47)*W; q=z+.05+r.randrange(int((H_-.15)/.075))*.075; m=r.choice(['brickL','brickD','brickL']); e=i*.0002; (b.box(t,-H-.005-e,q,.17,.02,.06,m,.006) if i%2 else b.box(H+.005+e,t,q,.02,.17,.06,m,.006))
def cornice(b,W,z,m='white',d='white'):
    b.box(0,0,z-.05,W+.1,W+.1,.06,m,.012); b.box(0,0,z,W+.2,W+.2,.05,m,.012); k=int(W/.2)
    for i in range(k): t=(i+.5)/k*W-W/2; b.box(t,-W/2-.05,z-.1,.075,.09,.055,d,.006); b.box(W/2+.05,t,z-.1,.09,.075,.055,d,.006)
def ivy(b,x,y,z,h,face,sd=1):
    r=random.Random(sd)
    for i in range(int(h*46)): q=r.random(); t=r.gauss(0,.13)*(1.5-q); b.sph(x+(t if face=='y' else .03),y+(-.03 if face=='y' else t),z+q*h,r.uniform(.035,.07),'ivy' if i%3 else 'lf2',ico=1,jit=.15,seed=i)
def door(b,t,H,m='teal',w=.4,porch=None):
    b.box(t,-H-.02,.1,w+.12,.07,.7,'white',.02); b.box(t,-H-.05,.1,w,.05,.63,m,.015); b.box(t,-H-.08,.42,w*.66,.02,.24,'glassW',.01); [b.box(t+v*w*.21,-H-.08,.16,w*.3,.02,.2,m,.015) for v in(-1,1)]; b.sph(t+w*.38,-H-.09,.4,.022,'must'); b.box(t,-H-.12,.08,w+.2,.18,.05,'stoneL',.01)
    if porch: b.prism(t,-H-.16,.84,w+.14,.3,.2,porch,'Y',.06); [b.tube([(t+v*(w/2+.09),-H-.02,.62),(t+v*(w/2+.09),-H-.26,.84)],.02,'timber',5) for v in(-1,1)]
def rail(b,W,H,z,d=.3,m='dark'):
    # 鑄鐵陽台
    b.box(0,-H-d/2,z-.02,W,d,.05,'white',.012); b.box(0,-H-d+.02,z+.25,W,.03,.03,m,.005); k=int(W/.09); [b.box((i+.5)/k*W-W/2,-H-d+.02,z+.02,.016,.016,.24,m,.002) for i in range(k)]; [b.box(v*W/2,-H-d/2,z+.25,.03,d,.03,m,.005) for v in(-1,1)]; [b.box(v*W*.4,-H-.1,z-.12,.05,.2,.12,'white',.01) for v in(-1,1)]
def barrel(b,x,y,s=1): b.cyl(x,y,.1,.095*s,.2*s,'timber',seg=14); [b.cyl(x,y,.1+q*s,.1*s,.02*s,'steelD',seg=14,bev=0) for q in(.04,.14)]
def crate(b,x,y,s=.2,z=.1): b.box(x,y,z,s,s,s,'wood',.01); [b.box(x,y-s/2-.005,z+q*s,s+.02,.02,s*.16,'timber',.004) for q in(.02,.82)]; [b.box(x+s/2+.005,y,z+q*s,.02,s+.02,s*.16,'timber',.004) for q in(.02,.82)]
def fine(n,k,gnd):
    b=B(); w=n-.16; z=.1 if gnd else 0; W=w+(0 if gnd else .05); H=W/2; hs=k[0]=='h'; F=FH; wm=WALL[k]
    if gnd: plinth(b,n,w)
    b.box(0,0,z,W,W,F,wm,.03)
    if k=='smelt':
        bricks(b,W,z,F,110,3+gnd); m=3
        for sx,sy in((-1,-1),(1,-1),(1,1),(0,-1),(1,0)): b.box(sx*H*(1 if sx and sy else 1),sy*H,z,.2,.2,F-.02,'brickD',.02); b.box(sx*H,sy*H,z+F-.12,.27,.27,.09,'white',.015); b.box(sx*H,sy*H,z+.0,.26,.26,.16,'stoneL',.02)
        for i,t in enumerate((-.7,.7)):
            for f in 'yx':
                if gnd and f=='y' and i==1: b.box(t,-H-.02,z,.86,.07,.72,'white',.02); b.box(t,-H-.05,z,.74,.05,.66,'timber',.01); [b.box(t,-H-.08,z+.06+.12*j,.72,.02,.03,'dark',.004) for j in range(5)]; lampw(b,t+.52,-H,.78)
                else: # 拱形爐口
                    P=(lambda o,q,wu,d,h,mm:b.box(t,-H-o,q,wu,d,h,mm,.02)) if f=='y' else (lambda o,q,wu,d,h,mm:b.box(H+o,t,q,d,wu,h,mm,.02))
                    P(.01,z+.12,.76,.08,.42,'stoneL'); (b.cyl(t,-H+.03,z+.54,.38,.08,'stoneL','Y',bev=.01) if f=='y' else b.cyl(H-.03,t,z+.54,.38,.08,'stoneL','X',bev=.01)); P(.04,z+.16,.56,.06,.38,'fire'); (b.cyl(t,-H-.02,z+.54,.28,.055,'fire','Y',bev=0) if f=='y' else b.cyl(H+.015,t,z+.54,.28,.055,'fire','X',bev=0)); [P(.075,z+.16,.03,.02,.6,'dark') if 0 else (b.box(t+q*.17,-H-.075,z+.16,.03,.02,.56,'dark',.004) if f=='y' else b.box(H+.075,t+q*.17,z+.16,.02,.03,.56,'dark',.004)) for q in(-1,0,1)]; P(.075,z+.34,.56,.02,.035,'dark')
        b.pipe([(H+.12,-1.18,z),(H+.12,-1.18,z+F)],.05,'copper'); cornice(b,W,z+F-.04,'brickD','white'); return b.mesh('f')
    if k=='tube':
        # 鋼骨玻璃廠房
        for f in 'yx':
            for i in range(3):
                t=(i-1)*W/3; q=W/3-.12; lo=gnd and f=='y' and i==1
                X=(lambda u,o,dz,wu,d,h,mm:b.box(t+u,-H-o,z+dz,wu,d,h,mm,.008)) if f=='y' else (lambda u,o,dz,wu,d,h,mm:b.box(H+o,t+u,z+dz,d,wu,h,mm,.008))
                if f=='x' and i==1: continue
                if lo: X(0,.02,0,q+.06,.06,.74,'white'); X(0,.045,0,q,.05,.7,'roofG'); [X(0,.075,.1+.12*j,q,.015,.025,'white') for j in range(5)]
                else: X(0,.01,.24,q+.05,.05,.54,'white'); X(0,.03,.27,q,.05,.48,'glassW' if (i+gnd)%2 else 'glass'); [X((u-1)*q/3,.06,.27,.018,.015,.48,'white') for u in(.5,1.5)]; X(0,.06,.52,q,.015,.02,'white')
        for t in(-1,-.333,.333,1): b.box(t*H,-H-.01,z,.09,.09,F,'teal',.01); b.box(H+.01,t*H,z,.09,.09,F,'teal',.01)
        emblem(b,k,H,z+.04); b.box(H+.06,0,z+.78,.12,1.3,.07,'must',.01); cornice(b,W,z+F-.05,'teal','white')
        if gnd: crate(b,-.62,-H-.02,.0001) if 0 else None; awn(b,0,-H,z+.76,W*.36,'roofG')
        return b.mesh('f')
    m=max(2,round(w/.72)); tim=k in('gear','h0','tire'); beamc='timber' if k!='tire' else 'roofP'
    if tim:
        for i in range(m+1): t=i/m*W-H; b.box(t,-H-.005,z,.075,.05,F,beamc,.01); b.box(H+.005,t,z,.05,.075,F,beamc,.01)
        b.box(0,-H-.005,z+.2,W,.05,.055,beamc,.01); b.box(H+.005,0,z+.2,.05,W,.055,beamc,.01)
        for i in range(m): # 斜撐
            t0,t1=i/m*W-H+.05,(i+1)/m*W-H-.05
            if not hs or not gnd: beam(b,(H+.02,t0,z+.02),(H+.02,t0+.18,z+.2),.05,beamc); beam(b,(H+.02,t1,z+.02),(H+.02,t1-.18,z+.2),.05,beamc)
    else: quoin(b,W,z,F)
    for i in range(m):
        t=(i+.5)/m*W-H
        if gnd and hs:
            if i==(int(k[1])%2): door(b,t,H,('teal','red','roofB','mustD')[int(k[1])],porch=('roofT','roofB','roofY','roofG')[int(k[1])]); lampw(b,t+(.38 if i==0 else -.38),-H,.72)
            else: win(b,t,-H,z+.27,'y',.32,.4,'glassW',SHUT[k]); flowers(b,t,-H-.13,z+.17,.5)
        elif gnd: # 店面櫥窗
            if i==(m//2 if n==3 else 0): door(b,t,H,dict(gear='mustD',tire='roofP',bike='red')[k],.42)
            else: b.box(t,-H-.02,z+.1,.62,.07,.6,'white',.015); b.box(t,-H-.05,z+.16,.53,.05,.49,'glassW',.01); b.box(t,-H-.08,z+.16,.02,.02,.49,'white',.003); b.box(t,-H-.09,z+.06,.68,.12,.06,beamc,.01); [b.sph(t+(j-1)*.15,-H-.09,z+.17,.055,('must','red','teal')[j],ico=2) for j in range(3)] if k!='bike' else wheel(b,t,-H-.1,z+.38,.17,'Y','dark','red')
        else: win(b,t,-H,z+.25,'y',.3,.42,'glassW' if i%2 else 'glass',SHUT.get(k)); (flowers(b,t,-H-.13,z+.15,.44) if not(hs and k in('h2','h1')) and k!='bike' else None)
    if hs:
        for i in range(m): win(b,H,(i+.5)/m*W-H,z+.27,'x',.3,.4,'glass' if (i+gnd)%2 else 'glassW',SHUT[k])
        if k=='h0': ivy(b,H*.86,-H,z,F*(.95 if gnd else .55),'y',5); ivy(b,H,-H*.8,z,F*.8 if gnd else .3,'x',8)
        if k=='h3': ivy(b,H,H*.75,z,F*.9 if gnd else .6,'x',4)
        if not gnd and k in('h1','h2'): rail(b,W*.94,H,z+.02)
        if not gnd and k=='h3': b.box(H+.1,0,z+.12,.26,.62,.66,'white',.03); [b.box(H+.24,(j-.5)*.28,z+.26,.03,.22,.42,'glassW',.01) for j in(0,1)]; b.box(H+.12,0,z+.78,.34,.72,.07,'roofG',.02); b.box(H+.1,0,z+.05,.18,.4,.08,'white',.02)
    else:
        emblem(b,k,H+.01,z+.06,1 if n==2 else 1.3)
        if gnd: awn(b,0,-H,z+.77,W*.98,dict(gear='must',tire='roofP',bike='red')[k]); lampw(b,H*.92,-H-.04,.6)
        elif k=='bike': rail(b,W*.96,H,z+.02); [flowers(b,t*.9,-H-.33,z+.0,.5) for t in(-1,0,1)]
    cornice(b,W,z+F-.05,'white',beamc if tim else 'white'); return b.mesh('f')
def floor(n,k,gnd):
    if k in('wire','cabin'): return alpine(n,k,gnd)
    return fine(n,k,gnd)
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
def chim(b,x,y,z,h,m='brick',s=.24):
    b.box(x,y,z,s,s,h,m,.015); r=random.Random(int(h*99)); [b.box(x+r.uniform(-.3,.3)*s,y-s/2,z+j*h/6,.09,.015,.045,'brickL',.004) for j in range(6)] if m=='brick' else None; b.box(x,y,z+h-.1,s+.07,s+.07,.05,'white',.01); b.box(x,y,z+h,s+.04,s+.04,.05,'stoneL',.01); [b.cyl(x+q*s*.24,y,z+h+.04,.045,.13,'terra',r2=.035,seg=10,bev=0) for q in(-1,1)]
def dorm(b,x,y,z,w,m,wall='white',fl=True):
    b.box(x,y+.16,z,w,.5,.42,wall,.015); b.prism(x,y+.16,z+.42,w,.56,w*.52,m,'Y',.07); win(b,x,y-.09,z+.05,'y',w*.5,.27); [b.tube([(x+v*(w/2+.07),y-.19,z+.42),(x,y-.19,z+.44+w*.52)],.025,'white',5) for v in(-1,1)]
    if fl: flowers(b,x,y-.19,z-.03,w*.8)
def hip(b,z,w,h,m,over=.14,seg=9):
    # 四坡屋頂：一圈一圈往內縮的瓦片
    a=w+2*over
    for i in range(seg): t0=i/seg; q=a*(1-t0*.86); b.box(0,0,z+h*t0,q,q,h/seg+.035,m,.018,taper=1-.86/seg/(1-t0*.86)*.75)
    for sx,sy in((-1,-1),(1,-1),(1,1)): b.tube([(sx*a/2,sy*a/2,z+.03),(sx*a*.07,sy*a*.07,z+h+.04)],.035,m,6)
    b.box(0,0,z+h,a*.15,a*.15,.07,'white',.01); b.cyl(0,0,z+h+.05,.02,.3,'must',seg=6,bev=0); b.sph(0,0,z+h+.36,.05,'must')
def fineroof(n,k):
    b=B(); w=n-.1
    if k=='smelt':
        b.box(0,0,0,w+.08,w+.08,.1,'concD',.02); b.box(0,0,.1,w-.2,w-.2,.03,'conc',.01)
        for t in range(9): u=(t-4)/4*(w/2-.03); [b.box(u,v*(w/2-.03),.1,.19,.13,.17 if t%2 else .25,'brick',.015) for v in(-1,1)]; 0<t<8 and [b.box(v*(w/2-.03),u,.1,.13,.19,.17 if t%2 else .25,'brick',.015) for v in(-1,1)]
        for x,h,R0 in((-.8,2.0,.27),(.05,1.55,.23)):
            b.box(x,.68,.1,R0*2.5,R0*2.5,.28,'stoneL',.03); b.cyl(x,.68,.36,R0,h-.3,'brick',r2=R0*.7,seg=24); [b.torus(x,.68,.36+q*(h-.3),R0*(1-.3*q)+.012,.022,'steelD',seg=24) for q in(.2,.45,.7)]; b.cyl(x,.68,h-.12,R0*.86,.1,'white',seg=24); b.cyl(x,.68,h,R0*.76,.09,'brickD',seg=24); b.cyl(x,.68,h+.05,R0*.56,.05,'coal',bev=0); [b.box(x+R0*.92,.68-.0,.45+j*.12,.03,.14,.018,'dark',0) for j in range(int((h-.6)/.12))]
        b.cyl(.92,.62,.12,.36,.62,'steel',seg=26); b.cyl(.92,.62,.74,.4,.22,'roofT',r2=.04,seg=26,bev=0); [b.torus(.92,.62,q,.365,.02,'steelD') for q in(.24,.5)]
        b.box(.62,-.62,.12,1.15,.9,.34,'brick',.02); b.prism(.62,-.62,.46,1.15,.9,.42,'roofT','X',.1); [b.box(.62+t*.3,-1.09,.2,.18,.04,.18,'glassW',.01) for t in(-1,0,1)]
        b.box(-.75,-.7,.12,.72,.72,.12,'white',.01); [b.box(-.75+(t-.5)*.34,-.7,.2,.3,.62,.05,'glass',.01) for t in(0,1)]; b.pipe([(-.8,.3,.3),(-.8,-.1,.3),(.2,-.1,.3),(.2,-.3,.3)],.07,'copper'); b.pipe([(.05,.4,.7),(.5,.4,.7),(.6,.5,.5)],.05,'copper'); crate(b,-.2,-1.0,.2,.12)
    elif k=='tube':
        for i in range(3): # 鋸齒天窗
            y=(i-1)*w/3; b.prism(0,y,0,w,w/3,.5,'roofG','X',.0); b.box(0,y-w/6*.52,.08,w*.92,.035,.3,'white',.005,tilt=('X',-.72)); [b.box((j-2)*w*.18,y-w/6*.56,.1,w*.155,.035,.26,'glass',.005,tilt=('X',-.72)) for j in range(5)]
        b.box(0,0,-.02,w+.08,w+.08,.07,'white',.015); [ (b.cyl(x,.55,.2,.1,.5,'steel',seg=16), b.cyl(x,.55,.72,.15,.1,'steelD',r2=.05,seg=16)) for x in(-.55,.55)]
    elif k in('h1','h2x'):
        h=w*.46; hip(b,0,w,h,'roofB'); chim(b,-.42,.3,.15,h*1.1); dorm(b,.12,-w*.36,.12,.44,'roofB')
    elif k=='h2':
        h=w*.52; b.prism(0,0,0,w,w,h,'roofY','Y',.14); b.box(0,-w/2+.05,0,w*.62,.1,h*.4,'wC',.01); b.prism(0,-w/2+.05,0,w*.96,.1,h*.94,'wC','Y',0); win(b,0,-w/2-.01,h*.16,'y',.26,.3,'glassW','mustD'); flowers(b,0,-w/2-.12,h*.08,.4); [b.box(v*w*.18,-w/2-.02,.02,.05,.04,h*.5,'timber',.005) for v in(-1,1)]; chim(b,.42,.35,h*.3,h*.85); b.cyl(w*.36,-w*.1,h*.35,.07,.1,'steel',seg=10) if 0 else None
    elif k=='h3':
        h=.62; b.box(0,0,0,w+.16,w+.16,.05,'white',.01)
        for i in range(6): q=w+.1-.62*(i/6)**.8*.62; b.box(0,0,.04+i*h/6,q,q,h/6+.03,'roofG',.015,taper=.97)
        b.box(0,0,h+.02,w*.72,w*.72,.07,'white',.012); b.box(0,0,h+.08,w*.6,w*.6,.05,'slate',.01); [dorm(b,t*.42,-w*.42,.1,.4,'roofG') for t in(-1,1)]; b.box(w*.42,0,.1,.3,.46,.44,'white',.02); win(b,w*.42+.15,0,.16,'x',.24,.28); b.prism(w*.42-.05,0,.54,.5,.46,.24,'roofG','X',.06); chim(b,-.35,.35,h,.45); [b.box(v*w*.3,-w*.3,h+.12,.03,.03,.16,'dark',.003) for v in(-1,1)]; b.box(0,-w*.3,h+.27,w*.62,.025,.025,'dark',.003); b.box(w*.3,0,h+.27,.025,w*.62,.025,'dark',.003); flowers(b,-.2,-.38,h+.12,.5)
    else:
        rm=dict(gear='roofY',tire='roofP',bike='roofT',h0='roofT')[k]; h=w*(.46 if n==2 else .38); wm=WALL[k]; b.prism(0,0,0,w,w,h,rm,'X',.14); b.prism(w/2-.02,0,0,.06,w*.98,h*.96,wm,'X',0)
        for v in(-1,1): beam(b,(w/2+.03,v*w*.3,.02),(w/2+.03,0,h*.72),.06,'timber' if k!='tire' else 'roofP')
        b.box(w/2+.03,0,h*.3,.05,.3,.28,'white',.01); b.box(w/2+.05,0,h*.3+.04,.05,.22,.2,'glassW',.01)
        chim(b,-w*.3,.22,h*.4,h*.95)
        if k=='bike': [dorm(b,t*.78,-w*.32,h*.2,.52,'roofT','wA') for t in(-1,1)]; b.box(0,-w*.36,h*.2,.8,.3,.72,'wA',.02); b.prism(0,-w*.3,h*.2+.72,.8,.5,.34,'roofT','Y',.08); wheel(b,0,-w*.36-.2,h*.2+.4,.27,'Y','dark','red'); b.cyl(0,-w*.36-.15,h*.2+.4,.31,.02,'must','Y',bev=0) if 0 else None; [b.cyl(v*w*.46,0,h+.02,.015,.45,'white',seg=6,bev=0) for v in(-1,1)]; [b.box(v*w*.46+.13,0,h+.3,.24,.02,.15,('must','teal')[v>0],.004) for v in(-1,1)]
        if k=='gear': b.box(.3,-.12,h*.55,.56,.56,.72,'white',.02); cornice(b,.56,h*.55+.72,'white','timber'); b.cyl(.3,-.12,h*.55+.78,.5,.52,'roofY',r2=.03,seg=4,rot=PI/4,bev=0); b.sph(.3,-.12,h*.55+1.34,.05,'copper'); b.gear(.3,-.44,h*.55+.38,.25,.06,'copper','Y',12,hole='white'); b.gear(.62,-.12,h*.55+.38,.25,.06,'copper','X',12,hole='white'); dorm(b,-.42,-w*.33,h*.18,.4,'roofY','wY')
        if k=='tire': dorm(b,-.35,-w*.33,h*.18,.44,'roofP','wP'); [b.torus(.42,-.36,h*.55+.13*j,.23,.08,'rubber') for j in(0,1,2)]; b.box(.42,-.36,h*.3,.5,.5,.25,'white',.02)
        if k=='h0': dorm(b,.3,-w*.33,h*.18,.46,'roofT','wA')
    return b.mesh('r')
def roof(n,k):
    if k not in('wire','cabin'): return fineroof(n,k)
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
def fence(b,x0,y0,x1,y1,z=.08,m='white'):
    L=math.hypot(x1-x0,y1-y0); k=max(2,round(L/.17)); [b.box(x0+(x1-x0)*i/k,y0+(y1-y0)*i/k,z,.035,.035,.24,m,.006) for i in range(k+1)]; [b.box((x0+x1)/2,(y0+y1)/2,z+q,abs(x1-x0)+.03,abs(y1-y0)+.03,.03,m,.004) for q in(.08,.17)]
def rubber(l):
    b=B(); b.box(0,0,0,2.94,2.94,.07,'stoneL',.02); b.box(0,0,.04,2.8,2.8,.05,'soil',.02)
    for j in(-1,0,1): b.box(-.0,j*.9,.07,2.6,.5,.08,'soil',.04); [b.sph((i-6)*.2,j*.9+.2*(1 if i%2 else -1),.15,.05,'lf2',ico=1,jit=.2,seed=i) for i in range(13) if not(j==-1 and i>6)]
    for j in(-1,0,1):
        for i in(-1,0,1):
            if (i,j)!=(1,-1): rtree(b,i*.9,j*.9,.12,1.0 if l==1 else .92,'lf' if (i+j)%2 else 'lf2')
    fence(b,-1.4,-1.42,.25,-1.42); fence(b,1.42,-.3,1.42,1.4)
    x,y=.93,-.92; b.box(x,y,.06,.98,.92,.18,'stoneL',.02); b.box(x,y,.2,.9,.84,.6,'wA',.02); [b.box(x+u*.44,y+v*.41,.2,.08,.08,.6,'timber',.01) for u,v in((-1,-1),(1,-1),(1,1))]; b.box(x-.2,y-.43,.1,.32,.05,.52,'teal',.015); win(b,x+.2,y-.42,.36,'y',.2,.26); win(b,x+.45,y,.36,'x',.26,.28,'glassW','roofG'); flowers(b,x+.58,y,.27,.4,'x'); b.prism(x,y,.8,.9,.84,.46,'roofG','X',.13); chim(b,x-.2,y+.2,1.0,.32,s=.16); [barrel(b,.22+.0*i,-1.0-.24*i,.95) for i in(0,1)]; b.cyl(.0,-1.22,.1,.1,.2,'white',seg=14)
    for f in range(1,l):
        z=f*1.22; [(b.box(s*1.32,t*1.32,z-1.14,.12,.12,1.16,'white',.012),b.box(s*1.32,t*1.32,z-.12,.2,.2,.08,'white',.01)) for s in(-1,1) for t in(-1,1)]; [beam(b,(s*1.32,-1.34,z-.34),(s*1.05,-1.34,z-.04),.06,'white') for s in(-1,1)]; [beam(b,(1.34,s*1.32,z-.34),(1.34,s*1.05,z-.04),.06,'white') for s in(-1,1)]
        b.box(0,0,z,2.84,2.84,.1,'timber',.02); b.box(0,0,z+.06,2.64,2.64,.1,'soil',.02)
        for j in(-1,0,1):
            for i in(-1,0,1): rtree(b,i*.85,j*.85,z+.12,.8,'lf2' if (i+j+f)%2 else 'lf')
        fence(b,-1.4,-1.4,1.4,-1.4,z+.08); fence(b,1.4,-1.4,1.4,1.4,z+.08); r=random.Random(f); [b.sph(-1.3+.13*i,-1.45,z+.04-r.uniform(0,.22),.06,'ivy' if i%2 else 'lf2',ico=1,jit=.2,seed=i) for i in range(21)]; [b.sph(1.45,-1.3+.13*i,z+.04-r.uniform(0,.22),.06,'ivy' if i%2 else 'lf2',ico=1,jit=.2,seed=i) for i in range(21)]
    return b.mesh('rb')
def mine(l):
    # 鐵礦場：鋼造井架、雙捲揚輪、礦車軌道、磚造機房
    b=B(); b.box(0,0,0,2.94,2.94,.1,'concD',.03); b.box(0,0,.06,2.8,2.8,.06,'conc',.02); T=2.2+.75*(l-1); X,Y=-.45,.45
    b.box(X,Y,.1,1.35,1.35,.42,'brick',.03); [b.box(X+(((i*37)%100)/100-.5)*1.2,Y-.68,.15+.075*(i%5),.17,.02,.06,'brickL' if i%2 else 'brickD',.006) for i in range(16)]; [b.box(X+.68,Y+(((i*43)%100)/100-.5)*1.2,.15+.075*(i%5),.02,.17,.06,'brickL' if i%2 else 'brickD',.006) for i in range(16)]; b.box(X,Y,.5,1.45,1.45,.07,'white',.012); b.box(X,Y-.68,.1,.56,.05,.36,'coal',.01); b.box(X,Y-.7,.44,.7,.07,.07,'must',.01)
    P=lambda u,v,z:(X+u*(.56-.22*(z-.5)/T),Y+v*(.56-.22*(z-.5)/T),z); n=3+l
    for u in(-1,1):
        for v in(-1,1): beam(b,P(u,v,.5),P(u,v,T),.12,'teal')
    for i in range(n):
        z0,z1=.55+(T-.55)*i/n,.55+(T-.55)*(i+1)/n
        for u,v,q,w_ in((-1,-1,1,-1),(1,-1,1,1),(-1,1,1,1),(-1,-1,-1,1)): beam(b,P(u,v,z1),P(q,w_,z1),.075,'teal')
        for u,v,q,w_ in((-1,-1,1,-1),(1,-1,1,1)): beam(b,P(u,v,z0),P(q,w_,z1),.05,'must'); beam(b,P(q,w_,z0),P(u,v,z1),.05,'must')
    b.box(X,Y,T,1.05,1.05,.08,'timber',.015); fence(b,X-.5,Y-.5,X+.5,Y-.5,T+.06); fence(b,X+.5,Y-.5,X+.5,Y+.5,T+.06); [b.box(X+u*.44,Y+v*.44,T+.06,.08,.08,.82,'teal',.01) for u in(-1,1) for v in(-1,1)]; [wheel(b,X+v*.16,Y,T+.52,.33,'X','red','must') for v in(-1,1)]; [b.tube([(X+v*.16,Y+.3,T+.4),(X+v*.1,Y,.5)],.014,'dark',5) for v in(-1,1)]; b.prism(X,Y,T+.88,1.05,1.05,.46,'roofT','X',.14); b.cyl(X,Y,T+1.3,.014,.4,'dark',seg=6,bev=0); b.box(X+.14,Y,T+1.52,.26,.02,.15,'red',.004)
    beam(b,(X-.1,Y-.4,T-.1),(X-.1+.0,-1.28,.12),.09,'teal'); beam(b,(X+.3,Y-.4,T-.1),(X+.3,-1.28,.12),.09,'teal'); [beam(b,(X-.1,Y-.4-(q)*(Y+.88),T-.1-q*(T-.22)),(X+.3,Y-.4-(q)*(Y+.88),T-.1-q*(T-.22)),.05,'teal') for q in(.25,.5,.75)]
    x,y=.86,-.84
    for f in range(l):
        z=.1+f*.8; b.box(x,y,z,1.08,1.1,.8,('wB','wC','wA')[f],.02); b.box(x,y,z+.72,1.18,1.2,.07,'white',.012)
        for j in range(5): a,c=(.17,.1) if j%2 else (.1,.17); [b.box(x+u*(.54-a/2+.015),y+v*(.55-c/2+.015),z+.02+j*.14,a+.02,c+.02,.125,'white',.01) for u,v in((-1,-1),(1,-1),(1,1))]
        win(b,x+.54,y,z+.24,'x',.32,.36,'glassW' if f%2==0 else 'glass','roofG')
        if f==0: b.box(x,y-.56,.1,.5,.06,.6,'white',.015); b.box(x,y-.59,.1,.42,.04,.55,'teal',.015); b.box(x,y-.615,.38,.28,.02,.2,'glassW',.008); lampw(b,x+.38,y-.55,.66)
        else: win(b,x,y-.55,z+.24,'y',.32,.36,'glassW','roofG'); flowers(b,x,y-.67,z+.14,.46)
    b.prism(x,y,.12+l*.8,1.08,1.1,.52,'roofG','X',.13); chim(b,x-.28,y+.25,.3+l*.8,.45,s=.18)
    for v in(-1,1): b.box(-.72,-1.1+v*.13,.11,1.3,.035,.045,'steelD',.004)
    [b.box(-1.3+.17*i,-1.1,.1,.07,.4,.03,'timber',.004) for i in range(8)]; b.box(-.8,-1.1,.2,.56,.36,.26,'red',.03,taper=1.15); [b.cyl(-.8+u*.18,-1.1+v*.2+.02,.19,.075,.04,'dark','Y',seg=14) for u in(-1,1) for v in(-1,1)]; [b.sph(-.8+R_.uniform(-.2,.2),-1.1+R_.uniform(-.1,.1),.48,.11,'oreI',ico=1,jit=.14,seed=i) for i in range(8)]; [b.sph(-1.15+R_.uniform(-.14,.14),-.55+R_.uniform(-.14,.14),.14+R_.uniform(0,.1),.12,'oreI',ico=1,jit=.15,seed=i) for i in range(9)]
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
def clock(b,x,y,z,ax,r=.36):
    if ax=='Y': b.cyl(x,y,z,r+.1,.06,'must','Y',bev=.015); b.cyl(x,y-.03,z,r,.06,'white','Y',bev=.01); [b.box(x+math.sin(a*PI/6)*r*.8,y-.075,z+math.cos(a*PI/6)*r*.8-.02,.03,.015,.04,'dark',0) for a in range(12)]; b.box(x,y-.085,z,.035,.02,r*.68,'dark',0); b.box(x+r*.24,y-.085,z-.015,r*.5,.02,.035,'red',0)
    else: b.cyl(x,y,z,r+.1,.06,'must','X',bev=.015); b.cyl(x+.03,y,z,r,.06,'white','X',bev=.01); [b.box(x+.105,y+math.sin(a*PI/6)*r*.8,z+math.cos(a*PI/6)*r*.8-.02,.015,.03,.04,'dark',0) for a in range(12)]; b.box(x+.115,y,z,.02,.035,r*.68,'dark',0); b.box(x+.115,y+r*.24,z-.015,.02,r*.5,.035,'red',0)
def hall():
    b=B(); b.box(0,0,0,3.92,3.92,.12,'conc',.03); z=.12; W,D,cy=3.4,2.9,.3; F=-cy-D/2+2*cy; y0=cy-D/2; xr=W/2
    [b.box(0,y0-.62+.14*i,.1,2.0-.16*i,.9,.06*(i+1),'stoneL',.012) for i in range(3)]
    b.box(0,cy,z,W+.14,D+.14,.24,'stoneL',.03); [b.box((i-8)*.21,y0-.075,z+.05+.09*(i%2),.18,.03,.075,'concD' if i%3 else 'white',.01) for i in range(17)]; [b.box(xr+.075,cy+(i-6.5)*.21,z+.05+.09*(i%2),.03,.18,.075,'concD' if i%3 else 'white',.01) for i in range(14)]
    b.box(0,cy,z+.2,W,D,1.72,'wA',.03); b.box(0,cy,z+1.0,W+.1,D+.1,.07,'white',.012); b.box(0,cy,z+1.84,W+.16,D+.16,.1,'white',.015)
    for i in range(16): b.box((i-7.5)*.215,y0-.07,z+1.76,.09,.1,.08,'must' if i%2 else 'white',.008)
    for i in range(13): b.box(xr+.07,cy+(i-6)*.215,z+1.76,.1,.09,.08,'must' if i%2 else 'white',.008)
    for j in range(8):
        a,c=(.24,.13) if j%2 else (.13,.24)
        for sx,sy in((-1,-1),(1,-1),(1,1)): b.box(sx*(xr-a/2+.03),cy+sy*(D/2-c/2+.03),z+.24+j*.19,a+.03,c+.03,.175,'white',.015)
    for f in(0,1):
        q=z+.36+f*.8
        for t in((-1.2,1.2) if f==0 else (-1.21,-.64,.0,.64,1.21)): win(b,t,y0,q,'y',.22 if f else .3,.46,'glassW' if (t>0)^(f>0) else 'glass','teal'); (flowers(b,t,y0-.13,q-.1,.46) if f else None)
        for i in range(4): t=cy+(i-1.5)*.6; win(b,xr,t,q,'x',.24,.46,'glass' if (i+f)%2 else 'glassW','teal'); (flowers(b,xr+.13,t,q-.1,.46,'x') if f else None)
    # 門廊：四根柱子與山牆
    b.box(0,y0-.02,z+.2,1.0,.08,.86,'white',.02); [b.box(v*.23,y0-.06,z+.22,.42,.05,.76,'teal',.015) for v in(-1,1)]; [b.box(v*.23,y0-.09,z+.56,.28,.02,.32,'glassW',.01) for v in(-1,1)]; [b.sph(v*.06,y0-.11,z+.5,.025,'must') for v in(-1,1)]
    for t in(-.72,-.3,.3,.72): b.cyl(t,y0-.42,z+.2,.085,.05,'white',seg=16); b.cyl(t,y0-.42,z+.24,.062,.84,'white',r2=.052,seg=16,bev=0); b.cyl(t,y0-.42,z+1.05,.08,.05,'white',seg=16)
    b.box(0,y0-.26,z+1.1,1.72,.56,.12,'white',.015); [b.box(t*.17,y0-.55,z+1.06,.07,.05,.05,'must',.005) for t in range(-4,5)]; b.prism(0,y0-.26,z+1.22,1.66,.52,.42,'roofG','Y',.06); b.prism(0,y0-.55,z+1.24,1.4,.05,.32,'wA','Y',0); b.gear(0,y0-.6,z+1.36,.13,.05,'must','Y',10,hole='white')
    b.prism(0,cy,z+1.94,W,D,1.02,'roofG','X',.18); [dorm(b,t,y0+.42,z+2.14,.5,'roofG','wA') for t in(-1.2,1.2)]; chim(b,-1.35,cy+.35,z+2.5,.75); chim(b,1.35,cy+.35,z+2.5,.75)
    # 鐘樓
    ty=y0+.72; b.box(0,ty,z+1.9,1.16,1.16,1.5,'wA',.02); [b.box(sx*.55,ty+sy*.55,z+1.9,.15,.15,1.5,'white',.015) for sx,sy in((-1,-1),(1,-1),(1,1))]; b.box(0,ty,z+3.36,1.34,1.34,.08,'white',.015); b.box(0,ty,z+2.52,1.24,1.24,.06,'white',.012); clock(b,0,ty-.6,z+2.98,'Y',.3); clock(b,.6,ty,z+2.98,'X',.3); win(b,0,ty-.58,z+2.06,'y',.24,.3,'glassW'); win(b,.58,ty,z+2.06,'x',.24,.3,'glassW')
    [b.box(sx*.46,ty+sy*.46,z+3.42,.11,.11,.56,'white',.01) for sx in(-1,1) for sy in(-1,1)]; b.cyl(0,ty,z+3.52,.2,.26,'must',r2=.1,seg=20); b.sph(0,ty,z+3.52,.05,'copper'); [b.box(0,ty+v*.5,z+3.5,1.0,.03,.03,'white',.004) for v in(-1,1)]; b.box(.5,ty,z+3.5,.03,1.0,.03,'white',.004)
    b.box(0,ty,z+3.96,1.2,1.2,.08,'white',.015); q=1.26
    for i in range(8): u=q*(1-i/8*.9)**1.15; b.box(0,ty,z+4.03+i*.13,u,u,.15,'roofG',.012,taper=.86)
    b.cyl(0,ty,z+5.05,.02,.42,'must',seg=6,bev=0); b.sph(0,ty,z+5.12,.07,'must'); b.box(.14,ty,z+5.34,.26,.02,.15,'red',.004)
    for v in(-1,1): b.cyl(v*1.5,-1.68,.1,.17,.2,'terra',r2=.21,seg=16); [b.sph(v*1.5,-1.68,.4+j*.2,.2-.045*j,'lf',ico=2,jit=.07,seed=j) for j in(0,1,2)]; b.box(v*1.1,y0-.18,z,.5,.2,.14,'timber',.01); [b.sph(v*1.1+(j-2)*.1,y0-.18,z+.18,.065,('red','lf','white','lf2','must')[j],ico=1,jit=.1,seed=j) for j in range(5)]
    return b.mesh('hall')
def fount():
    b=B(); b.cyl(0,0,0,1.0,.1,'white',seg=48); b.cyl(0,0,.08,.93,.2,'stoneL',seg=48); b.torus(0,0,.29,.9,.05,'white',seg=48); b.cyl(0,0,.1,.84,.215,'aqua',bev=0,seg=40); [b.box(math.cos(i*PI/6)*.95,math.sin(i*PI/6)*.95,.08,.09,.09,.24,'white',.012,rot=i*PI/6) for i in range(12)]
    b.cyl(0,0,.2,.2,.12,'white',seg=24); b.cyl(0,0,.3,.11,.36,'white',r2=.08,seg=20); b.cyl(0,0,.62,.16,.12,'white',r2=.44,seg=32); b.torus(0,0,.74,.43,.03,'white',seg=36); b.cyl(0,0,.7,.4,.055,'aqua',bev=0,seg=32); b.cyl(0,0,.7,.07,.28,'white',r2=.05,seg=14); [b.sph(math.cos(i*PI/2+.6)*.62,math.sin(i*PI/2+.6)*.62,.32,.055,'lf',(1.3,1.3,.3),ico=1) for i in range(4)]; return b.mesh('fo')
def geart(f): b=B(); b.gear(0,0,1.04,.42,.1,'must','Z',12,rot=f/8*PI/6); b.gear(0,0,1.17,.24,.1,'copper','Z',9,rot=-f/8*2*PI/9); b.sph(0,0,1.3,.07,'must'); return b.mesh('gt')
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
def stall(c):
    b=B(); [b.cyl(u*.46,v*.36+.02,.13,.12,.04,'dark','Y',seg=18) for u in(-1,1) for v in(-1,1)]; [b.cyl(u*.46,v*.38+.02,.13,.045,.05,'must','Y',seg=10,bev=0) for u in(-1,1) for v in(-1,1)]; b.box(0,0,.16,1.14,.7,.26,'wood',.015); [b.box((i-3)*.16,-.36,.17,.14,.02,.24,'timber' if i%2 else 'wood',.006) for i in range(7)]; r=random.Random(7)
    for i in range(3):
        x=-.36+.36*i; b.box(x,-.12,.42,.32,.42,.07,'timber',.008); [b.sph(x+r.uniform(-.1,.1),-.12+r.uniform(-.15,.15),.52,r.uniform(.045,.06),(('red','must'),('lf2','lf'),('terra','must'))[i][j%2],ico=2) for j in range(12)]
    [b.box(-.4+.27*i,.22,.42,.2,.2,.14+.05*(i%2),('must','teal','red','wood')[i],.02) for i in range(4)]; [b.cyl(u*.54,v*.33,.16,.022,1.05,'white',seg=8,bev=0) for u in(-1,1) for v in(-1,1)]; awn(b,0,.16,1.2,1.34,c); b.box(0,.36,1.12,1.34,.05,.14,c,.01); b.box(0,-.42,.98,.36,.03,.14,'white',.01); b.cyl(-.4,-.38,1.0,.012,.12,'dark',seg=5,bev=0); b.sph(-.4,-.38,.96,.05,'glassW'); return b.mesh('st')
def lamp():
    b=B(); b.cyl(0,0,0,.1,.06,'dark',seg=8); b.cyl(0,0,.05,.065,.12,'dark',r2=.04,seg=12); b.cyl(0,0,0,.028,1.06,'dark',seg=10,bev=0); b.torus(0,0,.2,.045,.014,'must',seg=14); b.torus(0,0,.92,.04,.013,'must',seg=14); b.box(0,0,.84,.26,.022,.022,'dark',.003)
    b.box(0,0,1.06,.18,.18,.03,'dark',.008); b.box(0,0,1.09,.14,.14,.2,'glassW',.01,taper=1.25); [b.box(u*.08,v*.08,1.09,.018,.018,.2,'dark',.002) for u in(-1,1) for v in(-1,1)]; b.cyl(0,0,1.29,.17,.1,'dark',r2=.03,seg=4,rot=PI/4,bev=0); b.sph(0,0,1.41,.025,'must')
    b.cyl(.11,0,.62,.05,.05,'timber',r2=.065,seg=10,bev=0); [b.sph(.11+.05*math.cos(i*1.6),.05*math.sin(i*1.6),.69,.045,('red','lf2','white','lf')[i],ico=1,jit=.1) for i in range(4)]; b.tube([(.11,0,.68),(.11,0,.84)],.006,'dark',4); return b.mesh('lp')
def pole(): b=B(); b.cyl(0,0,0,.12,.1,'stoneL',seg=16); b.cyl(0,0,.08,.045,2.12,'white',r2=.032,seg=12); [b.torus(0,0,.3+i*.45,.045-.003*i,.014,'red',seg=14) for i in range(5)]; b.sph(0,0,2.25,.08,'must'); return b.mesh('po')
def animal(i,f):
    # 狗與貓：四條腿會走
    c,d,s_=(('mustD','white',1.0),('white','timber',.95),('terra','white',.72),('dark','white',.72))[i]; b=B(); s=s_; cat=i>1; z=.17*s
    b.sph(0,0,z+.07*s,.085*s,c,(1.75,.95,.95)); b.sph(.1*s,0,z+.05*s,.07*s,d,(1,.9,1)); hx=.19*s; hz=z+.17*s; b.sph(hx,0,hz,.082*s,c); b.sph(hx+.065*s,0,hz-.022*s,.042*s,d); b.sph(hx+.1*s,0,hz-.01*s,.016*s,'coal'); [b.sph(hx+.06*s,v*.035*s,hz+.025*s,.011*s,'coal') for v in(-1,1)]
    for v in(-1,1): b.cyl(hx-.02*s,v*.05*s,hz+(.05 if cat else .03)*s,.032*s,.07*s,c if cat else 'timber',r2=.004*s if cat else .02*s,seg=8,bev=0)
    a=(.5,0,-.5,0)[f]
    for u,v,q in((.1,-1,1),(.1,1,-1),(-.1,-1,-1),(-.1,1,1)): x=u*s; b.tube([(x,v*.045*s,z+.03*s),(x+math.sin(a*q)*.16*s,v*.045*s,.015)],.024*s,c,7); b.sph(x+math.sin(a*q)*.16*s+.01,v*.045*s,.018,.026*s,d)
    b.tube([(-.14*s,0,z+.1*s),(-.21*s,.0,z+.17*s),(-.22*s+.02*math.sin(f),.03*math.sin(f*1.6)*s,z+(.3 if cat else .24)*s)],.02*s,c,7); return b.mesh('an')
def prop(k):
    b=B()
    if k==0: b.box(0,0,0,.62,.3,.16,'stoneL',.02); [b.sph((i-4)*.07,(i%2-.5)*.11,.2,.065,('lf','red','lf2','white','must')[i%5],ico=1,jit=.1,seed=i) for i in range(9)]
    if k==1: barrel(b,-.12,0); b.X=Matrix.Translation((0,0,-.1)); barrel(b,-.12,0); crate(b,.14,.04,.22); crate(b,.12,.05,.15,.32); b.X=Matrix()
    if k==2: b.cyl(0,0,0,.03,.42,'timber',seg=8,bev=0); b.box(0,0,.4,.16,.24,.16,'red',.03); b.box(.05,-.13,.44,.1,.015,.03,'must',.003)
    if k==3: b.cyl(0,0,0,.14,.18,'terra',r2=.18,seg=16); b.sph(0,0,.34,.2,'lf',ico=2,jit=.08); [b.sph(.16*math.cos(i*1.3),.16*math.sin(i*1.3),.36+.06*(i%3),.035,'pink' if i%2 else 'white',ico=1) for i in range(7)]
    if k==4: b.cyl(0,0,0,.34,.3,'stoneL',seg=22); b.cyl(0,0,.24,.26,.08,'aqua',bev=0,seg=20); [b.box(v*.3,0,.2,.06,.06,.6,'timber',.01) for v in(-1,1)]; b.cyl(-.26,0,.62,.04,.52,'timber','X',seg=10); b.prism(0,0,.8,.78,.5,.26,'roofT','X',.06); b.cyl(0,0,.4,.06,.1,'wood',r2=.07,seg=10); b.tube([(0,0,.5),(0,0,.62)],.01,'dark',4)
    return b.mesh('pr')
def rock(s):
    b=B(); r=random.Random(s)
    for i in range(5): a=r.uniform(0,6.3); d=r.uniform(.05,.3); b.sph(math.cos(a)*d,math.sin(a)*d,.06,r.uniform(.1,.2),'oreI',ico=1,jit=.16,seed=s*9+i)
    b.sph(.05,.02,.1,.23,'oreI',ico=1,jit=.16,seed=s); return b.mesh('rk')
def crock(s): b=B(); r=random.Random(s+40); [b.sph(math.cos(i*1.3+s)*r.uniform(.05,.28),math.sin(i*1.3+s)*r.uniform(.05,.28),.06,r.uniform(.1,.2),'oreC' if i%3 else 'rock',ico=1,jit=.16,seed=s*9+i) for i in range(6)]; b.sph(.05,.02,.1,.22,'rock',ico=1,jit=.16,seed=s); return b.mesh('ck')
def sap(s): b=B(); rtree(b,0,0,0,.62+.12*s,'lf' if s%2 else 'lf2'); return b.mesh('sp')
def bench(): b=B(); [b.box(0,-.1+.075*i,.17,.84,.06,.03,'wood',.008) for i in range(4)]; [b.box(0,.17+.015*i,.24+.08*i,.84,.025,.06,'wood',.008) for i in range(3)]; [(b.box(t*.34,.02,0,.04,.28,.16,'dark',.012), b.box(t*.34,.19,.16,.035,.03,.28,'dark',.008), b.box(t*.34,.0,.3,.04,.26,.025,'dark',.008), b.box(t*.34,-.11,.16,.03,.03,.15,'dark',.005)) for t in(-1,1)]; return b.mesh('be')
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
    two(animal,'pet',4,96,80,.12)
    for k in range(5): ms(prop(k),f'prop_{k}',.9 if k<4 else 1.1,.6 if k<4 else 1.1)
    for k in('leaf1','leaf2','leaf3','pink','pine','snowpine'):
        for s in range(3): ms(bld.tree(k,s*5+1),f't_{k}_{s}',2,2.7,True,0,(1.3,1.14,1.0)[s])
    for s in range(3): ms(crock(s),f'crock_{s}',.9,.35)
    for s in range(3): ms(rock(s),f'rock_{s}',.9,.35); ms(sap(s),f'sap_{s}',.8,1.0)
if job in('i','all'):
    go.hide_render=True
    for k in('ore','ingot','tube','gear','rubber','tire','bike','copper','wire','cabin'): shot([put(item(k),0,0,0,.35)],'it_'+k,192,192,0,.14,192/.78)
json.dump(meta,open(OUT+f'meta_{job}{only}.json','w')); print('done',len(meta))
