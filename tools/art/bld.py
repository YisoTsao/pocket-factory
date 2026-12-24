from lib import *
def door(b,x,y,z,w,h,face,mat='dark'):
    if face=='-y': b.box(x,y,z,w,.06,h,mat,.02)
    else: b.box(x,y,z,.06,w,h,mat,.02)
def pad(b,w,d,h=.12,stripe=True):
    b.box(0,0,0,w-.08,d-.08,h,'conc',.04)
    if stripe:
        for sx in(-1,1):
            for sy in(-1,1): b.box(sx*(w/2-.22),sy*(d/2-.22),h-.03,.24,.24,.05,'must',.01)
def port(b,x,y,face,out=False):
    m='must' if out else 'dark'
    if face=='-y': b.box(x,y,.12,.72,.24,.5,m,.05); b.box(x,y-.1,.2,.5,.08,.32,'rubber',.02)
    elif face=='+x': b.box(x,y,.12,.24,.72,.5,m,.05); b.box(x+.1,y,.2,.08,.5,.32,'rubber',.02)
    elif face=='+y': b.box(x,y,.12,.72,.24,.5,m,.05)
    else: b.box(x,y,.12,.24,.72,.5,m,.05)
def lamp(b,x,y,z,m='glowG'):
    b.cyl(x,y,z,.035,.16,'steelD',bev=0,seg=8); b.sph(x,y,z+.2,.075,m)
def miner():
    b=B(); pad(b,3,3)
    b.cyl(0,0,.1,.85,.18,'dirt',bev=.06)
    for sx in(-1,1):
        for sy in(-1,1):
            b.tube([(sx*1.05,sy*1.05,.1),(sx*.42,sy*.42,2.55)],.075,'must',8); b.box(sx*1.05,sy*1.05,.1,.36,.36,.2,'dark')
    for z,r in((.95,.86),(1.7,.66)):
        c=[(-r,-r,z),(r,-r,z),(r,r,z),(-r,r,z)]
        for i in range(4): b.tube([c[i],c[(i+1)%4]],.045,'mustD',6)
    b.box(0,0,2.45,1.15,1.15,.55,'mint',.1); b.box(0,0,3.0,.8,.8,.16,'teal',.05); b.box(0,-.58,2.58,.6,.06,.26,'glassW',.02); b.box(.58,0,2.58,.06,.6,.26,'glassW',.02)
    b.cyl(.2,.2,3.1,.12,.35,'steelD'); b.cyl(0,0,.75,.16,1.8,'steel'); b.cyl(0,0,.22,.1,.6,'steelD',r2=.42,bev=0); b.gear(0,0,2.25,.5,.14,'steelD',teeth=12)
    b.box(1.1,.0,.12,.7,.8,.75,'teal',.07); b.box(1.12,0,.87,.5,.6,.1,'must',.03); port(b,1.42,0,'+x',True); lamp(b,-.3,-.3,3.14)
    return b.mesh('miner')
def furnace():
    b=B(); pad(b,3,3)
    b.box(0,.1,.12,2.4,2.3,.35,'concD',.05); b.box(0,.15,.42,2.1,2.0,1.35,'brick',.09)
    for z in(.75,1.1,1.45): b.box(0,.15,z,2.13,2.03,.03,'terra',0)
    for sx in(-1,1): b.box(sx*1.0,-.8,.42,.2,.2,1.45,'steelD',.03)
    b.box(1.0,1.1,.42,.2,.2,1.45,'steelD',.03)
    b.box(0,.15,1.75,2.3,2.2,.2,'dark',.05); b.box(0,.15,1.93,1.7,1.6,.45,'mint',.09,taper=.72)
    b.box(0,-.86,.5,1.05,.12,.85,'steelD',.05); b.box(0,-.93,.58,.8,.06,.62,'glow',.05)
    for i in(-1,0,1): b.box(i*.24,-.98,.56,.05,.04,.66,'dark',.01)
    b.box(1.07,.15,.7,.06,1.0,.34,'glow',.03)
    for i in(-1,0,1): b.box(1.11,.15+i*.28,.68,.04,.05,.4,'dark',.01)
    b.cyl(-.55,.65,2.1,.3,1.55,'terra',r2=.24); b.cyl(-.55,.65,3.45,.33,.2,'dark'); b.cyl(-.55,.65,2.75,.29,.12,'white',bev=.02)
    b.cyl(.55,.55,2.2,.22,.7,'steel'); b.sph(.55,.55,2.9,.22,'steel'); b.pipe([(.55,.55,2.75),(1.22,.55,2.75),(1.22,.55,1.0),(1.22,1.2,1.0),(1.22,1.2,.2)],.09,'copper')
    port(b,-1.35,0,'-x'); port(b,1.35,0,'+x',True); lamp(b,.95,-.75,1.95)
    return b.mesh('furnace')
def press():
    b=B(); pad(b,2,2)
    b.box(0,0,.12,1.6,1.5,.55,'teal',.08)
    for sx in(-1,1): b.box(sx*.62,.1,.6,.3,1.1,1.35,'mint',.07)
    b.box(0,.1,1.85,1.65,1.25,.55,'mint',.1); b.box(0,.1,2.38,1.0,.8,.14,'must',.04)
    b.cyl(0,0,1.35,.17,.6,'steel'); b.box(0,0,1.18,.85,.85,.22,'must',.04); 
    for i in range(-2,3): b.box(i*.17,-.43,1.2,.07,.03,.18,'dark',0,)
    b.box(0,0,.66,.8,.9,.1,'steelD',.02); b.box(0,0,.76,.5,.5,.05,'iron',.01)
    b.gear(.86,.1,2.1,.4,.1,'must','X',10); b.box(0,-.54,1.98,.7,.05,.28,'glassW',.02); lamp(b,-.6,-.3,2.4)
    port(b,-.9,-.5,'-x'); port(b,.9,-.5,'+x',True)
    return b.mesh('press')
