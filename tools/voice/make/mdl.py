import sys;sys.path.insert(0,'py')
import onnx,base64,json,numpy as np,onnxruntime as ort
m=onnx.load('out/vctk.f16.onnx');g=m.graph;c=[n for n in g.node if n.op_type=='Ceil'][0];o=c.output[0];ix=list(g.node).index(c);c.output[0]='w_raw'
g.node.insert(ix+1,onnx.helper.make_node('Max',['w_raw','lo'],['w_lo']));g.node.insert(ix+2,onnx.helper.make_node('Min',['w_lo','hi'],[o]))
[g.input.append(onnx.helper.make_tensor_value_info(q,1,[1,1,None])) for q in('lo','hi')]
b=m.SerializeToString();s=ort.InferenceSession(b);n=20;ids=np.array([[1]+[0,50]*9+[2]],np.int64)
r=s.run(None,{'input':ids,'input_lengths':np.array([n]),'scales':np.array([.333,1,.5],np.float32),'sid':np.array([5]),'lo':np.zeros((1,1,n),np.float32),'hi':np.full((1,1,n),3,np.float32)})
print('runs',r[0].shape,len(b));P=[];S=9000000
for i in range(0,len(b),S):f=f'uk-{i//S+1}.txt';open('live/'+f,'w').write(base64.b64encode(b[i:i+S]).decode());P.append(f)
json.dump({'uk':{'bytes':len(b),'parts':P}},open('live/files.json','w'));print(P)
