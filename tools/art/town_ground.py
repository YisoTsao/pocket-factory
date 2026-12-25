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
# ---------- 細景：草叢、碎石、岩塊、蘆葦、睡蓮、農舍、風車 ----------
M('gr1','#5E9E45',.9); M('gr2','#8CC25A',.9); M('gr3','#B7D672',.9); M('reed','#7E9A4A',.9); M('barnR','#C9503C',.8); M('wallC','#FBF1DC',.85); M('rfT','#E0694C',.75); M('rfB','#4C7FA6',.75); M('petal','#F7B7C5',.8); M('rkA','#A9917A',.9,noise=.12); M('rkB','#C7AE92',.9,noise=.12); M('rkG','#A6A49C',.9,noise=.1); M('cuA','#B5764A',.7,noise=.1)
def tuft(m,sd,n=8,h=.2):
    b=B(); q=random.Random(sd)
    for i in range(n): a=q.uniform(0,2*PI); d=q.uniform(0,.13); b.tube([(d*math.cos(a),d*math.sin(a),0),(d*1.35*math.cos(a),d*1.35*math.sin(a),h*.55),(d*2.1*math.cos(a),d*2.1*math.sin(a),h*q.uniform(.75,1.1))],.014,m if i%2 else 'gr3',4)
    return b.mesh('tf')
TF=[tuft(m,i) for i,m in enumerate(('gr2','gr2','gr1','gr2'))]; RD=[tuft('reed',9+i,13,.62) for i in range(2)]
def peb(ms,sd):
    b=B(); q=random.Random(sd); [b.sph(q.uniform(-.26,.26),q.uniform(-.26,.26),.02,q.uniform(.035,.1),ms[i%len(ms)],(1.1,1,.7),ico=1,jit=.14,seed=sd*9+i) for i in range(7)]; return b.mesh('pb')
PG,PC=[peb(('rkG','rkA'),i) for i in range(3)],[peb(('cuA','rkA','cuA'),i+5) for i in range(3)]
def crag(sd):
    b=B(); q=random.Random(sd); b.sph(0,0,.15,.52,'rkB',(1.15,.85,1.0),ico=2,jit=.17,seed=sd); [b.sph(q.uniform(-.5,.5),q.uniform(-.4,.4),q.uniform(-.1,.2),q.uniform(.2,.36),('rkA','rkB','rkG')[i%3],ico=2,jit=.17,seed=sd*7+i) for i in range(4)]; return b.mesh('cg')
CG=[crag(i+1) for i in range(5)]
sprout=B(); [sprout.sph(.1*math.cos(a),.1*math.sin(a),.07,.06,'gr1',(1.5,.8,.6),ico=1) for a in(0,2,4)]; SP=sprout.mesh('sp')
lily=B(); [lily.cyl(u,v,0,q,.015,'gr1',seg=14,bev=0) for u,v,q in((0,0,.2),(.3,.12,.15),(.08,.32,.13))]; [lily.sph(.05*math.cos(a),.05*math.sin(a),.06,.05,'petal',(1,1,.8),ico=1) for a in(0,1.6,3.1,4.7)]; LY=lily.mesh('ly')
for x,y,r_ in ORE+CU+FER:
    for i in range(int(r_*r_*(3.0 if (x,y,r_) not in FER else 4.2))):
        a,d=R.uniform(0,2*PI),r_*R.random()**.5*.93; u,v=x-20.5+d*math.cos(a),y-20.5+d*math.sin(a); put(SP if (x,y,r_) in FER else R.choice(PC if (x,y,r_) in CU else PG),u,v,hz(u,v),R.uniform(0,6),R.uniform(.7,1.3))
for i in range(1900):
    u,v=(R.uniform(-22,21),R.uniform(-22,21)) if i%5<3 else (R.uniform(-55,-29),R.uniform(-17,14)); z=hz(u,v)
    if z>-.05 and abs(hz(u+.4,v)-z)<.12: put(R.choice(TF),u,v,z,R.uniform(0,6),R.uniform(.7,1.25))
