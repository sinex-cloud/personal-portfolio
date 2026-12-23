(async()=>{
const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)];
const N=109501,secs=$$('main>section'),BASE={ahmed:0,eks:1,gcp:2,terraform:3,skills:7,contact:8};
const still=matchMedia('(prefers-reduced-motion:reduce)');
const cv=$('#gl'),gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl)return;
const VS=`@@VS@@`;
const FS=`#version 300 es
precision mediump float;in vec3 vC;in float vF;out vec4 o;
void main(){float r=length(gl_PointCoord-.5);float a=1.-smoothstep(.36,.52,r);if(a<.1)discard;o=vec4(vC*mix(1.06-r*.35,1.,vF),a);}`;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};
const pr=gl.createProgram(),v=sh(gl.VERTEX_SHADER,VS),f=sh(gl.FRAGMENT_SHADER,FS);
gl.attachShader(pr,v);gl.attachShader(pr,f);gl.transformFeedbackVaryings(pr,['oOff','oVel'],gl.INTERLEAVED_ATTRIBS);gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.error(gl.getShaderInfoLog(v)||gl.getShaderInfoLog(f)||gl.getProgramInfoLog(pr));return}
gl.useProgram(pr);
const U=new Proxy({},{get:(o,k)=>o[k]??=gl.getUniformLocation(pr,k)});
const rnd=(a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(7);
const shuffle=o=>{for(let i=N-1;i>0;i--){const j=rnd()*(i+1)|0;for(let q=0;q<3;q++){const t=o[i*3+q];o[i*3+q]=o[j*3+q];o[j*3+q]=t}}return o};

/* ---------- portrait: an error-diffusion halftone with exactly N dots ---------- */
const img=new Image();img.src='data:image/jpeg;base64,@@IMG@@';
try{await img.decode()}catch{return}
const home=new Float32Array(N*3),col=new Uint8Array(N*3);
{
 const G=768,c=Object.assign(document.createElement('canvas'),{width:G,height:G}),x=c.getContext('2d',{willReadFrequently:true});
 x.drawImage(img,0,0,G,G);const d=x.getImageData(0,0,G,G).data,w=new Float32Array(G*G),lum=k=>(d[k*4]*.3+d[k*4+1]*.6+d[k*4+2]*.1)/255;
 for(let j=0;j<G;j++)for(let i=0;i<G;i++){
  const k=j*G+i,r=d[k*4],g=d[k*4+1],b=d[k*4+2],X=i/G,Y=j/G;
  const dist=Math.hypot(r-21,g-27,b-42)/255,warm=Math.max(0,r-b)/255;
  const head=Math.hypot((X-.5)/.27,(Y-.36)/.36),sil=j/G>.6+.9*Math.abs(X-.52)*.62;
  let q=.05+dist*1.9+warm*1.2;
  const back=!sil&&b>r+7&&g>r&&b<100&&head>.62;if(back||head>1.08&&!sil)q=0;   // drop the studio backdrop
  q*=Math.min(1,Math.min(X,1-X)/.12)*Math.min(1,(1-Y)/.1);w[k]=Math.min(.95,Math.max(0,q));
 }
 let lo=0,hi=20;for(let n=0;n<40;n++){const m=(lo+hi)/2;let s=0;for(const q of w)s+=Math.min(.97,q*m);s>N?hi=m:lo=m}
 for(let k=0;k<w.length;k++)w[k]=Math.min(.97,w[k]*lo);
 const pts=[],e=w.slice();
 for(let j=0;j<G;j++){const L=j%2?-1:1;for(let n=0;n<G;n++){const i=L>0?n:G-1-n,k=j*G+i,on=e[k]>.5+.25*(rnd()-.5)&&w[k]>0,er=e[k]-(on?1:0);if(on)pts.push(k);
  if(i+L>=0&&i+L<G)e[k+L]+=er*7/16;if(j+1<G){if(i-L>=0&&i-L<G)e[k+G-L]+=er*3/16;e[k+G]+=er*5/16;if(i+L>=0&&i+L<G)e[k+G+L]+=er/16}}}
 for(let i=pts.length-1;i>0;i--){const j=rnd()*(i+1)|0;[pts[i],pts[j]]=[pts[j],pts[i]]}
 while(pts.length<N)pts.push(pts[rnd()*pts.length|0]);
 for(let n=0;n<N;n++){const k=pts[n],i=k%G,j=k/G|0,X=(i+rnd()*.7)/G,Y=(j+rnd()*.7)/G,r=d[k*4],g=d[k*4+1],b=d[k*4+2],l=(r*.3+g*.6+b*.1)/255;
  const hd=1-Math.min(1,Math.hypot((X-.5)/.3,(Y-.42)/.42)**2);
  home[n*3]=(X-.5)*2.15;home[n*3+1]=(.5-Y)*2.15-.075;home[n*3+2]=Math.sqrt(hd)*.32+l*.08-.16;
  const u=1.1;col[n*3]=Math.min(255,r*u*.95+4);col[n*3+1]=Math.min(255,g*u+4);col[n*3+2]=Math.min(255,b*u+5);}
}
const mk=(data,use=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,use);return b};
const at=(loc,b,type=gl.FLOAT,norm=false,st=0,of=0)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,type,norm,st,of)};
at(0,mk(home));at(1,mk(col),gl.UNSIGNED_BYTE,true);
let ta=mk(home,gl.DYNAMIC_DRAW),tb=mk(home,gl.DYNAMIC_DRAW),ph=[mk(new Float32Array(N*6),gl.DYNAMIC_COPY),mk(new Float32Array(N*6),gl.DYNAMIC_COPY)];
const tfb=gl.createTransformFeedback();
const bindText=()=>{at(2,ta);at(3,tb)};

