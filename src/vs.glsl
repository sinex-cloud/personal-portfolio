#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec3 aHome;layout(location=1) in vec3 aCol;
layout(location=2) in vec3 aTA;layout(location=3) in vec3 aTB;
layout(location=4) in vec3 aOff;layout(location=5) in vec3 aVel;layout(location=6) in vec3 aNor;
uniform int uA,uB,uKind,uNArc,uNN,uNE;
uniform float uM,uT,uDt,uAsp,uPx,uTau,uShare0,uLoad,uGate,uSlam,uPipe,uIntro,uPush,uCalm,uJob;
uniform vec3 uFA,uFB,uLight,uShock,uSun;uniform vec2 uPtr,uPV,uVA,uVB;
uniform vec3 uArc[26];uniform vec4 uNode[44];uniform float uAct[44];uniform vec2 uEdge[52];
out vec3 vC;out vec3 oOff;out float vF;out vec3 oVel;
const float PI=3.14159265;
const vec3 COOL=vec3(.80,.87,.96),WARM=vec3(.97,.67,.42),RED=vec3(1.,.33,.27),DIM=vec3(.34,.42,.56);
vec3 gN;float gK,gFog;
uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}
float R(int k){return float(pcg(uint(gl_VertexID)*31u+uint(k)*977u))/4294967296.;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 sp(vec3 p,vec2 a){p.xz=rot(a.x)*p.xz;p.yz=rot(a.y)*p.yz;return p;}
float ease(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
vec3 ball(float a,float b){float z=a*2.-1.,r=sqrt(max(0.,1.-z*z)),t=b*2.*PI;return vec3(r*cos(t),z,r*sin(t));}

/* 0. the portrait: the photo's own light and colours, nothing re-lit */
vec3 face(out vec3 c,out float s){
  vec3 p=aHome;c=aCol;gN=vec3(0.,0.,1.);gK=0.;gFog=0.;
  p.z+=.012*sin(uT*.7+p.x*5.+p.y*3.);
  s=.92+.3*R(3);return p;
}

vec3 box(vec3 h,out vec3 n){
  vec3 q=vec3(R(3),R(4),R(5))*2.-1.;float A=h.y*h.z,B=h.x*h.z,C=h.x*h.y,w=R(6)*(A+B+C),g=R(7)<.5?-1.:1.;
  if(w<A){q.x=g;n=vec3(g,0.,0.);}else if(w<A+B){q.y=g;n=vec3(0.,g,0.);}else{q.z=g;n=vec3(0.,0.,g);}
  return q*h;
}

/* 1. a cloud of requests pours through the load balancer into pods on two machines
   uKind: 1 bad release, 2 good release, 3 traffic spike, 4 machine terminated. Times are the measured ones. */
const float FLOOR=-.92,TOP=-.56;const vec3 POD=vec3(.155,.44,.17);uniform vec3 uLF;
float share(float t){
  if(t<0.)return uShare0;
  if(uKind==1)return t<60.?.2:t<92.?.5:0.;
  if(uKind==2)return t<60.?.2:t<122.?.5:1.;
  return 0.;
}
vec3 slot(int i){float g=i%2==0?-1.:1.;int r=i/2;return vec3(g*(r==0?.24:r==1?.62:1.),TOP,0.);}
int pods(float t){return t<38.?2:t<70.?3:t<100.?5:6;}
float grown(int i){ // 0 to 1: is a pod standing in this place
  if(i<2){if(uKind==2)return 1.-ease((uTau-126.)/9.);return 1.;}
  if(uKind==1&&i<4)return ease((uTau+2.)/6.)*(1.-ease((uTau-96.)/9.));
  if(uKind==2&&i<4)return ease((uTau+2.)/6.);
  if(uKind==3)return ease((uTau-(i==2?33.:i==5?95.:65.))/7.);
  if(uKind==4&&i==2)return ease((uTau-26.)/7.);
  return 0.;
}
vec3 wreck(vec3 p,float t,out float k){k=clamp((t-R(25)*4.)/17.,0.,1.);vec3 d=ball(R(27),R(28));vec3 q=p+d*vec3(.75,.55,.75)*k;q.y+=.25*k-1.3*k*k;q.y=max(q.y,FLOOR+.015*R(29));return q;}
vec3 eks(out vec3 c,out float s){
  gK=.7;gFog=.8;s=1.2;gN=vec3(0.,1.,0.);vec3 p;float w=R(20);
  const vec3 RING=vec3(0.,.3,0.);bool dead=uKind==4&&uTau>=0.;
  if(w<.15){ // two machines
    int m=R(21)<.5?0:1;vec3 h=vec3(.585,.15,.3);p=box(h,gN);c=vec3(.52,.64,.78)*mix(.85,1.1,R(23));s=1.35;
    if(gN.z>.5){float u=p.x/h.x,y=p.y/h.y; // front panel: vents and lights
      if(u<.62){float q=(floor((y*.5+.5)*6.)+.3+.4*R(22))/6.;p.y=(q*2.-1.)*h.y*.86;}
      else if(R(24)<.5){float q=(floor(R(22)*4.)+.5)/4.;p=vec3((.7+.12*floor(R(26)*2.+.0)+.02*(R(29)-.5))*h.x,(q*2.-1.)*h.y*.7+.008*(R(28)-.5),h.z+.004);c=fract(q*2.+uT*.35+float(m)*.4)<.55?WARM:COOL;gK=0.;s=1.5;}}
    p+=vec3(m==0?-.62:.62,TOP-h.y-.004,0.);
    if(m==1&&dead){float k;vec3 q=wreck(p,uTau,k);float back=ease((uTau-86.-R(26)*6.)/9.);
      p=mix(q,p+vec3(0.,(1.-back)*.6,0.),step(.001,back));c=mix(mix(c,RED,.8*k*(1.-smoothstep(.6,1.,k))),c,back);s*=mix(1.-.7*smoothstep(.5,1.,k),1.,back);gK*=1.-k*(1.-back);}
    return p;
  }
  if(w<.185){float a=R(21)*2.*PI,b=R(22)*2.*PI;gN=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b));c=vec3(.95,.97,1.);s=1.3;return RING+vec3(cos(a),0.,sin(a))*.29+gN*.036;}
  if(w<.205){float n=12.;vec2 q=vec2(R(21),R(22))-.5;if(R(23)<.5)q.x=(floor(R(21)*n)+.5)/n-.5;else q.y=(floor(R(22)*n)+.5)/n-.5;gK=0.;c=DIM*.6;s=.85;return vec3(q.x*2.9,FLOOR-.01,q.y*1.9);}
  if(w<.3){ // the pods: ribbed boxes
    int i=int(R(21)*6.);float g=grown(i);bool can=(uKind==1||uKind==2)&&(i==2||i==3);
    p=box(vec3(POD.x,POD.y*.5,POD.z),gN);float a=gN.x!=0.?p.z:p.x;c=(can?WARM:vec3(.72,.82,.95))*(abs(gN.y)>.5?1.05:.72+.28*sin(a*150.));
    vec3 q=abs(p)/vec3(POD.x,POD.y*.5,POD.z);if(q.x+q.y+q.z-min(q.x,min(q.y,q.z))>1.93)c=can?vec3(1.,.86,.7):vec3(1.);
    p.y=(p.y+POD.y*.5)*g;p+=slot(i);s=g<.02?0.:1.3;
    if(i==1&&dead){float k;p=wreck(p,uTau,k);c=mix(c,RED,.8*k);s*=1.-smoothstep(.6,1.,k);gK*=1.-k;}
    return p;}
  // the cloud: every request still waiting
  int pf=int(pow(R(1),.85)*15.);vec3 bd=ball(R(6),R(7));float fp=float(pf),fx=fp/14.*2.-1.;
  float cr=(.17+.17*(1.-fx*fx))*(.75+.45*fract(sin(fp*12.9)*437.5))+.008*sin(uT*.5+fp);
  vec3 bn=bd;if(bd.y<0.)bd.y*=.42;
  vec3 res=vec3(fx*1.12+.02*sin(uT*.17+fp),.76+.4*cr,.3*sin(fp*2.4)*(1.-.5*fx*fx))+bd*cr*(1.+.05*sin(bd.x*17.+fp)*sin(bd.y*15.)+.04*sin(bd.z*23.));
  vec3 rc=mix(vec3(.30,.42,.60),vec3(.97,.98,1.),smoothstep(-.7,.8,bn.y+.25*bn.x))*mix(.9,1.05,R(10));
  float rk=R(14)*.985+.0075,on=mix(step(rk,uLF.x),step(rk,uLF.y),ease((uLF.z-R(15)*.8)/1.));
  float f=fract(R(2)+uT*.17*(.95+.1*R(3))),tc=uTau-(f-.3)/.17*10.;
  bool nw=R(4)<share(tc);int i;bool fail=false;
  if(nw)i=R(5)<.5?2:3;
  else{int n=uKind==3?pods(max(tc,0.)):2;i=int(R(5)*float(n));
    if(uKind==4&&i==1){if(tc>=0.){if(tc<14.)fail=true;else i=tc<33.?0:2;}else if(dead)fail=true;}}
  vec3 S=slot(i);float ta=(S.x<0.?PI:0.)+(R(5)*7.-floor(R(5)*7.)-.5)*.5;vec3 N=vec3(0.,1.,0.);
  float th=R(6)*2.*PI;vec3 dj=vec3(cos(th),sin(th*1.7),sin(th))*sqrt(R(7));
  if(f<.3){ // the funnel
    float k=f/.3,arm=floor(R(8)*4.)*PI*.5,q=mix(.8,.235,pow(k,.45)),a=ta+arm*(1.-ease(k))-(1.-k)*8.;p=vec3(cos(a)*q,mix(.8,RING.y,pow(k,1.3)),sin(a)*q*.8)+dj*mix(.05,.02,k);N=normalize(vec3(cos(a),.5,sin(a)));}
  else if(f<.45){float k=(f-.3)/.15;vec3 A=RING+vec3(cos(ta)*.235,0.,sin(ta)*.19),B=S+vec3(0.,POD.y,0.);p=mix(A,B,vec3(k,k*k,k));p.y+=sin(PI*k)*(.06+.12*abs(S.x));p+=dj*.02;gK=.35;}
  else{ // over the roof and down the walls
    float k=(f-.45)/.55,a=R(6)*4.,e=fract(a)*2.-1.;int sd=int(a);
    vec2 r=sd==0?vec2(e,1.):sd==1?vec2(1.,-e):sd==2?vec2(-e,-1.):vec2(-1.,e);vec3 wn=sd==0?vec3(0.,0.,1.):sd==1?vec3(1.,0.,0.):sd==2?vec3(0.,0.,-1.):vec3(-1.,0.,0.);
    if(k<.2)p=S+vec3(r.x*POD.x,0.,r.y*POD.z)*sqrt(k/.2)+vec3(0.,POD.y+.008,0.);
    else{float y=1.-(k-.2)/.8;p=S+vec3(r.x*POD.x,y*POD.y,r.y*POD.z)+wn*.008;N=wn;s*=1.-smoothstep(.96,1.,k);}}
  c=mix(COOL*.88,vec3(.95,.98,1.),R(10));
  if(nw)c=mix(c,mix(WARM*.9,vec3(1.,.76,.52),R(10)),smoothstep(.3,.33,f));
  if(nw&&uKind==1&&tc>=0.&&R(16)<.488)fail=true;
  if(nw&&uKind==2&&tc>62.&&tc<182.&&R(16)<.0023)fail=true;
  float st=uKind==4?.4:.5+.16*R(17);
  if(fail&&f>st){ // bursts out and spills on the floor
    float k=(f-st)/(1.-st),u=k*2.4;vec3 d=ball(R(18),R(19));vec3 o=uKind==4?S+vec3(0.,POD.y,0.):S+vec3(d.x*POD.x*1.5,POD.y*R(22),d.z>-.3?POD.z:-POD.z);
    vec3 q=o+vec3(d.x,0.,abs(d.z)*.9+.1)*u*.5;q.y=o.y+.3*u*R(17)-.9*u*u;q.y=max(q.y,FLOOR+.012*R(19));
    p=mix(p,q,smoothstep(0.,.08,k));c=RED;gK=.1;N=vec3(0.,1.,0.);s=1.4*(1.-smoothstep(.65,1.,k));}
  s*=mix(1.7,1.,smoothstep(.17,.55,uLoad));
  gN=N;
  if(on<1.){p=mix(res,p,on)+vec3(0.,.12,0.)*sin(PI*on);c=mix(rc,c,on);gN=normalize(mix(bn,N,on)+1e-4);s=mix(1.25,s,on);gK=mix(.3,gK,on);}
  return p;
}

