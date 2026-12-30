const H=await import('./harness.mjs');const {env,reset,get,stats}=H;import crypto from 'node:crypto';
const fake=globalThis.fetch;let siteBody=[],ex=[],site=null,exStatus=200,used=new Set();
globalThis.fetch=async(u,i)=>{u=String(u);
 if(u.includes('/turnstile/v0/siteverify')){const b=JSON.parse(i.body);siteBody.push(b);if(site==='down')throw new Error('down '+b.response);if(site)return Response.json(site);if(used.has(b.response))return Response.json({success:false,'error-codes':['timeout-or-duplicate']});used.add(b.response);return Response.json({success:true,hostname:'bridge.mymedicaldaybook.co.uk',action:'app-check','error-codes':[]});}
 if(u.includes('firebaseappcheck')){ex.push({u,i});return exStatus===200?Response.json({token:'AC.TOKEN.x',ttl:'3600s'}):Response.json({error:{message:'no'}},{status:exStatus});}
 return fake(u,i);};
let pass=0,bad=0;const ok=(n,y,m)=>{if(y)pass++;else{bad++;console.log('FAIL',n,JSON.stringify(m)?.slice(0,300));}};
const logs=[];const was=console.error;console.error=(...x)=>logs.push(x.join(' '));
const go=(answer,o={})=>H.call('/app-check',{body:{answer},ip:'203.0.9.1',headers:{Origin:'https://app.mymedicaldaybook.co.uk'},...o});
reset();let r=await go('A1');ok('no secret: 503',r.status===503&&!siteBody.length&&!stats.writes,r);
env.TURNSTILE_SECRET='ts-secret';
r=await go('GOODANSWER123456789');ok('good',r.status===200&&r.json.token==='AC.TOKEN.x'&&r.json.ttlMillis===3600000,r);
ok('cors',r.headers['access-control-allow-origin']==='https://app.mymedicaldaybook.co.uk');
ok('siteverify asked',siteBody[0].secret==='ts-secret'&&siteBody[0].response==='GOODANSWER123456789');
const e=ex[0],ct=JSON.parse(e.i.body).customToken,[h,b,s]=ct.split('.');const cl=JSON.parse(Buffer.from(b,'base64url'));const sa=JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
ok('exchange url',e.u==='https://firebaseappcheck.googleapis.com/v1/projects/'+sa.project_id+'/apps/1:270131122577:web:87f4dd30cf5137d3560a30:exchangeCustomToken',e.u);
ok('signature',crypto.verify('RSA-SHA256',Buffer.from(h+'.'+b),crypto.createPublicKey(sa.private_key),Buffer.from(s,'base64url')));
const cfg=(await import('node:fs')).readFileSync(new URL('../../config.js',import.meta.url),'utf8');ok('app id is config.js web app',cfg.includes(cl.app_id)&&cl.app_id.includes(':web:'));
let n=ex.length;r=await go('GOODANSWER123456789');ok('reused refused',r.status===403&&ex.length===n,r);
for(const [nm,v] of [['bad',{success:false}],['old app host',{success:true,hostname:'app.mymedicaldaybook.co.uk',action:'app-check'}],['wrong host',{success:true,hostname:'evil.example',action:'app-check'}],['wrong action',{success:true,hostname:'bridge.mymedicaldaybook.co.uk',action:'login'}],['no host',{success:true,action:'app-check'}]]){site=v;r=await go('B'+nm);ok(nm,r.status===403&&ex.length===n,r);}
site='down';r=await go('SECRETANSWERLONG1234');ok('siteverify down',r.status===503,r);site=null;
exStatus=403;r=await go('C2');ok('google refuses',r.status===503,r);exStatus=200;
for(const x of [undefined,'',5,'x'.repeat(2049)]){n=siteBody.length;r=await go(x);ok('shape '+typeof x,r.status===400&&siteBody.length===n,r);}
for(const O of [undefined,'https://bridge.mymedicaldaybook.co.uk','https://mymedicaldaybook.co.uk','null']){n=siteBody.length;r=await go('ORIG'+O,{headers:O?{Origin:O}:{}});ok('origin '+O,r.status===403&&siteBody.length===n,r);}
r=await H.call('/human',{method:'GET'});const csp=r.headers['content-security-policy']||'',no1=/'nonce-([^']+)'/.exec(csp)?.[1];const r2=await H.call('/human',{method:'GET'});
ok('page served',r.status===200&&/text\/html/.test(r.headers['content-type'])&&r.headers['cache-control']==='no-store',r.headers);
ok('page csp',/default-src 'none'/.test(csp)&&/frame-ancestors https:\/\/app\.mymedicaldaybook\.co\.uk$/.test(csp)&&!/unsafe/.test(csp)&&!/connect-src/.test(csp),csp);
ok('nonce fresh and used',no1&&r.text.split('nonce="'+no1+'"').length===3&&!r2.text.includes(no1));
ok('page holds no secret',!r.text.includes('ts-secret')&&!/AC\.TOKEN/.test(r.text));
r=await H.call('/human',{method:'GET',host:H.HOST.dev});ok('page only on the bridge address',r.status===404,r.status);
r=await H.call('/human',{});ok('page is get only',r.status===404,r.status);
(await import('node:fs')).writeFileSync(new URL('./page.json',import.meta.url),JSON.stringify({text:r2.text,csp:r2.headers['content-security-policy']}));
r=await H.call('/app-check',{method:'GET'});ok('get is 404',r.status===404);
ok('answers and tokens not logged or stored',![...logs,...[...H.db].map(x=>JSON.stringify(x))].some(x=>/GOODANSWER|SECRETANSWER|AC\.TOKEN|ts-secret/.test(x)),logs);
reset();const c={};for(let i=0;i<1003;i++){r=await go('R'+i);c[r.status]=(c[r.status]||0)+1;}ok('1000 a day a network',c[200]===1000&&c[429]===3,c);
r=await go('other',{ip:'198.51.100.4'});ok('other network fine',r.status===200,r);
console.log('server passed',pass,'failed',bad);process.exit(bad ? 1 : 0);