/* ---------- the Earth ---------- */
const D=Math.PI/180,vec=([la,lo])=>[Math.cos(la*D)*Math.sin(lo*D),Math.sin(la*D),Math.cos(la*D)*Math.cos(lo*D)];
let earthPts;
function earth(){
 if(earthPts)return earthPts;const Wd=1440,Hd=720,c=Object.assign(document.createElement('canvas'),{width:Wd,height:Hd}),x=c.getContext('2d',{willReadFrequently:true});
 for(const r of @@WORLD@@){x.beginPath();for(let i=0;i<r.length;i+=2)x.lineTo((r[i]+180)*4,(90-r[i+1])*4);x.fill()}
 const d=x.getImageData(0,0,Wd,Hd).data,land=[],sea=[],M=268000;
 for(let i=0;i<M;i++){const y=1-2*(i+.5)/M,r=Math.sqrt(1-y*y),a=i*2.399963229728653,X=r*Math.sin(a),Z=r*Math.cos(a),lo=Math.atan2(X,Z)/D,la=Math.asin(y)/D;
  (d[((Math.min(Hd-1,(90-la)*4|0))*Wd+(((lo+180)*4|0)%Wd))*4+3]>100?land:sea).push([X,y,Z])}
 const nL=Math.min(land.length,74000),nA=21000,nT=2500,nS=N-nL-nA-nT,o=new Float32Array(N*3);let n=0;
 const put=(p,m)=>{o[n*3]=p[0]*m;o[n*3+1]=p[1]*m;o[n*3+2]=p[2]*m;n++};
 for(let i=0;i<nL;i++)put(land[i*land.length/nL|0],1);for(let i=0;i<nS;i++)put(sea[i*sea.length/nS|0],2);for(let i=0;i<nA;i++)put([0,0,1],3);while(n<N)put([0,0,1],4);
 return earthPts=shuffle(o)}
const ZONES=@@ZONES@@;
const nameOf=z=>z.split('/').pop().replace(/_/g,' ');
let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone}catch{}
const HUBS=['Europe/Paris','Europe/London','Europe/Berlin','Europe/Amsterdam','Europe/Zurich','Europe/Madrid','Europe/Stockholm','Europe/Dublin','Africa/Casablanca','Africa/Cairo','Africa/Lagos','Africa/Nairobi','Africa/Johannesburg','Asia/Dubai','Asia/Riyadh','Asia/Singapore','Asia/Tokyo','Asia/Seoul','Australia/Sydney','America/New_York','America/Toronto','America/Los_Angeles','America/Sao_Paulo','America/Montreal'].filter(z=>ZONES[z]);
const TUN=[36.8,10.18];let dest='';
const km=(a,b)=>{const p=vec(a),q=vec(b);return Math.acos(Math.max(-1,Math.min(1,p[0]*q[0]+p[1]*q[1]+p[2]*q[2])))*6371};
const arcs=new Float32Array(78);let nArc=1,gYaw=.18,gPitch=.5;
function setDest(z){
 dest=ZONES[z]&&z!='Africa/Tunis'?z:'';const L=dest?[dest]:HUBS;nArc=L.length;L.forEach((h,i)=>arcs.set(vec(ZONES[h]),i*3));
 let m=[...vec(TUN)];if(dest){const q=vec(ZONES[dest]);m=m.map((v,i)=>v*1.05+q[i])}const l=Math.hypot(...m)||1;
 gYaw=Math.atan2(m[0],m[2]);gPitch=Math.max(-.9,Math.min(.9,Math.asin(m[1]/l)))*.8;
 const n=Math.round(km(TUN,ZONES[dest]||TUN)/10)*10;
 $('#dist').textContent=dest?`Tunis to ${nameOf(dest)} is about ${n.toLocaleString('en')} km. I can work from anywhere in the world.`:'I live in Tunis, and I can work from anywhere in the world.';
 $('#city').value=dest}

/* ---------- the tools, joined by project ---------- */
const HUB=[['Amazon EKS platform',['Kubernetes','Terraform','Argo CD','Argo Rollouts','Helm','Prometheus','Grafana','PromQL','k6','GitHub Actions','AWS']],
 ['Google Cloud pipeline',['GitLab CI/CD','Docker','Ansible','Terraform','Google Cloud','FastAPI','gitleaks','Checkov','ansible-lint','Trivy']],
 ['Terraform automation',['Terraform','Google Cloud','Cloud Build','Cloud Run','GitHub Apps','BigQuery','IAM','Policy as Code','Python']],
 ['Internships',['Python','MLflow','FastAPI','Flask','Nikto','Lighthouse','Gemma']]];
