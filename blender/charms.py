import sys; sys.path.insert(0,__file__.rsplit('/',1)[0] if '/' in __file__ else '.')
from kit import *
GOLD=lambda: mat('ffd9f2',.12,0,metal=.9)
def loop(p,z): ring(GOLD(),.1,.026,(0,0,z),parent=p)
def flo(p,c=PINK,to=('y',LILAC,.1,.95),R=1,center=YEL,trans=0): 
    pillow(flower(R),mat(c,.16,.3,trans=trans,to=to),.36*R,parent=p)
    if center: ball(mat(center,.18,.2),.3*R,(0,-.34*R,0),(1,.55,1),parent=p)
def strawberry(p):
    prof=[(0.001,-.95)]+[(math.sin(t)**.85*.78*(1-.18*(t/math.pi)) if t<math.pi else .001, -.95*math.cos(t)**1 *(.95 if t<1.57 else .72)) for t in [math.pi*i/40 for i in range(1,40)]]+[(0.001,.68)]
    prof=[(.8*max(0,1-abs(2*u-1)**2.3)**.5*(.7+.42*u-.1*u*u),-.93+1.6*u) for u in [i/60 for i in range(61)]]
    lathe(prof,mat('ff6fb4',.14,.3,to=('z','ff2a5f',.0,.9)),parent=p)
    y=mat(YEL,.2,.1); random.seed(3)
    def rad(z):
        q=min(prof,key=lambda a:abs(a[1]-z)); return q[0]
    for k,z in enumerate((-.62,-.34,-.05,.24,.48)):
        n=(5,8,10,10,9)[k]
        for i in range(n):
            a=2*math.pi*(i+(k%2)*.5)/n; r=rad(z); ball(y,.045,(r*math.cos(a),r*math.sin(a),z),(.8,.8,1.5),parent=p)
    g=mat('b8f26a',.2,.2,to=('y','5fcf6a',.1,.9))
    for i in range(6):
        a=60*i+20; h=empty((0,0,.62),(0,0,a),1,p); ball(g,.36,(.34,0,.03),(1,.42,.2),(0,16,0),h)
    cord([(0,0,.62),(.02,0,.8),(0,0,.95)],g,.06,p); loop(p,1.05)
def drop(p):
    N=48; prof=[]
    for i in range(N+1):
        t=math.pi*i/N; prof.append((max(.001,.74*math.sin(t)*math.sin(t/2)**1.35*1.12), .95*math.cos(t)))
    lathe(prof[::-1],mat('6fc0ff',.07,.4,to=('z','b07bff',.0,.75)),loc=(0,0,-.05),parent=p)
    puff(flower(.24),mat(YEL,.2,.1),.03,.03,loc=(.1,-.66,-.45),rot=(-4,0,12),parent=p); loop(p,.98)
def dumbbell(p):
    h=empty((0,0,-.05),(0,-28,0),1,p); h2=empty((0,0,0),(0,0,-26),1,h)
    cyl(mat(YEL,.16,.2),.16,1.3,(0,0,0),(0,90,0),h2)
    for s in (-1,1):
        for x,R,c,t in ((.44,.72,'ff7fd0','ff9a3c'),(.76,.54,'b98aff','86b4ff')):
            pillow(flower(R,lobe=.48),mat(c,.16,.3,to=('z',t,.1,.95)),.17,p=2.8,loc=(s*x,0,0),rot=(0,0,90),parent=h2)
        ball(mat(YEL,.16,.2),.15,(s*.95,0,0),(.8,1,1),parent=h2)
