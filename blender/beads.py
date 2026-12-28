import sys; sys.path.insert(0,__file__.rsplit('/',1)[0] if '/' in __file__ else '.')
from kit import *
CH=list("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'-.!")+['','<3']
def letters(cell,sm):
    start(7*cell,7*cell,7,sm,tilt=13,light=.85); random.seed(5); w=mat('f8f0ff',.14,.3); k=mat(INK,.6,0,coat=0); hot=mat(HOT,.2,.1)
    for i,c in enumerate(CH):
        bead(c,((i%7)-3,0,(3-i//7)/math.cos(math.radians(13))),(random.uniform(-3,3),random.uniform(-4,4),random.uniform(-7,7)),s=.86,white=w,ink=hot if c=='<3' else k)
    shoot('letters')
def spacers(cell,sm):
    start(8*cell,cell,8,sm,tilt=13,light=.85)
    for i,(c,t) in enumerate([('ff8ad6','ff4fb0'),('c79bff','9a5cf5'),('8fc2ff','6f8dff'),('fff34a','ffc21f')]): # pony beads, side on, with the cord running through
        o=ring(mat(c,.12,.3,to=('z',t,.05,.95)),.22,.17,(i-3.5,0,0),(0,90,0)); o.scale=(1,1,1.25)
    ball(mat('fff4fa',.18,.5),.36,(.5,0,0)); 
    h=empty((1.5,0,0),(-6,0,14)); pillow(flower(.45),mat('f8f0ff',.14,.3),.2,parent=h); ball(mat(YEL,.16,.2),.15,(0,-.19,0),(1,.6,1),parent=h)
    pillow(heart(.44),mat('ff86d0',.12,.3,to=('z','ff3f8c',.05,.95)),.22,p=2.1,loc=(2.5,0,0),rot=(0,8,16))
    import kit; kit.GLASS='pearl'; ball(mat(WHITE),.34,(3.5,0,0)); kit.GLASS=False
    shoot('spacers')
def bracelet(res,sm,text='BLOOM SOCIETY',name='bracelet',a=1.7,b=1.02,tilt=30):
    """A whole bracelet lying in a loop, its words along the front."""
    start(res,int(res*.74),3.95,sm,tilt=tilt,light=.88); random.seed(2); w=mat('f8f0ff',.14,.3); k=mat(INK,.6,0,coat=0); hot=mat(HOT,.2,.1)
    L=[];N=4000; pts=[(a*math.cos(t),-b*math.sin(t)) for t in [2*math.pi*i/N-math.pi/2+math.pi for i in range(N+1)]]
    P=[(a*math.sin(t),-b*math.cos(t)) for t in [2*math.pi*i/N for i in range(N+1)]]; d=[0]
    for i in range(N): d.append(d[-1]+math.dist(P[i],P[i+1]))
    T=d[-1]
    def at(s):
        s%=T; import bisect; i=min(bisect.bisect(d,s),N)-1; x,y=P[i]; X,Y=P[i+1]; return x,y,math.degrees(math.atan2(Y-y,X-x))
    cols=[mat(c,.12,.3,to=('z',t,.05,.95)) for c,t in (('ff8ad6','ff4fb0'),('c79bff','9a5cf5'),('8fc2ff','6f8dff'),('fff34a','ffc21f'))]; pearl=mat('fff4fa',.18,.5)
    items=[(c,.285) if c!=' ' else ('*',.27) for c in text]; u=sum(q for _,q in items); s=-u/2
    for c,q in items:
        x,y,r=at(s+q/2); s+=q
        if c=='*': h=empty((x,y,0),(0,0,r)); pillow(flower(.19),mat(PINK,.14,.3,to=('z',HOT,.1,.95)),.09,loc=(0,-.05,0),parent=h); ball(mat(YEL,.16,.2),.06,(0,-.13,0),(1,.6,1),parent=h)
        else: bead(c,(x,y,0),(-13+random.uniform(-3,3),random.uniform(-3,3),r+random.uniform(-3,3)),s=.272,white=w,ink=k)
    end=T-u/2; seq='pearl 0 0 1 F 2 2 0 pearl 3 1 1 H 0 2 pearl 3 S 1 0 0 2 F pearl 1 3 0 2 H 0 1 pearl 2 2 0 F 1 3 0 pearl 1 0 2'.split(); i=0
    while s<end-.1:
        c=seq[i%len(seq)]; i+=1; q={'pearl':.2,'F':.3,'H':.29,'S':.3}.get(c,.155); x,y,r=at(s+q/2); s+=q
        if c=='pearl': ball(pearl,.1,(x,y,0))
        elif c in 'FHS':
            h=empty((x,y,0),(-tilt,0,0)); 
            if c=='F': pillow(flower(.2),w,.1,loc=(0,-.1,.02),parent=h); ball(cols[3],.07,(0,-.2,.02),(1,.6,1),parent=h)
            elif c=='H': pillow(heart(.2),mat('ff86d0',.12,.3,to=('z','ff3f8c',.05,.95)),.1,p=2.1,loc=(0,-.1,.02),parent=h)
            else: pillow(star(.21),cols[3],.09,loc=(0,-.1,.02),parent=h)
        else:
            o=ring(cols[int(c)],.072,.055,(x,y,0),(0,90,0)); o.rotation_euler=(0,math.radians(90),math.radians(r)); o.scale=(1,1,1.35)
    cord([(*p,0) for p in P[::100]],mat('ffd6f3',.5,0,coat=0),.018)
    shoot(name)
if __name__=='__main__':
    m,r,s=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
    if m=='letters': letters(r,s)
    elif m=='spacers': spacers(r,s)
    else: bracelet(r,s,*(sys.argv[4:6]))
