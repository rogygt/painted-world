export const GEMEINSAM=`
uniform float uT,uZeit,uFlink,uWinkel; uniform sampler2D uMal; uniform vec3 uKam,uSo,uSoF,uTurm;
uniform vec3 uZenit[2],uMitte[2],uHorizont[2],uWolkeH[2],uWolkeS[2],uSonneF[2],uUmgebung[2],uTief[2];
#define pal(a,t) mix(a[0],a[1],clamp((t-uT)*20.+.5,0.,1.))
vec3 kode(vec3 c){return sqrt(clamp(c,0.,2.5)*.4);}
vec3 dekode(vec3 c){return c*c*2.5;}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float malzeit(vec2 p){p+=vec2(sin(p.y*.9)+sin(p.y*2.3+1.),sin(p.x*.8)+sin(p.x*2.1+2.))*.9;return textureLod(uMal,vec2((p.x+450.)/900.,(p.y+540.)/800.),0.).r;}
vec3 himmel(float e,float c,float t){ // e height 0..1, c cloud 0..1
  vec3 f=mix(pal(uHorizont,t),pal(uMitte,t),smoothstep(.0,.17,e)); f=mix(f,pal(uZenit,t),smoothstep(.12,.52,e));
  vec3 w=mix(pal(uWolkeS,t),pal(uWolkeH,t),smoothstep(.55,.85,c)); return mix(f,w,smoothstep(.48,.6,c));}
vec3 scheibe(vec3 c,vec3 r,float t){ float g=max(0.,dot(r,uSoF)),n=smoothstep(.75,.95,t),g2=g*g,g7=g2*g2*g2*g; c=mix(c,pal(uHorizont,t)*vec3(1.12,1.0,.86),(1.-n)*.85*g7*g2*smoothstep(1.,.55,abs(t*3.-1.))+(1.-n)*.75*g7*g2*(t<.16?1.-t*6.:0.)); float ring=.5+.5*sin(acos(min(g,1.))*70.-1.);
  c+=mix(pal(uSonneF,t)*vec3(.62,.40,.17),vec3(.75,.72,.42),n)*(g7*g7*g7*g7*(.45+.55*ring)+.35*g7*(1.-n)); return mix(c,mix(vec3(2.1,1.62,.80),vec3(1.5,1.4,.95),n),smoothstep(.9965,.9982,g)); }
uniform sampler2D uSpTex,uSchTex; uniform mat4 uSpM,uSchM; uniform float uWasserY,uSpiegel;
// The picture in the water: place on the water, shifted by the waves
vec3 spiegeln(vec3 P,vec2 j,float e,float t){ vec4 q=uSpM*vec4(P,1.); vec4 c=textureLod(uSpTex,clamp(q.xy/q.w+j,.003,.997),.6); return mix(himmel(e,0.,t),dekode(c.rgb/max(c.a,.001)),smoothstep(.05,.6,c.a)); }
vec3 spiegelweich(vec3 P,vec2 j,float t){ vec4 q=uSpM*vec4(P,1.); vec4 c=textureLod(uSpTex,clamp(q.xy/q.w+j,.003,.997),3.7); return mix(himmel(.1,0.,t),dekode(c.rgb/max(c.a,.001)),smoothstep(.05,.6,c.a)); }
// Shadows thrown by the rough shapes under sun or moon
float schlag(vec3 P){ vec3 s=(uSchM*vec4(P,1.)).xyz; vec2 r=abs(s.xy-.5); float m=max(r.x,r.y); if(m>.495||s.z>.999)return 0.; float d=textureLod(uSchTex,s.xy,0.).r; return smoothstep(.0004,.0014,s.z-d)*smoothstep(.495,.42,m); }
vec3 lampen(vec3 P,float t){ float n=smoothstep(.84,.98,t); if(n<=0.)return vec3(0.); vec3 a=P-(uTurm+vec3(4.1,-10.6,9.6)),b=P-(uTurm+vec3(6.6,-10.6,10.7)),c=P-(uTurm+vec3(-.6,-9.6,2.2)); float k=1./(1.+dot(a,a)*.28)+1./(1.+dot(b,b)*.28)+.55/(1.+dot(c,c)*.30);
  vec2 q=P.xz-uTurm.xz; float l=length(q)+1e-3; float an=acos(clamp(dot(q/l,vec2(cos(uWinkel),sin(uWinkel))),-1.,1.)); k+=.85*exp(-an*an/.030)*smoothstep(2.,6.,l)*exp(-l*.012); return vec3(1.55,1.0,.42)*k*n; }
vec3 tiefe(float t){ return pal(uTief,t); }
// Glitter: how steep would a wave have to be here to show the sun?
float glitzern(vec3 P,float z,float t){ vec3 h=normalize(normalize(uKam-P)+uSoF); float st=dot(h.xz,h.xz)/max(h.y*h.y,1e-4); return step(1.-.80*exp(-st/.030),z); }
vec3 licht(vec3 farbe,vec3 n,float schatten,float t){ float k=dot(n,uSo),d=max(0.,k)*.85+.15*max(0.,k*.5+.5); d*=1.-schatten; return farbe*(pal(uUmgebung,t)*(.75+.25*n.y)+pal(uSonneF,t)*d);}
vec3 ferne(vec3 f,float d,float t){float k=1.-exp(-max(0.,d-20.)*.0036); return mix(f,mix(pal(uHorizont,t),pal(uMitte,t),.35),k*.60);}
`,STRICH_VS=`
layout(location=0) in vec2 eck; layout(location=1) in vec3 iPos; layout(location=2) in vec4 iDirA; layout(location=3) in vec4 iNrmS; layout(location=4) in vec2 iMas; layout(location=5) in vec4 iFarS;
uniform mat4 viewMatrix,projectionMatrix; uniform float uAlles,uHim,uN,uD0,uFertig,uVoll; uniform vec4 uRog;
out vec2 vUv; out vec3 vF,vF2; out float vSeed,vTief,vNass; flat out float vStift; out vec2 vT,vS; flat out float vArt;
${GEMEINSAM}
#define WEG {gl_Position=vec4(2.,2.,2.,1.);return;}
void main(){
  float s=iFarS.w,art=floor(iDirA.w*127.+.5),sch=iNrmS.w*1.27,t=clamp(uT+(s-.5)*.05,0.,1.),rang=(float(gl_InstanceID)+.5)/uN; vec3 P=iPos,D=iDirA.xyz,iNrm=iNrmS.xyz,N=iNrm,iFar=iFarS.xyz; vec2 M=iMas; vArt=art; vSeed=s; vNass=0.; vStift=0.;
  vec3 c=iFar; float w=1.,alt=9.,d; vec3 K; bool him=false;
#ifdef HIMMEL
  if(art==9.){ float n=smoothstep(.82,.97,t); if(n<=0.||(uAlles<.5&&uHim<.5))WEG float br=.34+P.x*.070; vec3 e=vec3(cos(uWinkel),0.,sin(uWinkel)),q=vec3(-e.z,0.,e.x); D=e;
    P=uTurm+e*P.x+q*P.y*br+vec3(0.,P.z*br,0.); N=normalize(uKam-P); D=normalize(D+(q*iPos.y+vec3(0.,iPos.z,0.))*.05); }
  him=art==3.; float hw;
  if(him){ vec3 r=normalize(P); hw=clamp((uHim*1.12-(.62*(.5-.5*r.z*sqrt(max(0.,1.-r.y*r.y)))+.18*(1.-r.y)+.20*s))/.05,0.,1.); P+=vec3(uKam.x,0.,uKam.z); } else hw=clamp((uHim*1.12-(.86+.14*s))/.05,0.,1.);
  if(uAlles<.5){ if(hw<=0.)WEG alt=hw*.38; w=1.-(1.-hw)*(1.-hw); }
  K=normalize(uKam-P); d=distance(uKam,P); { float g=(uVoll*1.22-rang)/(.22*uVoll); if(g<=0.)WEG M*=vec2(pow(uVoll,-.30),pow(uVoll,-.62))*min(g,1.); }
#else
  K=uKam-P; d=length(K); K/=d;
  bool fern=P.z<-440.;
  if(uSpiegel>.5&&(art==4.||P.y<uWasserY+.09))WEG
  if(fern){ if(uAlles<.5){float hw=clamp((uHim*1.12-(.86+.14*s))/.05,0.,1.); if(hw<=0.)WEG alt=hw*.38; w=1.-(1.-hw)*(1.-hw);} }
  else if(uFertig<.5){ float geb=malzeit(P.xz)+(s*1.5+min(1.2,max(0.,P.y)*.05)+(art==1.?.7:art==6.?1.1:art==2.?.5:0.)+(P.y>.3?.7*sin(P.x*2.1+P.y*1.7)*sin(P.z*1.9-P.y*2.3):0.))*uFlink;
    alt=uZeit-geb; w=clamp(alt/.38,0.,1.); w=1.-(1.-w)*(1.-w);
    if(alt<=0.){ // still bare canvas: a few strokes stay as pencil marks
      bool stift=(art==1.&&rang<.085)||(((art==6.&&d>9.)||art==2.)&&rang<.07&&d<45.)||(art==7.&&rang<.05)||(art==0.&&rang<.05*smoothstep(8.,40.,d)); if(!stift||uSpiegel>.5)WEG if(art==0.)M.y*=.4; vStift=1.; w=1.; } }
  // Further away fewer strokes, and those are broader
  if(vStift<.5){ float an=min(uVoll,pow(uD0/max(d,.5),1.25)*uVoll),g=(an*1.22-rang)/(.22*an); if(g<=0.)WEG g=min(g,1.); an=max(an,.02); M*=art==2.?vec2(pow(an,-.10),pow(an,-.70)*g):vec2(pow(an,-.30),pow(an,-.62))*(.35+.65*g); }
  if((art==7.||art==5.)&&dot(iNrm,K)<.02)WEG
  if(art==1.&&dot(iNrm,K)<-.30)WEG
#endif
  vNass=exp(-alt*.9);
  float wind=sin(uZeit*1.3+P.x*.35+P.z*.22)*.5+sin(uZeit*2.7+s*6.3)*.3;
#ifdef WASSER
  { float b=sin(uZeit*.9+s*40.+P.x*.2);P.y+=.03*b;P.x+=.25*b*(1.+d*.01);N=normalize(mix(N,K,clamp(d*.004,.0,.35))); vec3 q=normalize(vec3(K.z,0.,-K.x));D=normalize(mix(D,q*sign(dot(D,q)+1e-4),.8));M*=mix(.74,1.,smoothstep(.8,9.,d)); }
#endif
#ifdef LAND
  if(art==10.){ float q=fract(s*17.3+uZeit*iFar.z); P=iPos+D*iFar.y*q+vec3(0.,-iFar.x*q*q,0.); D=normalize(D*iFar.y+vec3(0.,-2.*iFar.x*q-.4,0.)); N=normalize(uKam-P); M.x*=.55+.6*q; }
  if(art==1.){P+=vec3(wind,.3*wind,.4*wind)*.05;N=normalize(mix(N,K,.55));}
  if(art==6.){P+=vec3(wind,0.,0.)*.05;if(sch<0.)P+=K*.06;N=normalize(mix(N,K,.5));}
  if(art==2.){N=normalize(vec3(K.x,.25,K.z));D=normalize(D+vec3(wind,0.,wind*.5)*.13);}
#endif
  if(!him&&art!=2.){float f=dot(N,K);if(f<.22)N=normalize(N+K*(.22-f));}
#ifdef HIMMEL
  if(him){ if(sch>.5){ float n=smoothstep(.72,.95,t); if(n<=0.)WEG
      float fl=.85+.15*sin(uZeit*2.+iFar.y*30.); c=mix(himmel(iFar.z,0.,t),iFar.x>1.8?vec3(1.5,1.25,.7):iFar.x>1.3?vec3(1.05,.86,.42):vec3(.42,.62,.78),n*fl*(iFar.x>1.8?1.:iFar.x>1.3?.62:.26)); M*=n;}
    else { vec3 r=normalize(iPos); c=himmel(iFar.x,iFar.y,t); float g=max(0.,dot(r,uSoF)); c=scheibe(c,r,t);
      if(g>.95){vec3 q=normalize(cross(uSoF,r));D=normalize(mix(D,q*sign(dot(D,q)),smoothstep(.95,.975,g)));}
      c*=.90+.22*fract(s*7.3);
      D=normalize(D+cross(N,D)*.18*sin(uZeit*.35+iFar.y*9.)); P+=D*11.*sin(uZeit*.7+iFar.y*8.+s*1.5); } }
  else if(art==8.){ float h=clamp(.12+.42*iNrm.y+.42*dot(iNrm,uSo)+.30*iFar.y+(iFar.x-.5)*.62,0.,1.); vec3 wt=mix(pal(uWolkeS,t),pal(uMitte,t),.35); c=mix(mix(wt,pal(uWolkeS,t),smoothstep(0.,.35,h)),pal(uWolkeH,t)*1.12,smoothstep(.30,.80,h)); c*=.90+.20*fract(s*9.1); c=mix(c,mix(pal(uHorizont,t),pal(uMitte,t),.4),.16+.16*(1.-iFar.y)); }
  else { vec3 r=normalize(P-uKam); float e=clamp(asin(clamp(r.y,0.,1.))/1.5,0.,1.); vec3 un=scheibe(himmel(e,0.,t),r,t); if(r.y<0.)un=tiefe(t)*2.5; float ka=(1.-smoothstep(.55,1.,length(iPos.yz)))*pow(1.-iFar.z,2.2)*smoothstep(.84,.98,t); if(ka<.06+.30*iFar.y)WEG c=mix(un,vec3(1.75,1.28,.50),clamp(ka*.80*(.6+.5*iFar.x),0.,1.)); }
#endif
#ifdef WASSER
  { float r1=fract(iFar.x*9.1),r2=fract(iFar.x*3.7),r3=fract(iFar.x*5.3+uZeit*.13); float e=mix(.02,.40,r2*r2);
      float wl=.6*sin(P.z*1.7+P.x*.35+uZeit*1.5)+.4*sin(P.z*3.3-P.x*.8+uZeit*2.1); vec2 j=vec2((r1-.5)*.012,(wl*.014+(r2-.5)*.050)*smoothstep(0.,10.,d)+(r2-.5)*.012);
      vec3 ob=abs(P.y-uWasserY)<1.?spiegeln(P,j,e,t):himmel(e,iFar.y>.62?.75:0.,t); float fr=.34+.66*pow(1.-clamp(K.y,0.,1.),2.4);
      c=mix(tiefe(t)*(.7+.6*r1),ob,fr)*(.80+.40*r3); if(r1>.90)c=mix(c,ob*1.18+.03,.6);
      c=mix(c,smoothstep(.75,.95,t)>.5?vec3(1.45,1.35,.88):vec3(2.0,1.55,.90),glitzern(P,r3,t)*.92); c=ferne(c,d*.35,t);}
#endif
#ifdef LAND
  if(art==10.){ float ge=pow(max(0.,dot(-K,uSo)),3.); c=mix(mix(pal(uMitte,t),vec3(.30,.48,.82),.6)*.90,mix(vec3(.92,.96,1.06),pal(uWolkeH,t)*1.02,.5*ge+.2),smoothstep(.30,.90,fract(s*7.1))); c=mix(c,mix(c,vec3(1.45,.88,.34),.70)*(.70+.6*fract(s*3.3)),ge*ge*.95); c=ferne(c,d*.6,t); }
  else if(art==5.){ float n=smoothstep(.55,.85,t); c=mix(vec3(.10,.16,.24)*(.7+s),iFar*2.1,n);c=ferne(c,d*.5,t);}
  else { float kon=0.; vec3 LN=art==2.||art==6.?vec3(.0,.995,.0995):iNrm; float sc=max(sch,.92*schlag(P+(art==1.?iNrm*.55:vec3(0.,.10,0.)+iNrm*.10)+vec3(fract(s*31.7)-.5,0.,fract(s*17.3)-.5)*(art==1.?.5:.28)*(.6+min(d,60.)*.02)));
    if(uRog.w>0.){vec2 q=P.xz-uRog.xz;if(dot(q,q)<9.){vec2 r=-normalize(uSo.xz);float a=dot(q,r),b=dot(q,vec2(-r.y,r.x));float e=length(vec2((a-.42)/.95,b/.34));sc=max(sc,uRog.w*.88*(1.-smoothstep(.72,1.05,e+(s-.5)*.25))*step(abs(P.y-uRog.y),.5));kon=uRog.w*(1.-smoothstep(.45,1.10,length((q-r*.05)/vec2(.46,.34))))*step(abs(P.y-uRog.y),.4);}}
    c=licht(iFar,LN,sc,t)+iFar*lampen(P,t)*(art==7.?.16:1.); c=mix(c,c*vec3(.80,.90,1.30),sc*.85); c*=mix(vec3(1.),vec3(.34,.32,.52),kon); c=ferne(c,d,t);}
  float nahe=art==0.?smoothstep(.6,2.6,d):art==2.||art==6.?smoothstep(.5,1.6,d):art==1.?smoothstep(.4,1.8,d):1.; M*=vec2(.55+.45*nahe,nahe);
#endif
  vec3 Q=normalize(cross(N,D)); D=normalize(cross(Q,N)); float u=eck.x,v=eck.y; float ul=mix(-.5,u,w);
  float bo=(fract(s*13.7)-.5)*.22; if(art==2.)bo*=1.8;
  float sp=1.; if(art==2.){float h=u+.5;sp=1.55*pow(max(0.,1.-h),.62)*smoothstep(-.35,.28,h);} vec3 W=P+D*(ul*M.x)+Q*(v*M.y*sp*(.35+.65*w)+bo*M.x*(ul*ul*4.-1.)*.5)+N*(s*.02);
  vec4 q=viewMatrix*vec4(W,1.); gl_Position=projectionMatrix*q; vTief=-q.z; vUv=vec2(u+.5,v+.5); vF=c; vF2=c*mix(vec3(1.20,1.03,.80),vec3(.78,.92,1.24),fract(s*5.7))*(.82+.38*fract(s*11.3));
  vT=normalize((viewMatrix*vec4(D,0.)).xy+1e-4); vS=normalize((viewMatrix*vec4(Q,0.)).xy+1e-4);
}`,STRICH_FS=`
out vec4 a; in vec2 vUv; in vec3 vF,vF2; in float vSeed,vTief,vNass; flat in float vStift; in vec2 vT,vS; flat in float vArt; uniform sampler2D uPinsel; uniform float uRelief;
void main(){ float k=floor(vSeed*7.99); if(vStift>.5){vec2 q=(vUv-.5)*2.;if(dot(q,q)>1.)discard;a=vec4(fract(vSeed*7.7),.9,1.,0.);return;}
  vec4 p=texture(uPinsel,(vec2(mod(k,2.),floor(k*.5))+clamp(vUv,.01,.99))*vec2(.5,.25),-.45); // r height, g b slope along and across, a cover and colour
#ifdef LAND
  if(vArt==2.){if(p.a<.25&&vUv.x<.04)discard;}else
#endif
  if(p.a<.25)discard;
  float bu=clamp((p.a-.5)*2.,0.,1.); vec2 h=p.gb*2.-1.; h*=abs(h); const vec2 L=vec2(-.6,.8); float r=-(h.x*dot(vT,L)*.5+h.y*dot(vS,L));
#ifdef HIMMEL
  float nah=.85,re=vArt==9.?1.:.45,mi=vArt==3.?.45:.75;
#else
  float nah=clamp(46./vTief,.28,1.);
#ifdef WASSER
  float re=.95,mi=.45;
#else
  float re=1.,mi=.75; if(vArt==10.)nah=.85;
#endif
#endif
  vec3 c=mix(vF,vF2,smoothstep(.42,.78,bu)*mi)*(.93+.16*bu);
#ifdef LAND
  if(vArt==2.)c*=mix(.50,1.14,smoothstep(0.,.8,vUv.x))*(vUv.y<.5?1.14:.80);
#endif
  c*=mix(1.,mix(.66,1.13,smoothstep(.10,.62,p.r)),nah*re); c*=1.+clamp(r*uRelief*nah,-.34,.5); float gl=max(0.,r*1.5*nah); c+=vec3(1.,.97,.9)*gl*gl*gl*(.5+1.4*vNass);
  a=vec4(sqrt(clamp(c,0.,2.5)*.4),1.);}`;const e="float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(dot(i,vec2(1.,57.))),h1(dot(i+vec2(1,0),vec2(1.,57.))),f.x),mix(h1(dot(i+vec2(0,1),vec2(1.,57.))),h1(dot(i+vec2(1,1),vec2(1.,57.))),f.x),f.y);}";export const GRUND_VS="in vec3 iFar; out vec3 vP,vN,vF; out float vT; void main(){vP=position;vN=normal;vF=iFar;vec4 q=viewMatrix*vec4(position,1.);vT=-q.z;q.xyz*=1.0035;gl_Position=projectionMatrix*q;}",GRUND_FS=`layout(location=0) out vec4 a; in vec3 vP,vN,vF; in float vT; uniform float uAlles,uHim; uniform vec4 uRog;
${GEMEINSAM}${e}
void main(){ if(uSpiegel>.5&&(vF.r<-.5&&vF.r>-1.5||vF.r>-.5&&vP.y<uWasserY+.05))discard; bool wo=vF.r<-1.5; vec3 n=normalize(gl_FrontFacing?vN:-vN); float m=1.;
  if(uAlles<.5){ if(vP.z<-440.||wo||vF.r<-.5&&vP.y<-12.)m=smoothstep(.93,.99,uHim); else{ float geb=malzeit(vP.xz)+(.9+n2(vP.xz*2.+vP.y*1.7)*.9+.7*sin(vP.x*2.1+vP.y*1.7)*sin(vP.z*1.9-vP.y*2.3))*uFlink; m=smoothstep(0.,.25,uZeit-geb); }
    if(m<.02+.96*n2(vP.xz*7.+vP.y*5.)){ a=vec4(normalize((viewMatrix*vec4(n,0.)).xyz).xy*.5+.5,.5+.5*dot(n,uSo),0.); return; } }
  vec3 c; if(wo){c=mix(pal(uWolkeS,uT),pal(uWolkeH,uT),clamp(.40*dot(n,uSo)+.40*n.y+.18,0.,1.));c=mix(c,mix(pal(uHorizont,uT),pal(uMitte,uT),.4),.25);}else if(vF.r<-.5){vec3 K=normalize(uKam-vP);float w=n2(vec2(vP.x*.9,vP.z*3.1)+uZeit*.5)-.5;c=abs(vP.y-uWasserY)<1.?spiegelweich(vP,vec2(w*.01,w*.03),uT):himmel(.1,0.,uT);c=mix(tiefe(uT),c,.30+.62*pow(1.-clamp(K.y,0.,1.),2.4))*.92;c=ferne(c,vT*.35,uT);}else{float rs=max(.12,.88*schlag(vP+n*.12+vec3(n2(vP.xz*3.)-.5,.05,n2(vP.xz*3.+9.)-.5)*.35));if(uRog.w>0.){vec2 q=vP.xz-uRog.xz,r=-normalize(uSo.xz);rs=max(rs,uRog.w*.86*(1.-smoothstep(.8,1.05,length(vec2((dot(q,r)-.42)/.95,dot(q,vec2(-r.y,r.x))/.34))))*step(abs(vP.y-uRog.y),.6));}vec3 fl=vF*mix(.80,1.18,smoothstep(.30,.70,n2(vec2(dot(vP,vec3(2.3,7.,1.7)),dot(vP,vec3(3.1,-2.,6.7))))));c=licht(fl*.95,n,rs,uT)+vF*.8*lampen(vP,uT)*(n.y>.6&&vP.y<uKam.y?1.:.14);c=ferne(c,vT,uT);}
  a=vec4(kode(c),1.);}`,KUPPEL_VS="out vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cameraPosition.x,0.,cameraPosition.z),1.);}",KUPPEL_FS=`layout(location=0) out vec4 a; in vec3 vP; uniform float uAlles,uHim;
${GEMEINSAM}${e}
void main(){vec3 r=normalize(vP);if(uAlles<.5){float m=smoothstep(.0,.06,uHim*1.12-(.62*(.5-.5*r.z*sqrt(max(0.,1.-r.y*r.y)))+.18*(1.-max(0.,r.y))+.16));if(m<.02+.96*n2(vP.xz*.06+vP.y*.09)){a=vec4(.5,.5,1.,0.);return;}}a=vec4(kode(scheibe(himmel(clamp(asin(clamp(r.y,0.,1.))/1.5,0.,1.),0.,uT),r,uT)*.92),1.);}`,BILD_FS=`layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D uA,uTiefe,uGl,uKorn; uniform vec3 uWasch; uniform vec2 uPx,uBlick,uNF; uniform float uToenung,uFertig,uSkizze;
vec3 dekode(vec3 c){return c*c*2.5;}
vec3 aces(vec3 x){x*=.92;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 zeig(vec3 c){return pow(aces(c),vec3(1./2.2));}
float weit(vec2 uv){float d=texture(uTiefe,uv).r;return uNF.x*uNF.y/(uNF.y-(uNF.y-uNF.x)*d);}
vec3 nor(vec4 a,vec3 m){if(a.a>.5)return m;vec2 n=a.rg*2.-1.;return vec3(n,sqrt(max(0.,1.-dot(n,n))))*.5+.5;}
float kante(vec2 uv,float w,float c,vec4 A){vec2 e=uPx*w;float r=weit(uv+vec2(e.x,0.)),l=weit(uv-vec2(e.x,0.)),u=weit(uv+vec2(0.,e.y)),d=weit(uv-vec2(0.,e.y));
  float t=min(min(c,min(r,l)),min(u,d)); float dd=(abs(r+l-2.*c)+abs(u+d-2.*c))/(t+.5); vec3 m=nor(A,vec3(.5,.5,1.)); float nn=length(nor(texture(uA,uv+vec2(e.x,0.)),m)-nor(texture(uA,uv-vec2(e.x,0.)),m))+length(nor(texture(uA,uv+vec2(0.,e.y)),m)-nor(texture(uA,uv-vec2(0.,e.y)),m)); return smoothstep(.05,.16,dd)+smoothstep(.45,1.1,nn)*.75;}
void main(){ float mass=1./(uPx.y*1080.); vec2 px=gl_FragCoord.xy/mass; vec4 k1=texture(uKorn,(px+uBlick)/512.); float wr=k1.r*4.-2.; vec4 a=texture(uA,vUv); float m=uFertig>.5?1.:a.a; vec3 g=vec3(0.),c;
  if(m>0.){ g=zeig(dekode(a.rgb)+texture(uGl,vUv).rgb); float lu=dot(g,vec3(.3,.59,.11)); g=mix(vec3(lu),g,1.12); vec2 e=uPx*mass*vec2(-.75,1.0); vec4 q1=texture(uA,vUv+e),q2=texture(uA,vUv-e); if(min(q1.a,q2.a)>.5){vec3 W=vec3(.3,.59,.11); g*=1.+clamp((dot(zeig(dekode(q2.rgb)),W)-dot(zeig(dekode(q1.rgb)),W))*.70,-.12,.12);} g*=1.+wr*.062; }
  c=g; if(m<.999){ vec4 k2=texture(uKorn,px/512.); vec2 zit=(k2.ba-.5)*5.*uPx*mass; vec2 q=vUv+zit,q3=vUv-zit*1.6+uPx*1.5; float tief=weit(vUv); float k=max(kante(q,1.1*mass,weit(q),texture(uA,q)),.55*kante(q3,1.0*mass,weit(q3),texture(uA,q3))); float korn=k2.g; k*=smoothstep(.12,.62,korn+k*.35);
    float sch=mix(a.b,1.,step(.5,a.a)),sr=k2.b*1.4; float hs=smoothstep(.55,.95,sin((px.x+px.y*.75)*.62+sr*3.))*smoothstep(.55,.15,sch)*step(tief,600.)*smoothstep(260.,20.,tief);
    vec3 lein=vec3(.925,.895,.835)*(1.+wr*.13+.022*(k2.a-.5)); lein=mix(lein,lein*mix(vec3(1.),uWasch,.62),uToenung*smoothstep(14.,110.,tief)*step(tief,1200.)*(tief>470.?.42:1.)*(.75+.5*k2.b)); vec3 blei=vec3(.23,.22,.25); lein=mix(lein,blei,clamp(k*.78*(tief>470.?.62*smoothstep(1600.,500.,tief):smoothstep(700.,60.,tief))+hs*.30*korn*1.5,0.,.86)*uSkizze); c=mix(lein,g,smoothstep(0.,1.,m)); }
  vec2 q=vUv-.5; o=vec4(c*(1.-.22*dot(q,q)),1.); }`;