const names=HUB.map(h=>h[0]),nodes=[],edges=[];
{const all=[...new Set(HUB.flatMap(h=>h[1]))],hp=i=>{const a=i*Math.PI/2;return[Math.sin(a)*.5,0,Math.cos(a)*.5]};
 HUB.forEach((h,i)=>nodes.push([...hp(i),.13]));
 const fixed={Terraform:[0,-.82,0],Python:[0,.76,0],'Google Cloud':[.6,.5,-.6],FastAPI:[-.3,.62,-.2]},count={},total={};
 all.forEach(t=>{const o=HUB.map((h,i)=>h[1].includes(t)?i:-1).filter(i=>i>=0);if(o.length<2)total[o[0]]=(total[o[0]]||0)+1});
 all.forEach(t=>{const o=HUB.map((h,i)=>h[1].includes(t)?i:-1).filter(i=>i>=0);let p=fixed[t];
  if(!p){const h=o[0],i=count[h]=(count[h]||0)+1,m=total[h],top=[90,14,14,48][h],R1=Math.ceil(m/2),right=i<=R1,q=right?(R1>1?(i-1)/(R1-1):.5):(m-R1>1?(m-i)/(m-R1-1):.5),lim=h?top:74,g=(-58+q*(lim+58))*Math.PI/180,a=right?g:Math.PI-g,r=h?.6:(i%2?.64:.53),ya=h*Math.PI/2,u=Math.cos(a)*r*1.12,w=Math.sin(a)*r*.98,out=.78-r*.25;p=[Math.sin(ya)*out+Math.cos(ya)*u,w,Math.cos(ya)*out-Math.sin(ya)*u]}
  names.push(t);nodes.push([...p,o.length>1?.075:.058]);o.forEach(h=>edges.push([h,nodes.length-1]))})}
let hub=0;const act=new Float32Array(44),actTo=new Float32Array(44);
const setHub=i=>{hub=i;ps(i);actTo.fill(0);actTo[i]=1;edges.forEach(([h,t])=>{if(h==i)actTo[t]=1});$('#where').textContent=HUB[i][1].join(', ')};

