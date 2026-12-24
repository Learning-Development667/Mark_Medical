import sys,re,math,collections,json;sys.path.insert(0,'wf')
from wordfreq import top_n_list,zipf_frequency
D={l.split(' ')[0] for l in open('live2/dict.txt')}
o={}
for w in top_n_list('en',60000):
    if re.fullmatch(r"[a-z][a-z']*",w) and (w in D or "'" in w) and (len(w)>2 or w in 'i a am an as at be by do go he if in is it me my no of on or so to up us we'.split()):
        o[w]=round(zipf_frequency(w,'en')*10)
    if len(o)>=24000:break
for a in ("don't isn't can't won't i'm i've didn't it's couldn't wouldn't doesn't haven't hasn't wasn't weren't aren't that's there's i'll you're they're we're i'd shouldn't").split():o[a]=max(o.get(a,0),60)
for w in 'nausea stoma constipation diarrhoea dizzy chemo bloated oncologist gastro physio cramps drowsy ulcer biopsy catheter dressing appetite'.split():
    if w in D:o[w]=max(o.get(w,0),40)
open('live2/common.txt','w').write('\n'.join(f'{k} {v}' for k,v in o.items()))
R='/home/user/Mark_Medical/'
T=re.sub(r"\\'","'",' . '.join(re.findall(r"'((?:[^'\\\n]|\\.){12,})'",open(R+'scripts.js').read())))+' . '+re.sub('<[^>]+>',' . ',open(R+'index.html').read())+' . '+' . '.join(re.findall(r'"((?:[^"\\]|\\.){12,})"',open(R+'guide/guide.json').read()))
U=collections.Counter(re.findall(r"(?<=[a-z,] )([A-Z][a-z]+)\b",T));L=collections.Counter(re.findall(r"\b[a-z]+\b",T))
N={w.lower() for w,n in U.items() if n>L[w.lower()]}
B=collections.Counter()
for s in re.split(r'[.!?;:()\n,`"]',T.lower()):
    w=re.findall(r"[a-z']+",s)
    for a,b in zip(w,w[1:]):
        if a in o and b in o and a not in N and b not in N:B[a,b]+=1
b={f'{x} {y}' for (x,y),n in B.items() }
for x in 'they are|as though|if they|have been|i have|i had|i was|i am|i felt|felt like|feel like|the pain|my back|to sleep|went to|had a|a bit|bit of|going to|want to|not to|when i|and i|but i|about the|because i|because of|of the|in the|they have|there was|there is|they were|are they'.split('|'):b.add(x)
open('live2/pairs.txt','w').write('\n'.join(sorted(b)));print(len(o),len(b))

open('live2/pairs.txt','a').write('\nan exam\nan hour\nlike they\nthey have\nthey had\nit makes\nthat makes\nmakes sense\nmake sense')
