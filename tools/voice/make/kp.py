import sys,re,json;sys.path.insert(0,'wf')
from wordfreq import zipf_frequency as z
D={l.split(' ')[0] for l in open('live2/dict.txt')};C={l.split(' ')[0] for l in open('live2/common.txt')}
def stem(w):
    for e in('ing','ed','s','er','est','y'):
        if w.endswith(e):
            b=w[:-len(e)]
            for r in(b,b+'e',b[:-1] if b[-1:]==b[-2:-1] else b):
                if len(r)>2 and r in C and z(r,'en')>=2.6:return True
W=sorted(w for w in D-C if w.isalpha() and len(w)>2 and w!='meany' and (z(w,'en')>=2.45 and w not in('tye','wast') or stem(w)))
json.dump(W,open('kp.json','w'));print(len(W))
