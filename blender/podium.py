import sys; sys.path.insert(0,__file__.rsplit('/',1)[0] if '/' in __file__ else '.')
from kit import *; import charms as C
r,sm=int(sys.argv[1]),int(sys.argv[2]); start(r,int(r*.72),7.2,sm,tilt=14,light=1)
def plinth(x,y,R,h,c,t):
    cu=puff(flower(R),mat(c,.12,.25,to=('z',t,.0,1)),h/2,.09,loc=(x,y,-2.55+h/2),rot=(-90,0,18)); return (x,y,-2.55+h+.09)
a=plinth(-2.15,-.5,1.12,1.25,'d9b4ff','a86bf5'); b=plinth(.1,1.0,1.55,2.3,'ffb0ec','ff6fd0'); c=plinth(2.25,-.4,1.1,.85,'a8c8ff','7f8dff'); d=plinth(.35,-1.9,.86,.62,'fff34a','ffcf2e')
def put(f,at,s,dz,rot): f(empty((at[0],at[1],at[2]+dz*s),rot,s))
put(C.book,a,.82,.86,(0,0,14)); put(C.strawberry,b,1.05,.9,(0,0,-8)); put(C.dumbbell,c,.86,.72,(0,0,0)); put(C.drop,d,.62,1.0,(0,0,8))
put(C.flo,(-.95,.6,b[2]),.42,.98,(-6,0,18)); put(C.heartc,(1.2,.5,b[2]),.4,.95,(0,0,-14))
shoot('podium')