def mill():
    b=B(); pad(b,2,2); b.box(0,.05,.12,1.55,1.35,.6,'teal',.07); b.box(-.45,.15,.7,.62,1.1,.95,'mint',.09); b.box(-.45,.15,1.62,.7,1.2,.1,'cream',.03); b.cyl(-.06,.1,1.15,.3,.2,'steel','X'); b.gear(.1,.1,1.15,.34,.09,'must','X',12)
    b.cyl(.42,.1,1.15,.1,.62,'iron','X'); b.box(.68,.1,.7,.2,.5,.62,'mint',.05); b.box(.3,-.32,.7,.5,.3,.22,'dark',.04); b.cyl(.3,-.32,.92,.05,.2,'steel'); b.box(-.45,-.42,.95,.42,.05,.36,'glassW',.02); lamp(b,-.65,.55,1.7); port(b,-.9,-.5,'-x'); port(b,.9,-.5,'+x',True); return b.mesh('mill')
def split1():
    b=B(); b.box(0,0,0,.98,.98,.2,'teal',.02); b.box(0,0,.18,.8,.8,.42,'mint',.09); b.box(0,0,.58,.62,.62,.08,'must',.03)
    for a in range(4): b.X=Matrix.Rotation(a*PI/2,4,'Z'); b.box(.4,0,.2,.06,.5,.28,'rubber',.01); b.box(.12,0,.655,.2,.09,.015,'dark',0); b.X=Matrix()
    return b.mesh('split1')
def roofunit(b,x,y,z):
    b.box(x,y,z,.55,.55,.3,'steel',.05); b.cyl(x,y,z+.3,.19,.05,'dark',bev=0)
def assembler():
    b=B(); pad(b,4,4)
    b.box(0,0,.12,3.4,3.4,.3,'teal',.06); b.box(0,.45,.4,3.2,2.3,1.35,'mint',.1)
    b.box(0,.45,1.72,3.36,2.46,.16,'cream',.05)
    for i in(-1,0,1):                      # saw-tooth skylights
        b.prism(i*1.02,.45,1.86,.92,2.1,.62,'cream','Y'); b.box(i*1.02+.26,.45,1.98,.5,1.7,.03,'glass',.01,tilt=('Y',math.atan(.62/.46)))
    b.box(0,-1.15,.4,3.2,1.0,.16,'dark',.04)     # open deck
    b.box(-.9,-1.15,.52,.55,.6,.12,'must',.03); b.cyl(-.9,-1.15,.62,.18,.24,'steelD')
    b.tube([(-.9,-1.15,.8),(-.7,-1.15,1.5)],.1,'must'); b.sph(-.7,-1.15,1.5,.15,'dark'); b.tube([(-.7,-1.15,1.5),(-.05,-1.15,1.3)],.08,'must'); b.sph(-.05,-1.15,1.3,.11,'dark'); b.tube([(-.05,-1.15,1.3),(-.05,-1.15,1.02)],.05,'steel')
    b.gear(-.05,-1.15,.72,.36,.16,'gold'); b.cyl(1.0,-1.15,.55,.3,.3,'iron'); b.gear(1.0,-1.15,.95,.26,.12,'copper',teeth=8)
    for i in(-1.1,-.35,.4): b.box(i,-.72,1.05,.52,.06,.4,'glassW',.03)
    b.box(1.62,.7,.62,.06,.9,.8,'dark',.03); b.box(1.62,.7,1.5,.3,1.15,.08,'must',.03,tilt=('Y',.25)); b.box(1.62,-.35,1.0,.06,.6,.42,'glassW',.03)
    port(b,-1.85,-1.5,'-x'); port(b,1.85,-1.5,'+x',True); roofunit(b,-1.2,1.35,1.8); lamp(b,1.4,-.55,1.85)
    return b.mesh('assembler')
def refinery():
    b=B(); pad(b,5,5)
    def tower(x,y,r,h,m='cream'):
        b.cyl(x,y,.12,r+.1,.3,'concD'); b.cyl(x,y,.4,r,h,m); b.sph(x,y,.4+h,r,m,(1,1,.6))
        for k in range(1,int(h/.8)+1):
            b.torus(x,y,.4+k*.8,r+.14,.025,'must'); b.cyl(x,y,.4+k*.8-.06,r+.13,.05,'steelD',bev=0)
        b.cyl(x,y,.4+h+r*.5,.07,.35,'steelD',bev=0)
    tower(-1.3,1.2,.62,3.7); tower(.15,1.4,.48,2.8,'mintL'); tower(1.35,1.4,.4,2.1)
    b.sph(1.25,-.55,1.25,.82,'mint'); 
    for a in range(5): 
        t=a*2*PI/5; b.tube([(1.25+.62*math.cos(t),-.55+.62*math.sin(t),.1),(1.25+.7*math.cos(t),-.55+.7*math.sin(t),1.1)],.05,'steelD',6)
    b.torus(1.25,-.55,1.25,.84,.05,'must')
    b.cyl(-1.35,-1.05,.12,.8,1.15,'teal'); b.cyl(-1.35,-1.05,1.25,.82,.1,'must'); b.sph(-1.35,-1.05,1.3,.72,'mint',(1,1,.35))
    b.pipe([(-1.3,.6,3.4),(-1.3,-.1,3.4),(-.3,-.1,3.4),(-.3,-.1,.5),(-.3,-1.9,.5),(.6,-1.9,.5)],.1,'copper'); b.pipe([(-1.3,1.2,4.3),(-1.3,1.2,4.65),(.15,1.2,4.65),(.15,1.35,3.2)],.09,'must')
    b.pipe([(.15,1.4,3.4),(.15,1.4,3.75),(1.35,1.4,3.75),(1.35,1.4,2.6)],.08,'must'); b.pipe([(1.35,1.0,1.4),(1.35,.6,1.4),(1.25,.3,2.3),(1.25,-.55,2.3),(1.25,-.55,2.0)],.09,'red')
    b.pipe([(-1.35,-1.05,1.5),(-1.35,-1.05,1.95),(-.1,-1.05,1.95),(-.1,-1.05,.45),(.5,-1.05,.45)],.09,'copper')
    b.box(.45,-1.75,.12,1.2,.7,.75,'cream',.06); b.box(.45,-1.75,.85,1.35,.85,.1,'teal',.03); b.box(.3,-2.12,.4,.6,.05,.3,'glassW',.02)
    b.cyl(2.1,1.9,.1,.09,4.4,'steelD'); b.cyl(2.1,1.9,4.4,.13,.2,'red'); b.sph(2.1,1.9,4.78,.17,'glow',(1,1,1.8)); lamp(b,1.0,-1.6,.95)
    return b.mesh('refinery')