await Promise.race([document.fonts.load('700 80px "Host Grotesk"'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});

/* ---------- state ---------- */
let W,H,asp,small,cur=-1,A=0,B=0,mix=1,intro=still.matches?1:0,T=0,last=0,live=false,quality=2,slow=0;
let kind=0,tau=-1e4,share0=0,logged=0,load=1/6,loadTo=1/6,loadFrom=1/6,loadT=9,pipe=0,pipeOn=false,gateT=0,gateOn=false,slam=-1,job=0,jobT=0;
const ptr={x:9,y:9,tx:9,ty:9,p:0,tp:0,vx:0,vy:0,lx:0,ly:0},shock={x:0,y:0,t:-1},turn={y:0,x:0,vy:0,vx:0},hubYaw={v:0};
const DRILL={
 bad:{h:'A bad release stops itself in 90 seconds',k:1,load:.6,s:[[0,'0 s','New version gets 20% of traffic'],[60,'60 s','New version gets 50%'],[60,'60 s','Check 1 failed: 48.8% errors, limit 2%',1],[90,'90 s','Check 2 failed: 46.8% errors',1],[90,'90 s','Release aborted, no person involved',1],[96,'~96 s','All traffic back on the stable version']]},
 good:{h:'A good release goes live after three checks',k:2,load:.6,s:[[0,'0 s','New version gets 20% of traffic'],[60,'60 s','New version gets 50%'],[60,'60 s','Check 1 passed'],[90,'90 s','Check 2 passed'],[120,'120 s','Check 3 passed'],[122,'122 s','Promoted: all traffic on the new version']]},
 spike:{h:'Six times the traffic, zero failed requests',k:3,load:1,s:[[0,'0 s','Traffic goes from 50 to 300 requests a second'],[38,'38 s','The autoscaler starts adding pods'],[104,'104 s','All 6 pods are Ready, up from 2'],[112,'0','failed requests out of 109,501']]},
 kill:{h:'A machine dies, a new pod is ready in 33 seconds',k:4,load:.6,s:[[0,'0 s','One of the two machines is terminated',1],[14,'0.97%','of all requests failed before traffic moved',1],[33,'33 s','A replacement pod is Ready on the other machine'],[97,'97 s','A new machine is Ready']]}};
const VIEW=[[0,0],[-.36,.2],[0,.12],[-.22,.1],[.5,.34],[0,.05],[.5,.2],[0,.1],[0,0]];
const BG=['#151b2a','#0d1f2d','#191b38','#241a20','#101d36','#1f1822','#0f2327','#1a1b2b','#081830'];
function view(s){const c=still.matches?0:1,px=ptr.p*(ptr.x/asp||0)*c,py=ptr.p*(ptr.y||0)*c,b=VIEW[s];
 if(s==0)return[-px*.1+Math.max(-.22,Math.min(.22,turn.y)),-py*.05+Math.max(-.12,Math.min(.12,turn.x))];
 const sway=c*Math.sin(T*.22);
 if(s==7)return[hubYaw.v+turn.y+sway*.12-px*.12,b[1]+turn.x-py*.08];
 if(s==8)return[gYaw+turn.y+sway*.05-px*.06,gPitch+turn.x];
 return[b[0]+turn.y-px*.12+sway*(s==2?.02:.07),b[1]+turn.x-py*.07]}
const spin=(p,a)=>{let[x,y,z]=p,c=Math.cos(a[0]),s=Math.sin(a[0]);[x,z]=[x*c-z*s,x*s+z*c];c=Math.cos(a[1]);s=Math.sin(a[1]);[y,z]=[y*c-z*s,y*s+z*c];return[x,y,z]};
let FA=[0,0,1],FB=FA,VA=[0,0],VB=[0,0];
const project=p=>{const q=spin(p,VB),z=q[2]*FB[2],k=3.6/(3.6-z);return[((q[0]*FB[2]+FB[0])*k/asp+1)/2*W,(1-(q[1]*FB[2]+FB[1])*k)/2*H,q[2]]};
function resize(){W=innerWidth;H=innerHeight;asp=W/H;small=W<=820||asp<=1;const r=Math.min(devicePixelRatio||1,quality);cv.width=W*r;cv.height=H*r;gl.viewport(0,0,cv.width,cv.height)}
const BOX=[[1,1],[2.85,2.44],[2.5,2.2],[2.5,2.56],[2.62,2.36],[2.2,2.05],[2.7,1.95],[2.0,1.95],[2.12,2.08]]; // width and height of each scene
const fit=(s,sec)=>{
 if(small){const w=2*asp*(s==7?.86:1);if(s==0)return[0,.34,Math.min(1.25*w/1.5,.82)];
  const top=66,bot=Math.max(top+90,$('.panel',secs[sec]).getBoundingClientRect().top-4),h=(bot-top)/H*2;return[0,1-(top+bot)/H,Math.min(w/BOX[s][0]*1.04,h/BOX[s][1],1)]}
 if(s==0)return[asp*.3,-.06,.95];
 const w=2*asp*.655,k=Math.min(w/BOX[s][0],1.92/BOX[s][1]);return[asp*(s==8?.36:.335),s==1?-.09:-.05,k]};

/* ---------- labels ---------- */
const tag=(s,p,t,when,cls='')=>{const e=document.createElement('span');e.className='tag '+cls;e.textContent=t;$('#tags').append(e);return{s,p,when,e}};
const TAGS=[tag(1,[-.8,.5,.3],'109,501 requests',()=>loadTo<1),tag(1,[.56,.3,0],'Load balancer',()=>true),tag(1,[-.62,-.98,.3],'Machine 1',()=>true),tag(1,[.62,-.98,.3],'Machine 2',()=>kind!=4||tau<3||tau>97),
 ...[-.62,.62].map(x=>tag(1,[x,-.33,.18],'New',()=>(x<0||!small)&&(kind==1&&tau>3&&tau<98||kind==2&&tau>3),'warm')),...[-.24,.24].map(x=>tag(1,[x,-.33,.18],'Stable',()=>(x<0||!small)&&(kind==1||kind==2&&tau<126),'pill')),tag(1,[-.62,-.33,.18],'Replacement',()=>kind==4&&tau>34,'pill'),
 tag(2,[-.6,-1,.25],'delivery-web-1',()=>pipe>84,'hub'),tag(2,[.6,-1,.25],'delivery-web-2',()=>pipe>85,'hub'),
 tag(3,[0,-.52,.2],'Waiting for your approval',()=>!gateOn&&(slam<0||slam>5),'hub'),tag(3,[0,-.52,.2],'roles/owner blocked',()=>slam>.3&&slam<=5,'red'),
 tag(3,[-.4,.05,.1],'Cloud Storage',()=>gateT>.93,'hub'),tag(3,[.4,.05,.1],'IAM',()=>gateT>.93,'hub'),tag(3,[-.4,-.67,.3],'BigQuery',()=>gateT>.93,'hub'),tag(3,[.4,-.67,.3],'Cloud Run',()=>gateT>.93,'hub'),
 tag(4,[0,.9,0],'Gemma, fine-tuned',()=>jobT>10,'hub'),tag(4,[0,1.04,0],'Gemma, before training',()=>jobT<4.5),tag(4,[-.3,-.42,.5],'Error goes down',()=>jobT>3),
 tag(5,[-.55,.74,.6],'No HSTS header',()=>true,'red'),tag(5,[.54,.78,.6],'No CSP header',()=>true,'red'),tag(5,[-.44,-.68,.7],'Cookies without HttpOnly',()=>true,'red'),tag(5,[.56,-.62,.6],'Server details exposed',()=>true,'red'),
 tag(6,[-.75,.78,.2],'Past days',()=>true),tag(6,[.62,.72,.2],'Possible futures',()=>true),tag(6,[-.7,-.72,.35],'What the model predicted',()=>true,'warm'),
 ...nodes.map((n,i)=>Object.assign(tag(7,n,names[i],()=>actTo[i]>0&&(i>3||!small),i<4?'hub':''),{ball:n[3]})),
 tag(8,vec(TUN).map(v=>v*.93),'Tunis',()=>true,'hub'),tag(8,()=>vec(ZONES[dest]||TUN).map(v=>v*.95),'',()=>dest,'hub')];
const cityTag=TAGS.at(-1);

// every label takes the first free spot around its point, and keeps it while it stays free
const SPOTS=[[0,-1],[0,1],[1,0],[-1,0],[.8,-1],[-.8,-1],[.8,1],[-.8,1],[0,-2],[0,2],[1.1,-1.6],[-1.1,-1.6],[1.1,1.6],[-1.1,1.6]],FREE=[[0,0],...SPOTS];
function labels(dt){
 const top=(small?72:64),bot=small?$('.panel',secs[cur]).getBoundingClientRect().top-2:H-4,foot=small?0:$('#plain').getBoundingClientRect(),taken=foot?[[foot.left-6,foot.top-2,foot.right+6,foot.bottom]]:[],balls=[],list=[];
 for(const t of TAGS){let on=B==t.s&&mix>.82&&!!t.when();if(on){t.at=project(typeof t.p=='function'?t.p():t.p);if(t.s==8&&t.at[2]<.1)on=false}
  if(on){t.w??=t.e.offsetWidth/2;t.h??=t.e.offsetHeight/2;list.push(t);if(t.ball){t.r=t.ball*FB[2]*3.6/(3.6-t.at[2]*FB[2])*H/2;balls.push([t.at[0]-t.r*.8,t.at[1]-t.r*.8,t.at[0]+t.r*.8,t.at[1]+t.r*.8])}}else t.spot=undefined;
  t.e.classList.toggle('on',on)}
 const hits=(a,o)=>Math.max(0,Math.min(a[2],o[2])-Math.max(a[0],o[0]))*Math.max(0,Math.min(a[3],o[3])-Math.max(a[1],o[1]));
 const hubAt=B==7&&project(nodes[hub]),spokes=[];if(hubAt)for(const t of list)if(t.ball&&t.ball<.1)for(let k=2;k<10;k++){const x=hubAt[0]+(t.at[0]-hubAt[0])*k/10,y=hubAt[1]+(t.at[1]-hubAt[1])*k/10;spokes.push([x-5,y-5,x+5,y+5])}
 for(const t of list){const S=t.ball?SPOTS:FREE,g=t.ball?t.r+3:3;let best=null;
  const vx=t.at[0]<hubAt?.[0]?-1:1,vy=t.at[1]<hubAt?.[1]?-1:1,order=t.spot===undefined?[...S.keys()]:[t.spot,...S.keys()];
  for(const i of order){const[u,v]=S[i],hw=t.w+3,hh=t.h+1;
   let x=t.at[0]+u*(t.w+g)*(t.ball||!u?1:1),y=t.at[1]+v*(t.h+(t.ball?t.r+1:t.h));
   x=Math.max(hw+4,Math.min(W-hw-4,x));y=Math.max(top+hh,Math.min(bot-hh,y));
   const a=[x-hw,y-hh,x+hw,y+hh];let cost=0;for(const o of taken)cost+=hits(a,o)*20;const clash=cost>0;for(const o of balls)cost+=hits(a,o)*2;if(t.ball<.1){for(const o of spokes)cost+=hits(a,o);cost+=(u*vx<0?60:0)+(v*vy<0?60:0)+(i==t.spot?-8:0)+Math.hypot(x-t.at[0],(y-t.at[1])*2)*.4;const me=Math.hypot(x-t.at[0],y-t.at[1]);if(list.some(q=>q!=t&&q.ball&&Math.hypot(x-q.at[0],y-q.at[1])<me))cost+=250}
   if(!best||cost<best.cost-1)best={i,a,x,y,cost,clash};if(cost<1)break}
  if(best.clash&&!t.ball){t.e.classList.remove('on');continue} // no room on this screen: leave it out
  taken.push(best.a);const X=best.x-t.at[0],Y=best.y-t.at[1],k=t.spot===undefined?1:1-Math.exp(-dt*9);t.ox=(t.ox??X)+(X-(t.ox??X))*k;t.oy=(t.oy??Y)+(Y-(t.oy??Y))*k;t.spot=best.i;
  t.e.style.transform=`translate(${t.at[0]+t.ox}px,${t.at[1]+t.oy}px) translate(-50%,-50%)`}}

/* ---------- actions ---------- */
const sceneOf=()=>secs[cur].id=='experience'?4+job:BASE[secs[cur].id];
function setText(s){const d=s==8?earth():null;if(d){gl.bindBuffer(gl.ARRAY_BUFFER,tb);gl.bufferSubData(gl.ARRAY_BUFFER,0,d)}}
function morph(s,cut){jobT=0;A=cut?s:B;[ta,tb]=[tb,ta];FA=FB;VA=VB;B=s;turn.x=turn.y=turn.vx=turn.vy=0;setText(s);bindText();FB=fit(s,cur);if(cut)FA=FB;mix=cut||still.matches?1:0;document.documentElement.style.setProperty('--bg',BG[s])}
function drill(n){const d=DRILL[n];share0=kind==2&&tau>122?1:0;kind=d.k;tau=0;logged=0;if(loadTo!=d.load){loadFrom=loadTo;loadTo=d.load;loadT=0}$('.log').innerHTML='';$('#eks h2').textContent=d.h;$$('[data-run]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.run==n)})}
function pushRun(){pipe=0;pipeOn=true}
function gate(on){gateOn=on;slam=-1;if(!on||still.matches)gateT=on?1:0;$('#approve').textContent=on?'Reset':'Approve';$('#gate').textContent=on?'Approved. Terraform is applying the change.':'Policy checks passed. Risk level: low.';$('#gate').classList.remove('bad')}
function showJob(i,m=true){job=i;pj(i);$('#job').replaceChildren(jobs[i].cloneNode(true));if(m)morph(4+i)}
function go(i,sub=0){
 i=Math.max(0,Math.min(secs.length-1,i));if(i==cur)return;
 const first=cur<0;cur=i;const id=secs[i].id;
 secs.forEach((s,n)=>{s.classList.toggle('on',n==i);s.inert=n!=i});
 $$('header nav a').forEach((a,n)=>n==i?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 $('.phone select').value=id;$('#next').textContent=i==secs.length-1?'Start':'Next';
 if(location.hash!='#'+id)try{history.replaceState(null,'','#'+id)}catch{}
 clearTimeout(go.t);
 if(id=='experience')showJob(sub,false);if(id=='skills'){setHub(sub);hubYaw.v=sub*Math.PI/2}
 if(id=='eks'){kind=0;tau=-1e4;loadFrom=loadTo=load=1/6;loadT=9;$('.log').innerHTML='';$('#eks h2').textContent=DRILL.bad.h;$$('[data-run]').forEach(b=>b.setAttribute('aria-pressed',false));go.t=setTimeout(()=>cur==i&&!kind&&drill('bad'),still.matches?300:2600)}
 if(id=='gcp'){pipe=0;pipeOn=false;go.t=setTimeout(()=>cur==i&&pushRun(),still.matches?300:3000)}
 if(id=='terraform')gate(false);
 if(id=='contact'&&!setDest.done){setDest.done=1;setDest(tz)}
 if(first&&BASE[id]!==0)intro=1;
 morph(sceneOf(),first)}
const step=d=>{const id=secs[cur].id;
 if(id=='experience'&&jobs[job+d])return showJob(job+d);if(id=='skills'&&HUB[hub+d]){turn.x=turn.y=turn.vx=turn.vy=0;return setHub(hub+d)}
 go(cur+d,d<0?(secs[cur-1]?.id=='skills'?HUB.length:jobs.length)-1:0)};

/* pickers */
const jobs=$$('#joblist article');
const picker=(box,list,cb)=>{list.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>cb(i);box.append(b)});return i=>[...box.children].forEach((b,n)=>b.setAttribute('aria-pressed',n==i))};
const pj=picker($('#jobs'),jobs.map(j=>j.dataset.word),i=>i!=job&&showJob(i));
const ps=picker($('#words'),HUB.map(h=>h[0]),i=>{setHub(i);turn.x=turn.y=turn.vx=turn.vy=0});
showJob(0,false);setHub(0);act.set(actTo);
[['','Everywhere'],...[...new Set([...HUBS,...(ZONES[tz]&&tz!='Africa/Tunis'?[tz]:[])])].map(z=>[z,nameOf(z)]).sort((a,b)=>a[1].localeCompare(b[1]))].forEach(([v,t])=>$('#city').append(new Option(t,v)));
$('#city').onchange=e=>{setDest(e.target.value);turn.x=turn.y=turn.vx=turn.vy=0};

/* navigation */
secs.forEach(s=>{const a=document.createElement('a');a.href='#'+s.id;a.textContent=s.dataset.name;$('header nav').append(a);$('.phone select').append(new Option(s.dataset.name,s.id))});
const idx=()=>Math.max(0,secs.findIndex(s=>'#'+s.id==location.hash));
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||!live)return;const i=secs.findIndex(s=>'#'+s.id==a.getAttribute('href'));if(i>=0){e.preventDefault();go(i)}});
addEventListener('hashchange',()=>live&&go(idx()));
$('.phone select').onchange=e=>go(secs.findIndex(s=>s.id==e.target.value));
$('#next').onclick=()=>cur==secs.length-1?go(0):step(1);
const dlg=$('#dlg');let lock={at:0,go:-1e4};
const canScroll=(t,dy)=>{const p=t.closest?.('.panel');return p&&p.scrollHeight>p.clientHeight+2&&(dy>0?p.scrollTop+p.clientHeight<p.scrollHeight-2:p.scrollTop>2)};
addEventListener('wheel',e=>{if(!live||dlg.open||e.ctrlKey)return;const n=performance.now(),q=n-lock.at<160;lock={at:n,go:lock.go};if(canScroll(e.target,e.deltaY))return;if(q&&n-lock.go<1500||n-lock.go<900||Math.abs(e.deltaY)<4)return;lock.go=n;step(Math.sign(e.deltaY))},{passive:true});
addEventListener('keydown',e=>{if(!live||dlg.open||e.target.matches('select,input')||e.altKey||e.ctrlKey||e.metaKey)return;const d={ArrowDown:1,ArrowRight:1,PageDown:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}[e.key];if(d){e.preventDefault();step(d)}else if(e.key=='Home')go(0);else if(e.key=='End')go(secs.length-1)});

