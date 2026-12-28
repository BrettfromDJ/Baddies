"""One charm for every achievement: python awards.py SIZE SAMPLES [name…]. The names match src/lib/awards.ts."""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0] if '/' in __file__ else '.')
from kit import *; import charms as C
from charms import loop, GOLD
g=lambda a,b,r=.15: mat(b,r,.28,to=('z',a,.05,.95))       # a at the bottom, b on top
yel=lambda: g('ffc02e',YEL); pink=lambda: g('ff5fae','ffb3e2'); lil=lambda: g('a066ff','dcc0ff'); sky=lambda: g('6f9dff','b4dcff'); mint=lambda: g('45c98a','b4f7cf'); pearl=lambda: g('d8bfff','ffffff'); red=lambda: g('ff2a63','ff86b0'); ora=lambda: g('ff7a2e','ffc35c'); ink=lambda: mat(INK,.2,.05)
def face(p,x=0,z=0,y=-.6,s=1,cheek=True):
    for k in (-1,1):
        ball(ink(),.07*s,(x+k*.22*s,y,z),(1,.6,1.2),parent=p); ball(mat('ffffff',.1,0),.024*s,(x+k*.22*s-.02*s,y-.05*s,z+.035*s),parent=p)
        if cheek: ball(mat('ff7fc4',.3,.2),.07*s,(x+k*.38*s,y+.03,z-.12*s),(1,.35,.65),parent=p)
    cord([(x-.09*s,y-.02,z-.07*s),(x,y-.04,z-.15*s),(x+.09*s,y-.02,z-.07*s)],ink(),.02*s,p)
def wing(p,s,m,x=.8,z=.15,k=1):
    for i,(r,a) in enumerate(((.52,24),(.44,-2),(.32,-28))): ball(m,r*k,(s*(x+.1*(2-i)),.08,z-.16*i),(1,.28,.42),(0,-s*a,0),p)
def sprout(p):
    ball(g('8a4fd0','c79bff'),.62,(0,0,-.62),(1,1,.6),parent=p); cord([(0,0,-.4),(.03,0,0),(0,0,.36)],mint(),.08,p)
    for s in (-1,1): ball(mint(),.5,(s*.42,0,.5),(1,.35,.55),(0,-s*28,0),p)
    loop(p,.98)
def sun(p):
    for i in range(10): ball(ora(),.24,(.86*math.cos(i*.6283),.04,.86*math.sin(i*.6283)),(1,.6,.62),(0,-36*i,0),p)
    ball(yel(),.68,(0,0,0),(1,.7,1),parent=p); face(p,0,.04,-.49)
def pompom(p):
    random.seed(2)
    for i in range(90):
        a=random.random()*6.28; e=math.asin(random.uniform(-1,1)); d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); o=ball((pink(),lil(),yel())[i%3] if i<3 else o3[i%3],.3,d*.55+Vector((0,0,.2)),(.32,.32,1)); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); o.parent=p
        if i<3: o3[i]=o.data.materials[0]
    cyl(yel(),.11,.62,(0,0,-.86),(0,0,0),p,.05)
o3=[None]*3
def letter(p):
    pillow(rrect(1.9,1.3,.22,24),pearl(),.2,p=6,loc=(0,0,-.1),parent=p); puff([(-.86,.52),(0,-.2),(.86,.52)][::-1],pink(),.03,.05,loc=(0,-.2,-.06),parent=p); pillow(heart(.3),red(),.14,loc=(0,-.32,-.12),parent=p); loop(p,.68)
def key(p):
    pillow(heart(.72),pink(),.24,loc=(0,0,.42),parent=p); pillow(heart(.34),yel(),.12,loc=(0,-.22,.44),parent=p); cyl(yel(),.11,1.05,(0,0,-.56),(0,0,0),p,.05)
    for z in (-.95,-.7): cyl(yel(),.09,.34,(.2,0,z),(0,90,0),p,.04)
def clover(n):
    def f(p):
        cord([(0,.05,0),(.1,.05,-.55),(.34,.05,-.98)],mint(),.08,p); m=mint()
        for i in range(n): a=90+360/n*i+(0 if n==3 else 45); h=empty((0,0,.18),(0,90-a,0),1,p); pillow(heart(.48),m,.2,loc=(0,0,.44),parent=h)
        ball(yel(),.13,(0,-.18,.18),(1,.6,1),parent=p)
    return f