def chem():
    b=B(); pad(b,3,3)
    for x,y,m in((-.62,.55,'purple'),(.62,.55,'glowC'),):
        b.cyl(x,y,.12,.52,.35,'dark'); b.cyl(x,y,.45,.46,1.05,'glass'); b.cyl(x,y,.5,.475,.62,m,bev=.02); b.cyl(x,y,1.5,.52,.16,'must'); b.sph(x,y,1.62,.44,'mint',(1,1,.5))
    b.box(0,-.7,.12,2.3,.9,.85,'mint',.08); b.box(0,-.7,.97,2.4,1.0,.12,'cream',.04); b.box(-.4,-1.17,.45,.9,.05,.34,'glassW',.02); b.box(.7,-1.17,.2,.42,.05,.65,'dark',.02)
    b.pipe([(-.62,.55,1.8),(-.62,.55,2.2),(.62,.55,2.2),(.62,.55,1.8)],.08,'copper'); b.pipe([(0,.55,2.2),(0,-.6,2.2),(0,-.6,1.05)],.08,'copper'); b.cyl(.7,-.7,1.05,.2,.45,'steel'); b.sph(.7,-.7,1.5,.2,'steel'); lamp(b,-.95,-1.0,1.08); port(b,1.35,-.7,'+x',True); port(b,-1.35,-.7,'-x')
    return b.mesh('chem')
def boiler():
    b=B(); pad(b,4,3)
    b.box(0,.1,.12,3.2,2.0,.4,'concD',.06); b.cyl(-.2,.2,1.3,.78,2.3,'mint','X',bev=.08)
    for x in(-1.1,-.2,.7): b.cyl(x,.2,1.3,.82,.12,'must','X',bev=.02)
    b.box(-1.35,.2,.5,.5,1.3,1.35,'brick',.07); b.box(-1.35,-.48,.62,.34,.06,.42,'glow',.03); b.cyl(-1.35,.5,1.8,.26,1.7,'terra',r2=.2); b.cyl(-1.35,.5,3.4,.25,.16,'dark')
    b.box(1.35,.2,.5,.7,1.5,1.15,'teal',.08); b.cyl(1.35,-.58,1.1,.42,.12,'steel','Y'); b.gear(1.35,-.68,1.1,.36,.08,'must','Y',12)
    b.pipe([(.1,.2,2.0),(.1,.2,2.45),(1.35,.2,2.45),(1.35,.2,1.6)],.1,'copper'); b.box(.1,-.95,.5,.8,.3,.5,'cream',.04); b.box(.1,-1.11,.65,.5,.04,.2,'glowG',.02); lamp(b,1.55,.8,1.65)
    return b.mesh('boiler')
def turbine():
    b=B(); b.cyl(0,0,0,.5,.18,'conc'); b.cyl(0,0,.15,.2,4.8,'white',r2=.11,bev=.02); b.box(0,-.05,4.85,.34,.75,.34,'mint',.09); b.sph(0,-.5,5.02,.17,'must')
    for k in range(3):
        a=PI/2+.35+k*2*PI/3; d=Vector((math.cos(a),0,math.sin(a))); 
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts:
            t=v.co.z+.5; w=.3*(1-t*.75); v.co=Vector((v.co.x*w+.05*(1-t),v.co.y*.05,t*2.1))
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.012,segments=2,affect='EDGES'); b.add(bm,'white',Matrix.Translation((0,-.52,5.02))@Matrix.Rotation(PI/2-a,4,'Y'))
        b.box(d.x*1.85,-.52,5.02+d.z*1.85-.0,.1,.07,.12,'red',.01,tilt=('Y',PI/2-a))
    return b.mesh('turbine')
def solar():
    b=B(); b.box(0,0,0,1.7,1.7,.08,'concD',.03); b.cyl(0,.1,.05,.09,.75,'steelD')
    X=Matrix.Translation((0,0,.82))@Matrix.Rotation(.5,4,'X'); b.X=X
    b.box(0,0,0,1.8,1.5,.09,'white',.02)
    for i in range(3):
        for j in range(2): b.box(-.58+i*.58,-.35+j*.7,.07,.53,.64,.035,'panel',.01)
    b.X=Matrix(); return b.mesh('solar')
def pole():
    b=B(); b.box(0,0,0,.34,.34,.14,'concD',.03); b.cyl(0,0,.1,.065,2.5,'woodD',bev=0,seg=12); b.box(0,0,2.25,1.0,.1,.1,'wood',.02)
    for x in(-.42,0,.42): b.cyl(x,0,2.35,.05,.14,'glowC' if x==0 else 'mintL',bev=.02,seg=12)
    return b.mesh('pole')
def warehouse():
    b=B(); pad(b,4,3)
    b.box(0,0,.12,3.6,2.5,1.35,'terra',.07); b.prism(0,0,1.45,3.6,2.5,.85,'teal','X',.12)
    for i in range(-3,4): b.box(i*.5,-.66,1.72,.05,1.55,.05,'mint',.01,tilt=('X',math.atan(.85/1.37)))
    for x in(-1.05,.0,1.05): b.box(x,-1.25,.12,.8,.07,.95,'cream',.03); [b.box(x,-1.29,.25+k*.22,.7,.03,.04,'concD',0) for k in range(4)]
    b.box(0,-1.5,1.2,3.4,.55,.06,'must',.02,tilt=('X',.22)); b.box(1.81,0,.5,.05,.9,.7,'glassW',.02)
    for x,y in((-1.5,-1.35),(1.55,-1.4)): b.box(x,y,.12,.34,.34,.34,'wood',.03)
    return b.mesh('warehouse')
