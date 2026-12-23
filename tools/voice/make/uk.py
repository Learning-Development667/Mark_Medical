import re,json,random,collections,time
random.seed(2);t0=time.time()
def bf(p):
    p=p.split();o=[]
    for x in p:
        x=x.replace('g','ɡ').replace('ɹ','ɹ').replace('r','ɹ').replace('ɐ','ʌ').replace('ɛə','eə')
        o.append(x)
    return o
B={}
for l in open('brit.csv',encoding='utf8'):
    w,p=l.rstrip('\n').split(', ',1);k=re.sub(r'\(\d\)','',w).lower()
    if re.fullmatch(r"[a-z][a-z']*",k) and k not in B:B[k]=bf(p)
print('symbols',collections.Counter(x.strip('ˈˌ') for v in B.values() for x in v).most_common())
C={}
for l in open('cmu.txt',encoding='latin1'):
    a=l.split('#')[0].split();w=re.sub(r'\(\d\)','',a[0]).lower()
    if re.fullmatch(r"[a-z][a-z']*",w) and w not in C:C[w]=a[1:]
print(len(B),len(C),'shared',len(set(B)&set(C)));print([(w,B[w],C.get(w)) for w in('bath','hospital','tablets','better','care','tomorrow')])
json.dump([B,C],open('bc.json','w'),ensure_ascii=False)