def rainbow(p):
    for i,(c) in enumerate(('ff5f9e','ffb04a',YEL,'8fe07a','86b4ff','b98aff')):
        R=.98-.13*i; cord([(R*math.cos(t),0,R*math.sin(t)-.25) for t in [math.pi*k/12 for k in range(13)]],mat(c,.14,.25),.075,p)
    m=pearl()
    for s in (-1,1):
        for x,z,r in ((0,0,.3),(-.24,-.04,.22),(.24,-.04,.22)): ball(m,r,(s*.68+x,-.1,-.38+z),(1,.8,.85),parent=p)
def butterfly(p):
    for s in (-1,1):
        ball(lil(),.62,(s*.52,0,.32),(1,.22,.82),(0,-s*32,0),p); ball(pink(),.44,(s*.42,0,-.42),(1,.22,.85),(0,s*36,0),p); ball(yel(),.2,(s*.62,-.12,.4),(1,.3,1),parent=p); ball(sky(),.14,(s*.48,-.1,-.45),(1,.3,1),parent=p); cord([(0,-.05,.5),(s*.12,-.05,.8),(s*.3,-.05,.95)],ink(),.028,p)
    ball(g('7a35e0','b98aff'),.17,(0,-.1,0),(.85,.85,3.6),parent=p)
def gemring(p):
    ring(yel(),.62,.13,(0,0,-.34),parent=p); puff([(-.52,.18),(-.3,.42),(.3,.42),(.52,.18),(0,-.42)][::-1],g('6f9dff','e6f4ff',.04),.16,.06,loc=(0,0,.62),parent=p)
def crown(p):
    pts=[(-.95,-.6),(.95,-.6),(1.02,.42),(.5,-.02),(0,.72),(-.5,-.02),(-1.02,.42)]; pillow([q for i in range(7) for q in [(pts[i][0]*(1-t)+pts[(i+1)%7][0]*t,pts[i][1]*(1-t)+pts[(i+1)%7][1]*t) for t in [k/14 for k in range(14)]]],yel(),.3,p=3,parent=p)
    for x,z in ((-1.02,.5),(0,.84),(1.02,.5)): ball(pink(),.17,(x,0,z),parent=p)
    for x,m in ((-.5,sky()),(0,red()),(.5,sky())): ball(m,.14,(x,-.3,-.32),(1,.6,1),parent=p)
def comet(p):
    for i,(m,o) in enumerate(((pink(),.26),(lil(),0),(sky(),-.26))): cord([(.2+o*.5,.1,.2-o*.5),(-.3+o*.7,.1,-.25-o*.7),(-.8+o*.8,.1,-.75-o*.8)],m,.13-.02*abs(i-1),p)
    pillow(star(.78),yel(),.34,loc=(.36,-.1,.36),rot=(0,14,0),parent=p); 
def trophy(p):
    m=yel(); lathe([(.001,-.98),(.52,-.98),(.52,-.8),(.2,-.7),(.12,-.45),(.2,-.25),(.5,0),(.62,.4),(.64,.8),(.56,.8),(.5,.3),(.001,.1)],m,parent=p)
    for s in (-1,1): ring(m,.27,.075,(s*.72,0,.42),parent=p)
    pillow(flower(.32),pink(),.12,loc=(0,-.62,.36),parent=p); ball(yel(),.1,(0,-.74,.36),(1,.6,1),parent=p)
def cone(p):
    lathe([(.001,-1.05),(.1,-1.0),(.5,-.1),(.001,-.05)],ora(),parent=p); ball(pink(),.56,(0,0,.18),(1,1,.86),parent=p); ball(pearl(),.4,(0,0,.62),(1,1,.86),parent=p); ball(red(),.16,(0,0,1.0),parent=p); random.seed(1)
    for i in range(12): a=random.uniform(-2.6,-.5); z=random.uniform(.1,.5); r=.56*math.sqrt(max(.1,1-((z-.18)/.48)**2)); ball((yel(),sky(),lil())[i%3],.05,(r*math.cos(a),r*math.sin(a),z),(1,.6,1),parent=p)