def book(p):
    h=empty((0,0,-.05),(0,-9,0),1,p); h=empty((0,0,0),(8,0,-24),1,h)
    cov=lambda y: puff(rrect(1.3,1.62,.14),mat('8f9dff',.16,.25,to=('y','ff8ed8',.05,.95)),.02,.04,loc=(0,y,0),parent=h)
    cov(-.21); cov(.21); puff(rrect(1.18,1.5,.06),mat('fffaf0',.5,.1,coat=0),.13,.02,loc=(.03,0,0),parent=h)
    cyl(mat('8f9dff',.16,.25,to=('z','ff8ed8',.05,.95)),.24,1.62,(-.62,0,0),(0,0,0),h,.1).scale=(.42,1,1)
    pillow(flower(.42),mat(YEL,.16,.2),.12,loc=(.04,-.3,.04),rot=(0,8,0),parent=h); ball(mat('ff6fc4',.16,.2),.12,(.04,-.42,.04),(1,.5,1),parent=h)
    puff([(-.08,0),(.08,0),(.08,-.34),(0,-.26),(-.08,-.34)][::-1],mat(HOT,.25,.1),.012,.01,loc=(.36,-.03,-.7),parent=h)
def heartc(p): pillow(heart(1),mat('ff86d0',.12,.3,to=('z','ff3f8c',.05,.95)),.46,p=2.1,parent=p)
def starc(p): pillow(star(1.05),mat(YEL,.14,.2,to=('z','ffb03c',.05,.95)),.34,parent=p)
def bow(p):
    m=mat('ff9adf',.18,.3,to=('y','ff62b8',.1,.95))
    for s in (-1,1):
        o=[]
        for i in range(140):
            t=2*math.pi*i/140; o.append((.5*math.cos(t),(.3+.2*math.cos(t)+.03*math.cos(3*t))*math.sin(t)*1.12))
        pillow(o if s>0 else [(-x,y) for x,y in o][::-1],m,.2,p=2.1,loc=(s*.52,0,.2),rot=(0,s*-14,0),parent=p)
        puff([(-.13,.0),(.13,0),(.22,-.85),(0,-.7),(-.22,-.85)][::-1],m,.03,.06,loc=(s*.12,.05,.1),rot=(0,s*-26,0),parent=p)
    ball(mat(YEL,.16,.2),.2,(0,-.18,.16),(1,.8,1.1),parent=p)
def cherry(p):
    for x,z in ((-.42,-.5),(.42,-.62)): ball(mat('ff4f8f',.1,.35,to=('z','ff2558',.0,.9)),.44,(x,0,z),parent=p)
    g=mat('8fe07a',.25,.1); cord([(-.42,0,-.12),(-.35,0,.4),(.05,0,.85)],g,.04,p); cord([(.42,0,-.24),(.38,0,.35),(.05,0,.85)],g,.04,p); ball(g,.32,(.36,0,.8),(1,.3,.5),(0,20,0),p)
def aster(p,c=YEL,to=None):
    m=mat(c,.12,.2,to=to)
    for i in range(5):
        a=math.radians(90+72*i); h=empty((0,0,0),(0,-72*i,0),1,p); prof=[]
        o=[]
        for k in range(80):
            t=2*math.pi*k/80; w=.27*(1-.45*math.cos(t+math.pi)*-1)*1 if 0 else .27
            z=.56+.42*math.cos(t); o.append((w*math.sin(t)*(.35+.65*((z-.14)/.84)**.7),z))
        puff(o[::-1],m,.03,.13,parent=h)
    ball(m,.15,(0,0,0),(1,1.1,1),parent=p)
def bubble(p):
    m=mat('8fc2ff',.12,.3,to=('z','b98aff',.05,.95)); o=[]
    for i in range(240):
        a=2*math.pi*i/240; x=1.0*math.copysign(abs(math.cos(a))**.72,math.cos(a)); z=.76*math.copysign(abs(math.sin(a))**.72,math.sin(a)); t=math.exp(-((a-math.radians(232))/.13)**2); o.append((x-.12*t,z-.36*t))
    pillow(o,m,.38,p=2.6,loc=(0,0,.1),parent=p)
    for x in (-.44,0,.44): ball(mat(YEL,.16,.2),.14,(x,-.36,.12),(1,.7,1),parent=p)
