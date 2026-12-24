"""遊戲用精靈圖原稿：建築四方向、樹石、輸送帶動畫、物品。"""
import sys; from lib import *; import bld,json
reset(); bld.build_all()
for k in('mill','split1'): CACHE[k]=getattr(bld,k)()
IT=['oreI','oreC','coal','stone','ingot','cu','brick','plate','gear','wire','screw','chassis','sci1']
for k in IT: CACHE['i_'+k]=bld.item(k)
OUT='/root/game/art-raw/s/'; PPU=128/2**.5; co=setup(100,100,1,(0,0,0),16,transparent=True,sun=3.9); sc=bpy.context.scene; bpy.context.view_layer.update(); base=co.location.copy(); q=co.matrix_world.to_quaternion(); meta={}
g=B(); g.box(0,0,-.02,60,60,.02,'white',0); go=put(g.mesh('g'),0,0); go.is_shadow_catcher=True
def shot(objs,name,w,h,right=0,up=0,ppu=PPU):
    sc.render.resolution_x=w; sc.render.resolution_y=h; co.data.ortho_scale=max(w,h)/ppu; co.location=base+q@Vector((right,up,0)); render(OUT+name+'.png'); meta[name]=[w,h,round(w/2-right*ppu,1),round(h/2+up*ppu,1)]
    for o in objs: bpy.data.objects.remove(o)
def bshot(k,name,n,rot=0,sc_=1):
    H=max(v.co.z for v in CACHE[k].vertices)*sc_; ex=H*.92+.3; w=int((n*1.4142+.5+ex)*PPU); top=H*.866; h=int((n*.7071+.8+top)*PPU); shot([put(k,0,0,0,rot,sc_)],name,w,h,ex/2,top/2)
job=sys.argv[1]
if job=='b':
    for k,n in dict(miner=3,furnace=3,press=2,mill=2,assembler=4,warehouse=4,split1=1).items():
        for r in range(4): bshot(k,f'{k}_{r}',n,r*PI/2)
    bshot('core','core_0',6)
    for k in json.load(open('../../src/data/map.json'))['kinds']:
        for v in range(3): bshot(k,f'{k}_{v}',1.2,v*2.1+.4,(1.25,1.5,1.05)[v])
if job=='t':
    go.hide_render=True
    # 輸送帶：8 格動畫，箭頭移動半格
    def chev(b,ox): b.box(ox-.05,.09,.232,.24,.05,.006,'beltE',0,rot=-PI/4); b.box(ox-.05,-.09,.232,.24,.05,.006,'beltE',0,rot=PI/4)
    def cut(b,co_,no): bmesh.ops.bisect_plane(b.bm,geom=b.bm.verts[:]+b.bm.edges[:]+b.bm.faces[:],plane_co=co_,plane_no=no,clear_outer=True)
    for f in range(8):
        s=f/16; b=B(); [chev(b,x+s) for x in(-.75,-.25,.25)]; cut(b,(.5,0,0),(1,0,0)); cut(b,(-.5,0,0),(-1,0,0)); b.box(0,0,0,1.0,.86,.2,'teal',0); b.box(0,0,.18,1.0,.62,.05,'belt',0); [b.box(0,t*.38,.12,1.0,.1,.16,'beltE',0) for t in(-1,1)]; me=b.mesh('bs')
        for d in range(4): shot([put(me,0,0,0,d*PI/2)],f'belt_{d}_{f}',148,110,0,.1)
        for mir in(0,1):
            b=B(); cx,cy=-.5,.5
            for m in(-1,0,1):
                a=-PI/2+(m+.5+f/8)*PI/4+0; 
                b.X=Matrix.Translation((cx,cy,0))@Matrix.Rotation(a+PI/2,4,'Z')@Matrix.Translation((0,-.5,0)); chev(b,0); b.X=Matrix()
            cut(b,(-.5,0,0),(-1,0,0)); cut(b,(0,.5,0),(0,1,0)); 
            def ring(r0,r1,z,h,m):
                bm=bmesh.new(); n=14; V=[]
                for i in range(n+1):
                    a=-PI/2+PI/2*i/n; c,s_=math.cos(a),math.sin(a); V.append([bm.verts.new((cx+r*c,cy+r*s_,zz)) for r,zz in((r0,z),(r1,z),(r1,z+h),(r0,z+h))])
                for i in range(n):
                    for k in range(4): bm.faces.new((V[i][k],V[i+1][k],V[i+1][(k+1)%4],V[i][(k+1)%4]))
                bm.faces.new(V[0]); bm.faces.new(V[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); b.add(bm,m)
            ring(.07,.93,0,.2,'teal'); ring(.19,.81,.18,.05,'belt'); ring(.07,.17,.12,.16,'beltE'); ring(.83,.93,.12,.16,'beltE')
            if mir: b.bm.transform(Matrix.Diagonal((1,-1,1,1))); bmesh.ops.reverse_faces(b.bm,faces=b.bm.faces[:])
            me=b.mesh('bc')
            for d in range(4): shot([put(me,0,0,0,d*PI/2)],f'turn{"R" if mir else "L"}_{d}_{f}',148,110,0,.1)
    for k in IT: shot([put('i_'+k,0,0,0,.35)],'it_'+k,192,192,0,.14,192/.72)
json.dump(meta,open(OUT+f'meta_{job}.json','w'))
