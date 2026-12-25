"""地面底圖：可建造平地、礦地、沃土、河流與外圍山林。用法 town_ground.py 輸出 w h samples [res]"""
import sys,time; from world import *; import bld
reset(); bld.build_all(); R=random.Random(7); out,w,h,spp=sys.argv[1],*map(int,sys.argv[2:5]); res=float(sys.argv[5]) if len(sys.argv)>5 else 5
M('road','#D8C8A6',.9,noise=.05); M('kerb','#F1E5C8',.85); M('timber','#8A5A36',.8); M('wheat','#F0C64B',.9,noise=.1); M('crop','#7DB84C',.9,noise=.1); M('soil','#A8743F',.95,noise=.1)
# 格座標 g（第 i 格佔 i..i+1）＝ 世界座標 + 20.5
def hf(X,Y):
    n=fbm(X,Y,.13,40,3)-.5; w=ss(-26.9,-28.8,X+n*1.6)
    m2=-Y+n*7+.15*X; h=1.4*ss(-29,-30.5,m2)*ss(8,-4,X)
    r=(X-27.5-1.7*np.sin(Y/7.)); h=h-1.35*ss(3.4,2.1,np.abs(r)+n*.6)
    r2=X+24.4+.9*np.sin(Y/6.+1); h=h*ss(1.5,3.5,np.abs(r2))-1.5*ss(2.3,1.1,np.abs(r2)+n*.5)*ss(46,40,np.abs(Y))
    # 礦山高地：平台高 3，後方一層層往上到雪峰，前方降成森林緩坡
    k=X+n*9+.12*Y; q=-Y+n*8; up=1.7*ss(-60,-61.5,k)+2.0*ss(-66,-67.8,k)+2.4*ss(-73,-75,k)+2.6*ss(-81,-83.5,k)
    un=1.6*ss(-18.5,-20,q)+1.9*ss(-26,-27.8,q)+2.2*ss(-34,-36,q); dn=1.5*ss(-18.3,-19.8,Y+n*4)+1.5*ss(-26,-27.5,Y+n*6)
    H=3-dn+np.maximum(up,un)*ss(-26,-19,Y); f2=ss(1.2,0,np.maximum(np.abs(X+42)-12.6,np.abs(Y+1.5)-14.6)); H=H*(1-f2)+3*f2; h=h*(1-w)+H*w
    f=ss(24,21.5,np.maximum(np.abs(X+.5),np.abs(Y+.5))); return h*(1-f)
hz=lambda x,y: float(hf(np.array([[x]],float),np.array([[y]],float))[0,0])
ORE=[(6,11,4.3),(5,30,4.1),(-28,27,3.9)]; CU=[(-27,12,4.4),(-16,28,3.9)]; FER=[(32,9,4.6),(32,30,4.4)]
bl=[(x-20.5,y-20.5,r,'#A9A196') for x,y,r in ORE]+[(x-20.5,y-20.5,r,'#9C6B3C') for x,y,r in FER]+[(x-20.5,y-20.5,r,'#B97E55') for x,y,r in CU]
def alp(X,Y,H,c,n1,n2):
    k=ss(-25,-31,X); c=mix(c,C('#93B283')[None,None]*(1+(n2-.5)*.25)[...,None],k*.8); c=mix(c,C('#B4AE9E')[None,None]*(1+(n2-.5)*.2)[...,None],k*ss(.56,.7,n1)*.65); return mix(c,C('#F4F8FB')[None,None],ss(7.6,8.6,H+(n2-.5)*2))
terrain(hf,-112,68,-90,92,res,GRASS,None,-.55,bl,biome=alp)
mt=lambda x,y: abs(x+42)<12.9 and abs(y+1.5)<14.9
ext=lambda x,y: max(abs(x+.5),abs(y+.5))>21 and not mt(x,y)
occ=set()
def field(x,y,w_,d,m):
    b=B(); b.box(0,0,-.03,w_,d,.07,'soil',.02); n=int(d/.42); [b.box(0,(i+.5)/n*d-d/2,.03,w_-.2,.22,.18,m,.06) for i in range(n)]; put(b.mesh('f'),x,y,hz(x,y)); [occ.add((i,j)) for i in range(int(x-w_/2)-1,int(x+w_/2)+2) for j in range(int(y-d/2)-1,int(y+d/2)+2)]
for x,y,m in((37,-6,'wheat'),(37,1,'crop'),(44,-6,'crop'),(44,1,'wheat'),(37,8,'crop')): field(x,y,5.4,5.2,m)
for x,y in((-1,-25.5),(6,-26),(-9,-26)): field(x,y,5,4.6,'wheat' if x%2 else 'crop')
rd=B(); rd.box(27.6,-1.5,-.3,10.4,1.7,.36,'conc',.03); rd.box(27.6,-1.5,.05,10.4,1.3,.03,'road',0)
for s in(-1,1): rd.box(27.6,-1.5+s*.8,0,10.4,.16,.34,'kerb',.03)
for x in(25.4,27.6,29.8): rd.box(x,-1.5,-1.6,.5,1.5,1.4,'conc',.05)
rd.box(37.5,-1.5-.0,-.02,9.8,1.1,.05,'road',0); rd.box(21,-1.5,-.03,3,1.0,.06,'road',0); put(rd.mesh('rd'),0,0); [occ.add((i,-2)) for i in range(20,46)]; [occ.add((i,-1)) for i in range(20,46)]; [occ.add((i,-3)) for i in range(20,33)]
put('boat',27.4,-13,-.55,PI/2,.7); put('boat',28.6,16,-.55,-PI/2,.62)
# 瀑布：從雪地流下斷崖，掉進河裡
M('fall','#8FD3E8',.25,noise=.05)
def ribbon(yc,wd,m,x0,x1,up):
    bm=bmesh.new(); prev=None; x=x0
    while x<x1:
        c=yc+.5*math.sin(x/4); z=max(hz(x,c-wd/2),hz(x,c),hz(x,c+wd/2),-.55)+up; a=[bm.verts.new((x,c+t*wd,z-(.03 if abs(t)==.5 else 0))) for t in(-.5,-.2,.2,.5)]
        if prev: [bm.faces.new((prev[i],a[i],a[i+1],prev[i+1])) for i in range(3)]
        prev=a; x+=.16
    b=B(); b.add(bm,m); put(b.mesh('rb'),0,0)