/* pointer: move to stir, press for a wave, drag to turn */
const free=t=>!t.closest?.('.panel,header,footer,dialog,a,button');
function aim(x,y,p){ptr.tx=(x/W*2-1)*asp;ptr.ty=1-y/H*2;if(ptr.p<.02){ptr.x=ptr.lx=ptr.tx;ptr.y=ptr.ly=ptr.ty}ptr.tp=p}
const wave=(x,y)=>{if(still.matches)return;shock.x=(x/W*2-1)*asp;shock.y=1-y/H*2;shock.t=0};
let t0=null,drag=null;
addEventListener('touchstart',e=>{const t=e.touches[0];t0={x:t.clientX,y:t.clientY,lx:t.clientX,ly:t.clientY,p:e.target.closest?.('.panel'),f:free(e.target)};if(t0.f)aim(t.clientX,t.clientY,1)},{passive:true});
addEventListener('touchmove',e=>{if(!live||!t0)return;const t=e.touches[0],dy=t0.ly-t.clientY,dx=t.clientX-t0.lx;t0.ly=t.clientY;t0.lx=t.clientX;
 if(t0.p&&canScroll(t0.p,dy)){t0.p.scrollTop+=dy;t0.s=1}else if(t0.f&&(t0.r||Math.abs(t.clientX-t0.x)>14&&Math.abs(t.clientX-t0.x)>Math.abs(t.clientY-t0.y))){t0.r=1;turn.vy=-dx*.007;turn.y+=turn.vy}if(t0.f)aim(t.clientX,t.clientY,1)},{passive:true});
