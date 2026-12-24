from lib import *; import numpy as np
def h2(ix,iy,s): 
    n=(ix*374761393+iy*668265263+s*1442695041)&0xFFFFFFFF; n=((n^(n>>13))*1274126177)&0xFFFFFFFF; return ((n^(n>>16))&0xFFFF)/65535.
def noise(x,y,f,s=0):
    x=np.asarray(x,float)*f+1000; y=np.asarray(y,float)*f+1000; ix=np.floor(x).astype(np.int64); iy=np.floor(y).astype(np.int64); a=x-ix; b=y-iy; a=a*a*(3-2*a); b=b*b*(3-2*b)
    return (h2(ix,iy,s)*(1-a)+h2(ix+1,iy,s)*a)*(1-b)+(h2(ix,iy+1,s)*(1-a)+h2(ix+1,iy+1,s)*a)*b*1.
def fbm(x,y,f,s=0,o=4): return sum(noise(x,y,f*2**i,s+i)*.5**i for i in range(o))/sum(.5**i for i in range(o))
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
C=lambda h: np.array(srgb(h)[:3])
def mix(a,b,t): return a*(1-t[...,None])+b*t[...,None]
def terrain(hf,x0,x1,y0,y1,res,pal,occ=None,water=-.35,blob=None,biome=None,cut=0):
    nx=int((x1-x0)*res)+1; ny=int((y1-y0)*res)+1; X,Y=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(y0,y1,ny)); H=hf(X,Y)
    gx=np.gradient(H,axis=1)*res; gy=np.gradient(H,axis=0)*res; sl=np.hypot(gx,gy)
    H=H+ss(.8,2,sl)*(fbm(X,Y,1.6,9,2)-.5)*.5
    n1=fbm(X,Y,.12,1); n2=fbm(X,Y,.7,2); chk=((np.floor(X+.5)+np.floor(Y+.5))%2)
    c=mix(C(pal['g1'])[None,None],C(pal['g2'])[None,None],ss(.38,.62,n1)); c=mix(c,C(pal['g3'])[None,None],ss(.56,.7,n2)*.55); c=c*(1+(chk-.5)*.05)[...,None]
    if biome is not None: c=biome(X,Y,H,c,n1,n2)
    if occ is not None: # paved/dirt under factory
        d=occ(X,Y)+ (n2-.5)*.35; c=mix(c,C(pal['dirt'])[None,None]*(1+(chk-.5)*.07)[...,None],ss(.30,.42,d))
    if blob: 
        for (bx,by,r,col) in blob: d=np.hypot(X-bx,Y-by)+(n2-.5)*2.4; c=mix(c,C(col)[None,None],ss(r,r-.5,d)*.75)
    c=mix(c,C(pal['sand'])[None,None],ss(water+.32,water+.12,H)); strata=ss(.4,.6,noise(H*0+3,H*3.2+n2,1,5)); rk=mix(C(pal['rock'])[None,None],C(pal['rock2'])[None,None],strata); c=mix(c,rk,ss(.9,1.5,sl)*(H>water-.1))
    HH=H.copy()
    if cut:
        e=np.maximum(np.abs(X),np.abs(Y))>cut-.02; H=np.where(e,-2.4,H); kk=np.maximum(np.abs(X),np.abs(Y))>cut-.2; c=np.where(kk[...,None],C(pal['rock'])[None,None]*(.8+.3*strata[...,None]),c)
        X=np.clip(X,-cut,cut); Y=np.clip(Y,-cut,cut)
    me=bpy.data.meshes.new('ter'); V=np.stack([X,Y,H],-1).reshape(-1,3); i=np.arange(nx*ny).reshape(ny,nx); F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    def mk(me,V,F,col,mat):
        me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype('f').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel().astype('i')); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype='i')); 
        a=me.attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([col.reshape(-1,3),np.ones((len(V),1))],1).astype('f').ravel()); me.update(calc_edges=True); me.validate(); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.materials.append(mat); return put(me,0,0)
    def vm(name,rough,coat=0,bump=0):
        m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='Col'; nt.links.new(a.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
        if bump:
            g=nt.nodes.new('ShaderNodeNewGeometry'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.3; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.12; nt.links.new(g.outputs['Position'],n.inputs['Vector']); nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs['Normal'],b.inputs['Normal'])
        return m
    to=mk(me,V,F,c,vm('ter',.92))
    if water is not None and HH.min()<water:
        dep=water-HH; n=fbm(X,Y,1.1,20,3); w=mix(C(pal['w1'])[None,None],C(pal['w2'])[None,None],ss(.05,1.3,dep+(n-.5)*.3)); foam=np.maximum(ss(.16,.07,dep+(n-.5)*.12),ss(.05,.0,np.abs(dep-.42+(n-.5)*.35))*ss(.45,.6,n)*.8); spark=ss(.66,.70,noise(X*.5+Y*.5,(Y-X)*1.8,1.0,33))*ss(.9,1.4,dep)*.13
        w=mix(w,C(pal.get('foam','#FFFFFF'))[None,None],np.clip(foam+spark,0,1)); WZ=np.full_like(X,water)
        if cut: WZ=np.where(e,-2.4,WZ); X=X*1.004; Y=Y*1.004
        W=np.stack([X,Y,WZ],-1).reshape(-1,3); keep=(dep>-.15).reshape(-1)[F].any(1); mk(bpy.data.meshes.new('wat'),W,F[keep],w,vm('wat',pal.get('wr',.22),bump=.25))
    return to
GRASS=dict(g1='#7DB354',g2='#97C262',g3='#B9D07A',dirt='#DCC08C',sand='#F2DDA4',rock='#A98B6E',rock2='#C2A384',w1='#5FD3CF',w2='#1E8FB4')