def bouquet(p):
    lathe([(.001,-1.0),(.12,-1.0),(.2,-.6),(.62,.1),(.5,.12),(.001,-.2)],lil(),parent=p); pillow(star(.01),lil(),.01,parent=p)
    for x,z,y,m,r in ((-.45,.35,0,pink(),.4),(.45,.38,0,ora(),.4),(0,.62,.1,pearl(),.42),(0,.2,-.35,red(),.36)): pillow(flower(r),m,.16,loc=(x,y-.25,z),rot=(-14,x*24,0),parent=p); ball(yel(),r*.3,(x,y-.42,z+.03),(1,.6,1),parent=p)
    ring(pink(),.17,.07,(0,0,-.62),(0,0,0),p)
def medal(p):
    for s in (-1,1): puff([(-.2,-.5),(.2,-.5),(.2,.5),(-.2,.5)],(pink() if s<0 else lil()),.03,.05,loc=(s*.26,.1,.6),rot=(0,s*22,0),parent=p)
    pillow(flower(.76,8,lobe=.3),yel(),.24,loc=(0,-.05,-.3),parent=p); ball(ora(),.44,(0,-.2,-.3),(1,.4,1),parent=p); pillow(heart(.34),pearl(),.12,loc=(0,-.4,-.3),parent=p)
def diamond(p):
    N=8; V=[(0,0,-.95)]; F=[]
    for r,z,o in ((.92,.18,0),(.58,.62,.5)): V+=[(r*math.cos(2*math.pi*(i+o)/N),r*math.sin(2*math.pi*(i+o)/N),z) for i in range(N)]
    V.append((0,0,.62))
    for i in range(N): j=(i+1)%N; F+=[(0,1+j,1+i),(1+i,1+j,9+i),(1+j,9+j,9+i),(9+i,9+j,17)]
    me=bpy.data.meshes.new('d'); me.from_pydata(V,[],F); o=bpy.data.objects.new('d',me); b=o.modifiers.new('b','BEVEL'); b.width=.03; b.segments=3; link(o,g('7f9dff','f0faff',.04),(0,0,0),(0,0,11),1,p); loop(p,.74)
def lemon(p):
    ball(yel(),.7,(0,0,-.1),(1.2,1,1),(0,24,0),p); ball(yel(),.2,(.78,0,-.44),parent=p); ball(yel(),.17,(-.78,0,.24),parent=p); ball(mint(),.36,(-.5,-.05,.62),(1,.3,.5),(0,-20,0),p); loop(p,.86)
def peach(p):
    for s in (-1,1): ball(g('ff7fa8','ffd29a'),.68,(s*.2,0,-.12),(.95,.95,1.05),(0,s*8,0),p)
    ball(mint(),.4,(.34,-.1,.68),(1,.3,.48),(0,-18,0),p); cord([(0,0,.5),(.02,0,.86)],g('8a4fd0','c79bff'),.06,p); face(p,0,-.12,-.68)
def shell(p):
    for i in range(7): a=-60+20*i; h=empty((0,0,-.68),(0,a,0),1,p); ball((pink() if i%2 else pearl()),.3,(0,0,.78),(.72,.7,2.5),parent=h)
    ball(pink(),.26,(0,0,-.72),(1.6,.8,.7),parent=p); ball(mat('ffffff',.05,.3),.2,(0,-.42,-.5),parent=p)
def tail(p):
    lathe([(.001,.95),(.42,.92),(.46,.7),(.36,.1),(.16,-.45),(.08,-.62),(.001,-.64)],g('6a8cff','8ff0d8'),parent=p)
    for s in (-1,1): ball(g('b98aff','86d8ff'),.46,(s*.36,0,-.76),(1,.25,.55),(0,s*26,0),p)
    for z in (.52,.22,-.06):
        for x in (-.2,0,.2): ball(pearl(),.075,(x*(1+z*.4),-.42+abs(x)*.35+(.52-z)*.17,z),(1,.4,1),parent=p)
    puff(flower(.24),yel(),.03,.03,loc=(0,-.48,.8),parent=p); loop(p,1.04)
def bolt(p):
    pts=[(.12,1.0),(-.62,-.1),(-.08,-.1),(-.2,-1.0),(.62,.2),(.08,.2),(.42,1.0)][::-1]; n=len(pts); pillow([(pts[i][0]*(1-t)+pts[(i+1)%n][0]*t,pts[i][1]*(1-t)+pts[(i+1)%n][1]*t) for i in range(n) for t in [k/12 for k in range(12)]],yel(),.3,p=2.6,parent=p)
