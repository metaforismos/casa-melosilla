# Sol directo en una ventana vertical, 21-jun y 21-ene, cielo despejado, lat -33.32; independiente del arquitecto
from math import *
def dia(n, rumbo, lat=-33.32):
    d=radians(23.45*sin(radians(360*(284+n)/365))); L=radians(lat); E=h=0; dt=1/60
    t=0
    while t<24:
        w=radians(15*(t-12)); s=sin(L)*sin(d)+cos(L)*cos(d)*cos(w)
        if s>0.02:
            # vector del sol: este, norte, arriba
            e=-cos(d)*sin(w); nn=cos(L)*sin(d)-sin(L)*cos(d)*cos(w)
            c=e*sin(radians(rumbo))+nn*cos(radians(rumbo))
            am=1/(s+0.50572*(degrees(asin(s))+6.07995)**-1.6364); I=1353*0.7**(am**0.678)
            if c>0: E+=I*c*dt/1000; h+=dt
        t+=dt
    return round(E,2),round(h,1)
for n,q in((172,'21 jun'),(21,'21 ene')):
    b=dia(n,90)
    print(q,{f'{90-g}° (giro {g}° al norte)':(dia(n,90-g),f'{100*(dia(n,90-g)[0]/b[0]-1):+.0f} %') for g in(0,15,30)},'norte',dia(n,0))