for i in range(170): # 兩條河的岸邊
    v=R.uniform(-46,46); c,o=((27.5+1.7*math.sin(v/7.),2.75) if i%3 else (-24.4-.9*math.sin(v/6.+1),1.75)); u=c+R.choice((-1,1))*(o+R.uniform(-.25,.45)); z=hz(u,v)
    if abs(v+1.5)<2.2 and i%3: continue
    if i%4==0: put(R.choice(CG),u,v,-.62,R.uniform(0,6),R.uniform(.35,.7))
    elif i%4==1 and i%3: put(LY,c+R.choice((-1,1))*R.uniform(1.2,1.9),v,-.53,R.uniform(0,6),R.uniform(.9,1.5))
    elif z<.0: put(R.choice(RD),u,v,max(z,-.6),R.uniform(0,6),R.uniform(.8,1.25))
def house(x,y,w_,d,h,rf,wall,rot=0,big=False):
    b=B(); b.box(0,0,-.1,w_+.12,d+.12,.22,'conc',.02); b.box(0,0,.1,w_,d,h,wall,.02); b.prism(0,0,.1+h,w_,d,d*.52,rf,'X',.16); [b.box(u*w_/2,v*d/2,.1,.09,.09,h,'kerb',.01) for u in(-1,1) for v in(-1,1)]; n=max(2,int(w_/.6))
    for i in range(n):
        t=(i+.5)/n*w_-w_/2
        if i==n//2: b.box(t,-d/2-.02,.1,.62 if big else .34,.05,.72 if big else .58,'kerb',.01); b.box(t,-d/2-.05,.1,.52 if big else .26,.04,.65 if big else .52,'timber',.01)
        else: b.box(t,-d/2-.02,.42,.34,.05,.38,'kerb',.01); b.box(t,-d/2-.045,.46,.26,.03,.3,'glassW',.005)
    b.box(w_/2+.02,0,.42,.05,.36,.38,'kerb',.01); b.box(w_/2+.045,0,.46,.03,.28,.3,'glassW',.005); b.box(-w_*.28,d*.16,.1+h,.2,.2,d*.62,'brick',.01); b.box(-w_*.28,d*.16,.1+h+d*.62,.27,.27,.06,'kerb',.01); put(b.mesh('hs'),x,y,hz(x,y),rot); [occ.add((i,j)) for i in range(int(x-w_/2)-2,int(x+w_/2)+2) for j in range(int(y-d/2)-2,int(y+d/2)+2)]
house(48.6,-6.4,2.4,1.7,.95,'barnR','barnR',0,True); house(48.8,-1.6,1.9,1.4,.8,'rfT','wallC'); house(48.6,2.6,1.7,1.4,.8,'rfB','wallC'); house(-13.6,-26.4,2.0,1.5,.85,'rfT','wallC'); house(10.6,-26,1.8,1.4,.8,'rfB','wallC')
def mill(x,y,s_=1.25):
    b=B(); b.cyl(0,0,0,.72,.3,'conc',seg=24); b.cyl(0,0,.28,.62,1.7,'wallC',r2=.44,seg=24); [b.cyl(0,0,.28+q*1.7,.63-.18*q,.05,'timber',seg=24) for q in(.33,.66,.98)]; b.cyl(0,0,2.0,.54,.62,'rfT',r2=.05,seg=24); b.box(0,-.58,.2,.3,.1,.62,'timber',.02); b.box(0,-.5,1.25,.22,.12,.3,'glassW',.02); b.cyl(0,-.66,1.9,.07,.42,'timber','Y')
    for i in range(4):
        a=i*PI/2+.4; ux,uz=math.cos(a),math.sin(a); b.tube([(0,-.86,1.9),(ux*1.35,-.86,1.9+uz*1.35)],.03,'timber',5); bm=bmesh.new(); P=[(ux*q-uz*o,-.87,1.9+uz*q+ux*o) for q,o in((.3,0),(1.33,0),(1.33,.34),(.3,.28))]; bm.faces.new([bm.verts.new(v) for v in P]); b.add(bm,'wallC')
    put(b.mesh('ml'),x,y,hz(x,y),0,s_); [occ.add((i,j)) for i in range(int(x)-3,int(x)+3) for j in range(int(y)-3,int(y)+2)]
