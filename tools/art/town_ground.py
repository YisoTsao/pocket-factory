"""地面底圖：可建造平地、礦地、沃土、河流與外圍山林。用法 town_ground.py 輸出 w h samples [res]"""
import sys,time; from world import *; import bld
reset(); bld.build_all(); R=random.Random(7); out,w,h,spp=sys.argv[1],*map(int,sys.argv[2:5]); res=float(sys.argv[5]) if len(sys.argv)>5 else 5
M('road','#D8C8A6',.9,noise=.05); M('kerb','#F1E5C8',.85); M('timber','#8A5A36',.8); M('wheat','#F0C64B',.9,noise=.1); M('crop','#7DB84C',.9,noise=.1); M('soil','#A8743F',.95,noise=.1)
# 格座標 g（第 i 格佔 i..i+1）＝ 世界座標 + 20.5
def hf(X,Y):
    n=fbm(X,Y,.13,40,3)-.5; m=X+n*7-.2*Y; h=1.5*ss(-24.5,-26,m)+1.6*ss(-31,-32.5,m)+1.6*ss(-37,-38.5,m)
    m2=-Y+n*7+.15*X; h=h+1.4*ss(-29,-30.5,m2)*ss(8,-4,X)
    r=(X-27.5-1.7*np.sin(Y/7.)); h-=1.35*ss(3.4,2.1,np.abs(r)+n*.6); f=ss(25,22.5,np.maximum(np.abs(X+.5),np.abs(Y+.5))); return h*(1-f)
hz=lambda x,y: float(hf(np.array([[x]],float),np.array([[y]],float))[0,0])
ORE=[(6,11,4.3),(5,30,4.1)]; FER=[(32,9,4.6),(32,30,4.4)]
bl=[(x-20.5,y-20.5,r,'#A9A196') for x,y,r in ORE]+[(x-20.5,y-20.5,r,'#9C6B3C') for x,y,r in FER]
terrain(hf,-68,68,-68,68,res,GRASS,None,-.55,bl)
ext=lambda x,y: max(abs(x+.5),abs(y+.5))>21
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
OP=set((int(math.floor(x)),int(math.floor(y))) for x,y in())
for i in range(-60,61):
    for j in range(-60,61):
        if (i,j) in occ or abs((i-j))>75 or abs(i+j)>95: continue
        x,y=i+.5+R.uniform(-.3,.3),j+.5+R.uniform(-.3,.3); a=(i-j)/2**.5*.5
        q=R.random(); inn=not ext(x,y)
        if inn:
            if q<.05: put(R.choice(['f_red','f_white','f_gold','f_purple']),x,y,0,q*90,1.2)
            continue
        z=hz(x,y)
        if z<-.1 or max(abs(hz(x+.45,y)-z),abs(hz(x,y+.45)-z))>.14: continue
        f=float(fbm(np.array([x]),np.array([y]),.1,70,3)[0]); e=min(1,(max(abs(x+.5),abs(y+.5))-21)/8); p=(.32+.5*e) if f>.44 else .07
        if q<p: put(R.choice(['t_pine','t_pine','t_leaf2','t_leaf1'] if z>1 or x<-22 else ['t_leaf1','t_leaf2','t_leaf3','t_pine','t_leaf1','t_pink' if R.random()<.35 else 't_leaf3']),x,y,z-.03,q*90,R.uniform(1.0,1.6))
        elif q<p+.1: put('bush' if q<p+.05 else R.choice(['f_red','f_white','f_gold']),x,y,z,q*90,1.2)
print('objs',len(bpy.data.objects)); PPU=64/2**.5; X=Y=-.5  # 畫面中心＝格 (20,20)
setup(w,h,3840/PPU,((X-Y)/2 - 0 + (X+Y)/2,(X+Y)/2-(X-Y)/2,0),spp); bpy.context.scene.cycles.max_bounces=4; t=time.time(); render(out); print('T',time.time()-t)