def lab():
    b=B(); pad(b,4,4)
    b.cyl(0,.1,.12,1.65,.75,'cream',bev=.08,seg=40); b.cyl(0,.1,.82,1.72,.14,'must',seg=40); b.cyl(0,.1,.94,1.4,.2,'teal',seg=40)
    b.sph(0,.1,1.1,1.25,'glass',(1,1,.95),cut=0)
    for k in range(4): b.X=Matrix.Translation((0,.1,1.1))@Matrix.Rotation(k*PI/4,4,'Z'); b.torus(0,0,0,1.27,.04,'white','X',0,PI); b.X=Matrix()
    b.torus(0,.1,1.6,1.15,.035,'white'); b.sph(0,.1,2.32,.16,'must'); b.cyl(0,.1,2.4,.03,.55,'steelD',bev=0); b.sph(0,.1,2.98,.08,'glowC')
    for a in(-2.2,-1.57,-.95,-.2,.35): b.X=Matrix.Translation((0,.1,0))@Matrix.Rotation(a,4,'Z'); b.box(1.63,0,.35,.08,.42,.34,'glassW',.03); b.X=Matrix()
    b.box(1.45,-1.45,.12,.6,.6,.7,'mint',.06); b.sph(1.45,-1.45,1.05,.4,'white',(1,1,.4)); b.cyl(1.45,-1.45,.8,.05,.5,'steelD',bev=0); b.box(-1.45,-1.45,.12,.7,.5,.45,'purple',.05); b.sph(-1.45,-1.45,.7,.16,'cryst',ico=1)
    return b.mesh('lab')
def hub():   # drone hub
    b=B(); pad(b,3,3); b.box(0,0,.12,2.3,2.3,.9,'mint',.1); b.box(0,0,1.0,2.5,2.5,.14,'cream',.05); b.cyl(0,0,1.12,1.0,.08,'dark',seg=40); b.torus(0,0,1.21,.82,.045,'must'); b.box(0,0,1.18,.12,.8,.03,'white',0); b.box(-.3,0,1.18,.6,.12,.03,'white',0)
    b.box(-.55,-1.17,.4,.7,.05,.35,'glassW',.02); b.box(.5,-1.17,.2,.6,.05,.7,'dark',.02); b.box(1.17,0,.35,.05,1.1,.45,'glowC',.02); b.cyl(-.95,.95,1.1,.05,1.1,'steelD',bev=0); b.sph(-.95,.95,2.25,.1,'red')
    return b.mesh('hub')
def drone():
    b=B(); b.box(0,0,0,.42,.42,.2,'cream',.07); b.box(0,0,.17,.24,.24,.08,'must',.03); b.box(0,0,-.3,.32,.32,.28,'wood',.03); b.box(0,-.22,.05,.2,.03,.08,'glowC',.01)
    for sx in(-1,1):
        for sy in(-1,1): b.tube([(0,0,.12),(sx*.36,sy*.36,.16)],.03,'dark',6); b.cyl(sx*.36,sy*.36,.2,.2,.02,'mintL',bev=0); b.torus(sx*.36,sy*.36,.2,.21,.02,'teal')
    return b.mesh('drone')
def chip():
    b=B(); pad(b,4,4); b.box(0,.2,.12,3.3,2.9,1.5,'white',.12); b.box(0,.2,.55,3.34,2.94,.24,'mint',.03); b.box(0,.2,1.6,3.0,2.6,.16,'dark',.05); b.box(-.5,.4,1.74,1.6,1.6,.4,'white',.08); b.box(-.5,.4,2.12,1.15,1.15,.06,'pcb',.02); b.box(-.5,.4,2.17,.55,.55,.07,'dark',.02)
    for k in(-1,0,1): b.box(-.5+k*.3,-.02,2.17,.05,.24,.03,'gold',0); b.box(-.5+k*.3,.82,2.17,.05,.24,.03,'gold',0); b.box(-.92,.4+k*.3,2.17,.24,.05,.03,'gold',0); b.box(-.08,.4+k*.3,2.17,.24,.05,.03,'gold',0)
    for y in(-.5,.35,1.15): b.cyl(1.05,y,1.74,.27,.32,'steel'); b.cyl(1.05,y,2.05,.2,.04,'dark',bev=0)
    b.box(-.4,-1.27,.9,2.0,.05,.42,'glowC',.03); b.box(1.67,.2,.9,.05,1.8,.42,'glowC',.03); port(b,-1.85,.5,'-x'); port(b,1.85,.5,'+x',True); b.box(1.15,-1.4,.12,.7,.3,.9,'must',.04); lamp(b,-1.3,-.9,1.7)
    return b.mesh('chip')
def green():
    b=B(); pad(b,4,3); b.box(0,0,.12,3.5,2.4,.3,'wood',.05); b.box(0,0,.36,3.3,2.2,.1,'dirt',.02); R=random.Random(4)
    for i in range(7):
        for j in(-.75,-.25,.25,.75): b.sph(-1.45+i*.48,j,.6,.17+R.random()*.06,R.choice(['leaf1','leaf3','leaf2']),ico=2); (i+int(j*4))%3==0 and b.sph(-1.45+i*.48,j-.1,.78,.07,'red')
    for x in(-1.7,-.57,.57,1.7): b.torus(x,0,.45,1.12,.045,'white','X',0,PI)
    for a in(.45,PI/2,PI-.45): b.tube([(-1.7,1.12*math.cos(a),.45+1.12*math.sin(a)),(1.7,1.12*math.cos(a),.45+1.12*math.sin(a))],.03,'white',6)
    b.box(1.75,0,.42,.08,.7,.8,'must',.03); b.cyl(-1.3,1.25,.1,.3,1.0,'blue'); return b.mesh('green')
