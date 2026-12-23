import json,math,statistics as st
d=json.load(__import__('gzip').open('datos/era5.json.gz'))['hourly']; n=len(d['time'])
T=d['temperature_2m'];W=d['wind_speed_10m'];D=d['wind_direction_10m'];G=d['shortwave_radiation'];RH=d['relative_humidity_2m']
def sec(a): return ['N','NE','E','SE','S','SO','O','NO'][int(((a+22.5)%360)//45)]
days={}
for i in range(n):
    days.setdefault(d['time'][i][:10],[]).append(i)
print('n',n,'nulos',sum(x is None for x in T))
print('mes Tmed TmaxMed TminMed p1 p99 HDD15 HDD18 GHIkWh/m2dia vel vel14-18 dir14-18 vel0-7 dir0-7')
for m in range(1,13):
    idx=[i for i in range(n) if int(d['time'][i][5:7])==m]
    dd=[v for k,v in days.items() if int(k[5:7])==m]
    ny=len(dd)/ (len(dd)/5)
    tm=st.mean(T[i] for i in idx); mx=st.mean(max(T[i] for i in v) for v in dd); mn=st.mean(min(T[i] for i in v) for v in dd)
    s=sorted(T[i] for i in idx)
    h15=sum(max(0,15-st.mean(T[i] for i in v)) for v in dd)/5; h18=sum(max(0,18-st.mean(T[i] for i in v)) for v in dd)/5
    g=sum(G[i] for i in idx)/len(dd)/1000
    def w(h0,h1):
        ii=[i for i in idx if h0<=int(d['time'][i][11:13])<h1]
        c={}
        for i in ii: c[sec(D[i])]=c.get(sec(D[i]),0)+1
        top=sorted(c.items(),key=lambda x:-x[1])[:3]
        return st.mean(W[i] for i in ii),' '.join(f'{k}{100*v//len(ii)}%' for k,v in top)
    a=w(14,18);b=w(0,7)
    print(m,*(round(x,1) for x in (tm,mx,mn,s[int(.01*len(s))],s[int(.99*len(s))],h15,h18,g,st.mean(W[i] for i in idx),a[0])),a[1],round(b[0],1),b[1])
s=sorted(T); print('T min 5a',s[0],'99.6%',s[int(.004*n)],'99%',s[int(.01*n)],'max',s[-1],'99.6 calor',s[int(.996*n)])
print('dias con min<0:',sum(min(T[i] for i in v)<0 for v in days.values())/5,'dias max>30',sum(max(T[i] for i in v)>30 for v in days.values())/5)