def calendar(p):
    pillow(rrect(1.75,1.75,.36,30),mat('ffc3ec',.14,.3,to=('z','ff8ad6',.05,.95)),.3,p=5,parent=p)
    pillow(rrect(1.75,.5,.2,30),mat('b98aff',.14,.3),.2,p=4,loc=(0,-.2,.63),parent=p)
    for x in (-.45,.45): cyl(mat(YEL,.16,.2),.09,.5,(x,-.3,.9),(0,0,0),p,.08)
    pillow(flower(.5),mat(YEL,.16,.2),.16,loc=(0,-.32,-.22),parent=p); ball(mat(HOT,.16,.2),.15,(0,-.48,-.22),(1,.6,1),parent=p)
def daisy(p): flo(p,'fbf4ff',('z','e6d4ff',.0,.8))
def camera(p):
    pillow(rrect(2.0,1.42,.42,30),mat('ff9fe0',.14,.3,to=('z','b487ff',.05,.95)),.42,p=5,loc=(0,0,-.1),parent=p)
    pillow(rrect(.8,.42,.17,30),mat('ffc3ec',.14,.3),.3,p=4,loc=(-.02,.02,.66),parent=p)
    cyl(mat(YEL,.16,.2),.17,.2,(.66,-.05,.66),(0,0,0),p,.07)
    pillow(flower(.66,6,lobe=.44),mat(YEL,.14,.2,to=('z','ffc72e',.0,.8)),.2,p=2.6,loc=(-.08,-.42,-.12),parent=p)
    ball(mat('8fb4ff',.05,.2,to=('z','6a35e0',.1,.9)),.36,(-.08,-.56,-.12),(1,.6,1),parent=p); ball(mat('ffffff',.1,0),.07,(-.2,-.78,.02),(1,.4,1),parent=p)
    pillow(heart(.17),mat(HOT,.16,.2),.07,loc=(.72,-.42,.28),parent=p)
PEOPLE=dict(olive=('b6e07a','8fcf5a'),blue=('9ccbff','6f9dff'),pink=('ffa6de','ff6fbe'),tomato=('ffb08a','ff7a5c'),plum=('cfa8ff','a26bf5'),gold=('fff04a','ffc72e'),forest=('7fd6a4','3fae86'),burgundy=('ff7f9f','d93a78'))
def person(k):
    def f(p): pillow(flower(1.12,lobe=.46),mat(PEOPLE[k][0],.16,.3,to=('z',PEOPLE[k][1],.05,.95)),.3,p=2.8,parent=p)
    return f
ALL=dict(camera=(camera,2.5,(-8,6,16)),**{'p_'+k:(person(k),2.36,(0,0,0)) for k in PEOPLE},bubble=(bubble,2.4,(-6,0,14)),calendar=(calendar,2.45,(-6,-6,18)),daisy=(daisy,2.5,(-12,10,20)),strawberry=(strawberry,2.75,(0,0,-8)),drop=(drop,2.6,(6,8,10)),dumbbell=(dumbbell,2.55,(0,0,0)),book=(book,2.45,(0,0,0)),flower=(flo,2.5,(-14,8,28)),heart=(heartc,2.5,(-8,8,22)),star=(starc,2.5,(-8,8,-20)),bow=(bow,2.6,(-6,0,14)),cherry=(cherry,2.6,(0,0,0)),aster=(aster,2.5,(-10,10,24)))
if __name__=='__main__':
    res,sm=int(sys.argv[1]),int(sys.argv[2])
    import kit
    for n in sys.argv[3:]:
        full=n; n,_,v=n.partition('-'); kit.GLASS=v or False
        f,sc,r=ALL[n]; start(res,res,sc,sm); f(empty((0,0,-.05 if n!='strawberry' else -.12),r)); shoot(full)