def flame(p):
    def fl(s): return [(s*.72*math.sin(t)*(1-.5*max(0,math.cos(t)))**1.0*(1.05-.25*math.cos(t))+s*.16*max(0,math.cos(t))**2,s*(1.0*math.cos(t)-.02)) for t in [2*math.pi*i/120 for i in range(120)]][::-1]
    pillow(fl(1),g('ff3f7f','ffa04a'),.42,p=2.2,parent=p); pillow(fl(.6),yel(),.24,p=2.2,loc=(0,-.34,-.3),parent=p); face(p,0,-.42,-.6,.8)
def worm(p):
    for i,(x,z,r) in enumerate(((-.86,-.4,.26),(-.52,-.16,.29),(-.12,-.34,.31),(.26,-.12,.32))): ball((mint(),yel())[i%2],r,(x,0,z),parent=p)
    ball(pink(),.46,(.58,-.1,.34),parent=p); face(p,.58,.34,-.55,.85)
    for s in (-1,1): cord([(.58+s*.12,-.1,.74),(.58+s*.22,-.1,.98)],lil(),.035,p); ball(yel(),.08,(.58+s*.23,-.1,1.02),parent=p); ring(lil(),.14,.03,(.58+s*.19,-.56,.36),parent=p)
def moon(p):
    # Where the inner circle cuts the outer one
    c,r,R_=.46,.74,.95; x=(R_*R_-r*r+c*c)/(2*c); A0=math.atan2(math.sqrt(R_*R_-x*x),x); B0=math.atan2(math.sqrt(R_*R_-x*x),x-c)
    o=[(R_*math.cos(t),R_*math.sin(t)) for t in [A0+(2*math.pi-2*A0)*i/110 for i in range(110)]]+[(c+r*math.cos(t),r*math.sin(t)) for t in [-B0-(2*math.pi-2*B0)*i/90 for i in range(90)]]
    V=[];F=[]; K=16; n=len(o); ctr=[(-.62*math.cos(q),.62*math.sin(q)) for q in (0,)]
    def near(px,pz): t=math.atan2(pz,px); t=t if t>0 else t+2*math.pi; t=min(max(t,A0+.35),2*math.pi-A0-.35); m=(R_+max(0,c*math.cos(t)+math.sqrt(max(0,r*r-(c*math.sin(t))**2))))/2; return m*math.cos(t),m*math.sin(t)
    mid=[near(*q) for q in o]
    for i in range(K+1): a=math.pi*i/K-math.pi/2; V+=[(m[0]+(q[0]-m[0])*max(.001,math.cos(a))**.85,-.3*math.sin(a),m[1]+(q[1]-m[1])*max(.001,math.cos(a))**.85) for q,m in zip(o,mid)]
    F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(K) for j in range(n)]
    me=bpy.data.meshes.new('m'); me.from_pydata(V,[],F); link(smooth(bpy.data.objects.new('m',me)),yel(),(0,0,0),(0,-24,0),1,p)
    pillow(star(.32),pink(),.14,loc=(.52,-.05,.26),parent=p); pillow(star(.18),pearl(),.1,loc=(.3,-.05,-.36),parent=p); cord([(-.62,-.3,.12),(-.54,-.33,.05),(-.46,-.31,.12)],ink(),.026,p); ball(mat('ff7fc4',.3,.2),.07,(-.62,-.29,-.04),(1,.35,.65),parent=p)
def sunflower(p):
    for i in range(12): h=empty((0,0,0),(0,30*i,0),1,p); ball(yel(),.34,(0,.03,.7),(.5,.3,1),parent=h)
    ball(g('7a35e0','c08bff'),.5,(0,-.02,0),(1,.5,1),parent=p); face(p,0,.03,-.26)
def winged(p): pillow(heart(.82),pink(),.4,p=2.1,parent=p); m=pearl(); wing(p,1,m); wing(p,-1,m)
def teddy(p):
    m=g('d99a6a','ffd9a8')
    for s in (-1,1): ball(m,.27,(s*.52,0,.62),parent=p); ball(pink(),.15,(s*.52,-.2,.62),(1,.5,1),parent=p)
    ball(m,.74,(0,0,.08),(1.05,.9,.95),parent=p); ball(mat('fff0dc',.25,.3),.3,(0,-.55,-.14),(1.15,.6,.85),parent=p); face(p,0,.14,-.66); ball(red(),.075,(0,-.76,-.04),(1.3,.7,.9),parent=p)
    for s in (-1,1): ball(red(),.26,(s*.24,-.4,-.72),(1,.5,.7),(0,s*18,0),p)
    ball(yel(),.12,(0,-.56,-.7),parent=p)
