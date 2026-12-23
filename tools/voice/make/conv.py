import json,random,collections,math,time,re
random.seed(3);t0=time.time();B,C=json.load(open('bc.json'))
ST=lambda p:[x.strip('ˈˌ') for x in p]
def em(pairs,maxk,init,its=4,cap=6000):
    Q=None
    def al(a,b):
        n,m=len(a),len(b);S=[[-1e9]*(m+1) for _ in range(n+1)];K=[[0]*(m+1) for _ in range(n+1)];S[0][0]=0
        for i in range(n):
            for j in range(max(0,m-maxk*(n-i)),min(m,maxk*i)+1):
                s=S[i][j]
                if s<-1e8:continue
                for k in range(maxk+1):
                    if j+k<=m:
                        c=tuple(b[j:j+k]);v=s+(init(a[i],c) if Q is None else Q.get((a[i],c),-11))
                        if v>S[i+1][j+k]:S[i+1][j+k]=v;K[i+1][j+k]=k
        if S[n][m]<-1e8:return None
        o=[];j=m
        for i in range(n,0,-1):k=K[i][j];o.append(tuple(b[j-k:j]));j-=k
        return o[::-1]
    for it in range(its):
        N=collections.Counter();T=collections.Counter()
        for a,b in (pairs if len(pairs)<=cap else random.sample(pairs,cap)):
            x=al(a,b)
            if x:
                for p,c in zip(a,x):N[p,c]+=1;T[p]+=1
        Q={k:math.log(v/T[k[0]]) for k,v in N.items()}
    return al
VU='aɑɒæeɛəɜiɪɔuʊʌ';isv=lambda x:x[0] in VU
um=lambda p:p[-1].isdigit()
nost=lambda p:re.sub(r'\d','',p)
i1=lambda p,c:(-4 if not c else -1-3*(len(c)-1))-(0 if not c or um(p)==isv(c[0]) else 6)
SAME={'B':'b','D':'d','F':'f','G':'ɡ','K':'k','L':'l','M':'m','N':'n','P':'p','S':'s','T':'t','V':'v','W':'w','Z':'z','R':'ɹ','HH':'h','NG':'ŋ','SH':'ʃ','ZH':'ʒ','TH':'θ','DH':'ð','CH':'tʃ','JH':'dʒ','Y':'j'}
def i1b(p,c):return i1(p,c)+(3 if c and SAME.get(p)==c[0] else 0)-(3 if not um(p) and c and SAME.get(p)!=c[0] else 0)
sh=[w for w in B if w in C and w.isalpha()];random.shuffle(sh);te=sh[:1200];tr=sh[1200:]
A1=em([(C[w],ST(B[w])) for w in tr],2,i1b)
LV=set('aeiouy');i2=lambda l,c:(-3 if not c else -1-4*(len(c)-1))-(0 if not c or (l in LV)==um(c[0]) else 4)
A2=em([(w,C[w]) for w in random.sample([w for w in C if w.isalpha()],9000)],2,i2)
def ctx(w,p):
    x=A2(w,p)
    if not x:return None
    L=[];i=0
    for k,c in enumerate(x):
        for _ in c:L.append(k)
    o=[]
    for i,q in enumerate(p):
        k=L[i];l=w[k];l1=w[k+1:k+2] or '#';l2=w[k+1:k+3] or '#';b=w[k-1:k] or '#';n=nost(p[i+1]) if i+1<len(p) else '#';n2=nost(p[i+2]) if i+2<len(p) else '#';v=nost(p[i-1]) if i else '#'
        nv='V' if n!='#' and i+1<len(p) and um(p[i+1]) else n; end=len(w)-k<4 and w[k:] or ''
        o.append([(q,),(nost(q),l),(q,l),(q,l,nv),(q,l,nv,l1),(q,l,n,l1,v),(q,l,n,n2,l2),(q,l,n,n2,l2,v),(q,end,v),(q,l,b,l2,n,n2,v)])
    return o
T=collections.defaultdict(collections.Counter)
def learn(ws):
    for w in ws:
        c=ctx(w,C[w]);a=A1(C[w],ST(B[w]))
        if c and a:
            for f,y in zip(c,a):
                for j,k in enumerate(f):T[(j,)+k][y]+=1
def conv(w):
    p=C[w];c=ctx(w,p);o=[]
    if not c:return None
    for f,q in zip(c,p):
        s=collections.Counter()
        for j,k in enumerate(f):
            h=T.get((j,)+k)
            if h:
                n=sum(h.values())
                for y,v in h.items():s[y]+=v/n*(1+j*.7)*n/(n+1.5)
        y=list(s.most_common(1)[0][0]) if s else [SAME.get(q,'ə')]
        if um(q) and q[-1] in '12' and y:
            for i,z in enumerate(y):
                if isv(z):y[i]=('ˈ' if q[-1]=='1' else 'ˌ')+z;break
        o+=y
    return o
learn(tr)
eq=lambda s:s.replace('iː','i').replace('uː','u').replace('ʊə','ɔː')
ok=0;bad=[]
for w in te:
    x=''.join(ST(conv(w) or []));y=''.join(ST(B[w]))
    if eq(x)==eq(y):ok+=1
    else:bad.append((w,x,y))
print('unseen words exactly right',f'{ok/len(te):.0%}',round(time.time()-t0),'s');print(bad[:45])
learn(te)
out={}
for w in C:
    x=conv(w) if w.isalpha() else None
    if x and any(isv(z.strip('ˈˌ')) for z in x):out[w]=x
for w in B:out[w]=B[w]
json.dump(out,open('ukdict.json','w'),ensure_ascii=False);print(len(out),round(time.time()-t0))
for w in 'bath oncologist dressing nausea stoma catheter diarrhoea appointment radiotherapy calprotectin porridge yoghurt schedule vitamin garage aluminium'.split():print(w,''.join(out.get(w,['-'])),end=' | ')