addEventListener('touchend',e=>{ptr.tp=0;const s=t0;t0=null;if(!live||!s||dlg.open||s.s||s.r)return;const t=e.changedTouches[0],dy=s.y-t.clientY,dx=s.x-t.clientX;if(Math.abs(dy)>50&&Math.abs(dy)>Math.abs(dx))step(Math.sign(dy));else if(s.f&&Math.hypot(dx,dy)<10)wave(t.clientX,t.clientY)},{passive:true});
addEventListener('pointerdown',e=>{if(e.pointerType=='mouse'&&e.button==0&&live&&!dlg.open&&free(e.target))drag={x:e.clientX,y:e.clientY,d:0}});
addEventListener('pointermove',e=>{if(e.pointerType!='mouse'||!live)return;aim(e.clientX,e.clientY,1);if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(dx)+Math.abs(dy);if(drag.d>6){document.body.classList.add('drag');turn.vy=-dx*.005;turn.vx=dy*.003;turn.y+=turn.vy;turn.x=Math.max(-.7,Math.min(.7,turn.x+turn.vx))}}});
addEventListener('pointerup',e=>{if(drag&&drag.d<=6)wave(e.clientX,e.clientY);drag=null;document.body.classList.remove('drag')});
document.documentElement.addEventListener('pointerleave',()=>ptr.tp=0);