/* 2. one commit, tested in parts, built into one rocket, launched, landed twice */
const float GY=-.86,BY=-.72;const vec3 WHITE=vec3(.93,.95,1.),DARK=vec3(.17,.21,.33);
float prof(float y){return y<.86?.115:y<.96?mix(.115,.142,(y-.86)/.1):y<1.1?.142:.142*sqrt(max(0.,1.-pow((y-1.1)/.35,2.)));}
vec3 bell(vec2 o,float top,float sz,out vec3 n){float a=R(3)*2.*PI,k=R(2);n=vec3(cos(a),.35,sin(a));return vec3(o.x,top-k*sz*2.1,o.y)+vec3(cos(a),0.,sin(a))*sz*(.45+.55*sqrt(k));}
vec3 core(out vec3 n,out vec3 c,out float s,out int sec){
  float a=R(3)*2.*PI,q=R(4),y;s=1.38;c=WHITE;
  if(q<.09){float i=floor(R(5)*5.);vec2 o=i<1.?vec2(0.):vec2(cos(i*PI/2.),sin(i*PI/2.))*.068;sec=0;c=vec3(.6,.66,.8)*mix(1.,.6,R(2));return bell(o,0.,.036,n);}
  if(q<.17){ // four fins
    float i=floor(R(5)*4.),an=i*PI/2.+PI/4.,k=R(2),h=R(6);vec3 e=vec3(cos(an),0.,sin(an)),f=vec3(-e.z,0.,e.x);float g=R(7)<.5?-1.:1.;
    n=f*g;sec=0;c=WARM;float ext=.12*(1.-smoothstep(.35,1.,h));if(k>.93||h<.05)c=vec3(1.,.88,.72);return e*(.112+k*ext)+vec3(0.,h*.27-.045*k,0.)+f*g*.006;}
  if(q<.27){ // the open ends of each part
    float i=floor(R(5)*3.);bool up=R(6)<.5;y=i<1.?.2:i<2.?.62:.88;sec=int(i)+(up?0:1);n=vec3(0.,up?1.:-1.,0.);float r=sqrt(R(7))*.112;
    c=mod(floor(r*90.),3.)<1.?WARM:vec3(.45,.55,.78);s=1.1;return vec3(cos(a)*r,y+(up?-.004:.004),sin(a)*r);}
  y=R(2)*1.45;float r=prof(y);sec=y<.2?0:y<.62?1:y<.88?2:3;
  n=normalize(vec3(cos(a),-(prof(y+.01)-prof(y-.01))/.02,sin(a)));
  float qd=floor(a/(PI/2.));
  if(y>.24&&y<.4&&mod(qd+step(.32,y),2.)<.5)c=DARK;                 // the roll pattern
  if(y>.585&&y<.655)c=mod(floor(a*7.)+floor(y*60.),2.)<.5?DARK:WHITE*.8;
  if(y>.82&&y<.86)c=WARM;if(y>1.36)c=WARM;
  if(y>.9&&abs(sin(a))<.05)c*=.4;
  if(fract(y*12.)<.07)c*=.5;if(y<.86&&y>.66&&abs(fract(a*4./PI)-.5)<.03)c*=.55;
  return vec3(cos(a)*r,y,sin(a)*r);
}
vec3 booster(float legs,out vec3 n,out vec3 c,out float s){
  float a=R(3)*2.*PI,q=R(4);s=1.38;c=WHITE;
  if(q<.1){float i=floor(R(5)*3.);c=vec3(.6,.66,.8)*mix(1.,.6,R(2));return bell(vec2(cos(i*2.1),sin(i*2.1))*.038,0.,.03,n);}
  if(q<.2){ // four legs, folded up then opened
    float i=floor(R(5)*4.),an=i*PI/2.+PI/4.,k=R(2),b=R(6)*2.*PI;vec3 e=vec3(cos(an),0.,sin(an)),f=vec3(-e.z,0.,e.x);
    vec3 d=normalize(mix(vec3(0.,1.,0.)+e*.04,e*.82-vec3(0.,.72,0.),legs));n=normalize(f*cos(b)+cross(d,f)*sin(b));
    vec3 p=e*.082+vec3(0.,.07,0.)+d*k*.26+n*mix(.024,.013,k);if(R(7)<.22&&legs>.01){vec3 A=e*.08+vec3(0.,.22,0.),B=e*.082+vec3(0.,.07,0.)+d*.19;p=mix(A,B,k*legs)+n*.006;}
    c=vec3(.78,.84,1.);s=1.5;return p;}
  if(q<.27){ // grid fins
    float i=floor(R(5)*4.),an=i*PI/2.;vec3 e=vec3(cos(an),0.,sin(an)),f=vec3(-e.z,0.,e.x);vec2 g=vec2(R(2),R(6));if(R(7)<.5)g.x=floor(g.x*4.+.5)/4.;else g.y=floor(g.y*4.+.5)/4.;
    n=vec3(0.,1.,0.);c=WARM;return e*(.082+g.x*.085)+f*(g.y-.5)*.075+vec3(0.,.665,0.);}
  if(q<.31){float i=floor(R(5)*14.),k=floor(R(6)*10.)/10.*2.*PI;n=vec3(cos(k),0.,sin(k));float on=smoothstep(83.,87.,uPipe-i*.12);c=mix(DARK,fract(sin(i*12.9+k*7.)*437.+uT*.7)<.62?vec3(.4,1.,.72):vec3(.16,.42,.36),on);s=mix(1.1,1.9,on);return vec3(cos(k)*.082,.235+i*.025,sin(k)*.082)+ball(R(7),R(8))*.0035;}
  float y=R(2)*.86,r=y<.7?.08:.08*sqrt(max(0.,1.-pow((y-.7)/.16,2.)));n=normalize(vec3(cos(a),y<.7?0.:(y-.7)*5.,sin(a)));
  if(y>.1&&y<.2&&mod(floor(a/(PI/2.)),2.)<.5)c=DARK;if(y>.6&&y<.64)c=DARK;if(y>.72)c=WARM;if(y>.215&&y<.225||y>.575&&y<.59)c=WARM;
  if(fract(y*13.)<.08)c*=.5;
  return vec3(cos(a)*r,y,sin(a)*r);
}
vec3 trail(float u){return vec3(1.2*pow(u,2.3),-.8+1.95*sin(u*1.4),-.5-.4*u);}
vec3 gcp(out vec3 c,out float s){
  gFog=.6;gK=.85;s=1.2;float t=uPipe,w=R(1),sp1=uT*.28;vec3 p,n;c=WHITE;
  float kl=max(0.,(t-51.)/13.),up=2.9*pow(kl,2.3),away=ease((t-64.-R(30)*4.)/5.);
  float sy=mix(-1.02,1.12,clamp(t/16.7,0.,1.)),testing=step(.01,t)*(1.-step(17.2,t));
  bool isB=w>=.28&&w<.54,fx=w>=.64;float shake=smoothstep(48.,50.,t)*(1.-smoothstep(62.,64.,t))*.004*sin(uT*70.);
  if(w<.28||fx){ // the core stage, and until ignition the fire and smoke sleep in its skin
    int sec;p=core(n,c,s,sec);float ex=1.-ease((t-18.-float(sec)*6.)/5.);
    p.y+=(sec==0?-.05:sec==1?.04:sec==2?.17:.31)*ex+.008*ex*sin(uT*.9+float(sec)*2.);
    p.xz=rot(sp1)*p.xz;n.xz=rot(sp1)*n.xz;p.y+=BY+up;p.x+=shake;
    float jt=18.+float(sec)*6.+5.;c+=WARM*.8*exp(-pow((t-jt)*.7,2.))*step(.5,float(sec)); // each joint flashes
  }else if(isB){ // two side boosters fly up docked and come back alone
    float side=w<.41?-1.:1.;bool back=t>65.;float k=clamp((t-66.-(side>0.?1.2:0.))/17.,0.,1.);
    p=booster(back?ease((t-74.)/6.):0.,n,c,s);float dock=1.-ease((t-37.)/9.);
    if(!back){vec3 o=vec3(side*mix(.2,.54,dock),.03*dock*sin(uT*.8+side),0.);p+=o;p.xz=rot(sp1)*p.xz;n.xz=rot(sp1)*n.xz;p.y+=BY+up;p.x+=shake;
      c+=WARM*.8*exp(-pow((t-46.)*.7,2.));}
    else{float a=.5*side+(1.-k)*side*2.2;p.xz=rot(a)*p.xz;n.xz=rot(a)*n.xz;float tl=.16*(1.-k)*(1.-k);p.xy=rot(-side*tl)*p.xy;
      p=p*1.32+vec3(side*(.6+.25*pow(1.-k,2.)),GY+.155+2.5*pow(1.-k,2.1),0.);s*=1.15;}
  }else if(w<.6){ // the ground: one launch pad, later two landing pads
    vec2 g=vec2(R(2),R(3))*2.-1.;float land=ease((t-62.-R(5)*4.)/5.),show=ease((t-17.-R(5)*6.)/8.);s=.95;gK=0.;
    if(R(4)<.45){float m=15.;if(R(6)<.5)g.x=(floor(R(2)*m)+.5)/m*2.-1.;else g.y=(floor(R(3)*m)+.5)/m*2.-1.;p=vec3(g.x*1.4,GY,g.y*.85);c=DIM*.8;}
    else{float a=R(2)*2.*PI,i=floor(R(3)*4.),side=R(7)<.5?-1.:1.;float r=(.12+i*.085);vec3 one=vec3(cos(a)*r*1.5,GY+.004,sin(a)*r*1.5),two=vec3(side*.6+cos(a)*r,GY+.004,sin(a)*r);
      p=mix(one,two,land);float ok=smoothstep(83.,86.,t),wv=fract(uT*.45-i*.22);c=mix(vec3(.5,.6,.85),vec3(.45,1.,.74)*(.45+1.*exp(-wv*4.)),ok);s=1.25;}
    p.y-=(1.-show)*.5;s*=show;n=vec3(0.,1.,0.);
  }else{ // the launch tower
    float h=R(2),e=floor(R(3)*4.),q=R(4);vec2 g=vec2(mod(e,2.)*2.-1.,floor(e/2.)*2.-1.)*.055;gK=0.;c=vec3(.55,.64,.85);s=1.;
    if(q<.4)p=vec3(g.x,h,g.y);else if(q<.85){float cell=floor(h*14.),k=R(5);vec2 a=g,b=e<1.5?vec2(-g.x,g.y):vec2(g.x,-g.y);p=vec3(mix(a,b,k),0.).xzy;p.y=(cell+(mod(cell,2.)<.5?k:1.-k))/14.;}
    else{float i=floor(R(5)*3.);float arm=1.-ease((t-47.)/3.);p=vec3(.055+R(6)*.27*arm,.32+i*.27+.02*(R(7)<.5?1.:-1.),.02*(R(8)<.5?1.:-1.));c=WARM;}
    p.y*=1.42;p+=vec3(-.52,GY,-.2);float show=ease((t-19.-h*14.)/5.);s*=show*(1.-ease((t-63.-R(9)*3.)/4.));if(q<.4&&h>.985){c=RED;s*=1.6;}n=vec3(0.,0.,1.);
  }
  // tests: a ring of light climbs the parts; what it has passed comes alive
  if(w<.54||fx){float done=max(step(17.2,t),smoothstep(0.,.03,sy-p.y)),ed=exp(-pow((p.y-sy)*22.,2.))*testing;c=mix(vec3(.42,.62,1.15)*(.55+.55*max(c.r,.2)),c,done);c+=WARM*1.1*ed;}
  if(fx){
    float g=R(9),f=fract(R(10)+uT*2.1),a=R(12)*2.*PI,rr=sqrt(R(13));vec2 dir=vec2(cos(a),sin(a));
    if(g<.1&&testing>.5){float r=.33+.02*R(14);if(R(15)<.4)r=.12+.21*R(16);p=vec3(dir.x*r*1.9,sy,dir.y*r);c=mix(WARM,vec3(1.,.92,.8),R(17));gK=0.;s=R(15)<.4?.8:1.3;}
    float ig=smoothstep(48.+R(18)*1.5,49.5+R(18)*1.5,t);
    if(g<.3){ // fire
      if(ig>0.&&t<66.){
        float e=floor(R(19)*3.),len=(e<1.?.78:.56)*(.55+.6*min(kl,1.))*(.8+.4*R(20));float sd=e<1.?0.:e<2.?-1.:1.;vec2 o=rot(sp1)*vec2(sd*.2,0.);
        vec3 q=vec3(o.x,BY+up-.07-f*len,o.y);float wd=(e<1.?.1:.066)*(1.-.7*f)*(1.+.16*sin(f*24.-uT*9.))+f*.02;q.xz+=dir*rr*wd;
        float ov=max(0.,GY+.01-q.y);q.y=max(q.y,GY+.01+ov*.12*R(21));q.xz+=dir*ov*1.5;
        p=mix(p,q,ig);c=mix(c,mix(vec3(1.,.97,.88),mix(vec3(1.,.66,.26),RED*.85,smoothstep(.45,1.,f)),smoothstep(.04,.45,f+rr*.25)),ig);gK*=1.-ig;s=mix(s,2.3*(1.-.6*f),ig);
      }else if(t>=66.){
        float side=R(19)<.5?-1.:1.,k=clamp((t-66.-(side>0.?1.2:0.))/17.,0.,1.),by=GY+.155+2.5*pow(1.-k,2.1),on=smoothstep(.2,.4,k)*(1.-smoothstep(.985,1.,k)),len=.42*(.7+.5*R(20));
        vec3 q=vec3(side*(.6+.25*pow(1.-k,2.)),by-.09-f*len,0.);q.xz+=dir*rr*(.075*(1.-.7*f)+f*.015);float ov=max(0.,GY+.01-q.y);q.y=max(q.y,GY+.01);q.xz+=dir*ov*1.1;
        p=q;c=mix(vec3(1.,.97,.88),mix(vec3(1.,.66,.26),RED*.85,f),smoothstep(.04,.45,f+rr*.2));gK=0.;s=2.2*(1.-.6*f)*on;
        float st=ease((t-83.5-R(22)*4.)/5.);if(st>0.){ // the light they left in the sky on the way down
          float u=R(23);vec3 z=vec3(side*(.6+.62*pow(u,2.)),.33+u*.9,-.25-.3*u)+vec3(gN.x*0.+(R(24)+R(25)-1.)*.012,0.,0.);p=mix(p,z,st);c=mix(c,mix(WARM,vec3(.5,.6,1.),u)*.9,st);s=mix(s,1.*(1.-.6*u),st);}
      }
    }else{ // smoke: soft balls that roll out along the ground
      float id=floor(R(26)*46.),h1=fract(sin(id*12.99)*43758.5),h2=fract(sin(id*78.2)*9631.4),h3=fract(sin(id*39.3)*2741.7);
      float tb=48.5+h1*13.,age=max(0.,t-tb)*.19,an=h2*2.*PI,go=(1.-exp(-age*1.5))*(.12+.95*h3);vec3 bd=ball(R(27),R(28));float sz=(.07+.2*(1.-exp(-age*1.3)))*(.7+.6*h1);
      vec3 q=vec3(cos(an)*go*.98,GY+sz*.75+.13*age*h1,sin(an)*go*.6-.08)+bd*sz*(1.+.12*sin(bd.x*9.+id+uT*.6)*sin(bd.y*8.+uT*.5));q.y=max(q.y,GY+.004);
      float out1=step(tb,t)*ease((t-tb)/1.6);
      // after the landing it lies low and drifts around both pads
      float side=R(29)<.5?-1.:1.,ra=.2+.5*R(14)*R(15),aa=a+uT*.12*(1.2-ra);vec3 low=vec3(side*.6+cos(aa)*ra,GY+.02+.09*R(16)*R(17)*(1.+sin(aa*3.+uT*.5)),sin(aa)*ra*.9);
      float lo=ease((t-65.-R(22)*9.)/9.);q=mix(q,low,lo);
      vec3 sc=mix(vec3(.42,.46,.66),vec3(.98,.98,1.05),smoothstep(-.6,.9,bd.y));float hot=exp(-length(q.xz)*3.6)*(.45+.55*(1.-bd.y))*(1.-smoothstep(58.,66.,t));float hl=exp(-pow(length(q.xz-vec2(side*.6,0.))*4.,2.))*smoothstep(76.,81.,t)*(1.-smoothstep(83.,87.,t));
      sc=mix(sc,vec3(1.,.62,.3),clamp(hot*1.5+hl,0.,1.));sc=mix(sc,vec3(.36,.95,.68),smoothstep(84.,90.,t)*exp(-pow((ra-.34)*7.,2.))*.8);p=mix(p,q,out1);c=mix(c,sc,out1);n=mix(n,bd,out1);gK=mix(gK,.6*(1.-lo),out1);s=mix(s,mix(2.7,.95,lo),out1);
      if(t>63.&&out1<=0.)s=0.;
    }
  }
  if(w<.28&&away>0.){ // the core is gone: its light stays, like a long exposure
    float u=pow(R(20),.8),gl=R(21);vec3 q=trail(u);float wd=gl<.6?.007+.012*u:.03+.05*u;q+=ball(R(22),R(23))*wd*sqrt(R(24));
    float fl=.75+.25*sin(u*30.-uT*3.);vec3 tc=mix(vec3(1.,.93,.8),WARM,smoothstep(0.,.75,u))*fl;float ts=(gl<.6?1.35:.75)*(1.-.75*smoothstep(.7,1.,u));
    if(R(25)<.2){q=vec3((R(22)*2.-1.)*1.6,R(23)*1.7-.55,-.9-R(24));tc=mix(vec3(.6,.7,1.),vec3(1.),R(26))*(.75+.45*sin(uT*(.6+R(27))+R(28)*6.));ts=1.3;}
    float draw=step(u,clamp((t-63.)/9.,0.,1.));p=q;c=tc;gK=0.;s=ts*max(draw,step(R(25),.2))*away;n=vec3(0.,0.,1.);
  }
  gN=n;return p;
}