def battery():
    b=B(); pad(b,2,2); 
    for x in(-.42,.42):
        for y in(-.42,.42): b.cyl(x,y,.12,.34,1.05,'teal'); b.cyl(x,y,.45,.35,.4,'glowG',bev=.01); b.cyl(x,y,1.15,.14,.14,'must'); [b.torus(x,y,.45+k*.2,.355,.02,'dark') for k in range(3)]
    return b.mesh('battery')
def pump():
    b=B(); b.box(0,0,0,1.8,1.8,.14,'wood',.03); [b.cyl(x,y,-1,.09,1.1,'woodD') for x in(-.75,.75) for y in(-.75,.75)]
    b.cyl(-.1,.1,.14,.5,.6,'mint'); b.cyl(-.1,.1,.74,.54,.12,'must'); b.sph(-.1,.1,.84,.4,'teal',(1,1,.6)); b.gear(-.1,-.46,.5,.28,.08,'must','Y',8); b.pipe([(-.1,.1,.9),(-.1,.1,1.4),(.65,.1,1.4),(.65,.1,-.4)],.12,'copper'); b.pipe([(.3,.4,.45),(.95,.4,.45)],.12,'copper'); return b.mesh('pump')
def core():
    b=B(); pad(b,6,6,.16); b.box(0,0,.14,5.0,5.0,.35,'teal',.08)
    b.box(0,0,.45,4.2,4.2,1.5,'cream',.14); b.box(0,0,1.0,4.26,4.26,.34,'mint',.04); b.box(0,0,1.9,4.45,4.45,.2,'must',.06); b.box(0,0,2.08,3.0,3.0,1.3,'cream',.12); b.box(0,0,3.35,3.25,3.25,.18,'must',.05); b.box(0,0,3.5,2.0,2.0,1.1,'mint',.1); b.prism(0,0,4.6,2.0,2.0,.0001+.9,'teal','X',.15)
    for i in(-1.4,-.7,.7,1.4): b.box(i,-2.12,1.4,.44,.05,.36,'glassW',.02); b.box(2.12,i,1.4,.05,.44,.36,'glassW',.02)
    for i in(-.85,0,.85): b.box(i,-1.52,2.45,.5,.05,.55,'glassW',.03); b.box(1.52,i,2.45,.05,.5,.55,'glassW',.03)
    b.cyl(0,-1.02,4.05,.42,.08,'white','Y'); b.gear(0,-1.0,4.05,.56,.05,'must','Y',14,hole='white'); b.box(0,-1.09,4.05,.05,.03,.3,'dark',0); b.box(.09,-1.09,4.03,.2,.03,.05,'dark',0)
    b.cyl(1.02,0,4.05,.42,.08,'white','X'); b.gear(1.0,0,4.05,.56,.05,'must','X',14,hole='white')
    b.box(0,-2.2,.45,1.1,.25,.95,'dark',.05); b.box(0,-2.45,1.42,1.4,.6,.09,'must',.03,tilt=('X',.2)); b.box(2.2,0,.45,.25,1.1,.95,'dark',.05); b.box(2.45,0,1.42,.6,1.4,.09,'must',.03,tilt=('Y',.2))
    for x,y in((-2.6,-2.6),(2.6,-2.6),(2.6,2.6),(-2.6,2.6)): b.cyl(x,y,.1,.05,1.3,'dark',bev=0); b.sph(x,y,1.45,.15,'glassW')
    b.cyl(-1.5,1.5,2.0,.32,2.2,'terra',r2=.25); b.cyl(-1.5,1.5,4.1,.33,.2,'dark'); b.cyl(1.35,1.35,3.4,.04,2.2,'steelD',bev=0); b.box(1.35+.4,1.35,5.05,.8,.03,.5,'red',.01)
    return b.mesh('core')
def loco():
    b=B(); b.box(0,0,.2,2.3,.86,.2,'dark',.05); b.cyl(.35,0,.78,.37,1.3,'mint','X',bev=.05); b.cyl(1.02,0,.78,.3,.1,'must','X'); b.cyl(1.08,0,.78,.13,.08,'glassW','X'); b.box(-.65,0,.4,.85,.88,1.0,'teal',.07); b.box(-.65,0,1.4,1.05,1.02,.1,'must',.04)
    b.box(-.65,-.45,.85,.5,.04,.34,'glassW',.02); b.cyl(.75,0,1.08,.12,.4,'dark',r2=.18); b.sph(.2,0,1.15,.15,'must'); b.box(.3,0,.4,1.5,.8,.12,'red',.03); b.box(1.2,0,.2,.15,.8,.22,'red',.04)
    for x in(-.85,-.3,.3,.85):
        for y in(-.42,.42): b.cyl(x,y,.24,.2,.08,'steel','Y'); b.cyl(x,y*1.08,.24,.07,.06,'must','Y',bev=0)
    return b.mesh('loco')
def wagon(load):
    b=B(); b.box(0,0,.2,1.9,.8,.14,'dark',.03); R=random.Random(1)
    for x in(-.6,.6):
        for y in(-.4,.4): b.cyl(x,y,.22,.18,.08,'steel','Y')
    if load=='tank': b.cyl(0,0,.78,.4,1.75,'cream','X',bev=.12); [b.cyl(x,0,.78,.415,.08,'must','X',bev=.01) for x in(-.5,.5)]; b.cyl(0,0,1.15,.14,.16,'dark')
    else:
        b.box(0,0,.33,1.8,.84,.5,'must' if load!='oreC' else 'mint',.05); b.box(0,0,.8,1.6,.66,.06,load,0)
        for i in range(26): b.sph(R.uniform(-.72,.72),R.uniform(-.26,.26),.86,R.uniform(.09,.16),load,ico=1,jit=.15,seed=i)
    return b.mesh('wagon_'+load)