/* controls */
$$('[data-run]').forEach(b=>b.onclick=()=>{clearTimeout(go.t);drill(b.dataset.run)});
$('#push').onclick=()=>{clearTimeout(go.t);pushRun()};
$('#approve').onclick=()=>gate(!gateOn);
$('#risky').onclick=()=>{if(gateOn)gate(false);slam=0;$('#gate').textContent='Blocked. This one grants roles/owner, and the policy checks stop it.';$('#gate').classList.add('bad')};
$('#copy').onclick=async e=>{const b=e.target;try{await navigator.clipboard.writeText('ahmed.brini@medtech.tn');b.textContent='Copied'}catch{b.textContent='Select it and copy'}setTimeout(()=>b.textContent='Copy',2000)};
let from;$$('[data-more]').forEach(b=>b.onclick=()=>{from=b.closest('section');$('#dt').textContent=from.dataset.name;$('#slot').append($('.more',from));dlg.showModal();dlg.scrollTop=0});
$('#close').onclick=()=>dlg.close();dlg.onclick=e=>e.target==dlg&&dlg.close();dlg.onclose=()=>from.append($('.more',$('#slot')));
function mode(on){live=on;document.body.classList.toggle('live',on);$('#plain').textContent=on?'Read as a plain page':'Back to the points';if(on){resize();const i=cur<0?idx():cur;cur=-1;go(i);last=0;requestAnimationFrame(frame)}else{document.documentElement.style.setProperty('--bg',BG[0]);secs.forEach(s=>s.inert=false);scrollTo(0,0)}}
$('#plain').hidden=false;$('#plain').onclick=()=>mode(!live);
addEventListener('resize',()=>{if(live){resize();FB=fit(B,cur)}});
cv.addEventListener('webglcontextlost',()=>{mode(false);$('#plain').hidden=true});