/* 3. the vault. The change waits as light behind the door until a person says yes */
vec3 cyl(float r0,float r1,float h,float capShare,out vec3 n){
  float a=R(3)*2.*PI,k=R(4);
  if(R(5)<capShare){n=vec3(0.,1.,0.);float q=sqrt(k)*r1;return vec3(cos(a)*q,h,sin(a)*q);}
  n=vec3(cos(a),0.,sin(a));return vec3(cos(a),0.,sin(a))*mix(r0,r1,k)+vec3(0.,k*h,0.);
}
vec3 part(int i,out vec3 n){
  float w=R(12);vec3 p;
  if(i==0){p=cyl(.3,.3,.18,.4,n);float k=n.y>.5&&w<.8?2.:floor(fract(w*7.)*3.);p.y+=k*.245;return p;}            // a stack of data
  if(i==1){ // a double chevron
    float x=w<.5?-.15:.18,u=R(13)<.5?1.:-1.;p=box(vec3(.235,.06,.11),n);
    p.xy=rot(-u*.86)*p.xy;n.xy=rot(-u*.86)*n.xy;p.y+=.38+u*.165;p.x+=x;return p;}
  if(i==2){ // a bucket
    if(w<.7){p=cyl(.2,.3,.52,0.,n);return p;}
    if(w<.85){float a=R(3)*2.*PI,b=R(4)*2.*PI;n=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b));return vec3(cos(a)*.3,.52,sin(a)*.3)+n*.028;}
    float a=R(3)*PI,b=R(4)*2.*PI;n=vec3(cos(a)*cos(b),sin(a)*cos(b),sin(b));return vec3(cos(a)*.3,.52+sin(a)*.27,0.)+n*.02;}
  if(w<.5){float a=R(3)*2.*PI,b=R(4)*2.*PI;n=vec3(cos(a)*cos(b),sin(a)*cos(b),sin(b));return vec3(cos(a)*.155,.68+sin(a)*.155,0.)+n*.055;} // a key
  if(w<.8){p=cyl(.05,.05,.52,0.,n);return p;}
  p=box(vec3(.085,.035,.04),n);p+=vec3(.12,w<.9?.07:.2,0.);return p;
}
vec3 tf(out vec3 c,out float s){
  float w=R(1),g=uGate,a=R(2)*2.*PI;vec3 p;s=1.25;gFog=1.;gK=.85;
  float hit=uSlam>=0.?exp(-uSlam*1.2):0.,beat=hit*abs(sin(uSlam*7.)),red=uSlam>=0.?exp(-uSlam*.5):0.;
  float o=ease((g-.2)/.36);                                   // how far the iris is open
  vec3 lit=mix(WARM,RED,red);
  if(w<.13){ // the ring
    float b=R(3)*2.*PI;vec3 e=vec3(cos(a),sin(a),0.);gN=e*cos(b)+vec3(0.,0.,sin(b));
    p=e*(1.05+cos(b)*.085)+vec3(0.,0.,sin(b)*.1);c=vec3(.6,.68,.82);
    float k=a*36./(2.*PI),f=fract(k);if(f<.12)c*=.35;
    if(R(4)<.16){float q=(floor(R(2)*36.)+.5)/36.;a=q*2.*PI+(R(5)-.5)*.03;p=vec3(cos(a),sin(a),0.)*(1.05+.03*(R(6)-.5))+vec3(0.,0.,.108);gK=0.;s=1.6;
      float ok=step(fract(.25-q+1.),g*1.6);c=mix(lit*(.45+.55*step(.5,fract(q*3.-uT*.35))),vec3(.55,1.,.78),ok);}
    return p;
  }
  if(w<.165){ // twelve bolts
    float i=floor(R(3)*12.),an=(i+.5)/12.*2.*PI,b=R(4)*2.*PI,out1=ease((g-.06)/.12);vec3 e=vec3(cos(an),sin(an),0.),f=vec3(-e.y,e.x,0.);
    gN=f*cos(b)+vec3(0.,0.,sin(b));p=e*(mix(.74,.96,R(5))+.17*out1-.05*beat)+gN*.034+vec3(0.,0.,.07);c=vec3(.95,.97,1.);s=1.3*(1.-out1*.9);
    if(R(6)<.25){gN=vec3(e.x*-1.,e.y*-1.,0.);p=e*(.74+.17*out1-.05*beat)+(f*cos(b)+vec3(0.,0.,sin(b)))*.034*sqrt(R(5))+vec3(0.,0.,.07);}
    return p;
  }
  if(w<.215){ // the wheel
    float r,b=R(3)*2.*PI,z=.17,sn=ease(g/.24)*7.-beat*.5+.03*sin(uT*.8);vec3 e;
    if(R(4)<.55){r=.25;a+=sn;e=vec3(cos(a),sin(a),0.);gN=e*cos(b)+vec3(0.,0.,sin(b));p=e*r+gN*.03;}
    else if(R(4)<.85){a=floor(R(2)*5.)/5.*2.*PI+sn;r=R(5)*.25;e=vec3(cos(a),sin(a),0.);gN=vec3(-e.y,e.x,0.)*cos(b)+vec3(0.,0.,sin(b));p=e*r+gN*.019;}
    else{vec3 d=ball(R(5),R(6));d.z=abs(d.z);gN=d;p=d*vec3(.075,.075,.06);}
    float l=length(p.xy);p.xy*=(l*(1.-o)+.98*o)/max(l,1e-3);p.z+=z*(1.-o);c=vec3(1.,.95,.88);s=1.3;return p;
  }
  if(w<.52){ // nine blades, closed like the shutter of a camera
    float r=sqrt(R(3)),ph=a+r*1.25,k=fract(ph*9./(2.*PI)),sd=min(k,1.-k)*r*.7,h=.97*o;
    gN=normalize(vec3(-sin(a),cos(a),0.)*(k-.35)*1.1+vec3(cos(a),sin(a),0.)*.25+vec3(0.,0.,1.));
    c=vec3(.5,.57,.7)*(.72+.5*k);if(abs(r-.62)<.008||abs(r-.4)<.008)c*=1.9;
    float glow=exp(-sd*sd*2600.);c=mix(c,lit*1.25,glow*(.65+.35*sin(uT*1.6-r*6.)));gK*=1.-glow;
    float r1=h+(.98-h)*r,a1=a+o*1.7*(1.-r);p=vec3(cos(a1),sin(a1),0.)*r1*.985;p.z=.03*k+.05*(1.-r*r)+beat*.3*(1.-r*r);
    if(uSlam>=0.){float rw=r-uSlam*1.3;p.z+=.16*hit*exp(-rw*rw*60.);c=mix(c,RED*1.2,hit*exp(-rw*rw*40.));}
    if(R(20)<.72&&o>0.){ // the way in: a tunnel behind the door
      float z=R(21),q=a;if(R(22)<.5)z=floor(R(21)*13.)/13.;else q=floor(R(2)*24.)/24.*2.*PI;
      vec3 tn=vec3(cos(q)*.95,sin(q)*.95,-.06-z*2.6);float wv=fract(z+uT*.22);float e2=ease(o*1.9-.4*R(23));
      p=mix(p,tn,e2);c=mix(c,mix(vec3(.42,.54,.86),WARM*1.3,exp(-wv*7.)),e2);gK*=1.-e2;s=mix(s,1.45,e2);}
    return p;
  }
  // the change itself: a corona behind the door, then four modules
  int i=int(R(8)*4.);vec3 n;vec3 to=part(i,n);bool pl=R(24)<.17;
  float sw=.55*sin(uT*.5+float(i)*1.3)+(i==1?.25:0.);
  if(pl){to=box(vec3(.33,.03,.24),n);to.y-=.035;}else{to.xz=rot(sw)*to.xz;n.xz=rot(sw)*n.xz;}
  bool back=i>1;to=to*.74+vec3(i==0||i==2?-.4:.4,back?.17:-.55,back?-.12:.2);
  float r=pow(R(6),2.2),fl=.5+.5*sin(a*7.+uT*.9+sin(a*3.-uT*.6)*2.),an=a+uT*.1;
  vec3 from=vec3(cos(an),sin(an),0.)*(1.13+r*(.1+.24*fl)+beat*(.1+.35*R(13)))+vec3(0.,0.,-.12-.2*r);
  if(R(7)<.12){float z=fract(R(9)+uT*.16);from=vec3(cos(an),sin(an),0.)*mix(1.55,1.12,z)-vec3(0.,0.,.1);} // still arriving
  float dl=.27+.24*R(9)+.14*clamp(to.y+.6,0.,1.),k=clamp((g-dl)/.3,0.,1.),e=ease(k);
  float a2=an+k*3.2,r2=mix(length(from.xy),.12,ease(k*2.));vec3 mid=vec3(cos(a2)*r2,sin(a2)*r2,mix(from.z,.55,ease(k*1.6)));
  p=mix(k>0.?mid:from,to,ease(k*1.7-.7));
  c=mix(lit*1.1,lit*.45,r);vec3 mc=i==0?vec3(.72,.84,1.):i==1?vec3(.5,.7,1.):i==2?vec3(.93,.96,1.):vec3(1.,.8,.5);
  if(pl)mc=vec3(.42,.48,.6);c=mix(c,vec3(1.,.9,.72),sin(PI*k));c=mix(c,mc,ease(k*2.-1.));
  s=mix(1.05,1.35,e);gK=.9*ease(k*2.-1.);gN=n;return p;
}

