"""The circle's garden. One set of models, used two ways.
python garden.py models            low-poly versions the app draws live, written to ../src/components/garden/models.json
python garden.py SIZE SAMPLES name…  high-quality pictures of each flower"""
import sys, json, base64; sys.path.insert(0,__file__.rsplit('/',1)[0] if '/' in __file__ else '.')
from kit import *; import bmesh, struct
from mathutils import Matrix
Q=1; PARTS=[]
T=lambda x=0,y=0,z=0: Matrix.Translation((x,y,z))
def R(x=0,y=0,z=0): return Euler([math.radians(a) for a in (x,y,z)]).to_matrix().to_4x4()
def Sc(x=1,y=None,z=None): return Matrix.Diagonal((x,x if y is None else y,x if z is None else z,1))
def lin(h): return Vector(rgb(h)[:3])
def add(V,F,M,a,b,axis=2):
    """a is the color at the bottom, b at the top, measured before the part is moved."""
    lo=min(v[axis] for v in V); hi=max(v[axis] for v in V); a,b=lin(a),lin(b)
    cols=[]
    for v in V: t=(v[axis]-lo)/((hi-lo) or 1); t=t*t*(3-2*t); cols.append(a.lerp(b,t))
    PARTS.append(([M@Vector(v) for v in V],F,cols))
