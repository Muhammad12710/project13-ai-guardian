"""Run in a temporary directory with 0.pq, 8.pq, t.pq and the concatenated vit.onnx."""
import numpy as np, pyarrow.parquet as pq, onnxruntime as rt, hashlib,json,cv2
from scipy.fft import dctn
from scipy.special import expit
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score,precision_score,recall_score,f1_score,roc_auc_score,confusion_matrix
cv2.setNumThreads(1)
opt=rt.SessionOptions();opt.intra_op_num_threads=4
session=rt.InferenceSession('vit.onnx',opt)
seen=set()
def load(name,n):
 counts=[0,0]
 for batch in pq.ParquetFile(name+'.pq').iter_batches(32,columns=['image','is_ai' if name=='t' else 'label']):
  for row in batch.to_pylist():
   y=int(row['is_ai']) if name=='t' else 1-row['label']
   if counts[y]>=n: continue
   b=row['image']['bytes'];key=hashlib.sha256(b).digest()
   if key in seen:continue
   img=cv2.imdecode(np.frombuffer(b,np.uint8),1)
   if img is None or min(img.shape[:2])<96:continue
   seen.add(key);counts[y]+=1
   yield img,y
   if min(counts)>=n:return
def transform(img,mode):
 if mode=='small':
  img=cv2.resize(img,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
 if mode=='jpeg':
  img=cv2.imdecode(cv2.imencode('.jpg',img,[cv2.IMWRITE_JPEG_QUALITY,65])[1],1)
 h,w=img.shape[:2];s=224/max(h,w)
 w,h=max(1,round(w*s)),max(1,round(h*s))
 x,y=(224-w)//2,(224-h)//2
 out=np.full((224,224,3),255,np.uint8)
 out[y:y+h,x:x+w]=cv2.resize(img,(w,h),interpolation=cv2.INTER_AREA)
 return out[:,:,::-1].copy()
def features(img):
 gray=img@np.array([.299,.587,.114])
 blocks=gray.reshape(28,8,28,8).transpose(0,2,1,3)
 spectral=np.abs(dctn(blocks,axes=(2,3),norm='ortho')).mean(axis=(0,1))
 return np.log1p(spectral.flatten()[1:])
X=[];Y=[]
for img,y in load('0',850):
 for mode in ('base','jpeg','small'):
  X.append(features(transform(img,mode)));Y.append(y)
scale=StandardScaler().fit(X)
clf=LogisticRegression(C=.1,max_iter=500).fit(scale.transform(X),Y)
weight=clf.coef_[0]/scale.scale_
bias=clf.intercept_[0]-weight@scale.mean_
json.dump(dict(weight=weight.tolist(),bias=bias),open('spectrum.json','w'))
print('trained',len(Y),flush=True)
def calc(y,s):
 p=s>=.8
 tn,fp,fn,tp=confusion_matrix(y,p).ravel()
 return {**{f.__name__.replace('_score',''):round(float(f(y,s if f==roc_auc_score else p,zero_division=0) if f in (precision_score,recall_score,f1_score) else f(y,s if f==roc_auc_score else p)),4) for f in [accuracy_score,precision_score,recall_score,f1_score,roc_auc_score]},'fpr':round(float(fp/(fp+tn)),4),'counts':list(map(int,[tn,fp,fn,tp]))}
results={}
for name,n,modes in [('8',500,['base','jpeg','small']),('t',400,['external'])]:
 data={m:[] for m in modes}
 for i,(img,y) in enumerate(load(name,n)):
  frames=np.array([transform(img,m) for m in modes])
  # Run each image separately, matching browser quantization.
  for m,a in zip(modes,frames):
   z=session.run(None,{'pixel_values':(a.transpose(2,0,1)[None].astype('f')/127.5-1)})[0][0]
   data[m].append([y,expit(z[0]-z[1]),expit(features(a)@weight+bias)])
  if i%100==0:print(name,i,flush=True)
 for m,rows in data.items():
  y,v,d=np.array(rows).T
  results[m]=dict(total=len(y),ai=int(sum(y)),vision=calc(y,v),spectrum=calc(y,d),blend=calc(y,(v+d)/2))
  print(m,results[m],flush=True)
 json.dump(results,open('metrics.json','w'),indent=2)
