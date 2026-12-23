import json,re,random,math,collections,time,sys
random.seed(1);t0=time.time()
D={};B,_=json.load(open('bc.json'))
Go=set(B)
for l in open('live2/dict.txt'):
    w,p=l.rstrip('\n').split(' ');p=p.split('|')[0]
    if w.isalpha() and 1<len(w)<13:D[w]=re.sub('[ˈˌ]','',p)
V='aæeɛɪiuʊʌɒɔɑɜə'
def ph(p):
    r=[]
    for c in p:
        if (c=='ː' and r) or (r and r[-1]+c in ('eɪ','aɪ','aʊ','ɔɪ','əʊ','ɪə','eə','ʊə','dʒ','tʃ')):r[-1]+=c
        else:r.append(c)
    return r
gold=[w for w in Go if w in D];random.shuffle(gold);test=gold[:1200];ts=set(test);train=[w for w in gold if w not in ts]+random.sample([w for w in D if w not in Go],60000)
P=collections.defaultdict(lambda:.001)
def align(w,p):
    n,m=len(w),len(p);B=[[-1e9]*(m+1) for _ in range(n+1)];K=[[0]*(m+1) for _ in range(n+1)];B[0][0]=0
    for i in range(n):
        l=w[i]
        for j in range(max(0,m-2*(n-i)),min(m,2*i)+1):
            b=B[i][j]
            if b<-1e8:continue
            for k in(0,1,2):
                if j+k<=m:
                    s=b+lp(l,tuple(p[j:j+k]))
                    if s>B[i+1][j+k]:B[i+1][j+k]=s;K[i+1][j+k]=k
    if B[n][m]<-1e8:return None
    o=[];j=m
    for i in range(n,0,-1):k=K[i][j];o.append(tuple(p[j-k:j]));j-=k
    return o[::-1]
seedv=set('aeiouy')
def lp0(l,c):
    if not c:return -3
    v=[x[0] in V for x in c];return (-1 if len(c)==1 else -5)-(0 if (l in seedv)==v[0] else 4)-(0 if c[0][0]==l else .7)
lp=lp0;sub=train[:7000]
for it in range(4):
    C=collections.Counter();T=collections.Counter()
    for w in (sub if it<3 else train):
        a=align(w,ph(D[w]))
        if a:
            for l,c in zip(w,a):C[l,c]+=1;T[l]+=1
    Q={k:math.log((v)/(T[k[0]])) for k,v in C.items()}
    lp=lambda l,c,Q=Q:Q.get((l,c),-12)
AL=[(w,align(w,ph(D[w]))) for w in train];AL=[x for x in AL if x[1]]
print('aligned',len(AL),round(time.time()-t0));W=[(0,0),(0,1),(1,1),(1,2),(2,2),(2,3),(3,3),(4,4)]
Tb=[collections.defaultdict(collections.Counter) for _ in W]
for w,a in AL:
    s='####'+w+'####'
    for i,c in enumerate(a):
        for t,(l,r) in zip(Tb,W):t[s[i+4-l:i+5+r]][''.join(c)]+=1
F={}
def pred(s,i,F):
    for k,(l,r) in reversed(list(enumerate(W))):
        x=F.get(str(k)+s[i+4-l:i+5+r])
        if x is not None:return x
    return ''
for k,t in enumerate(Tb):
    for ctx,c in t.items():
        n=sum(c.values());b,m=c.most_common(1)[0]
        if k and (n<2 or m/n<.5):continue
        l=W[k][0];s=None
        x=None
        for q in range(k-1,-1,-1):
            a,z=W[q];y=F.get(str(q)+ctx[l-a:l+1+z])
            if y is not None:x=y;break
        if x!=b:F[str(k)+ctx]=b
def lts(w):
    s='####'+w+'####';return ''.join(pred(s,i,F) for i in range(len(w)))
ok=sum(lts(w)==D[w] for w in test)
def ed(a,b):
    p=list(range(len(b)+1))
    for i,x in enumerate(a):
        q=[i+1]
        for j,y in enumerate(b):q.append(min(p[j]+(x!=y),p[j+1]+1,q[-1]+1))
        p=q
    return p[-1]
print('held-out words right',f'{ok/len(test):.0%}','sound errors',f'{sum(ed(lts(w),D[w]) for w in test)/sum(len(D[w]) for w in test):.0%}','rules',len(F),round(time.time()-t0))
json.dump(F,open('live2/lts.json','w'),ensure_ascii=False,separators=(',',':'))
for w in 'scrpit abou tlike tye thrught sentances prnoucation becuase paracetomol oxaliplatin omeprazole infliximab slpet teh somthing capecitabine whati taking'.split():print(w,lts(w),end=' | ')
