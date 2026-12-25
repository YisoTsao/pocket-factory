import bpy, bmesh, math, random, os
from mathutils import Matrix, Vector
PI=math.pi
def srgb(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
MATS={}
def M(name,col,rough=.55,metal=0,emit=0,noise=0,trans=0,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    c=srgb(col); b.inputs['Base Color'].default_value=c
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if coat: b.inputs['Coat Weight'].default_value=coat
    if emit:
        b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=emit
    if noise:   # soft painterly value variation in object space
        tc=nt.nodes.new('ShaderNodeNewGeometry'); n=nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value=1.6; n.inputs['Detail'].default_value=3
        nt.links.new(tc.outputs['Position'],n.inputs['Vector'])
        h=nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value=c
        mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.7
        mr.inputs['To Min'].default_value=1-noise; mr.inputs['To Max'].default_value=1+noise
        nt.links.new(n.outputs[0],mr.inputs['Value']); nt.links.new(mr.outputs[0],h.inputs['Value'])
        nt.links.new(h.outputs[0],b.inputs['Base Color'])
    m.diffuse_color=c; MATS[name]=m; return m
def make_mats():
    M('mint','#74B9A6',.5,noise=.06); M('mintL','#A9D9C8',.5); M('teal','#2F7168',.5,noise=.06); M('dark','#1D3F42',.5)
    M('must','#F0AE3C',.45); M('mustD','#C98424',.5); M('cream','#F8EBCB',.6,noise=.03); M('white','#FFF9EA',.5)
    M('terra','#D8764A',.65,noise=.07); M('brick','#B9603F',.8,noise=.1); M('red','#DB4F3F',.5)
    M('conc','#D9CFB6',.85,noise=.05); M('concD','#B3A88E',.85,noise=.05); M('steel','#A9B7BC',.35,.6); M('steelD','#5D6E74',.4,.5)
    M('belt','#34474B',.8); M('beltE','#E4B04A',.5); M('rubber','#23292C',.85)
    M('glass','#8FD6E6',.12,coat=.6); M('glassW','#FFCF70',.3,emit=.7); M('glow','#FF6A10',.5,emit=2.2); M('glowC','#35E0D0',.5,emit=1.2); M('glowG','#7BEB55',.5,emit=1.2)
    M('panel','#2B5C9E',.15,.1,coat=.8); M('panelL','#6FA3DB',.3)
    M('wood','#A9713F',.8,noise=.1); M('woodD','#7A4E2C',.85,noise=.1); M('copper','#D9804B',.35,.55); M('iron','#C7D3D8',.35,.6)
    M('coal','#2E2C35',.7); M('oreI','#8FA5B8',.6,.1); M('oreC','#E08A4F',.6,.1); M('gold','#F6C544',.35,.4); M('cryst','#B98CF2',.15,emit=.5,coat=.6); M('crystB','#66D7F0',.15,emit=.5,coat=.6)
    M('leaf1','#6FAE4A',.8,noise=.12); M('leaf2','#4E9450',.8,noise=.12); M('leaf3','#93C255',.8,noise=.1); M('pine','#2F7A5B',.85,noise=.12); M('pineS','#EAF4F6',.8); M('pink','#F2A6B5',.8,noise=.08); M('autumn','#E99A3B',.8,noise=.1)
    for k,l,d in(('leaf1','#8CC45A','#5C9A40'),('leaf2','#66AC5E','#3F7F45'),('leaf3','#AED26A','#7FAE48'),('pink','#F9C3CC','#DF8CA0'),('autumn','#F2B65A','#D08428')): M(k+'L',l,.8,noise=.1); M(k+'D',d,.85,noise=.1)
    M('pineD','#276A50',.85,noise=.12)
    M('rock','#9C9A92',.9,noise=.12); M('rockR','#7B5C55',.9,noise=.12); M('sandS','#D9A566',.9,noise=.1); M('snow','#F3F8FB',.7); M('lava','#FF5A10',.5,emit=2.5)
    M('cactus','#5E9E5B',.8); M('dirt','#C39A66',.95,noise=.08); M('silk','#E8604C',.6,noise=.04); M('silkW','#FFF1D6',.6,noise=.03); M('smoke','#FFFFFF',1); M('blue','#4B8FC9',.5); M('pcb','#2F9E6B',.4); M('purple','#8A6BC4',.5)
    M('foam','#FFFFFF',.6)
class B:
    def __init__(s): s.bm=bmesh.new(); s.mats=[]; s.X=Matrix()
    def mi(s,m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def add(s,bm,mat,mtx=Matrix()):
        i=s.mi(mat)
        for f in bm.faces: f.material_index=i
        bm.transform(s.X@mtx); me=bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); s.bm.from_mesh(me); bpy.data.meshes.remove(me)
    def box(s,x,y,z,sx,sy,sz,mat,bev=.04,rot=0,taper=1,tilt=None):
        """z = bottom"""
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts:
            t=taper if v.co.z>0 else 1
            v.co=Vector((v.co.x*sx*t,v.co.y*sy*t,(v.co.z+.5)*sz))
        bev=min(bev,sx*.45,sy*.45,sz*.45)
        if bev>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES',profile=.5)
        m=Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z')
        if tilt: m=m@Matrix.Rotation(tilt[1],4,tilt[0])
        s.add(bm,mat,m)
    def cyl(s,x,y,z,r,h,mat,axis='Z',r2=None,bev=.03,seg=28,rot=0):
        bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
        if bev:
            e=[e for e in bm.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces)]
            bmesh.ops.bevel(bm,geom=e,offset=min(bev,h*.4,r*.4),segments=2,affect='EDGES',profile=.5)
        m=Matrix.Translation((x,y,z))
        if axis=='Z': m=m@Matrix.Translation((0,0,h/2))@Matrix.Rotation(rot,4,'Z')
        elif axis=='X': m=m@Matrix.Rotation(PI/2,4,'Y')@Matrix.Rotation(rot,4,'Z')
        else: m=m@Matrix.Rotation(PI/2,4,'X')@Matrix.Rotation(rot,4,'Z')
        s.add(bm,mat,m)
    def sph(s,x,y,z,r,mat,sc=(1,1,1),ico=0,cut=None,jit=0,seed=0):
        bm=bmesh.new()
        if ico: bmesh.ops.create_icosphere(bm,subdivisions=ico,radius=r)
        else: bmesh.ops.create_uvsphere(bm,u_segments=28,v_segments=16,radius=r)
        if jit:
            R=random.Random(seed)
            for v in bm.verts: v.co*=1+R.uniform(-jit,jit)
        if cut is not None:
            g=bm.verts[:]+bm.edges[:]+bm.faces[:]
            bmesh.ops.bisect_plane(bm,geom=g,plane_co=(0,0,cut),plane_no=(0,0,1),clear_inner=True)
        s.add(bm,mat,Matrix.Translation((x,y,z))@Matrix.Diagonal((*sc,1)))
    def torus(s,x,y,z,R,r,mat,axis='Z',a0=0,a1=2*PI,seg=28):
        pts=[]
        for i in range(seg+1):
            a=a0+(a1-a0)*i/seg; p=(R*math.cos(a),R*math.sin(a))
            pts.append((x+p[0],y+p[1],z) if axis=='Z' else (x,y+p[0],z+p[1]) if axis=='X' else (x+p[0],y,z+p[1]))
        s.tube(pts,r,mat,closed=abs(a1-a0-2*PI)<1e-6)
    def tube(s,pts,r,mat,seg=10,closed=False):
        bm=bmesh.new(); P=[Vector(p) for p in pts]
        if closed: P=P[:-1]
        n=len(P); rings=[]; up=None
        for i,p in enumerate(P):
            a=P[(i-1)%n] if (closed or i>0) else p; b=P[(i+1)%n] if (closed or i<n-1) else p
            d=(b-a).normalized()
            if up is None: up=Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0))
            u=d.cross(up).normalized(); up=u.cross(d).normalized()
            rings.append([bm.verts.new(p+(u*math.cos(k*2*PI/seg)+up*math.sin(k*2*PI/seg))*r) for k in range(seg)])
        for i in range(n if closed else n-1):
            A,C=rings[i],rings[(i+1)%n]
            for k in range(seg): bm.faces.new((A[k],A[(k+1)%seg],C[(k+1)%seg],C[k]))
        if not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); s.add(bm,mat)
    def pipe(s,pts,r,mat,bend=.18):
        """polyline with rounded corners + flanges"""
        P=[Vector(p) for p in pts]; out=[P[0]]
        for i in range(1,len(P)-1):
            a=(P[i-1]-P[i]); b=(P[i+1]-P[i]); d=min(bend,a.length/2,b.length/2); A=P[i]+a.normalized()*d; C=P[i]+b.normalized()*d
            for k in range(6):
                t=k/5; out.append(A*(1-t)**2+P[i]*2*t*(1-t)+C*t*t)
        out.append(P[-1]); s.tube(out,r,mat)
    def gear(s,x,y,z,r,h,mat,axis='Z',teeth=10,rot=0,hole='dark'):
        bm=bmesh.new(); vs=[]
        for i in range(teeth*4):
            a=2*PI*i/(teeth*4)+rot; rr=r if i%4 in(1,2) else r*.8
            vs.append(bm.verts.new((rr*math.cos(a),rr*math.sin(a),-h/2)))
        f=bm.faces.new(vs); g=bmesh.ops.extrude_face_region(bm,geom=[f]); 
        for v in [q for q in g['geom'] if isinstance(q,bmesh.types.BMVert)]: v.co.z+=h
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
        m=Matrix.Translation((x,y,z))
        if axis=='X': m=m@Matrix.Rotation(PI/2,4,'Y')
        elif axis=='Y': m=m@Matrix.Rotation(PI/2,4,'X')
        s.add(bm,mat,m); s.cyl(x,y,z-(h*.6 if axis=='Z' else 0),r*.32,h*1.2,hole,axis,bev=0,seg=16)
    def prism(s,x,y,z,sx,sy,h,mat,axis='X',over=0):
        """gable roof, ridge along axis"""
        bm=bmesh.new(); a,b=sx/2+over,sy/2+over
        c=[(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0)]+([(-a,0,h),(a,0,h)] if axis=='X' else [(0,-b,h),(0,b,h)])
        v=[bm.verts.new(p) for p in c]
        F=[(0,1,5,4),(2,3,4,5),(3,0,4),(1,2,5),(3,2,1,0)] if axis=='X' else [(1,2,5,4),(3,0,4,5),(0,1,4),(2,3,5),(3,2,1,0)]
        for f in F: bm.faces.new([v[i] for i in f])
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.03,segments=2,affect='EDGES')
        s.add(bm,mat,Matrix.Translation((x,y,z)))
    def mesh(s,name):
        me=bpy.data.meshes.new(name); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(MATS[m])
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(38)); return me
CACHE={}
def put(me,x,y,z=0,rot=0,sc=1,name=None):
    if isinstance(me,str): me=CACHE[me]
    o=bpy.data.objects.new(name or me.name,me); o.location=(x,y,z); o.rotation_euler=(0,0,rot); o.scale=(sc,)*3 if not isinstance(sc,tuple) else sc
    bpy.context.scene.collection.objects.link(o); return o
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); CACHE.clear(); make_mats()
def setup(w,h,scale,target=(0,0,0),samples=48,sky=1.0,sun=4.2,transparent=False,elev=30):
    sc=bpy.context.scene
    import addon_utils; addon_utils.enable('cycles',default_set=True)
    sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.cycles.use_denoising=True; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.03
    sc.cycles.max_bounces=5; sc.cycles.diffuse_bounces=3; sc.cycles.caustics_reflective=False; sc.cycles.caustics_refractive=False
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.film_transparent=transparent; sc.render.threads_mode='AUTO'
    try: sc.view_settings.view_transform='Khronos PBR Neutral'
    except Exception as e: print('VT',e)
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=scale; cam.clip_end=500; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co)
    e=math.radians(elev); d=Vector((math.cos(e)*math.sin(PI/4),-math.cos(e)*math.cos(PI/4),math.sin(e)))
    co.location=Vector(target)+d*120; co.rotation_euler=(PI/2-e,0,PI/4); sc.camera=co
    L=bpy.data.lights.new('s','SUN'); L.energy=sun; L.angle=math.radians(2.5); L.color=(1,.93,.80); lo=bpy.data.objects.new('s',L); lo.rotation_euler=Vector((-.62,-.95,1.25)).to_track_quat('Z','Y').to_euler(); sc.collection.objects.link(lo)
    w_=bpy.data.worlds.new('w'); w_.use_nodes=True; bg=next(n for n in w_.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(.55,.75,1,1); bg.inputs[1].default_value=.75*sky; sc.world=w_
    return co
def render(path):
    bpy.context.scene.render.filepath=path; bpy.context.scene.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