/* 4. fine-tuning: a loss surface and the way down */
float loss(vec2 q){return .42*dot(q,q)-.5+.085*sin(q.x*6.+1.)*cos(q.y*5.)+.05*sin(q.x*11.+q.y*7.);}
vec2 path(float k){float a=2.3+k*3.6,r=1.02*pow(1.-k,1.35);return vec2(cos(a),sin(a))*r+vec2(-.12,.1)*k;}
float cutgem(vec3 d,out vec3 n,out float edge){
  float r=9.,r2=9.;n=d;
#define PL(N,H) {vec3 q=N;float k=dot(d,q);if(k>.001){float x=(H)/k;if(x<r){r2=r;r=x;n=q;}else if(x<r2)r2=x;}}
  PL(vec3(0.,1.,0.),.25)
  for(int i=0;i<8;i++){float a=float(i)*PI/4.,b=a+PI/8.;
    PL(vec3(cos(a)*.57,.8216,sin(a)*.57),.405) PL(vec3(cos(b)*.72,.694,sin(b)*.72),.5)
    PL(vec3(cos(a)*.707,-.7072,sin(a)*.707),.45) PL(vec3(cos(b)*.8,-.6,sin(b)*.8),.505)}
  edge=1.-smoothstep(0.,.02,r2-r);return r;
}
vec3 descent(out vec3 c,out float s){
  gFog=1.;gK=.8;s=1.1;vec3 p;float w=R(1),tr=clamp(uJob/11.,0.,1.),kk=1.-pow(1.-tr,1.6);
  const float SY=-.42;
  if(w<.47){ // the stone
    vec3 d=ball(R(2),R(3)),n;float e;float ro=cutgem(d,n,e);
    float lump=.47+.09*sin(d.x*5.+1.)*sin(d.y*6.+2.)+.07*sin(d.z*9.+d.x*4.)+.035*sin(d.y*19.+d.z*13.);
    float cutk=smoothstep(0.,1.,(kk*1.5-.5*fract(atan(n.z,n.x)*1.273+n.y*2.7))); // facet by facet
    p=d*mix(lump,ro,cutk);vec3 rough=normalize(d+.45*vec3(sin(d.y*17.),sin(d.z*15.),sin(d.x*16.)));gN=normalize(mix(rough,n,cutk));
    float tone=fract(sin(dot(floor(n*9.),vec3(12.9,78.2,37.7)))*43758.5);
    vec3 gem=mix(vec3(.24,.45,.95),vec3(.78,.92,1.),tone);gem=mix(gem,vec3(1.),e*.8);
    c=mix(vec3(.62,.68,.8)*mix(.75,1.15,R(4)),gem,cutk);s=mix(1.45,1.3,cutk)+e*cutk*.35;
    vec2 a=vec2(uT*.35,.12);p=sp(p,a);gN=sp(gN,a);
    if(R(5)<.1&&tr<1.){float k=fract(R(6)+uT*.5);p+=normalize(p)*k*.5;p.y-=k*k*.7;c=WARM;gK=0.;s=1.1*(1.-k);} // chips
    return p*1.08*mix(.8,1.,cutk)+vec3(0.,.44+.02*sin(uT*.8),0.);
  }
  if(w<.53){float k=R(2)*kk;vec2 q=path(k);vec3 d=ball(R(3),R(4))*.016;c=mix(WARM*.6,WARM,k/max(kk,.01));gK=0.;s=1.35;return vec3(q.x,loss(q)*.6+SY+.03,q.y)*1.1+d;}
  if(w<.56){vec2 q=path(kk);vec3 d=ball(R(3),R(4));gN=d;c=WARM;s=1.4;return vec3(q.x,loss(q)*.6+SY+.07,q.y)*1.1+d*.06;}
  vec2 q=vec2(R(2),R(3))*2.-1.;
  if(R(4)<.8){float n=24.;if(R(5)<.5)q.x=(floor(R(2)*n+.5)/n)*2.-1.;else q.y=(floor(R(3)*n+.5)/n)*2.-1.;}
  float r=length(q);if(r>1.1)q*=1.1/r*sqrt(R(6));
  float h=loss(q),e=.02;gN=normalize(vec3(loss(q-vec2(e,0.))-loss(q+vec2(e,0.)),2.*e,loss(q-vec2(0.,e))-loss(q+vec2(0.,e))));
  c=mix(vec3(.26,.40,.70),vec3(.88,.92,1.),smoothstep(-.5,.15,h));
  float ring=length(q-path(kk))-fract(uT*.22)*1.6;c=mix(c,WARM,.5*exp(-ring*ring*260.));s=1.05;
  return vec3(q.x,h*.6+SY,q.y)*1.1;
}

