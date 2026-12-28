import bpy, math, os, random, sys
from mathutils import Vector, Euler
D=os.path.dirname(os.path.abspath(__file__))+'/'
PINK='ff7fd0';SKY='86b4ff';LILAC='c08bff';YEL='fff200';VIO='7a35e0';HOT='ff4fb0';ORG='ff9a3c';MINT='a9f0c8';WHITE='ffffff';INK='3d1278';GREEN='6fd66b';RED='ff3d6e'
def rgb(h):
    f=lambda v:(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)
    return tuple(f(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
def start(w,h,scale=2.6,samples=64,tilt=0,light=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=samples; c.use_denoising=True; c.use_adaptive_sampling=True
    c.max_bounces=10; c.transmission_bounces=8; c.film_transparent_glass=True; c.film_transparent_roughness=.3
    s.render.film_transparent=True; s.render.resolution_x=w; s.render.resolution_y=h
    s.view_settings.view_transform='Standard'
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=scale; o=bpy.data.objects.new('c',cam); s.collection.objects.link(o); s.camera=o
    t=math.radians(tilt); o.location=(0,-20*math.cos(t),20*math.sin(t)); o.rotation_euler=(math.pi/2-t,0,0)
    # studio: soft lilac room, big white softboxes, pink and blue kickers
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=rgb('e9dcff'); w.node_tree.nodes['Background'].inputs[1].default_value=.75*light
    def area(loc,size,power,col='ffffff'):
        l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=power; l.color=rgb(col)[:3]; a=bpy.data.objects.new('l',l); a.location=loc
        a.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(a)
    k=light*(scale/2.6)**2; z=scale/2.6
    area((-3*z,-5*z,5*z),(3*z,2*z),330*k); area((5*z,-3*z,1*z),(1*z,4*z),130*k,'ffc4ee'); area((-5*z,-2*z,-2*z),(1*z,3*z),90*k,'bcd4ff'); area((0,3*z,5*z),(5*z,2*z),200*k)
GLASS=False
OUT=os.environ.get('OUT','out/')
def mat(c,rough=.2,sss=.25,trans=0,coat=1,to=None,metal=0,ior=1.45):
    if GLASS: c,rough,to,metal,sss={'pearl':('f4eaff',.16,('z','dcc8ff',0,.9),0,.4),'lilac':('cfb0fb',.22,('z','b48df5',0,1),0,.3),'clear':('f4eaff',.12,None,0,0)}[GLASS]; trans=.8 if GLASS=='clear' else 0
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes; b=n['Principled BSDF']; i=b.inputs
    i['Base Color'].default_value=rgb(c); i['Roughness'].default_value=rough; i['Subsurface Weight'].default_value=0 if trans else sss; i['Subsurface Scale'].default_value=.12; i['Subsurface Radius'].default_value=(1,.6,.8)
    i['Transmission Weight'].default_value=trans; i['Coat Weight'].default_value=coat; i['Coat Roughness'].default_value=.04; i['Metallic'].default_value=metal; i['IOR'].default_value=ior
    if to:  # top color fades to another at the bottom
        t=n.new('ShaderNodeTexCoord'); x=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); L=m.node_tree.links
        L.new(t.outputs['Window'],x.inputs[0]) if to[0]=='w' else L.new(t.outputs['Generated'],x.inputs[0])
        L.new(x.outputs['XYZ'.index(to[0].upper()) if to[0] in 'xyz' else 1],r.inputs[0]); L.new(r.outputs[0],i['Base Color'])
        r.color_ramp.interpolation='EASE'; r.color_ramp.elements[0].position=to[2]; r.color_ramp.elements[0].color=rgb(to[1]); r.color_ramp.elements[1].position=to[3]; r.color_ramp.elements[1].color=rgb(c)
    return m
def link(o,m=None,loc=(0,0,0),rot=(0,0,0),scale=1,parent=None):
    if o.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.clear(); o.data.materials.append(m)
    o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]; o.scale=(scale,)*3 if isinstance(scale,(int,float)) else scale
    if parent: o.parent=parent
    return o
def empty(loc=(0,0,0),rot=(0,0,0),scale=1,parent=None): return link(bpy.data.objects.new('e',None),None,loc,rot,scale,parent)
def smooth(o):
    for p in o.data.polygons: p.use_smooth=True
    return o
def puff(pts,m,depth=.12,bevel=.1,**k):
    """A pillowy extrusion of an outline drawn in x,z, facing the camera."""
    cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'
    for loop in (pts if isinstance(pts[0][0],(list,tuple)) else [pts]):
        sp=cu.splines.new('POLY'); sp.points.add(len(loop)-1); sp.use_cyclic_u=True; sp.use_smooth=True
        for q,(x,y) in zip(sp.points,loop): q.co=(x,y,0,1)
    cu.extrude=depth; cu.bevel_depth=bevel; cu.bevel_resolution=10; cu.offset=-bevel
    r=k.pop('rot',(0,0,0)); o=bpy.data.objects.new('p',cu); h=empty(k.pop('loc',(0,0,0)),r,k.pop('scale',1),k.pop('parent',None)); link(o,m,(0,0,0),(90,0,0),1,h); return h
def pillow(pts,m,depth=.3,p=2.4,**k):
    """An outline blown up like a balloon, facing the camera."""
    n=len(pts); K=26; V=[];F=[]
    prof=[]
    for i in range(K+1):
        t=math.pi*(i/K)-math.pi/2; c,z=max(math.cos(t),0),math.sin(t); prof.append((c**(2/p),math.copysign(abs(z)**(2/p),z)*depth))
    for q,y in prof[1:-1]: V+=[(x*q,-y,z*q) for x,z in pts]
    R=K-1
    for i in range(R-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    a=len(V); V+=[(0,depth,0),(0,-depth,0)]
    for j in range(n): F.append((a,(j+1)%n,j)); F.append((a+1,(R-1)*n+j,(R-1)*n+(j+1)%n))
    me=bpy.data.meshes.new('b'); me.from_pydata(V,[],F); o=bpy.data.objects.new('b',me); smooth(o)
    return link(o,m,k.get('loc',(0,0,0)),k.get('rot',(0,0,0)),k.get('scale',1),k.get('parent'))
def flower(R=1,n=5,lobe=.5,rot=0,fill=.16,N=240):
    """Overlapping circles, with the notches between petals softened."""
    d=R-lobe*R; r=lobe*R; out=[]
    for i in range(N):
        a=2*math.pi*i/N; best=[]
        for j in range(n):
            t=a-(math.pi/2+rot+2*math.pi*j/n); q=r*r-(d*math.sin(t))**2
            best.append(d*math.cos(t)+math.sqrt(q) if q>0 else 0)
        best.sort(reverse=True); u,v=best[0],best[1]; h=max(0,1-(u-v)/(fill*R)); e=u+h*h*fill*R*.25
        out.append((e*math.cos(a),e*math.sin(a)))
    return out
def heart(s=1,N=200):
    o=[]
    for i in range(N):
        t=2*math.pi*i/N; o.append((s*.062*16*math.sin(t)**3, s*.062*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))+.2*s))
    return o[::-1]