def gift(p):
    h=empty((0,0,-.18),(6,0,24),1,p)
    def box(w,hh,z,m): bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; b=o.modifiers.new('b','BEVEL'); b.width=.1; b.segments=8; smooth(o); link(o,m,(0,0,z),(0,0,0),1,h); o.data.transform(__import__('mathutils').Matrix.Diagonal((w,w,hh,1)))
    box(1.2,1.0,-.2,sky()); box(1.36,.32,.4,lil()); box(.26,1.03,-.2,yel()); 
    for w,d in ((1.225,.26),(.26,1.225)): bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; link(o,yel(),(0,0,-.2),(0,0,0),(w,d,1.0),h)
    for w,d in ((1.385,.26),(.26,1.385)): bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; link(o,yel(),(0,0,.4),(0,0,0),(w,d,.325),h)
    for s in (-1,1): ball(yel(),.3,(s*.28,0,.72),(1,.6,.62),(0,-s*24,0),h)
    ball(ora(),.12,(0,-.05,.66),parent=h)
def dome(p):
    cyl(lil(),.74,.22,(0,0,-.88),(0,0,0),p,.08); C.flo(empty((0,-.1,-.06),(-10,0,0),.5,p),'ff8fd4',('y','ff5fae',.1,.9)); cord([(0,0,-.75),(.04,0,-.4),(0,0,-.2)],mint(),.05,p); ball(mint(),.2,(.18,0,-.56),(1,.4,.5),(0,-30,0),p)
    ring(yel(),.66,.05,(0,0,-.76),(0,0,0),p); cu=[(.68*math.cos(t),0,.68*math.sin(t)+.12) for t in [math.pi*k/14 for k in range(15)]]; cord([(.68,0,-.74)]+cu+[(-.68,0,-.74)],mat('e8f6ff',.05,.1),.045,p); loop(p,.92)
def can(p):
    lathe([(.001,-.72),(.56,-.72),(.6,-.6),(.5,.3),(.52,.36),(.44,.36),(.001,.2)],pink(),loc=(.12,0,0),parent=p); cord([(-.3,0,-.4),(-.62,0,-.1),(-.86,0,.38)],pink(),.12,p); ball(yel(),.24,(-.92,0,.48),(1,1,.45),(0,-34,0),p)
    ring(yel(),.44,.075,(.44,0,.16),parent=p); puff(flower(.3),pearl(),.03,.04,loc=(.1,-.6,-.2),parent=p); ball(yel(),.1,(.1,-.68,-.2),(1,.5,1),parent=p)
    for x,z in ((-.98,.05),(-1.05,-.25),(-.86,-.18)): ball(sky(),.075,(x,-.05,z),(1,1,1.5),parent=p)
def ladybug(p):
    ball(g('ff2a5f','ff7fa0'),.76,(0,0,-.1),(1,.75,1),parent=p); ball(ink(),.4,(0,-.1,.66),(1.1,.8,.72),parent=p); cord([(0,-.585,.5),(0,-.6,-.1),(0,-.42,-.74)],ink(),.03,p)
    for x,z,r in ((-.34,.24,.14),(.34,.24,.14),(-.42,-.22,.16),(.42,-.22,.16),(-.22,-.56,.12),(.22,-.56,.12)): ball(ink(),r,(x,-.555*math.sqrt(max(0,1-(x/.76)**2-((z+.1)/.76)**2)),z),(1,.3,1),parent=p)
    for s in (-1,1): ball(mat('ffffff',.1,0),.1,(s*.16,-.4,.72),(1,.6,1),parent=p); ball(ink(),.05,(s*.16,-.46,.72),(1,.5,1),parent=p); cord([(s*.14,-.1,.9),(s*.3,-.1,1.08)],ink(),.03,p); ball(yel(),.07,(s*.31,-.1,1.1),parent=p)
def polaroid(p):
    h=empty((0,0,0),(0,-8,0),1,p); pillow(rrect(1.5,1.8,.12,24),mat('ffffff',.2,.2),.1,p=9,parent=h); puff(rrect(1.2,1.14,.08),g('ff9ae6','9cbcff'),.02,.03,loc=(0,-.09,.2),parent=h)
    ball(yel(),.2,(.28,-.16,.45),(1,.5,1),parent=h); ball(mint(),.4,(-.25,-.13,-.12),(1.1,.2,.5),parent=h); ball(mint(),.34,(.3,-.13,-.16),(1.1,.2,.5),parent=h); pillow(heart(.15),red(),.06,loc=(0,-.12,-.66),parent=h); loop(h,.98)