/* 5. the audit: a shell with the four real findings as holes */
vec3 hole(int i){return normalize(i==0?vec3(-.62,.5,.62):i==1?vec3(.6,.55,.6):i==2?vec3(-.5,-.42,.76):vec3(.62,-.35,.7));}
vec3 audit(out vec3 c,out float s){
  gFog=1.;s=1.15;float w=R(1);vec3 d=ball(R(2),R(3));
  if(w<.13){gN=d;gK=.8;c=mix(DIM,COOL,.5);s=1.;return d*.3;}
  if(w<.25){int i=int(R(4)*4.);vec3 h=hole(i);float k=fract(R(5)+uT*.16);gK=0.;c=RED*mix(1.,.55,k);s=1.25*(1.-k*.7);
    return h*mix(.32,1.5,k)+d*(.03+.16*k*k);}
  // latitude and longitude lattice, so the shell reads as built
  float n=46.;if(R(6)<.75){float la=(floor(R(2)*n)+.5)/n;d=ball(la,R(3));}
  float rim=0.;for(int i=0;i<4;i++){vec3 h=hole(i);float a=acos(clamp(dot(d,h),-1.,1.));if(a<.27){vec3 t=normalize(d-h*dot(d,h)+1e-4);float x=.27+.035*R(7);d=normalize(h*cos(x)+t*sin(x));rim=1.;}}
  float scan=sin(uT*.55)*1.15,hit=exp(-pow((d.y-scan)*9.,2.));
  gN=d;gK=.85*(1.-rim);c=mix(COOL*.8,COOL,R(8));c=mix(c,WARM,hit);if(rim>.5)c=RED;
  s+=hit*.5+rim*.35;return d*(.86+hit*.035);
}