def blob(pts,depth,M,a,b,p=2.4,K=6):
    K=K if Q==1 else 26; n=len(pts); V=[];F=[]; prof=[]
    for i in range(1,K):
        t=math.pi*i/K-math.pi/2; c,z=math.cos(t),math.sin(t); prof.append((c**(2/p),math.copysign(abs(z)**(2/p),z)*depth))
    for q,y in prof: V+=[(x*q,-y,z*q) for x,z in pts]
    m=len(prof)
    for i in range(m-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    k=len(V); V+=[(0,depth,0),(0,-depth,0)]
    for j in range(n): F.append((k,(j+1)%n,j)); F.append((k+1,(m-1)*n+j,(m-1)*n+(j+1)%n))
    add(V,F,M,a,b)
def orb(r,M,a,b,n=10,k=6):
    if Q>1: n,k=48,30
    prof=[(r*math.sin(math.pi*i/k),-r*math.cos(math.pi*i/k)) for i in range(k+1)]; turn(prof,M,a,b,n)
def turn(prof,M,a,b,n=12,wave=None):
    if Q>1: n=n*5
    V=[];F=[];m=len(prof)
    for i in range(n):
        t=2*math.pi*i/n
        for j,(r,z) in enumerate(prof):
            r,z=max(r,.0005),z
            if wave: r,z=wave(t,j/(m-1),r,z)
            V.append((r*math.cos(t),r*math.sin(t),z))
    for i in range(n):
        for j in range(m-1): x=i*m+j; y=((i+1)%n)*m+j; F.append((x,y,y+1,x+1))
    add(V,F,M,a,b)
def tube(pts,r,a='4fbf74',b='8fe58a',n=6):
    if Q>1: n=20
    V=[];F=[];pts=[Vector(p) for p in pts]
    for i,p in enumerate(pts):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); u=d.cross(Vector((0,1,.01))).normalized(); w=d.cross(u)
        for j in range(n): t=2*math.pi*j/n; V.append(tuple(p+(u*math.cos(t)+w*math.sin(t))*r))
    for i in range(len(pts)-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    add(V,F,Matrix(),a,b)
def leaf(z,yaw,s=1): orb(.3*s,T(0,0,z)@R(0,0,yaw)@R(0,-38,0)@T(.27*s,0,0)@Sc(1,.42,.16),'45b56c','a5ef8f',8,4)
def stem(h,lean=.05,r=.045):
    tube([(0,0,-.08),(lean*.2,0,h*.35),(lean*.7,0,h*.7),(lean,0,h)],r); leaf(h*.18,20); leaf(h*.3,205,.85)
FL=lambda n,lobe,N: flower(1,n,lobe,N=N if Q==1 else 240)
up=lambda x,z,tilt: T(x,0,z)@R(-90+tilt)        # a flat flower turned to look at the sky
def cup(M,s,a,b,petals=3,open=.3,h=1.0,n=15):
    out=[(.02,0),(.3,.05),(.44,.26),(.44,.52),(.4+open*.3,.78),(.36+open*.3,.8),(.36,.5),(.3,.25),(.02,.16)]
    turn([(r*s,z*s*h) for r,z in out],M,a,b,n,lambda t,j,r,z:(r*(1+.05*math.cos(petals*t)),z*(1+.24*math.cos(petals*t)*min(1,z/(.8*s*h)))))
def eat(): stem(.82); cup(T(.05,0,.76)@R(8),.78,'ff2f77','ff9ccd',3,.12,1.12)
def water():
    tube([(0,0,-.08),(.02,0,.45),(.1,0,.86),(.3,0,.98),(.44,0,.84)],.042); tube([(.05,0,.55),(-.12,0,.74),(-.27,0,.68)],.034); leaf(.14,30); leaf(.24,215,.85)
    for x,z,s in ((.44,.88,.62),(-.27,.71,.48)):
        turn([(r*s,z0*s) for r,z0 in ((.02,0),(.24,-.04),(.38,-.26),(.42,-.5),(.6,-.78),(.54,-.78),(.34,-.5),(.02,-.3))],T(x,0,z)@R(0,8 if x>0 else -8),'5f95ff','a9d8ff',15,lambda t,j,r,z:(r*(1+.1*math.cos(5*t)*j),z)); orb(.09*s,T(x,0,z-.72*s),YEL,YEL,6,4)
def workout():
    stem(.86); 
    for i,(s,a,b) in enumerate(((.56,'ff7a2e','ffa14d'),(.42,'ff5fa8','ff8fc4'),(.27,'ff9a3c','ffd04a'))): blob(FL(7,.36,42),.2,T(.05,0,.9)@R(16)@T(0,0,.1*i)@R(-90)@R(0,26*i,0)@Sc(s),a,b,2.6,5)
    orb(.1,T(.05,-.07,1.18),YEL,YEL,8,5)
def read():
    stem(.9); blob(FL(6,.42,42),.24,up(.05,.94,22)@Sc(.5),'9a5cf5','d3a9ff',2.5,6); orb(.17,T(.05,-.03,1.03)@R(22)@Sc(1,1,.7),'ffd21f',YEL,10,6)
def bud(): tube([(0,0,-.08),(.01,0,.2),(.03,0,.4)],.036); leaf(.06,20,.7); leaf(.1,205,.6); orb(.15,T(.03,0,.5)@Sc(1,1,1.3),'dcc4ff','fff6ff',10,6)
def bigbud():
    tube([(0,0,-.1),(0,0,.35),(0,0,.7)],.07); leaf(.1,20,1.5); leaf(.16,140,1.4); leaf(.12,260,1.5); orb(.4,T(0,0,1.02)@Sc(1,1,1.3),'c9a2ff','fffaff',16,10)
    for i in range(4): orb(.26,T(0,0,.76)@R(0,0,90*i+45)@R(0,-28,0)@T(.24,0,.06)@Sc(.4,.8,1.05),'45b56c','a5ef8f',8,5)
def heartbell():
    tube([(0,0,-.1),(0,0,.7),(0,0,1.3)],.07); leaf(.2,20,1.6); leaf(.36,200,1.5); N=44 if Q==1 else 200
    tube([(0,0,.6),(.3,0,.95),(.62,0,1.1)],.045); tube([(0,0,.5),(-.3,0,.76),(-.6,0,.86)],.045)
    for x,z,s in ((0,1.72,.72),(.68,1.32,.36),(-.66,1.06,.32)): blob(heart(1,N),.46,T(x,0,z)@Sc(s),'ff2f86','ffa0dc',2.1,8)
def starlily():
    tube([(0,0,-.1),(0,0,.8),(0,0,1.45)],.07); leaf(.2,20,1.6); leaf(.4,200,1.5)
    for s,r,z,a,b in ((.98,0,1.5,'ff9d2e','ffd84a'),(.62,36,1.62,YEL,'fff9a0')): blob(star(1,5,.46,50 if Q==1 else 300),.22,up(0,z,34)@R(0,r,0)@Sc(s),a,b,2.4,6)
    orb(.17,T(0,-.12,1.8),'ffd9f2','ffffff',10,6)
def moonpearl():
    tube([(0,0,-.1),(0,0,.5),(0,0,1.0)],.08); leaf(.16,20,1.6); leaf(.3,200,1.5)
    for k,(n,tilt,s,a,b) in enumerate(((8,26,1,'b48dff','efe2ff'),(7,50,.86,'cfb2ff','fff4ff'),(5,74,.7,'e6d2ff','ffffff'))):
        for i in range(n): orb(.42,T(0,0,1.08)@R(0,0,360*i/n+k*22)@R(0,-tilt,0)@T(.44*s,0,0)@Sc(s,.52*s,.22),a,b,8,5)
    orb(.24,T(0,0,1.36),'ffe0f6','ffffff',14,9)
def sunburst():
    tube([(0,0,-.1),(0,0,.9),(0,0,1.7)],.07); leaf(.2,20,1.6); leaf(.45,200,1.5); leaf(.8,80,1.2)
    H=T(0,0,1.8)@R(48)
    for i in range(9): orb(.46,H@R(0,0,40*i)@T(.52,0,0)@Sc(1,.38,.3),'ffe600','fffb7a',8,5)
    for i in range(9): orb(.3,H@R(0,0,40*i+20)@T(.34,0,.12)@Sc(1,.4,.34),'ffb21f','ffe14a',8,5)
    orb(.27,H@T(0,0,.14)@Sc(1,1,.6),'ff4fa8','ff9ad6',14,8)
def candyrose():
    tube([(0,0,-.1),(0,0,.5),(0,0,1.0)],.08); leaf(.16,20,1.6); leaf(.3,200,1.5)
    for s,r,a,b,o in ((1.5,0,'ff5fb4','ffc0ea',.9),(1.14,40,'c07bff','ecc8ff',.5),(.8,75,'ff5fb4','ffb3e2',.2)): cup(T(0,0,.92+(1.5-s)*.34)@R(0,0,r),s,a,b,4,o,.86,20)
    orb(.17,T(0,0,1.62)@Sc(1,1,1.4),'ffd21f',YEL,10,6)
def blossomtree():
    tube([(0,0,-.1),(.05,0,.5),(-.03,0,1.0),(.02,0,1.45)],.13,'8a4fd0','c79bff',8); tube([(-.02,0,.8),(.35,0,1.15),(.6,0,1.35)],.07,'9a5fdc','c79bff'); tube([(0,0,.95),(-.34,.05,1.25),(-.55,.05,1.4)],.07,'9a5fdc','c79bff')
    for x,y,z,r in ((0,0,2.05,.62),(.6,-.05,1.65,.46),(-.6,0,1.7,.48),(.1,-.4,1.6,.42),(.05,.42,1.75,.46)): orb(r,T(x,y,z),'ff8fd4','ffd6f4',14,9)
    random.seed(4)
    for i in range(11):
        a=random.random()*6.28; e=random.uniform(-.2,1.1); d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); c=Vector((0,0,1.8))+Vector((d.x*.98,d.y*.76,d.z*.8))
        M=T(*c)@d.to_track_quat('-Y','Z').to_matrix().to_4x4(); blob(FL(5,.48,20),.3,M@Sc(.17),'ffffff','fff0fb',2.4,4); orb(.05,M@T(0,-.06,0),YEL,YEL,6,4)
