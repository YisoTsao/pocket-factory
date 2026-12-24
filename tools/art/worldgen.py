"""地圖資料：高度、水、礦脈、樹。Blender 與遊戲共用同一份。"""
import numpy as np, random, json, base64
from world import fbm, ss
N=240; H2=N/2
rnd=random.Random(20261224)
uv=lambda X,Y:((X+Y)/2**.5,(Y-X)/2**.5)
def biome_w(X,Y):
    n=(fbm(X,Y,.035,500,3)-.5)*34; u,v=uv(X,Y); s=lambda d: ss(46,56,d+n)
    w=dict(snow=s(v)*(np.abs(u)<v+30),desert=s(-u)*(np.abs(v)<=-u+30),volcano=s(-v)*(np.abs(u)<-v+30),marsh=s(u)*(np.abs(v)<=u+30)); return w
FLAT=[(0,0,17)]
def hf(X,Y):
    r=np.maximum(np.abs(X),np.abs(Y))*.55+np.hypot(X,Y)*.45; n=fbm(X,Y,.05,40,4)-.5; coast=r+n*36
    c=ss(26,34,np.hypot(X,Y)+n*8)
    m=fbm(X,Y,.034,77,3)+n*.12
    h=1.0*ss(.555,.572,m)*c+1.0*ss(.625,.642,m)*c
    # 起始區北側的礦山台地
    q=(Y-X)/1.414+n*9; h=np.maximum(h,(1.0*ss(24,24.8,q))*ss(50,46,np.hypot(X,Y)))
    u,v=uv(X,Y); d=np.hypot(X-52,Y+50)+n*10; h=np.maximum(h,(1.0*ss(17,16,d)+3.4*ss(12,2.5,d)-1.3*ss(3,1.7,d))*(d<17))
    # 河：由北往東南
    riv=np.abs((X-24)-9*np.sin(Y/17.)-n*10); k=ss(3.6,1.8,riv)*ss(-70,-62,Y)*ss(92,84,Y); h=h*(1-ss(5.2,3.6,riv)*ss(-72,-62,Y)*ss(94,84,Y))-1.0*k
    lake=np.hypot((X+58)*.8,Y-44)+n*16; h=np.where(lake<13,h*ss(8,13,lake),h)-1.3*ss(9,6,lake)
    ma=biome_w(X,Y)['marsh']; pool=fbm(X,Y,.12,321,3); h=h*(1-.6*(ma>.5))-1.0*ss(.60,.66,pool)*ma
    e=ss(103,97,coast); return h*e-2.4*(1-ss(110,98,coast))
# 礦脈：前四處手工安排，其餘依種子散布
ORES=[(-13,8,4.6,'iron'),(-12,-9,4.2,'copper'),(-2,15,3.6,'coal'),(11,-14,3.8,'stone'),(-27,22,5.2,'iron')]
def scatter():
    t=0
    while len(ORES)<56 and t<4000:
        t+=1; x,y=rnd.uniform(-92,92),rnd.uniform(-92,92)
        if np.hypot(x,y)<30 or any(np.hypot(x-a,y-b)<13 for a,b,*_ in ORES): continue
        P=np.array([[x-3,x,x+3,x,x]]),np.array([[y,y-3,y,y+3,y]]); z=hf(*P)
        if z.min()<-.05 or z.max()-z.min()>.12: continue
        ORES.append((round(x),round(y),rnd.uniform(3.4,6),rnd.choice(['iron','iron','copper','copper','coal','stone'])))
scatter()
OID=dict(iron=1,copper=2,coal=3,stone=4)
def tiles():
    g=np.arange(N)-H2+.5; X,Y=np.meshgrid(g,g); S=[hf(X+a,Y+b) for a in(-.45,0,.45) for b in(-.45,0,.45)]; hi=np.max(S,0); lo=np.min(S,0); z=S[4]
    ok=(lo>-.1)&(hi-lo<.22); ore=np.zeros((N,N),int); n=fbm(X,Y,.7,2,3)
    for x,y,r,k in ORES: ore[(np.hypot(X-x,Y-y)+(n-.5)*3<r)&ok]=OID[k]
    return X,Y,z,ok,ore,lo
def trees(X,Y,z,ok,ore):
    w=biome_w(X,Y); f=fbm(X,Y,.10,70,3); R=random.Random(5); T=[]
    for j in range(N):
        for i in range(N):
            if not ok[j,i] or ore[j,i]: continue
            x,y=X[j,i],Y[j,i]; d=np.hypot(x,y); q=R.random(); b=max(w,key=lambda k:w[k][j,i]); b=b if w[b][j,i]>.5 else 'meadow'; dense=f[j,i]>.53
            if d<19 and q>.012: continue
            if any(np.hypot(x-a,y-c)<r+2.5 for a,c,r,_ in ORES[:4]): continue
            p=dict(meadow=(.36,.03),snow=(.34,.05),desert=(.10,.04),volcano=(.10,.04),marsh=(.26,.08))[b][0 if dense else 1]
            if q<p:
                k=R.choice(dict(meadow=['t_leaf1','t_leaf2','t_leaf3','t_leaf1','t_pine','t_leaf2']+([] if dense else ['t_pink','t_autumn']),snow=['t_snowpine']*5+['r_rock'],desert=['t_cactus','t_cactus','r_sandS'],volcano=['r_rockR','r_rockR','r_rock'],marsh=['c_cryst','c_crystB','t_pine','t_leaf2'])[b])
                T.append((i,j,k,R.randrange(3)))
    return T
if __name__=='__main__':
    X,Y,z,ok,ore,lo=tiles(); T=trees(X,Y,z,ok,ore); K=sorted({t[2] for t in T}); b=np.stack([ok*1+ore*2+(lo<-.3)*16,np.clip(np.round((z+2.5)*25),0,255)],-1).astype('u1')
    ow=biome_w(X,Y); bi=np.zeros((N,N),'u1'); 
    for i,k in enumerate(('snow','desert','volcano','marsh')): bi[ow[k]>.5]=i+1
    json.dump(dict(n=N,tiles=base64.b64encode(b.tobytes()).decode(),biome=base64.b64encode(bi.tobytes()).decode(),kinds=K,trees=[v for t in T for v in(t[0],t[1],K.index(t[2]),t[3])],ores=ORES),open('../../src/data/map.json','w'))
    from PIL import Image
    pal=np.array([[125,179,84],[234,243,248],[233,194,122],[107,85,88],[94,140,138]]); im=pal[bi].astype(float); im[lo<-.3]=(30,143,180); im*= (1+(z-.0)*.12).clip(.7,1.3)[...,None]; oc=np.array([[0,0,0],[90,110,140],[224,120,60],[30,30,35],[230,225,200]])
    im[ore>0]=oc[ore[ore>0]]; im[~ok&(lo>-.3)]*=.75
    for t in T: im[t[1],t[0]]=(40,100,60)
    im=Image.fromarray(im.clip(0,255).astype('u1')[::-1]).rotate(45,expand=True).resize((1000,500)); im.save('/tmp/map.png'); print(len(T),'trees',len(ORES),'ores',ok.mean())