def star(R=1,n=5,k=.56,N=300):
    o=[]
    for i in range(N):
        a=2*math.pi*i/N; c=(1+math.cos(n*(a-math.pi/2)))/2; o.append(((k+(1-k)*c**1.5)*R*math.cos(a),(k+(1-k)*c**1.5)*R*math.sin(a)))
    return o
def rrect(w,h,r,n=12):
    o=[]
    for cx,cy,a0 in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1): a=math.radians(a0+90*i/n); o.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return o
def ball(m,r=.1,loc=(0,0,0),scale=(1,1,1),rot=(0,0,0),parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=r); o=bpy.context.object; smooth(o); return link(o,m,loc,rot,scale,parent)
def ring(m,R=.1,r=.02,loc=(0,0,0),rot=(90,0,0),parent=None,scale=1):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=64,minor_segments=24); o=bpy.context.object; smooth(o); return link(o,m,loc,rot,scale,parent)
def cyl(m,r=.1,h=1,loc=(0,0,0),rot=(0,0,0),parent=None,bev=.02):
    bpy.ops.mesh.primitive_cylinder_add(vertices=72,radius=r,depth=h); o=bpy.context.object; b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=6; smooth(o); return link(o,m,loc,rot,1,parent)
def lathe(prof,m,**k):
    N=64; V=[];F=[]; n=len(prof)
    for i in range(N):
        a=2*math.pi*i/N
        for r,z in prof: V.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(N):
        for j in range(n-1): a=i*n+j; b=((i+1)%N)*n+j; F.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new('l'); me.from_pydata(V,[],F); o=bpy.data.objects.new('l',me); smooth(o); return link(o,m,**k)
def cord(pts,m,r=.02,parent=None):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; sp=cu.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.use_endpoint_u=True; sp.order_u=4
    for q,p in zip(sp.points,pts): q.co=(*p,1)
    cu.bevel_depth=r; cu.bevel_resolution=6; cu.resolution_u=24; return link(bpy.data.objects.new('c',cu),m,parent=parent)
FONT={}
def glyph(t,m,size=.5,loc=(0,0,0),parent=None,f='letters',depth=.008,rot=(90,0,0)):
    cu=bpy.data.curves.new('t','FONT'); cu.body=t; cu.font=bpy.data.fonts.load(D+f+'.ttf',check_existing=True); cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=depth; cu.bevel_depth=.004
    return link(bpy.data.objects.new('t',cu),m,loc,rot,1,parent)
def bead(ch,loc=(0,0,0),rot=(0,0,0),parent=None,s=.5,white=None,ink=None):
    """A cube letter bead."""
    h=empty(loc,rot,s,parent)
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; b=o.modifiers.new('b','BEVEL'); b.width=.17; b.segments=10; smooth(o)
    link(o,white or mat('f7eeff',.16,.35),(0,0,0),(0,0,0),1,h)
    if ch=='<3': pillow(heart(.33),ink or mat(HOT,.2,.1),.05,loc=(0,-.5,0),parent=h)
    elif ch.strip(): glyph(ch,ink or mat(INK,.6,0,coat=0),.98,(0,-.5,.0),h)
    return h
def shoot(n):
    bpy.context.scene.render.filepath=D+OUT+n+'.png'; bpy.ops.render.render(write_still=True)
