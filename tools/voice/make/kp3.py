import json,re
C={l.split(' ')[0] for l in open('live2/common.txt')}
R='/home/user/Mark_Medical/data/'
K={w for i in range(4) for w in json.load(open(f'kp2-{i}.json'))};print('ordinary',len(K),[w in K for w in('heaving','dozing','lather','satay','meany')])
K|={x for f in('dmd.json','cofid.json') for x in re.findall('[a-z]{4,}',(' '.join(json.load(open(R+f))['names']) if f=='dmd.json' else open(R+f).read()).lower())}|{x.split(' ')[0] for f in('own2.txt','meds.txt') for x in re.split(r'[;\n]',open(f).read()) if x.strip()}|set('heaving dozing dozed dozy lather urea cleft satay doner'.split())
K-=C|{'meany'};open('live2/keep.txt','w').write('\n'.join(sorted(K)));print(len(K))