/* 6. daily candles, the model's line through them, and the forecast ahead. Illustrative prices */
float price(float x){return .3*sin(x*.31)+.2*sin(x*.53+1.)+.11*sin(x*1.27+2.)+.06*sin(x*2.9)+.012*sin(x*7.1);}
vec3 series(out vec3 c,out float s){
  gFog=1.;gK=.85;s=1.2;float w=R(1);vec3 p;const float ST=.128,NOW=.2;
  float scroll=uT*.85+20.,cur=floor(scroll),fr=scroll-cur; // one new candle every ~1.2 s
  if(w<.56){
    float j=floor(R(2)*15.),id=cur-j;float x=NOW-(j+fr)*ST;
    float o=price(id-1.),cl=price(id),grow=j<.5?ease(fr*1.6):1.;cl=mix(o,cl,grow);
    float mid=(o+cl)*.5,h=max(abs(cl-o)*.5,.012);bool up=cl>=o;
    c=up?mix(vec3(.82,.9,1.),vec3(1.),R(9)):vec3(.27,.42,.68);
    if(R(8)<.1){float hi=.05+.07*fract(sin(id*91.7)*437.),lo=.05+.07*fract(sin(id*37.3)*913.);p=vec3((R(4)-.5)*.007,mix(min(o,cl)-lo*grow,max(o,cl)+hi*grow,R(5)),(R(6)-.5)*.007);gK=0.;c*=.8;}
    else{p=box(vec3(ST*.37,h,.13),gN);p.y+=mid;}
    p.x+=x;s*=smoothstep(15.,12.5,j+fr);
  }else if(w<.68){ // what the model predicted for each day, one step ahead
    float u=R(2)*15.;float x=NOW-u*ST,q=scroll-u;float y=price(q-.55)*.96+.03*sin(q*1.9);
    float a=R(3)*2.*PI;gN=vec3(0.,cos(a),sin(a));p=vec3(x,y,.2)+gN*.011;c=WARM;s=1.25*smoothstep(15.,12.,u);
  }else if(w<.92){ // possible futures
    float st=floor(R(2)*34.),k=pow(R(3),.8),x=NOW+k*.88;float a0=price(scroll-.5);float dr=(fract(sin(st*12.99)*43758.5)-.5);
    float y=a0+dr*.86*pow(k,.8)+.05*k*sin(k*13.+st*2.1+uT*.5)+price(cur+3.)*.15*k;float z=.2+(fract(sin(st*78.2)*9631.)-.5)*.5*k;
    p=vec3(x,y,z)+(vec3(R(4),R(5),R(6))-.5)*.007;gK=0.;c=mix(vec3(1.,.8,.58),WARM*.75,abs(dr)*2.);s=mix(1.25,.85,k);
  }else if(w<.97){vec2 q=vec2(R(2),R(3));float n=14.;if(R(4)<.5)q.x=(floor(q.x*n)+.5)/n;else q.y=(floor(q.y*n)+.5)/n;p=vec3(mix(-1.65,1.45,q.x),-.86,mix(-.6,.8,q.y));gK=0.;c=DIM*1.1;s=.95;}
  else{float a=floor(R(2)*12.)/12.;p=vec3(NOW,mix(-.86,.8,R(3)),mix(-.2,.55,a));gK=0.;c=DIM*1.4;s=.8;} // now
  if(w<.92)p.y*=1.45;
  return p;
}

