import json,re,sys;sys.path.insert(0,'wf')
from wordfreq import top_n_list
U=json.load(open('ukdict.json'));B,C=json.load(open('bc.json'));D={w:''.join(p) for w,p in U.items()}
own={};meds=[]
for f in('meds.txt','own2.txt'):
    for x in re.split(r'[;\n]',open(f).read()):
        if x.strip():
            w,p=x.split(' ');own[w]=p
            if f=='meds.txt':meds.append(w)
bath=re.compile(r"^(command|demand|grant|fast|last|past|pastor|cast|blast|vast|mast|glass|grass|class|brass|pass|ask|task|mask|bask|flask|basket|casket|after|craft|draft|raft|shaft|staff|laugh|half|halves|calf|calves|path|bath|graph|chance|dance|france|glance|lance|advance|enhance|plant|slant|aunt|branch|ranch|rather|master|plaster|castle|disaster|nasty|sample|example|can't|shan't|answer)")
nob=re.compile(r"^(pasta|passion|passive|passenger|classic|asking|massive|classif|lancet|plantar|pastur|passage|pastel|castig|danc)")
for w in C:
    if w in B or w not in D:continue
    p=D[w]
    if bath.match(w) and not nob.match(w):p=re.sub(r'([ˈˌ]?)æ(?=[fsθnlm])',r'\1ɑː',p,count=1)
    us=[re.sub(r'\d','',x) for x in C[w]]
    if re.search(r'[tdn](u[^p]|ew|eu)',w) and any(a in('T','D','N') and b=='UW' for a,b in zip(us,us[1:])):p=re.sub(r'([tdn])([ˈˌ]?uː)',r'\1j\2',p,count=1)
    if re.search(r'(a|ea|ai)r(e|ing|y|ies|ed|er)',w):p=re.sub(r'([ˈˌ]?)[ɛæ]ɹ(?=ɪŋ$)',r'\1eəɹ',p)
    D[w]=p
D.update(own)
TR=[('isation','ization'),('ising','izing'),('ised','ized'),('ises','izes'),('iser','izer'),('ise','ize'),('ysed','yzed'),('yse','yze'),('our','or'),('aem','em'),('aed','ed'),('oed','ed'),('oes','es'),('lled','led'),('lling','ling'),('ller','ler'),('tre','ter'),('ence','ense'),('ogue','og'),('amme','am'),('ey','y'),('ae','e'),('oe','e'),('ph','f'),('que','ck')]
n=0;miss=[]
for w in top_n_list('en',60000):
    if re.fullmatch('[a-z]{3,}',w) and w not in D:
        for a,b in TR:
            if a in w and w.replace(a,b,1) in D:D[w]=D[w.replace(a,b,1)];n+=1;break
        else:miss.append(w)
for w in 'record present object permit project conduct contract contrast export import insult increase decrease progress protest rebel refund reject subject survey suspect transfer transport upset address discount extract produce'.split():
    p=D.get(w)
    if not p:continue
V={'record':('ɹˈɛkɔːd','ɹɪkˈɔːd'),'present':('pɹˈɛzənt','pɹɪzˈɛnt'),'object':('ˈɒbdʒɛkt','əbdʒˈɛkt'),'permit':('pˈɜːmɪt','pəmˈɪt'),'project':('pɹˈɒdʒɛkt','pɹədʒˈɛkt'),'contract':('kˈɒntɹækt','kəntɹˈækt'),'increase':('ˈɪnkɹiːs','ɪnkɹˈiːs'),'decrease':('dˈiːkɹiːs','dɪkɹˈiːs'),'progress':('pɹˈəʊɡɹɛs','pɹəɡɹˈɛs'),'refund':('ɹˈiːfʌnd','ɹɪfˈʌnd'),'subject':('sˈʌbdʒɛkt','səbdʒˈɛkt'),'extract':('ˈɛkstɹækt','ɪkstɹˈækt'),'produce':('pɹˈɒdjuːs','pɹədjˈuːs'),'conduct':('kˈɒndʌkt','kəndˈʌkt'),'content':('kˈɒntɛnt','kəntˈɛnt'),'excuse':('ɪkskjˈuːs','ɪkskjˈuːz'),'house':('hˈaʊs','hˈaʊz'),'advocate':('ˈædvəkət','ˈædvəkeɪt'),'estimate':('ˈɛstɪmət','ˈɛstɪmeɪt'),'separate':('sˈɛpɹət','sˈɛpəɹeɪt'),'moderate':('mˈɒdəɹət','mˈɒdəɹeɪt')}
for w,(a,b) in V.items():D[w]=a+'|V'+b
D['separate']='sˈɛpɹət|VsˈɛpəɹeɪT'.replace('T','t')
food=set(re.findall(r'[a-z]{4,}',open('/home/user/Mark_Medical/data/cofid.json').read().lower()))|set(re.findall(r'[a-z]{4,}',re.sub(r'<[^>]+>',' ',open('/home/user/Mark_Medical/index.html').read()).lower()))
known=set(own)|{'crumpet','wast'}
for w in food-set(D):
    known.add(w)
    for i in range(4,len(w)-3):
        if w[:i] in B and w[i:] in B:D[w]=D[w[:i]].split('|')[0]+D[w[i:]].split('|')[0].replace('ˈ','ˌ');break
open('live2/known.txt','w').write('\n'.join(sorted(known)))
allowed=set(json.load(open('page/ids.json')))|{'|','V','N'}
bad=[w for w,p in D.items() if any(c not in allowed for c in p)];print('bad symbols',len(bad),bad[:5])
for w in bad:del D[w]
open('live2/dict.txt','w').write('\n'.join(f'{w} {p}' for w,p in sorted(D.items())))
json.dump(meds,open('meds.json','w'))
print(len(D),'spellings carried over',n,'still missing of the 60,000 commonest',len(miss));print(miss[:90])
for w in 'command fastest new tuna organise colour centre anaesthetic grey programme new duty preparing'.split():pass