mill(41,12.2); mill(1.9,-29.4,1.15)
hay=B(); [hay.cyl(u,v,.17,.17,.3,'wheat','X',seg=14) for u,v in((0,0),(.42,.1),(.15,.45))]; HY_=hay.mesh('hay'); [put(HY_,x,y,hz(x,y),R.uniform(0,3)) for x,y in((40.4,-9.3),(47.2,-9.2),(33.7,-2.9),(2.4,-24.4),(-5,-24.3))]
fl=B(); [fl.box(i*.42,0,0,.05,.05,.3,'kerb',.006) for i in range(-6,7)]; [fl.box(0,0,q,5.2,.035,.04,'kerb',.004) for q in(.12,.23)]; FL=fl.mesh('fl')
for x,y in((37,-6),(44,-6),(37,8),(44,1)): put(FL,x,y-2.95,hz(x,y-2.95)); put(FL,x+3.0,y,hz(x+3,y),PI/2)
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
        if z<-.1: continue
        sl=max(abs(hz(x+.45,y)-z),abs(hz(x,y+.45)-z))
        if sl>.14:
            if sl>.75: [put(R.choice(CG),x+R.uniform(-.5,.5),y+R.uniform(-.6,.6),max(-.5,hz(x,y)-R.uniform(.1,1.6)),R.uniform(0,6),R.uniform(.8,1.9)) for _ in range(2)]
            elif sl>.3 and R.random()<.5: put(R.choice(CG),x,y,z-.12,R.uniform(0,6),R.uniform(.7,1.5))
            elif sl<.3 and R.random()<.3: put(R.choice(TF),x,y,z,q*6,1.4)
            continue
        f=float(fbm(np.array([x]),np.array([y]),.1,70,3)[0]); e=min(1,(max(abs(x+.5),abs(y+.5))-21)/8); e=e if x>-28 else min(1,.25+max(abs(x+42)-13,abs(y+1.5)-15)/9); p=(.32+.5*e) if f>.44 else .07
        if q<p: put(R.choice(['t_snowpine'] if z>7.4 else ['t_pine','t_pine','t_pine','t_leaf2'] if x<-27 else ['t_pine','t_pine','t_leaf2','t_leaf1'] if z>1 or x<-22 else ['t_leaf1','t_leaf2','t_leaf3','t_pine','t_leaf1','t_pink' if R.random()<.35 else 't_leaf3']),x,y,z-.03,q*90,R.uniform(1.0,1.6))
        elif q<p+.1: put('bush' if q<p+.05 else R.choice(['f_red','f_white','f_gold']),x,y,z,q*90,1.2)
print('objs',len(bpy.data.objects)); PPU=64/2**.5; # 畫面 5120×2880，中心＝格 (-1.25, 21.25)
setup(w,h,5120/PPU,(-21.75,.75,0),spp); sc=bpy.context.scene; sc.cycles.max_bounces=4
if '--quad' in sys.argv: # 大圖分四塊算，省記憶體
    sc.render.use_border=sc.render.use_crop_to_border=True; e=.006
    for i,(u,v) in enumerate(((0,0),(1,0),(0,1),(1,1))): sc.render.border_min_x=max(0,u/2-e); sc.render.border_max_x=min(1,u/2+.5+e); sc.render.border_min_y=max(0,v/2-e); sc.render.border_max_y=min(1,v/2+.5+e); t=time.time(); render(out.replace('.png',f'_q{u}{v}.png')); print('Q',i,time.time()-t,flush=True)
else: render(out)