/* 7. tools, joined by the project that used them */
vec3 graph(out vec3 c,out float s){
  gFog=1.;float w=R(1);vec3 d=ball(R(2),R(3));
  if(w<.46){float u=R(4);int i=u<.34?int(u/.34*4.):4+int((u-.34)/.66*float(uNN-4));vec4 n=uNode[i];float a=uAct[i];
    gN=d;gK=.9;c=mix(DIM*.62,i<4?WARM:COOL,a);s=mix(uAsp<1.?0.:.8,1.3,a);return n.xyz+d*n.w*mix(.62,1.,a);}
  if(w<.93){int e=int(R(4)*float(uNE));ivec2 q=ivec2(uEdge[e]);vec3 A=uNode[q.x].xyz,B=uNode[q.y].xyz;float a=uAct[q.x];
    float k=fract(R(5)+uT*.1*(.7+.6*R(6)));vec3 m=(A+B)*.5;m+=normalize(m+1e-3)*.14;
    vec3 p=mix(mix(A,m,k),mix(m,B,k),k);float wv=sin(PI*k);p+=d*(.004+.013*wv*R(7))*mix(1.,1.5,a);
    gK=0.;c=mix(DIM*.42,mix(WARM,COOL,k),a);s=mix(uAsp<1.?0.:.62,1.05,a);return p;}
  gK=0.;c=DIM*.6;s=.8;return d*(1.05+.3*R(5));
}