def tuft():
    for i in range(3): orb(.16,R(0,0,120*i)@T(.05,0,.1)@R(0,18,0)@Sc(.32,.32,1),'5fcf8a','c2f7ae',5,4)
def shroom():
    turn([(.001,0),(.09,.01),(.07,.14),(.08,.24)],Matrix(),'fff0fb','ffffff',8); turn([(.001,.22),(.22,.2),(.25,.27),(.17,.4),(.001,.45)],Matrix(),'ff5fa8','ffa6dc',12)
    for a,z,r in ((0,.36,.19),(120,.36,.19),(240,.36,.19)): orb(.045,T(math.cos(math.radians(a))*r,math.sin(math.radians(a))*r,z),'fffbd0','ffffff',6,4)
MODELS=dict(eat=eat,water=water,workout=workout,read=read,bud=bud,bigbud=bigbud,heartbell=heartbell,starlily=starlily,moonpearl=moonpearl,sunburst=sunburst,candyrose=candyrose,blossomtree=blossomtree,tuft=tuft,shroom=shroom)
def build(n):
    """Joins a model's parts into one mesh with soft normals and colors painted on."""
    PARTS.clear(); MODELS[n](); bm=bmesh.new(); L=bm.verts.layers.float_color.new('Col')
    for V,F,C in PARTS:
        vs=[]
        for v,c in zip(V,C): x=bm.verts.new(v); x[L]=(*c,1); vs.append(x)
        fs=[bm.faces.new([vs[i] for i in f]) for f in F]
        bmesh.ops.recalc_face_normals(bm,faces=fs)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0008); bmesh.ops.triangulate(bm,faces=bm.faces) if Q==1 else None
    me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(n,me); smooth(o); return o
if __name__=='__main__':
    if sys.argv[1]=='models':
        bpy.ops.wm.read_factory_settings(use_empty=True); out={}; tot={}
        b=lambda f,xs: base64.b64encode(struct.pack(f'<{len(xs)}{f}',*xs)).decode()
        for n in MODELS:
            me=build(n).data; col=me.color_attributes['Col'].data; c8=lambda v:max(0,min(255,round(255*(12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055))))
            # The app's up is y, Blender's is z.
            P=[q for v in me.vertices for q in (round(v.co.x*8000),round(v.co.z*8000),round(-v.co.y*8000))]; N=[q for v in me.vertices for q in (round(v.normal.x*127),round(v.normal.z*127),round(-v.normal.y*127))]
            out[n]=dict(p=b('h',P),n=b('b',N),c=b('B',[c8(x) for v in col for x in v.color[:3]]),i=b('H',[i for f in me.polygons for i in f.vertices])); tot[n]=len(me.polygons)
        os.makedirs(D+'../src/components/garden',exist_ok=True); json.dump(out,open(D+'../src/components/garden/models.json','w'),separators=(',',':')); print('TRIS',tot)
    else:
        Q=2; res,sm=int(sys.argv[1]),int(sys.argv[2])
        for n in sys.argv[3:]:
            big=n in('bigbud','heartbell','starlily','moonpearl','sunburst','candyrose','blossomtree'); start(res,res,2.9 if big else 1.85,sm,14)
            m=mat('ffffff',.16,.2); nt=m.node_tree; v=nt.nodes.new('ShaderNodeVertexColor'); v.layer_name='Col'; nt.links.new(v.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
            link(build(n),m,(0,0,-1.3 if big else -.72)); shoot('g_'+n)