ribbon(31,2.0,'fall',-52,-25,.05); [ribbon(31+d,.16,'foam',-33,-25.5,.13) for d in(-.75,-.3,.25,.7)]
[occ.add((i,j)) for i in range(-54,-20) for j in range(29,34)]
fo=B(); [fo.sph(-25.9+R.uniform(-.9,.9),31+R.uniform(-1.5,1.5),-.5,R.uniform(.2,.42),'foam',ico=2,jit=.1,seed=i) for i in range(16)]; put(fo.mesh('fo'),0,0)
# 舊礦坑口與軌道
def portal(x,y):
    b=B(); z=hz(x+2,y)
    for i in range(16): a=i/15*PI; b.sph(-.9+R.uniform(-.5,.2),math.cos(a)*2.0,.2+math.sin(a)*1.9,R.uniform(.7,1.05),'rock',ico=2,jit=.13,seed=i)
    b.sph(-1.7,0,.9,2.0,'rock',ico=2,jit=.12,seed=77); b.box(-.05,0,0,.5,1.7,1.75,'coal',.02)
    for t in(-1,1): b.box(.25,t*.95,0,.28,.26,1.9,'timber',.03); b.cyl(.42,t*.95,1.35,.1,.22,'glassW')
    b.box(.25,0,1.85,.34,2.5,.28,'timber',.03); b.box(.42,0,2.1,.08,1.1,.42,'must',.02)
    for t in(-1,1): b.box(2.3,t*.28,.07,4.4,.06,.07,'steelD',.01)
    for i in range(9): b.box(.4+i*.5,0,.01,.16,.86,.06,'woodD',.01)
    b.box(3.2,0,.2,.95,.66,.42,'steelD',.04,taper=1.12); [b.sph(3.2+R.uniform(-.3,.3),R.uniform(-.2,.2),.62,.17,'oreC',ico=1,jit=.12,seed=i) for i in range(7)]; [b.cyl(3.2+u,v,.17,.13,.06,'dark','Y',seg=14) for u in(-.3,.3) for v in(-.3,.36)]
    put(b.mesh('po'),x,y,z); [occ.add((i,j)) for i in range(int(x)-4,int(x)+6) for j in range(int(y)-4,int(y)+3)]
portal(-59.4,1.5)
for i in range(-108,62):
    for j in range(-86,88):
        if (i,j) in occ or abs(i+j+21)>88 or abs(i-j+22)>112: continue
        x,y=i+.5+R.uniform(-.3,.3),j+.5+R.uniform(-.3,.3); a=(i-j)/2**.5*.5
        q=R.random(); inn=not ext(x,y)
        if inn:
            if q<.05: put(R.choice(['f_red','f_white','f_gold','f_purple']),x,y,hz(x,y),q*90,1.2)
            continue
        z=hz(x,y)
        if z<-.1 or max(abs(hz(x+.45,y)-z),abs(hz(x,y+.45)-z))>.14: continue
        f=float(fbm(np.array([x]),np.array([y]),.1,70,3)[0]); e=min(1,(max(abs(x+.5),abs(y+.5))-21)/8); e=e if x>-28 else min(1,.25+max(abs(x+42)-13,abs(y+1.5)-15)/9); p=(.32+.5*e) if f>.44 else .07
        if q<p: put(R.choice(['t_snowpine'] if z>7.4 else ['t_pine','t_pine','t_pine','t_leaf2'] if x<-27 else ['t_pine','t_pine','t_leaf2','t_leaf1'] if z>1 or x<-22 else ['t_leaf1','t_leaf2','t_leaf3','t_pine','t_leaf1','t_pink' if R.random()<.35 else 't_leaf3']),x,y,z-.03,q*90,R.uniform(1.0,1.6))
        elif q<p+.1: put('bush' if q<p+.05 else R.choice(['f_red','f_white','f_gold']),x,y,z,q*90,1.2)
print('objs',len(bpy.data.objects)); PPU=64/2**.5; # 畫面 5120×2880，中心＝格 (-1.25, 21.25)
setup(w,h,5120/PPU,(-21.75,.75,0),spp); sc=bpy.context.scene; sc.cycles.max_bounces=4
if '--quad' in sys.argv: # 大圖分四塊算，省記憶體
    sc.render.use_border=sc.render.use_crop_to_border=True; e=.006
    for i,(u,v) in enumerate(((0,0),(1,0),(0,1),(1,1))): sc.render.border_min_x=max(0,u/2-e); sc.render.border_max_x=min(1,u/2+.5+e); sc.render.border_min_y=max(0,v/2-e); sc.render.border_max_y=min(1,v/2+.5+e); t=time.time(); render(out.replace('.png',f'_q{u}{v}.png')); print('Q',i,time.time()-t,flush=True)
else: render(out)