/* 8. the Earth, from Tunis. |aT| says what the point is */
vec3 slerp(vec3 a,vec3 b,float k,out float w){w=acos(clamp(dot(a,b),-1.,1.));return w<.001?a:(sin((1.-k)*w)*a+sin(k*w)*b)/sin(w);}
vec3 earth(vec3 t,vec2 view,out vec3 c,out float s){
  float m=length(t);vec3 d=t/m;const float G=.9;vec3 p;gFog=0.;gK=0.;gN=d;s=1.15;
  float day=.5+.5*smoothstep(-.18,.25,dot(d,uSun));
  const vec3 T=vec3(.14155,.59902,.78813);
  if(m<1.5){p=d*G;c=mix(vec3(.42,.56,.82),vec3(.95,.97,1.),day*day)*mix(.62,1.,day);s=1.25;}
  else if(m<2.5){p=d*G*.995;c=vec3(.17,.27,.45)*mix(.7,1.25,day);s=.95;}
  else if(m<3.5){
    int i=int(R(2)*float(uNArc));float lead=fract(R(3)+uT*.13);float a;vec3 q=slerp(T,uArc[i],lead,a);
    p=normalize(q)*(G+.012+sin(PI*lead)*min(a*.24,.42))+ball(R(4),R(5))*.0045;c=mix(WARM,vec3(1.,.9,.78),lead);s=1.25;
    if(R(6)<.12){vec3 e=ball(R(4),R(5));p=uArc[i]*(G+.01)+e*.02;c=vec3(1.,.92,.82);}
  }else{ // Tunis
    float k=fract(floor(R(2)*3.)/3.+uT*.25)*step(.3,R(6)),a=R(3)*2.*PI;vec3 x=normalize(cross(T,vec3(0.,1.,0.))),y=cross(x,T);
    float r=k*.17+(k==0.?sqrt(R(4))*.022:0.);p=normalize(T+(x*cos(a)+y*sin(a))*r)*(G+.014);c=WARM*(1.-k*.55);s=1.35;}
  vec3 v=sp(p,view);
  if(v.z<.06&&length(v.xy)<G*1.0)s=0.;
  if(m<2.5){float rim=smoothstep(.0,.5,v.z/G);s*=mix(.55,1.,rim);if(v.z<.0)s=0.;}
  return p;
}

vec3 scene(int i,vec3 t,vec2 v,out vec3 c,out float s){
  if(i==0)return face(c,s);if(i==1)return eks(c,s);if(i==2)return gcp(c,s);if(i==3)return tf(c,s);
  if(i==4)return descent(c,s);if(i==5)return audit(c,s);if(i==6)return series(c,s);if(i==7)return graph(c,s);
  return earth(t,v,c,s);
}
vec3 stage(int i,vec3 t,vec2 v,vec3 F,out vec3 c,out float s){
  vec3 p=sp(scene(i,t,v,c,s),v);vec3 n=sp(gN,v);
  vec3 L=normalize(uLight-p);float d=max(dot(n,L),0.),h=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),24.);
  c*=mix(1.,.36+.86*d,gK);if(i==4)c+=gK*smoothstep(.3,.9,h)*.55;
  c*=mix(1.,clamp(1.+p.z*.42,.42,1.15),gFog);
  s*=mix(1.,F.z,.6);return p*F.z+vec3(F.xy,0.);
}
void main(){
  vec3 ca,cb;float sa,sb;
  vec3 p=stage(uB,aTB,uVB,uFB,cb,sb);float s=sb,m=1.;vC=cb;
  if(uM<1.){
    vec3 a=stage(uA,aTA,uVA,uFA,ca,sa);
    float dl=.42*(.5*R(30)+.5*clamp(.5-a.x*.35/uAsp+.2*a.y,0.,1.));
    m=ease((uM-dl)/.58);vec3 b=p;p=mix(a,b,m);float w=sin(PI*m);
    vec3 n=vec3(sin(a.y*5.+R(31)*2.),cos(a.x*4.+R(32)*2.),sin(a.x*3.+a.y*4.));
    vec2 mid=mix(uFA.xy,uFB.xy,m);p.xy=mid+rot(w*(.55+.5*R(34)))*(p.xy-mid);
    p+=w*(n*.17+vec3(0.,0.,.6*(R(33)-.3)));
    vC=mix(ca,cb,m);s=mix(sa,sb,m);s=mix(s,max(s,.9),w);
  }
  if(uIntro<1.){ // a slow galaxy that falls into the face, eyes first
    float q=.12+1.75*sqrt(R(24)),an=R(25)*.9+floor(R(26)*3.)*2.*PI/3.+q*2.6-uT*.28;
    vec3 g=vec3(cos(an)*q,(R(27)-.5)*.22*exp(-q),sin(an)*q);g=sp(g,vec2(0.,.62))*1.05+vec3(uFB.xy*.6,-.3);
    float d=.2+.38*min(1.,length(aHome.xy-vec2(.03,.18))*.8)+.1*R(28);float k=ease((uIntro-d)/.32);
    p=mix(g,p,k);p.xy+=sin(PI*k)*vec2(-g.y,g.x)*.35;vC=mix(mix(WARM*.8,COOL*.9,R(29)),vC,k);s=mix(.95,s,k);
  }
  // physics: every point is on a spring, the pointer drags the air around it
  p+=aOff;const float D=3.6;float w=max(.4,D-p.z);vec2 xy=p.xy*D/w;
  vec2 dv=xy-uPtr;float r2=dot(dv,dv),g=uPush*exp(-r2*48.);
  float fm=(uB==0?m:0.)+(uA==0?1.-m:0.);vF=fm;             // how much of this is the portrait
  float pu=uPush*exp(-r2*26.)*fm;xy+=normalize(dv+1e-5)*pu*.13*(.5+R(35));s*=1.+pu*.5; // the face only parts, it never smears
  g*=1.-fm;
  vec3 acc=-34.*aOff-5.2*aVel;
  acc.xy+=g*(uPV*5.+normalize(dv+1e-5)*3.6);acc.z+=g*(R(40)-.25)*6.;
  if(uShock.z>=0.){vec2 e=xy-uShock.xy;float l=length(e),b=l-uShock.z*2.4;float f=exp(-b*b*50.)*exp(-uShock.z*1.5);acc.xy+=e/(l+.05)*f*62.*(.35+R(41));acc.z+=f*60.*(R(42)-.2);}
  oVel=aVel+acc*uDt;oOff=aOff+oVel*uDt;if(uCalm>.5){oVel=vec3(0.);oOff=vec3(0.);}
  vC+=vC*min(.7,length(aVel)*.22);
  gl_Position=s<.03?vec4(9.,9.,9.,1.):vec4(xy.x/uAsp,xy.y,clamp(-p.z*.3,-.99,.99),1.);
  gl_PointSize=max(1.,uPx*s*D/w);
}