def station():
    b=B(); b.box(0,0,0,6,1.7,.3,'conc',.05); b.box(0,-.78,.28,5.9,.1,.05,'must',.01)
    for x in(-2.4,0,2.4): b.cyl(x,.3,.3,.06,1.5,'dark',bev=0)
    b.box(0,.1,1.75,5.8,1.5,.12,'teal',.04,tilt=('X',.12)); b.box(0,.1,1.86,5.0,.25,.06,'glass',.02,tilt=('X',.12)); b.box(-1.9,.45,.3,1.3,.7,1.1,'cream',.05); b.box(-1.9,.08,.6,.8,.05,.4,'glassW',.02); b.box(.8,.35,.3,.5,.5,.45,'wood',.03); b.box(1.4,.45,.3,.4,.4,.4,'wood',.03); return b.mesh('station')
def airship():
    b=B(); b.sph(0,0,0,1.4,'silk',(2.1,1,1)); 
    for a in range(8): # stripes as thin slightly larger lobes
        pass
    for x in(-1.7,-.6,.6,1.7): 
        r=1.4*math.sqrt(1-(x/2.94)**2)+.02; b.cyl(x,0,0,r,.3,'silkW','X',bev=.02,seg=40)
    b.box(-2.6,0,.2,.9,.08,1.3,'must',.04); b.box(-2.6,0,-1.2,.9,.08,1.0,'must',.04); b.box(-2.6,0,-.05,.9,2.6,.08,'must',.04)
    b.box(.1,0,-2.2,2.3,.9,.62,'wood',.12); b.box(.1,0,-1.62,1.9,.7,.1,'cream',.03); b.box(.1,-.46,-1.98,1.6,.04,.24,'glassW',.02); b.box(1.26,0,-1.98,.04,.55,.24,'glassW',.02)
    for x in(-.8,1.0):
        for y in(-.35,.35): b.tube([(x,y,-1.6),(x*1.2,y*1.6,-1.0)],.025,'dark',6)
    b.cyl(-1.2,0,-1.9,.2,.4,'steelD','X'); b.box(-1.45,0,-2.3,.05,.14,.8,'must',.02); return b.mesh('airship')
def skyport():
    b=B(); pad(b,6,6,.16); b.cyl(0,0,.14,2.5,.3,'teal',seg=48,bev=.06); b.cyl(0,0,.42,2.3,.06,'cream',seg=48); b.torus(0,0,.49,1.7,.07,'must',seg=48); b.torus(0,0,.49,.8,.05,'must'); 
    for k in range(8): a=k*PI/4; b.sph(2.1*math.cos(a),2.1*math.sin(a),.52,.08,'glowC')
    b.box(-2.2,2.2,.14,1.1,1.1,3.0,'cream',.08); b.box(-2.2,2.2,3.1,1.5,1.5,.7,'glass',.06); b.box(-2.2,2.2,3.8,1.7,1.7,.16,'must',.05); b.box(-2.2,2.2,1.6,1.14,1.14,.24,'mint',.02); b.cyl(-2.2,2.2,3.9,.04,.9,'steelD',bev=0); b.sph(-2.2,2.2,4.85,.1,'red')
    return b.mesh('skyport')