/* ---------- frame ---------- */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),bg=hex(BG[0]);
gl.enable(gl.DEPTH_TEST);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
const nodeU=new Float32Array(176);nodes.forEach((n,i)=>nodeU.set(n,i*4));const edgeU=new Float32Array(104);edges.forEach((e,i)=>edgeU.set(e,i*2));
gl.uniform4fv(U['uNode[0]'],nodeU);gl.uniform2fv(U['uEdge[0]'],edgeU);gl.uniform1i(U.uNN,nodes.length);gl.uniform1i(U.uNE,edges.length);
let counted='';
function frame(now){
 if(!live)return;requestAnimationFrame(frame);
 const raw=last?(now-last)/1000:0,dt=Math.min(.05,raw),calm=still.matches;last=now;
 if(!calm)T+=dt;
 if(raw>.026&&raw<.2){if(++slow>70&&quality>1){quality-=.5;slow=0;resize()}}else slow=Math.max(0,slow-1.5); // lower the resolution on slow devices
 intro=Math.min(1,intro+dt/(cur&&B?.9:4.6));mix=Math.min(1,mix+dt/2.1);load+=(loadTo-load)*(1-Math.exp(-dt*2.2));loadT+=calm?9:dt;
 const n=Math.round(N*Math.max(0,Math.min(1,(intro-.3)/.62))).toLocaleString('en');if(n!=counted)$('#count').textContent=counted=n;
 if(kind){tau+=dt*10;const L=DRILL[['','bad','good','spike','kill'][kind]].s;while(logged<L.length&&tau>=L[logged][0]){const[,t,x,b]=L[logged++],li=document.createElement('li');li.innerHTML=`<span>${t}</span><span${b?' class=bad':''}>${x}</span>`;$('.log').append(li)}}
 if(pipeOn){pipe+=dt*6;if(pipe>=102){pipe=102;pipeOn=false}}
 if(gateOn&&gateT<1){gateT=Math.min(1,gateT+dt/3.4);if(gateT==1)$('#gate').textContent='Applied, because you said yes.'}
 if(slam>=0)slam+=dt;jobT=calm?99:jobT+dt*(mix<.7?0:1);if(shock.t>=0&&(shock.t+=dt)>2.5)shock.t=-1;
 if(secs[cur].id=='gcp')[[0,16.7],[16.7,30.9],[47.6,36.5]].forEach(([s,d],i)=>{const li=$$('.steps li')[i],p=Math.max(0,Math.min(1,(pipe-s)/d));li.style.setProperty('--p',p);li.classList.toggle('on',p>0)});
 // pointer, turning and light
 const k=1-Math.exp(-dt*14);ptr.x+=(ptr.tx-ptr.x)*k;ptr.y+=(ptr.ty-ptr.y)*k;ptr.p+=((calm?0:ptr.tp)-ptr.p)*k*.5;
 if(dt){const c=v=>Math.max(-6,Math.min(6,v));ptr.vx+=(c((ptr.x-ptr.lx)/dt)-ptr.vx)*.4;ptr.vy+=(c((ptr.y-ptr.ly)/dt)-ptr.vy)*.4}ptr.lx=ptr.x;ptr.ly=ptr.y;
 if(!drag&&!t0?.r){turn.y+=turn.vy;turn.vy*=.94;turn.vx*=.9;if(B==0){turn.y*=.95;turn.x*=.95}else turn.x*=.985}
 if(B==7){const to=hub*Math.PI/2,d=Math.atan2(Math.sin(to-hubYaw.v),Math.cos(to-hubYaw.v));hubYaw.v+=calm?d:d*(1-Math.exp(-dt*3))}
 for(let i=0;i<44;i++)act[i]+=(actTo[i]-act[i])*(1-Math.exp(-dt*4));
 VB=view(B);
 const want=hex(BG[B]);for(let i=0;i<3;i++)bg[i]+=(want[i]-bg[i])*(calm?1:1-Math.exp(-dt*2.6));gl.clearColor(...bg,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const lp=ptr.p;const lx=FB[0]+(-.9*(1-lp)+lp*(ptr.x-FB[0])),ly=.8*(1-lp)+lp*ptr.y;
 gl.uniform1i(U.uA,A);gl.uniform1i(U.uB,B);gl.uniform1f(U.uM,mix);gl.uniform1f(U.uT,T+40);gl.uniform1f(U.uDt,Math.min(dt,.033));gl.uniform1f(U.uAsp,asp);
 gl.uniform1f(U.uPx,Math.max(1.35,H/900*(small?1.75:2))*(cv.width/W));gl.uniform1f(U.uCalm,calm?1:0);
 gl.uniform1f(U.uTau,tau);gl.uniform1f(U.uShare0,share0);gl.uniform1i(U.uKind,kind);gl.uniform1f(U.uLoad,load);gl.uniform3f(U.uLF,loadFrom,loadTo,loadT);gl.uniform1f(U.uGate,gateT*1.05);gl.uniform1f(U.uSlam,slam);gl.uniform1f(U.uPipe,pipe);gl.uniform1f(U.uIntro,intro);gl.uniform1f(U.uJob,jobT);
 gl.uniform3fv(U.uFA,FA);gl.uniform3fv(U.uFB,FB);gl.uniform2fv(U.uVA,VA);gl.uniform2fv(U.uVB,VB);
 gl.uniform2f(U.uPtr,ptr.x,ptr.y);gl.uniform2f(U.uPV,ptr.vx,ptr.vy);gl.uniform1f(U.uPush,ptr.p);gl.uniform3f(U.uShock,shock.x,shock.y,shock.t);gl.uniform3f(U.uLight,lx,ly,1.15);
 if(B==8||A==8){const d=new Date(),h=d.getUTCHours()+d.getUTCMinutes()/60,day=(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/864e5;gl.uniform3fv(U.uSun,vec([-23.44*Math.cos((day+10)*2*Math.PI/365),(12-h)*15]))}
 gl.uniform3fv(U['uArc[0]'],arcs);gl.uniform1i(U.uNArc,nArc);gl.uniform1fv(U['uAct[0]'],act);
 // draw, and keep each point's new offset and speed for the next frame
 at(4,ph[0],gl.FLOAT,false,24,0);at(5,ph[0],gl.FLOAT,false,24,12);gl.bindBuffer(gl.ARRAY_BUFFER,null);
 gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,tfb);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,ph[1]);
 gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,N);gl.endTransformFeedback();gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);ph.reverse();
 if(dest&&cityTag.d!=dest){cityTag.d=dest;cityTag.e.textContent=nameOf(dest);cityTag.w=undefined}
 labels(dt);
}
window.__p={get s(){return{cur,B,mix,intro,tau,kind,pipe,gateT,slam,job,hub,dest,quality,N}},setDest,setHub};
mode(true);
})().finally(()=>document.documentElement.classList.remove('boot'));