def cloud(p):
    m=pearl()
    for x,z,r in ((0,.12,.56),(-.52,-.1,.42),(.54,-.08,.44),(-.2,-.2,.4),(.24,-.22,.4)): ball(m,r,(x,0,z),(1,.8,1),parent=p)
    face(p,0,.0,-.5); 
    for x,mm in ((-.5,sky()),(-.02,pink()),(.46,sky())): ball(mm,.12,(x,-.05,-.86),(.85,.85,1.4),parent=p)
def chick(p):
    ball(yel(),.72,(0,0,-.12),(1,.9,.98),parent=p); face(p,0,.1,-.62)
    ball(ora(),.13,(0,-.7,-.02),(1.2,.8,.7),parent=p)
    for s in (-1,1): ball(yel(),.32,(s*.7,-.05,-.2),(.45,.7,1),(0,s*24,0),p); ball(ora(),.16,(s*.24,-.2,-.86),(1.2,1.1,.5),parent=p)
    for x,a in ((-.12,-24),(.02,0),(.16,24)): ball(yel(),.16,(x,0,.68),(.5,.5,1.3),(0,a,0),p)
def owl(p):
    ball(lil(),.78,(0,0,-.1),(.95,.85,1.05),parent=p); ball(pearl(),.5,(0,-.36,-.34),(.95,.7,.95),parent=p)
    for s in (-1,1): ball(pearl(),.3,(s*.27,-.5,.2),(1,.5,1),parent=p); ball(yel(),.2,(s*.27,-.6,.2),(1,.5,1),parent=p); ball(ink(),.12,(s*.27,-.68,.2),(1,.5,1),parent=p); ball(lil(),.24,(s*.46,-.05,.72),(.6,.6,1.2),(0,s*24,0),p); ball(g('7a35e0','b98aff'),.4,(s*.74,-.05,-.18),(.4,.8,1.15),(0,s*10,0),p)
    ball(ora(),.1,(0,-.74,.04),(.8,.8,1.2),parent=p); pillow(star(.17),yel(),.08,loc=(0,-.72,-.42),parent=p)
def cupcake(p):
    lathe([(.001,-.95),(.46,-.95),(.68,-.2),(.001,-.15)],sky(),parent=p); 
    for i in range(12): a=2*math.pi*i/12; ball(sky(),.09,(.6*math.cos(a),.6*math.sin(a),-.52),(1,1,4),parent=p)
    for z,r,m in ((-.06,.72,pink()),(.26,.54,pink()),(.54,.35,pink())): ball(m,r,(0,0,z),(1,1,.48),parent=p)
    ball(red(),.18,(0,0,.82),parent=p); random.seed(5)
    for i in range(12): a=random.uniform(-2.8,-.3); ball((yel(),lil(),pearl())[i%3],.05,(.68*math.cos(a),.68*math.sin(a),random.uniform(-.1,.08)),(1.5,1,1),parent=p)
def cake(p):
    for r,h,z,m in ((.9,.6,-.62,pink()),(.62,.5,-.08,pearl())): cyl(m,r,h,(0,0,z),(0,0,0),p,.1)
    for R,z,n,m in ((.88,-.32,14,pearl()),(.6,.17,10,pink())):
        for i in range(n): a=2*math.pi*i/n; ball(m,.13,(R*math.cos(a),R*math.sin(a),z),parent=p)
    for x in (-.28,0,.28): cyl(lil(),.05,.4,(x,-.1,.4),(0,0,0),p,.02); ball(ora(),.085,(x,-.1,.68),(.8,.8,1.5),parent=p)
    pillow(heart(.22),red(),.1,loc=(0,-.92,-.6),parent=p)
def teacup(p):
    lathe([(.001,-.62),(.34,-.62),(.42,-.5),(.74,.1),(.78,.42),(.7,.42),(.64,.12),(.001,.1)],pink(),loc=(-.08,0,0),parent=p); ring(pink(),.28,.075,(.76,0,.0),parent=p); lathe([(.001,-.78),(.7,-.74),(.98,-.6),(.94,-.56),(.001,-.66)],pearl(),parent=p)
    lathe([(.001,.36),(.7,.36),(.6,.3),(.001,.3)],sky(),loc=(-.08,0,0),parent=p); pillow(heart(.24),yel(),.08,loc=(-.08,-.68,-.04),rot=(-16,0,0),parent=p)
    for x in (-.3,.12): cord([(x,0,.6),(x+.1,0,.76),(x-.02,0,.9),(x+.08,0,1.06)],pearl(),.05,p)