def boat():
    b=B(); b.box(0,0,-.15,3.2,1.2,.55,'teal',.2); b.box(.1,0,.32,3.0,1.1,.1,'wood',.03); b.box(-1.0,0,.4,.8,.85,.75,'cream',.07); b.box(-1.0,0,1.15,.95,1.0,.1,'must',.03); b.box(-1.0,-.44,.7,.5,.04,.28,'glassW',.02); b.cyl(-1.1,0,1.2,.12,.45,'red'); 
    for i,c in enumerate(['terra','mint','must','blue']): b.box(-.15+(i%2)*.75,-.25+(i//2)*.5,.4,.68,.44,.42,c,.03)
    b.box(.2,0,.82,.68,.44,.42,'terra',.03); return b.mesh('boat')
def crane():
    b=B()
    for x in(-.8,.8):
        for y in(-.6,.6): b.box(x,y,0,.16,.16,2.6,'must',.03)
    b.box(0,-.6,2.5,1.8,.16,.18,'must',.03); b.box(0,.6,2.5,1.8,.16,.18,'must',.03); b.box(0,-.9,2.68,.4,4.2,.2,'must',.04); b.box(0,.3,2.85,.6,.7,.5,'mint',.06); b.tube([(0,-2.4,2.7),(0,-2.4,1.5)],.025,'dark',6); b.box(0,-2.4,1.1,.6,.4,.4,'terra',.03); return b.mesh('crane')
# belts: +x direction, 1 tile, top at .3
def belt():
    b=B(); b.box(0,0,0,1.0,.86,.2,'teal',0); b.box(0,0,.18,1.0,.62,.05,'belt',0); [b.box(0,s*.38,.12,1.0,.1,.16,'beltE',.02) for s in(-1,1)]
    for x in(-.25,.25): b.X=Matrix.Translation((x,0,.232)); b.box(-.05,.09,0,.24,.05,.006,'beltE',0,rot=-PI/4); b.box(-.05,-.09,0,.24,.05,.006,'beltE',0,rot=PI/4); b.X=Matrix()
    return b.mesh('belt')
def beltc(): # from -x to +y  (left turn)
    b=B(); cx,cy=-.5,.5
    def ring(r0,r1,z,h,m):
        bm=bmesh.new(); n=12; V=[]
        for i in range(n+1):
            a=-PI/2+PI/2*i/n; c,s=math.cos(a),math.sin(a); V.append([bm.verts.new((cx+r*c,cy+r*s,zz)) for r,zz in((r0,z),(r1,z),(r1,z+h),(r0,z+h))])
        for i in range(n):
            for k in range(4): bm.faces.new((V[i][k],V[i+1][k],V[i+1][(k+1)%4],V[i][(k+1)%4]))
        bm.faces.new(V[0]); bm.faces.new(V[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); b.add(bm,m)
    ring(.07,.93,0,.2,'teal'); ring(.19,.81,.18,.05,'belt'); ring(.07,.17,.12,.16,'beltE'); ring(.83,.93,.12,.16,'beltE'); return b.mesh('beltc')
def splitter():
    b=B(); b.box(0,0,0,.95,1.9,.2,'teal',.02); b.box(0,0,.2,.6,1.9,.55,'mint',.08); b.box(0,0,.72,.42,1.5,.1,'must',.03); [b.box(.31,y,.24,.03,.55,.3,'rubber',.01) for y in(-.5,.5)]; b.sph(0,0,.86,.08,'glowG'); return b.mesh('splitter')
def rail():
    b=B(); [b.box(x,0,0,.16,1.0,.08,'woodD',.01) for x in(-.33,0,.33)]; [b.box(0,y,.07,1.0,.07,.09,'steel',0) for y in(-.32,.32)]; return b.mesh('rail')
def bridge():
    b=B(); b.box(0,0,-.22,1.0,1.3,.2,'wood',.02); [b.box(0,y,-.05,1.0,.1,.18,'must',.02) for y in(-.62,.62)]; b.box(0,-.62,.3,1.0,.06,.06,'must',.01); b.box(0,.62,.3,1.0,.06,.06,'must',.01); [b.box(.4,y,0,.07,.07,.34,'must',.01) for y in(-.62,.62)]; return b.mesh('bridge')
def pier():
    b=B(); b.box(0,0,-2.2,.5,1.2,2.05,'conc',.06,taper=.85); return b.mesh('pier')
def pipeseg():
    b=B(); b.cyl(0,0,.26,.15,1.0,'copper','X',bev=0,seg=16); b.cyl(-.4,0,.26,.2,.1,'must','X',bev=.02,seg=16); b.box(.1,0,0,.12,.3,.14,'dark',.02); return b.mesh('pipeseg')
def slab():
    b=B(); b.box(0,0,-.12,.97,.97,.17,'conc',.03); return b.mesh('slab')
# nature
def tree(kind,seed=0):
    b=B(); R=random.Random(seed)
    if kind=='pine' or kind=='snowpine':
        b.cyl(0,0,0,.09,.5,'woodD',bev=0,seg=10)
        for i,(r,z,h) in enumerate(((.55,.35,.75),(.45,.75,.7),(.32,1.15,.65))):
            b.cyl(0,0,z,r,h,'pine',r2=.03,bev=0,seg=9,rot=i*.4)
            if kind=='snowpine': b.cyl(0,0,z+h*.42,r*.62,h*.62,'pineS',r2=.02,bev=0,seg=9,rot=i*.4)
    elif kind=='cactus':
        b.cyl(0,0,0,.14,1.0,'cactus',seg=14); b.sph(0,0,1.0,.14,'cactus'); b.pipe([(0,0,.45),(.35,0,.45),(.35,0,.85)],.09,'cactus'); b.pipe([(0,0,.6),(-.3,0,.6),(-.3,0,.9)],.08,'cactus'); b.sph(0,0,1.15,.07,'pink')
    else:
        b.cyl(0,0,0,.09,.7,'woodD',r2=.06,bev=0,seg=10); b.sph(0,0,.95,.48,kind,ico=2,jit=.06,seed=seed); b.sph(.26,-.12,.82,.32,kind,ico=2,jit=.06,seed=seed+1); b.sph(-.24,.1,.86,.33,kind,ico=2,jit=.06,seed=seed+2); b.sph(-.02,-.05,1.28,.32,kind,ico=2,jit=.06,seed=seed+3)
    return b.mesh('tree_'+kind)
def rockm(m,seed):
    b=B(); R=random.Random(seed); b.sph(0,0,.12,.38,m,(1.1,.9,.8),ico=2,jit=.13,seed=seed); b.sph(.35,-.1,.05,.2,m,ico=1,jit=.12,seed=seed+1); return b.mesh('rock_'+m)
def ore(m,seed):
    b=B(); R=random.Random(seed)
    for i in range(6): a=R.uniform(0,2*PI); d=R.uniform(0,.38); b.sph(d*math.cos(a),d*math.sin(a),.05,R.uniform(.09,.2),m if i%4 else 'rock',ico=1,jit=.15,seed=seed+i)
    return b.mesh('ore_'+m)
def crystal(m,seed):
    b=B(); R=random.Random(seed)
    for i in range(6):
        h=R.uniform(.4,1.3); a=i*1.05; d=0 if i==0 else R.uniform(.18,.36); b.X=Matrix.Translation((d*math.cos(a),d*math.sin(a),-.05))@Matrix.Rotation(d*1.1,4,Vector((-math.sin(a),math.cos(a),0))); b.cyl(0,0,0,.13,h*.75,m,seg=6,bev=0); b.cyl(0,0,h*.75,.13,h*.25,m,r2=0.01,seg=6,bev=0)
    b.X=Matrix(); return b.mesh('crystal_'+m)
def bush():
    b=B(); b.sph(0,0,.12,.2,'leaf1',ico=2,jit=.08); b.sph(.17,.05,.08,.14,'leaf3',ico=2,jit=.08); return b.mesh('bush')
def flower(m):
    b=B()
    for i,(x,y) in enumerate(((0,0),(.18,.1),(-.12,.17),(.05,-.18))): b.cyl(x,y,0,.012,.14,'leaf2',bev=0,seg=5); b.sph(x,y,.16,.045,m,ico=1)
    return b.mesh('flower_'+m)
def smoke():
    b=B(); R=random.Random(3)
    for i in range(7): b.sph(i*.13+R.uniform(-.08,.08),R.uniform(-.08,.08),i*.3,.16+i*.055,'smoke',ico=3)
    return b.mesh('smoke')
def item(k):
    b=B()
    if k=='gear': b.gear(0,0,.07,.2,.1,'gold',teeth=8)
    elif k=='plate': b.box(0,0,0,.36,.36,.07,'iron',.02); b.box(.02,.02,.07,.34,.34,.06,'iron',.02)
    elif k=='ingot': b.box(0,0,0,.42,.22,.15,'iron',.02,taper=.75)
    elif k=='cu': b.box(0,0,0,.42,.22,.15,'copper',.02,taper=.75)
    elif k=='oreI': [b.sph(x,y,.08,.12,'oreI',ico=1,jit=.12,seed=i) for i,(x,y) in enumerate(((0,.08),(.13,-.06),(-.12,-.05)))]
    elif k=='oreC': [b.sph(x,y,.08,.12,'oreC',ico=1,jit=.12,seed=i) for i,(x,y) in enumerate(((0,.08),(.13,-.06),(-.12,-.05)))]
    elif k=='coal': [b.sph(x,y,.08,.12,'coal',ico=1,jit=.12,seed=i) for i,(x,y) in enumerate(((0,.08),(.13,-.06),(-.12,-.05)))]
    elif k=='stone': [b.sph(x,y,.08,.12,'conc',ico=1,jit=.12,seed=i) for i,(x,y) in enumerate(((0,.08),(.13,-.06),(-.12,-.05)))]
    elif k=='brick': b.box(0,-.07,0,.38,.16,.12,'brick',.02); b.box(0,.1,0,.38,.16,.12,'terra',.02); b.box(0,.01,.12,.38,.16,.12,'brick',.02)
    elif k=='wire': b.cyl(0,0,0,.17,.05,'wood'); b.cyl(0,0,.04,.13,.16,'copper',bev=0); [b.torus(0,0,.06+i*.035,.135,.018,'copper') for i in range(4)]; b.cyl(0,0,.2,.17,.05,'wood')
    elif k=='screw': [(b.cyl(x,y,0,.035,.2,'iron',bev=0,seg=10),b.cyl(x,y,.18,.075,.06,'steel',seg=6)) for x,y in((0,.09),(.11,-.05),(-.1,-.06))]
    elif k=='chassis': b.box(0,0,.08,.42,.26,.08,'mint',.02); b.box(0,0,.16,.2,.18,.06,'must',.02); [b.cyl(x,y,.08,.075,.06,'dark','Y',seg=14) for x in(-.13,.13) for y in(-.14,.14)]
    elif k=='sci1': b.cyl(0,0,0,.13,.05,'dark'); b.cyl(0,0,.05,.12,.22,'red'); b.cyl(0,0,.27,.13,.05,'must'); b.sph(0,0,.34,.05,'white')
    elif k=='pcb': b.box(0,0,0,.4,.32,.05,'pcb',.01); b.box(0,0,.05,.15,.15,.05,'dark',.01); b.box(.13,.08,.05,.06,.06,.06,'gold',0); b.box(-.13,-.08,.05,.05,.12,.04,'gold',0)
    elif k=='chip': b.box(0,0,0,.34,.34,.08,'dark',.02); b.box(0,0,.08,.18,.18,.03,'glowC',.01)
    elif k=='motor': b.cyl(0,0,.14,.14,.32,'copper','X'); b.cyl(.2,0,.14,.04,.14,'steel','X',bev=0); b.box(0,0,0,.24,.22,.05,'dark',.01)
    elif k=='crate': b.box(0,0,0,.34,.34,.3,'wood',.03); b.box(0,0,.11,.36,.36,.07,'must',.01)
    elif k=='barrel': b.cyl(0,0,0,.15,.36,'blue'); b.torus(0,0,.12,.155,.014,'white'); b.torus(0,0,.25,.155,.014,'white')
    elif k=='robot': b.box(0,0,.1,.26,.2,.2,'mintL',.04); b.box(0,0,.32,.2,.18,.15,'white',.04); b.box(0,-.09,.36,.13,.02,.06,'glowC',.01); b.box(-.07,0,0,.08,.14,.1,'dark',.02); b.box(.07,0,0,.08,.14,.1,'dark',.02); b.sph(0,0,.52,.03,'must')
    elif k=='cryst': b.X=Matrix.Diagonal((.35,.35,.35,1)); b.cyl(0,0,0,.35,.8,'cryst',seg=6,bev=0); b.cyl(0,0,.8,.35,.4,'cryst',r2=.01,seg=6,bev=0); b.X=Matrix()
    elif k=='core': b.torus(0,0,.2,.17,.035,'must','X'); b.torus(0,0,.2,.17,.035,'must'); b.sph(0,0,.2,.11,'glowC')
    elif k=='glass': b.box(0,0,.0,.36,.05,.32,'glass',.01); b.box(0,.09,.0,.36,.05,.32,'glass',.01)
    elif k=='plastic': b.box(0,0,0,.3,.3,.09,'pink',.03); b.box(.03,.02,.09,.28,.28,.09,'silkW',.03)
    return b.mesh('i_'+k)
ITEMS=['oreI','oreC','coal','ingot','cu','plate','gear','motor','glass','plastic','pcb','chip','cryst','barrel','robot','core','crate']
BLD=dict(miner=miner,furnace=furnace,press=press,assembler=assembler,refinery=refinery,chem=chem,boiler=boiler,turbine=turbine,solar=solar,pole=pole,warehouse=warehouse,lab=lab,hub=hub,drone=drone,chip=chip,green=green,battery=battery,pump=pump,core=core,loco=loco,station=station,airship=airship,skyport=skyport,boat=boat,crane=crane,belt=belt,beltc=beltc,splitter=splitter,rail=rail,bridge=bridge,pier=pier,pipeseg=pipeseg,slab=slab,bush=bush,smoke=smoke)
def build_all():
    for k,f in BLD.items(): CACHE[k]=f()
    for l in('oreI','oreC','coal','tank'): CACHE['w_'+l]=wagon(l)
    for k in('leaf1','leaf2','leaf3','pink','autumn','pine','snowpine','cactus'): CACHE['t_'+k]=tree(k,hash(k)%7 if 0 else len(k))
    for m in('rock','rockR','sandS','snow'): CACHE['r_'+m]=rockm(m,3)
    for m in('oreI','oreC','coal','gold'): CACHE['o_'+m]=ore(m,5)
    for m in('cryst','crystB'): CACHE['c_'+m]=crystal(m,2)
    for m in('red','white','gold','purple'): CACHE['f_'+m]=flower(m)
    for k in ITEMS: CACHE['i_'+k]=item(k)