def apple(p):
    for s in (-1,1): ball(red(),.62,(s*.24,0,-.14),(.95,.95,1.1),(0,s*6,0),p)
    cord([(0,0,.4),(.03,0,.76)],g('8a4fd0','c79bff'),.06,p); ball(mint(),.32,(.32,-.05,.66),(1,.3,.5),(0,-20,0),p); pillow(star(.3),yel(),.12,loc=(-.02,-.64,-.12),parent=p)
def rocket(p):
    h=empty((0,0,.05),(0,28,0),1,p); lathe([(.001,1.0),(.2,.78),(.4,.3),(.42,-.2),(.3,-.6),(.001,-.6)],pearl(),parent=h); lathe([(.001,1.02),(.21,.79),(.33,.52),(.001,.5)],pink(),parent=h)
    for s in (-1,1): ball(pink(),.3,(s*.42,0,-.5),(.5,.3,1),(0,-s*24,0),h)
    ball(yel(),.2,(0,-.36,.18),(1,.5,1),parent=h); ball(sky(),.14,(0,-.44,.18),(1,.5,1),parent=h); ball(ora(),.24,(0,0,-.8),(.8,.8,1.4),parent=h); ball(yel(),.15,(0,-.1,-.78),(.8,.8,1.4),parent=h)
def disco(p):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18,ring_count=12,radius=.82); o=bpy.context.object; b=o.modifiers.new('b','BEVEL'); b.width=.022; b.segments=2; b.limit_method='NONE'; m=mat('f0dcff',.08,0,metal=1); link(o,m,(0,0,-.12),(0,0,0),1,p); o.data.materials.append(mat('ff9ae6',.08,0,metal=1)); o.data.materials.append(mat('9cbcff',.08,0,metal=1)); random.seed(8)
    for f in o.data.polygons: f.material_index=random.choice((0,0,1,2))
    cyl(yel(),.16,.14,(0,0,.74),(0,0,0),p,.04); loop(p,.9)
def swan(p):
    m=pearl(); ball(m,.62,(.1,0,-.42),(1.25,.8,.72),parent=p); cord([(-.45,0,-.3),(-.78,0,.1),(-.62,0,.62),(-.36,0,.72)],m,.15,p); ball(m,.24,(-.42,0,.7),parent=p); ball(ora(),.11,(-.66,0,.6),(1.7,.8,.7),(0,-20,0),p); ball(ink(),.045,(-.46,-.22,.76),parent=p)
    for i,r in enumerate((.5,.42,.32)): ball(m,r,(.42+.05*i,-.3,-.18+.17*i),(1.05,.35,.5),(0,-24-10*i,0),p)
    puff(flower(.2),pink(),.03,.03,loc=(-.3,-.2,.92),parent=p); ball(yel(),.07,(-.3,-.28,.92),(1,.5,1),parent=p)
A=dict(sprout=sprout,sun=sun,pompom=pompom,letter=letter,key=key,camera=C.camera,clover3=clover(3),rainbow=rainbow,butterfly=butterfly,gemring=gemring,crown=crown,comet=comet,trophy=trophy,cone=cone,bouquet=bouquet,medal=medal,diamond=diamond,lemon=lemon,peach=peach,shell=shell,tail=tail,bolt=bolt,flame=flame,worm=worm,moon=moon,sunflower=sunflower,winged=winged,teddy=teddy,gift=gift,dome=dome,can=can,ladybug=ladybug,polaroid=polaroid,cloud=cloud,chick=chick,owl=owl,cupcake=cupcake,cake=cake,teacup=teacup,clover4=clover(4),apple=apple,rocket=rocket,disco=disco,swan=swan)
if __name__=='__main__':
    res,sm=int(sys.argv[1]),int(sys.argv[2])
    for n in sys.argv[3:] or A:
        start(res,res,{'winged':3.0,'shell':2.95}.get(n,2.6),sm); A[n](empty((0,0,-.04),(-5,4,12))); shoot('a_'+n)
