// Motor de vídeo 3D vertical. Tudo é função do tempo: o mesmo segundo gera sempre o mesmo quadro.
// Unidades: chão em y=0. Com a câmera a z=13 cabe x de -2.2 a 2.2 e y de 0 a 5. A legenda ocupa a faixa logo abaixo do chão.
import * as T from 'three';
import {RoomEnvironment} from './three/RoomEnvironment.js';
import {RoundedBoxGeometry} from './three/RoundedBoxGeometry.js';
export {T};
const K=+(new URLSearchParams(location.search).get('k')||1);
export const W=720,H=1280;

// ---------- movimento ----------
export const limita=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const entre=(t,a,b)=>limita((t-a)/(b-a));            // 0 antes de a, 1 depois de b
export const suave=x=>x*x*(3-2*x);                          // acelera e freia
export const freia=x=>1-Math.pow(1-x,3);                    // chega rápido, para macio
export const quica=x=>{const c=1.5;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)}; // passa um pouco e volta
export const mistura=(a,b,k)=>a+(b-a)*k;
export const surge=(t,a,d=.4)=>t<a?.001:Math.max(.001,quica(entre(t,a,a+d))); // para usar em scale
export const pancada=(t,a,d=.16)=>Math.sin(entre(t,a-d*.4,a+d)*Math.PI);      // 0 -> 1 -> 0 em volta de a
export const treme=(t,a,d=.5,f=9)=>t<a?0:Math.sin((t-a)*f*6.28)*Math.pow(1-entre(t,a,a+d),2);

// ---------- materiais ----------
export const cor={destaque:'#2fd6a3',claro:'#ecebe6',escuro:'#17191d',tinta:'#1b1d21',erro:'#e5392e',fundo:'#34353c'};
export const material=(c,metal=.1,aspero=.4,x={})=>new T.MeshStandardMaterial({color:c,metalness:metal,roughness:aspero,...x});
export const mat={};
let env;
function criaMateriais(){
  mat.metal=material('#c9ced6',1,.2);mat.escuro=material(cor.escuro,.75,.36);mat.claro=material(cor.claro,.05,.42);
  mat.preto=material('#0a0b0d',.4,.3);mat.destaque=material(new T.Color(cor.destaque).multiplyScalar(.68),.15,.35,{emissive:cor.destaque,emissiveIntensity:.16});
  mat.erro=material(cor.erro,.2,.4,{emissive:cor.erro,emissiveIntensity:.2});mat.papel=material('#f3f1ea',0,.8);
  mat.madeira=material('#7a5234',.05,.65);mat.vidro=material('#bcd3e6',.2,.08,{transparent:true,opacity:.28,depthWrite:false});
}

// ---------- formas básicas (o último argumento é sempre o grupo onde entram) ----------
export const malha=(g,m,p)=>{const x=new T.Mesh(g,m);x.castShadow=x.receiveShadow=true;p&&p.add(x);return x};
export const caixa=(w,h,d,raio,m,p)=>malha(new RoundedBoxGeometry(w,h,d,4,Math.min(raio,w/2.01,h/2.01,d/2.01)),m,p);
export const cilindro=(rTopo,rBase,h,m,p,n=64)=>malha(new T.CylinderGeometry(rTopo,rBase,h,n),m,p);
export const esfera=(r,m,p)=>malha(new T.SphereGeometry(r,40,28),m,p);
export const anel=(r,esp,m,p)=>malha(new T.TorusGeometry(r,esp,16,72),m,p);
export const grupo=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p&&p.add(g);return g};
export function perfil(pontos,prof,m,p,chanfro=.04){ // recorte plano com espessura: pontos [[x,y],...]
  const s=new T.Shape();pontos.forEach((a,i)=>i?s.lineTo(...a):s.moveTo(...a));s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:prof,bevelEnabled:chanfro>0,bevelSize:chanfro,bevelThickness:chanfro,bevelSegments:3});g.translate(0,0,-prof/2);return malha(g,m,p)}

// ---------- telas e textos desenhados em 2D ----------
export function pintura(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return{c,x:c.getContext('2d'),t,w,h,pronto(){t.needsUpdate=true}}}
export const retangulo=(x,a,b,w,h,r,c)=>{x.fillStyle=c;x.beginPath();x.roundRect(a,b,w,h,r);x.fill()};
export const escreve=(x,s,a,b,tam,c,peso=600,al='left',max)=>{x.font=`${peso} ${tam}px Inter`;x.fillStyle=c;x.textAlign=al;if(max){const m=x.measureText(s).width;if(m>max)x.font=`${peso} ${Math.floor(tam*max/m)}px Inter`}x.fillText(s,a,b)};
export const cola=(pt,w,h,p,z=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:pt.t,toneMapped:false}));m.position.z=z;p.add(m);return m};
export function texto3d(s,w,h,p,o={}){ // placa com texto que se ajusta sozinho à largura
  const g=grupo(p),d=o.prof||.28,px=260,u=pintura(Math.round(w*px),Math.round(h*px));caixa(w,h,d,.07,o.material||mat.escuro,g);
  const linhas=String(s).split('\n'),n=linhas.length,tam=u.h*(o.tam||.62)/n;
  g.escreve=v=>{const L=String(v).split('\n');retangulo(u.x,0,0,u.w,u.h,0,o.fundo||'#f1f0ec');L.forEach((l,i)=>escreve(u.x,l,u.w/2,u.h*(i+.5)/L.length+tam*.35,tam,o.letra||cor.tinta,800,'center',u.w*.88));u.pronto()};
  g.escreve(s);cola(u,w-.12,h-.12,g,d/2+.004);return g}

// ---------- objetos prontos (todos nascem apoiados no chão, com a base em y=0) ----------
export function pedestal(p){const g=grupo(p);[[2.75,.26,0],[2.55,.2,.26],[2.35,.16,.46]].forEach(([r,h,y],i)=>{cilindro(r,r+.05,h,i==1?mat.metal:mat.escuro,g,96).position.y=y+h/2});g.children.forEach(m=>m.userData.livre=1);g.topo=.62;return g}
export function celular(p,desenha){ // desenha(x,w,h,t) pinta a tela; chame g.tela(t) no anda()
  const g=grupo(p);const c=grupo(g,0,2.1,0);caixa(2.05,4.1,.24,.24,mat.metal,c);caixa(1.97,4.02,.26,.22,mat.preto,c);const u=pintura(560,1180);cola(u,1.84,3.86,c,.134);
  g.tela=t=>{u.x.save();retangulo(u.x,0,0,u.w,u.h,0,'#f1f0ec');desenha&&desenha(u.x,u.w,u.h,t);u.x.restore();retangulo(u.x,190,20,180,38,19,'#000');u.pronto()};g.tela(0);return g}
export function monitor(p,desenha,w=4.2,h=2.6){const g=grupo(p);cilindro(.95,1,.12,mat.escuro,g).position.y=.06;cilindro(.12,.12,1.1,mat.metal,g).position.y=.6;const c=grupo(g,0,1.05+h/2,0);caixa(w,h,.2,.1,mat.escuro,c);const u=pintura(Math.round(w*250),Math.round(h*250));cola(u,w-.18,h-.18,c,.104);g.tela=t=>{retangulo(u.x,0,0,u.w,u.h,0,'#14161a');desenha&&desenha(u.x,u.w,u.h,t);u.pronto()};g.tela(0);return g}
export function notebook(p,desenha){const g=grupo(p);caixa(3.3,.13,2.15,.06,material('#9ea3ab',1,.33),g).position.y=.065;for(let r=0;r<5;r++)for(let c=0;c<13;c++)caixa(.19,.03,.19,.012,mat.preto,g).position.set(-1.38+c*.23,.14,-.72+r*.235);const l=grupo(g,0,.12,-1.05);l.rotation.x=-.2;caixa(3.3,2.15,.1,.05,material('#2a2c31',.9,.35),l).position.y=1.08;const u=pintura(1024,640);cola(u,3.1,1.94,l,.056).position.y=1.09;g.tampa=l;g.tela=t=>{retangulo(u.x,0,0,u.w,u.h,0,'#14161a');desenha&&desenha(u.x,u.w,u.h,t);u.pronto()};g.tela(0);return g}
export function seta(p){const s=[[0,0],[0,-1.5],[.36,-1.17],[.6,-1.75],[.86,-1.64],[.62,-1.07],[1.08,-1.05]].map(([x,y])=>[x-.4,y+1.8]);const g=grupo(p);perfil(s,.2,mat.claro,g,.05);const b=perfil(s,.08,mat.preto,g,.12);b.position.z=-.06;return g}
export function botao(p){const g=grupo(p);cilindro(1.7,1.8,.5,mat.escuro,g,80).position.y=.25;cilindro(1.45,1.45,.12,mat.metal,g,80).position.y=.52;g.tecla=cilindro(1.15,1.2,.6,mat.destaque,g,80);g.aperta=k=>{g.tecla.position.y=.85-.28*k};g.aperta(0);return g}
export function moeda(p,s='$'){const g=grupo(p),c=grupo(g,0,.95,0);const m=material('#e0a63a',1,.28);const a=cilindro(.95,.95,.18,m,c,80);a.rotation.x=Math.PI/2;[1,-1].forEach(z=>{const r=anel(.85,.05,m,c);r.position.z=z*.09;const u=pintura(256,256);u.x.clearRect(0,0,256,256);escreve(u.x,s,128,190,180,'#6a4505',800,'center',200);u.pronto();const k=new T.Mesh(new T.PlaneGeometry(1.4,1.4),new T.MeshBasicMaterial({map:u.t,transparent:true}));k.position.z=z*.1;if(z<0)k.rotation.y=Math.PI;c.add(k)});return g}
export function balao(s,p,o={}){const w=o.w||3.6,h=o.h||1.5;const g=grupo(p),c=grupo(g,0,h/2+.6,0);const b=texto3d(s,w,h,c,{prof:.35,material:mat.claro,...o});perfil([[-w*.3,-h/2+.05],[-w*.3-.25,-h/2-.55],[-w*.3+.5,-h/2+.05]],.26,mat.claro,c);g.escreve=b.escreve;return g}
export function papel(linhas,p,o={}){const w=o.w||2.4,h=o.h||3.2,g=grupo(p),c=grupo(g,0,h/2,0);caixa(w,h,.06,.02,mat.papel,c);const u=pintura(w*250|0,h*250|0);g.escreve=(L,ate=99)=>{retangulo(u.x,0,0,u.w,u.h,0,'#f3f1ea');L.forEach((l,i)=>{const y=70+i*(u.h-90)/Math.max(L.length,5);if(i<ate)escreve(u.x,l,44,y+34,i?44:60,cor.tinta,i?600:800,'left',u.w-88)});u.pronto()};g.escreve(linhas);cola(u,w-.02,h-.02,c,.034);return g}
export function relogio(p){const g=grupo(p),c=grupo(g,0,1.9,0);const b=cilindro(1.75,1.75,.5,mat.metal,c,96);b.rotation.x=Math.PI/2;anel(1.72,.13,mat.metal,c).position.z=.24;const u=pintura(512,512),x=u.x;retangulo(x,0,0,512,512,0,'#f1f0ec');x.translate(256,256);for(let i=0;i<60;i++){x.save();x.rotate(i*Math.PI/30);retangulo(x,i%5?-1.5:-4,-232,i%5?3:8,i%5?16:34,2,cor.tinta);x.restore()}u.pronto();const f=new T.Mesh(new T.CircleGeometry(1.62,96),new T.MeshStandardMaterial({map:u.t,roughness:.5}));f.position.z=.256;c.add(f);const mao=(l,e,m,z)=>{const q=grupo(c,0,0,z);caixa(e,l,.05,.02,m,q).position.y=l*.42;return q};g.hora=mao(.85,.11,mat.preto,.3);g.minuto=mao(1.35,.07,mat.destaque,.36);g.marca=h=>{g.hora.rotation.z=-h*Math.PI/6;g.minuto.rotation.z=-h*2*Math.PI};return g}
export function pacote(p,s){const g=grupo(p);const m=material('#b98a58',0,.75);caixa(2.4,1.7,2,.04,m,g).position.y=.85;caixa(2.42,.02,.3,.005,material('#e6cfa0',0,.5),g).position.y=1.705;caixa(.3,1.71,2.02,.005,material('#e6cfa0',0,.5),g).position.set(0,.855,0);if(s){const u=pintura(500,260);retangulo(u.x,0,0,500,260,0,'#f1f0ec');escreve(u.x,s,250,165,100,cor.tinta,800,'center',430);u.pronto();cola(u,1.3,.68,g,1.02).position.y=.85}return g}
export function grafico(valores,p,o={}){const g=grupo(p),n=valores.length,mx=Math.max(...valores),w=4.2/n;g.barras=valores.map((v,i)=>{const b=grupo(g,(i-(n-1)/2)*w,0,0),h=.15+3.2*v/mx;caixa(w*.68,h,w*.68,.05,i==(o.destaque??n-1)?mat.destaque:material('#6b7079',.3,.45),b).position.y=h/2;return b});g.sobe=(t,a=0,passo=.18)=>g.barras.forEach((b,i)=>{const k=freia(entre(t,a+i*passo,a+i*passo+.55));b.visible=k>0;b.scale.y=Math.max(.001,k)});return g}
export function cadeado(p){const g=grupo(p);caixa(2.2,1.8,.8,.18,mat.destaque,g).position.y=.9;const a=grupo(g,0,1.75,0);const m=malha(new T.TorusGeometry(.68,.16,16,48,Math.PI),mat.metal,a);m.position.y=.45;[-.68,.68].forEach(x=>cilindro(.16,.16,.6,mat.metal,a,24).position.set(x,.18,0));const f=cilindro(.2,.2,.1,mat.preto,g,32);f.rotation.x=Math.PI/2;f.position.set(0,1.02,.4);caixa(.13,.5,.08,.02,mat.preto,g).position.set(0,.72,.4);g.arco=a;g.abre=k=>{a.position.y=1.75+.35*k;a.rotation.y=.7*k};return g}
export function engrenagem(p,r=1.2,dentes=12,m){const g=grupo(p),c=grupo(g,0,r+.22,0),pt=[];for(let i=0;i<dentes;i++)[[-.32,1],[-.2,1.2],[.2,1.2],[.32,1]].forEach(([a,k])=>{const q=(i+a)*2*Math.PI/dentes;pt.push([Math.cos(q)*r*k,Math.sin(q)*r*k])});perfil(pt,.4,m||mat.metal,c);const e=cilindro(r*.35,r*.35,.56,mat.preto,c,40);e.rotation.x=Math.PI/2;g.gira=a=>{c.rotation.z=a};return g}
export function foguete(p){const g=grupo(p);const c=malha(new T.LatheGeometry([[0,0],[.45,0],[.62,.6],[.66,1.3],[.55,2.1],[.3,2.75],[0,3.1]].map(a=>new T.Vector2(...a)),48),mat.claro,g);c.position.y=.5;const j=anel(.24,.06,mat.metal,g);j.position.set(0,2.1,.6);esfera(.22,mat.preto,g).position.set(0,2.1,.5);for(let i=0;i<3;i++){const a=grupo(g);a.rotation.y=i*2.094+.52;const w=perfil([[.5,1.3],[1.15,.35],[1.15,-.1],[.5,.5]],.08,mat.destaque,a);w.position.y=.2}const f=g.fogo=malha(new T.ConeGeometry(.38,1.4,32),new T.MeshBasicMaterial({color:'#ffb347'}),g);f.rotation.x=Math.PI;f.position.y=-.15;f.castShadow=false;return g}
export function lampada(p){const g=grupo(p);const v=esfera(1.05,new T.MeshStandardMaterial({color:'#fff2cf',roughness:.15,transparent:true,opacity:.55,emissive:'#ffc55c',emissiveIntensity:0}),g);v.position.y=2.35;cilindro(.62,.42,.5,v.material,g).position.y=1.3;for(let i=0;i<4;i++){const a=anel(.4,.06,mat.metal,g);a.rotation.x=Math.PI/2;a.position.y=1.0-i*.15}cilindro(.36,.2,.3,mat.preto,g).position.y=.35;const l=new T.PointLight('#ffcf7a',0,14);l.position.y=2.4;g.add(l);g.acende=k=>{v.material.emissiveIntensity=1.3*k;v.material.opacity=.55+.42*k;l.intensity=60*k};return g}
export function lupa(p){const g=grupo(p),c=grupo(g,0,2.3,0);anel(1.15,.14,mat.metal,c);const v=new T.Mesh(new T.CircleGeometry(1.1,64),mat.vidro);c.add(v);const h=cilindro(.15,.19,1.7,mat.escuro,c,32);h.position.set(1.42,-1.42,0);h.rotation.z=Math.PI/4;return g}
export function microfone(p){const g=grupo(p);const c=esfera(.85,material('#8d929a',1,.35),g);c.position.y=3.9;c.scale.y=1.12;for(let i=0;i<9;i++){const a=anel(.86*Math.sin((i+1)*Math.PI/10),.018,mat.preto,g);a.rotation.x=Math.PI/2;a.position.y=3.9+.96*Math.cos((i+1)*Math.PI/10)}for(let i=0;i<8;i++){const a=anel(.87,.016,mat.preto,g);a.scale.y=1.11;a.position.y=3.9;a.rotation.y=i*Math.PI/8}const d=anel(.8,.09,mat.destaque,g);d.rotation.x=Math.PI/2;d.position.y=3.42;cilindro(.62,.36,2.2,material('#4a4d55',.8,.34),g).position.y=2.25;cilindro(.12,.12,1,mat.metal,g).position.y=.7;cilindro(1.1,1.2,.2,mat.escuro,g).position.y=.1;return g}
export function carimbo(s,p,o={}){return texto3d(s,o.w||3.2,o.h||1.1,p,{prof:.3,material:mat.erro,fundo:cor.erro,letra:'#fff',...o})}
export function ondas(p,n=3){const g=grupo(p);const r=[...Array(n)].map(()=>{const a=new T.Mesh(new T.TorusGeometry(1,.02,8,80),new T.MeshBasicMaterial({color:cor.destaque,transparent:true}));g.add(a);return a});g.pulsa=(t,v=1)=>r.forEach((a,i)=>{const z=((t*v+i/n)%1+1)%1;a.scale.setScalar(.8+z*1.8);a.material.opacity=(1-z)*.8});return g}

export const brilho=(c,k=.2)=>material(new T.Color(c).multiplyScalar(.62),.1,.4,{emissive:c,emissiveIntensity:k}); // cor viva sem ficar leitosa: k até .35
const vidro=(op=.22)=>material('#cfe6ff',.1,.06,{transparent:true,opacity:op,depthWrite:false,side:2});
export function bateria(p,c){const g=grupo(p);cilindro(1.5,1.5,.35,mat.metal,g,80).position.y=.18;const v=malha(new T.CylinderGeometry(1.42,1.42,3.5,64,1,true),vidro(.2),g);v.position.y=2.1;v.castShadow=false;const m=mat.metal.clone();m.side=2;malha(new T.LatheGeometry([[.62,4.45],[.62,3.95],[1.5,3.95],[1.5,3.65],[1.4,3.65],[1.4,3.82],[.52,3.82],[.52,4.45],[.62,4.45]].map(a=>new T.Vector2(...a)),64),m,g);const n=grupo(g,0,.36,0);cilindro(1.32,1.32,1,brilho(c||cor.destaque),n,64).position.y=.5;const s=grupo(g,0,2.2,1.55);caixa(.95,.26,.08,.04,mat.claro,s);caixa(.26,.95,.08,.04,mat.claro,s);g.enche=k=>{n.scale.y=Math.max(.02,3.3*k)};g.enche(.5);return g}
export function medidor(p){const g=grupo(p),c=grupo(g,0,2.15,0);const b=cilindro(2.05,2.05,.45,mat.metal,c,96);b.rotation.x=Math.PI/2;anel(2.02,.13,mat.escuro,c).position.z=.22;const u=pintura(640,640),x=u.x,A=.75*Math.PI,B=2.25*Math.PI;retangulo(x,0,0,640,640,0,'#0d1113');x.lineWidth=46;[[cor.erro,0,.3],['#ffb020',.3,.62],[cor.destaque,.62,1]].forEach(([k,a,z])=>{x.strokeStyle=k;x.beginPath();x.arc(320,320,246,A+(B-A)*a,A+(B-A)*z);x.stroke()});for(let i=0;i<=10;i++){x.save();x.translate(320,320);x.rotate(A+(B-A)*i/10);retangulo(x,176,-5,36,10,3,'#fff');x.restore()}u.pronto();const f=new T.Mesh(new T.CircleGeometry(1.92,96),new T.MeshBasicMaterial({map:u.t,toneMapped:false}));f.position.z=.235;c.add(f);const n=grupo(c,0,0,.34);perfil([[-.1,-.35],[.1,-.35],[.035,1.4],[-.035,1.4]],.05,brilho('#ffffff'),n,.02);const e=cilindro(.24,.24,.2,mat.metal,c,40);e.rotation.x=Math.PI/2;e.position.z=.36;g.marca=k=>{n.rotation.z=mistura(2.36,-2.36,k)};g.marca(0);return g}
export function termometro(p,c){const g=grupo(p),q=brilho(c||cor.erro,.25);esfera(.72,q,g).position.y=.86;esfera(.86,vidro(.25),g).position.y=.86;cilindro(.42,.42,3.2,vidro(.25),g,48).position.y=3;esfera(.42,vidro(.25),g).position.y=4.6;const t=cilindro(.23,.23,1,q,g,40);for(let i=0;i<8;i++)caixa(i%2?.3:.52,.07,.07,.02,mat.claro,g).position.set(i%2?.68:.79,1.95+i*.35,0);g.sobe=k=>{const h=mistura(.7,3.35,k);t.scale.y=h;t.position.y=1.2+h/2};g.sobe(0);return g}
export function torneira(p,c){const g=grupo(p),b=grupo(g,-.15,0,0),m=mat.metal;const f=cilindro(.75,.75,.16,m,b);f.rotation.z=Math.PI/2;f.position.set(-1.75,3.1,0);const a=cilindro(.36,.36,2.5,m,b);a.rotation.z=Math.PI/2;a.position.set(-.55,3.1,0);malha(new T.TorusGeometry(.6,.36,24,40,Math.PI/2),m,b).position.set(.7,2.5,0);cilindro(.36,.36,.3,m,b).position.set(1.3,2.36,0);cilindro(.44,.44,.16,m,b).position.set(1.3,2.2,0);cilindro(.42,.5,.5,m,b).position.set(-.2,3.5,0);cilindro(.13,.13,.6,m,b).position.set(-.2,4,0);const h=grupo(b,-.2,4.3,0);[0,1].forEach(i=>{caixa(1.9,.26,.3,.13,mat.erro,h).rotation.y=i*Math.PI/2});esfera(.24,m,h).position.y=.08;const l=brilho(c||'#3aa0ff'),j=cilindro(1,1,1.95,l,b,40);j.position.set(1.3,1.17,0);cilindro(.95,.95,.06,l,b,64).position.set(1.3,.1,0);g.abre=(k,t=0)=>{h.rotation.y=.4-k*5;j.visible=k>.01;j.scale.x=j.scale.z=.34*k*(1+.05*Math.sin(t*31))+.001};g.abre(1);return g}
export function ampulheta(p,c){const g=grupo(p);[.16,4.44].forEach(y=>cilindro(1.6,1.6,.3,mat.madeira,g).position.y=y);[0,1,2].forEach(i=>{const a=i*2.094+.52;cilindro(.09,.09,4.1,mat.madeira,g,20).position.set(Math.cos(a)*1.42,2.3,Math.sin(a)*1.42)});malha(new T.LatheGeometry([...Array(41)].map((_,i)=>{const u=i/20-1;return new T.Vector2(.1+1.08*Math.pow(Math.sin(Math.min(1,Math.abs(u)*1.15)*Math.PI/2),1.25),2.3+u*2)}),64),vidro(.25),g).castShadow=false;const a=brilho(c||cor.destaque),q=grupo(g,0,2.32,0),k1=malha(new T.ConeGeometry(1,1,48),a,q);k1.rotation.x=Math.PI;k1.position.y=.5;const b=grupo(g,0,.32,0);malha(new T.ConeGeometry(1.08,1,48),a,b).position.y=.5;const f=cilindro(.045,.045,1.9,a,g,16);f.position.y=1.4;g.escorre=k=>{const s=mistura(1,.4,k);q.scale.set(s*.98,s*1.25,s*.98);b.scale.y=mistura(.3,1.2,k);f.visible=k<1};g.escorre(0);return g}
export function tomada(p){const g=grupo(p),a=grupo(g,-.75,2.2,0);a.rotation.y=.62;a.scale.setScalar(.92);caixa(2.7,3.7,.18,.12,mat.claro,a);caixa(1.75,1.25,.1,.3,material('#d6d5cf',.05,.5),a).position.z=.1;const P=[[-.38,0],[0,-.14],[.38,0]];P.forEach(([x,y])=>{const f=cilindro(.11,.11,.04,mat.preto,a,24);f.rotation.x=Math.PI/2;f.position.set(x,y,.155)});const q=grupo(a),m=material('#22262b',.2,.4);caixa(1.35,.85,.75,.25,m,q).position.z=.62;const n=cilindro(.2,.34,.5,m,q,32);n.rotation.x=Math.PI/2;n.position.z=1.2;P.forEach(([x,y])=>{const f=cilindro(.085,.085,.55,mat.metal,q,20);f.rotation.x=Math.PI/2;f.position.set(x,y,.05)});malha(new T.TubeGeometry(new T.CatmullRomCurve3([[0,0,1.4],[0,-.05,1.9],[0,-.7,2.3],[0,-1.7,2.2],[0,-3.4,2.1]].map(v=>new T.Vector3(...v))),48,.1,16),m,q);g.solta=k=>{q.position.set(0,.35*k,1.9*k);q.rotation.x=-.2*k};return g}
export function carro(p,c){const g=grupo(p),k=grupo(g),m=material(c||cor.destaque,.45,.28);k.scale.setScalar(1.8);caixa(.92,.34,1.9,.14,m,k).position.y=.36;caixa(.78,.32,1,.14,mat.preto,k).position.set(0,.64,-.08);caixa(.68,.05,.72,.02,m,k).position.set(0,.81,-.08);[-1,1].forEach(x=>{[-.58,.58].forEach(z=>{const r=cilindro(.2,.2,.14,mat.preto,k,24);r.rotation.z=Math.PI/2;r.position.set(x*.42,.2,z)});caixa(.2,.1,.04,.01,brilho('#fff6d8',.35),k).position.set(x*.3,.42,.95)});return g}
export function placa(p,s,o={}){const g=grupo(p);cilindro(.11,.11,3.4,mat.metal,g,24).position.y=1.6;const c=grupo(g,0,3,.18),u=pintura(600,600),x=u.x;retangulo(x,0,0,600,600,0,o.borda||cor.erro);x.fillStyle='#fff';x.beginPath();x.arc(300,300,226,0,7);x.fill();escreve(x,s,300,372,205,'#111',800,'center',390);u.pronto();const d=cilindro(1.75,1.75,.12,mat.metal,c,96);d.rotation.x=Math.PI/2;[1,-1].forEach(z=>{const f=new T.Mesh(new T.CircleGeometry(1.7,96),new T.MeshBasicMaterial({map:u.t,toneMapped:false}));f.position.z=z*.07;if(z<0)f.rotation.y=Math.PI;c.add(f)});g.gira=a=>{c.rotation.y=a};return g}

// ---------- palco e câmera ----------
let R,ceu,_chao;
function chaoTex(){if(_chao)return _chao;const u=pintura(512,512),g=u.x.createRadialGradient(256,256,20,256,256,130);g.addColorStop(0,'#fff');g.addColorStop(.45,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');u.x.fillStyle=g;u.x.fillRect(0,0,512,512);u.pronto();return _chao=u.t}
function palco(){
  const S=new T.Scene();S.environment=env;S.environmentIntensity=.42;S.background=ceu;S.fog=new T.Fog('#050506',14,34);
  const k=new T.SpotLight('#fff3e0',420,40,.55,.8);k.position.set(5,11,8);k.castShadow=true;k.shadow.mapSize.set(1024,1024);k.shadow.bias=-.0006;k.shadow.radius=6;S.add(k,k.target);
  const r=new T.SpotLight('#9fb8ff',300,40,.7,1);r.position.set(-8,6,-7);S.add(r,r.target);
  const raiz=grupo(S),cam=new T.PerspectiveCamera(34,W/H,.05,80);cam.setViewOffset(W,H,0,95,W,H); // sobe a imagem: o chão fica acima da legenda
 
  const F=new T.Scene();F.fog=new T.Fog('#131417',12,38);const c=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshBasicMaterial({map:chaoTex(),color:'#060607',transparent:true,opacity:.85,fog:false}));c.rotation.x=-Math.PI/2;F.add(c);
  const gr=new T.GridHelper(36,30,'#4a4a50','#303036');gr.material.transparent=true;gr.material.opacity=.4;gr.position.y=.004;F.add(gr);
  return{S,raiz,cam,F}}

// ---------- montagem ----------
export async function montar(V){
  Object.assign(cor,V.cores||{});
  for(const[f,u,o]of[['Inter','Inter-SemiBold',{weight:'400 700'}],['Inter','Inter-ExtraBold',{weight:'800 900'}],['Destaque','Destaque',{style:'italic'}]]){const x=new FontFace(f,`url(./motor/fontes/${u}.woff2)`,o);await x.load();document.fonts.add(x)}
  const o=document.getElementById('o');o.width=W*K;o.height=H*K;const c2=o.getContext('2d');
  R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(K);R.setSize(W,H,false);R.autoClear=false;R.localClippingEnabled=true;
  R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  env=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.03).texture;
  {const u=pintura(360,640),g=u.x.createRadialGradient(180,235,10,180,235,330);g.addColorStop(0,cor.fundo);g.addColorStop(.45,'#17181b');g.addColorStop(1,'#050506');u.x.fillStyle=g;u.x.fillRect(0,0,360,640);u.pronto();ceu=u.t}
  criaMateriais();
  const PAL=window.PALAVRAS,acha=(f,de)=>{ // início da cena = momento em que a frase começa a ser falada
    const alvo=limpa(f).split(' ').filter(Boolean);for(let i=de;i<=PAL.length-alvo.length;i++)if(alvo.every((a,j)=>limpa(PAL[i+j][0])==a))return i;throw Error(`Cena "${f}": essa frase não existe na narração (ou está fora de ordem)`)};
  let ult=0;const C=V.cenas.map((c,n)=>{let ini;if(typeof c.fala=='string'){const i=acha(c.fala,ult);ult=i+1;ini=n?PAL[i][1]-.08:0}else ini=n?c.inicio:0;
    const q=palco();let mo=null;return{...c,q,ini,pega(){return mo||(mo=c.monta(q.raiz)||{})}}});
  const DUR=V.duracao||window.DURACAO;C.forEach((c,i)=>{c.fim=i+1<C.length?C[i+1].ini:DUR;c.dur=c.fim-c.ini;if(!(c.dur>0))throw Error(`Cena ${i+1} sem duração: confira a ordem das falas`)});
  // na cena, use F('palavra') para saber em que segundo DA CENA ela é falada
  C.forEach(c=>{c.F=(s,n=1)=>{const a=limpa(s);let k=0;for(const p of PAL)if(p[1]>=c.ini-.05&&p[1]<c.fim&&limpa(p[0])==a&&++k==n)return p[1]-c.ini;throw Error(`F("${s}"): palavra não é falada na cena "${c.objeto}"`)}});
  window.DUR=DUR;
  window.CENAS=C.map(c=>({ini:c.ini,fim:c.fim,objeto:c.objeto,movimento:c.movimento}));
  window.sons=()=>C.flatMap(c=>(typeof c.sons=='function'?c.sons(c.F,c.dur):c.sons||[]).map(([t,n,v])=>[c.ini+t,n,v??.6]));
  // legenda: grupos curtos, uma linha, no tempo da fala
  const forte=new Set((V.destaques||[]).map(limpa)),G=[];{let g=[];const fecha=()=>{if(g.length)G.push(g);g=[]};PAL.forEach(w=>{const n=g.reduce((a,b)=>a+b[0].length+1,0);if(g.length&&(n+w[0].length>17||g.length>=4||w[1]-g[g.length-1][1]>1.2))fecha();g.push(w);if(/[.,:;?!…]$/.test(w[0]))fecha()});fecha()}
  for(let i=G.length-1;i>0;i--)if(G[i].length==1&&limpa(G[i][0][0]).length<3&&!/[.,?!…]$/.test(G[i-1].at(-1)[0]))G[i-1].push(...G.splice(i,1)[0]);
  window.LEGENDAS=G.map(g=>[g[0][1],g.map(w=>w[0]).join(' ')]);
  const po=[...Array(26)].map((_,i)=>[(i*.618)%1,(i*.381+.1)%1,3+((i*7)%13),.04+.08*((i*5)%7)/7,i]);
  const lo=document.createElement('canvas');lo.width=W/4;lo.height=H/4;const lx=lo.getContext('2d');
  window.desenha=t=>{
    const c=C.findLast(s=>t>=s.ini)||C[0],q=c.q,s=t-c.ini;
    if(!c.olhou){q.cam.position.set(-1,3.6,14);q.cam.lookAt(0,1.6,0)}
    const cam=(p,a=[0,1.6,0])=>{c.olhou=1;q.cam.position.set(...p);q.cam.lookAt(...a)};
    c.anda(c.pega(),s,{dur:c.dur,F:c.F,camera:cam,raiz:q.raiz});
    R.clear();q.raiz.scale.y=-1;R.render(q.S,q.cam);R.clearDepth();R.render(q.F,q.cam);R.clearDepth();q.raiz.scale.y=1;q.S.background=null;R.render(q.S,q.cam);q.S.background=ceu;
    c2.setTransform(K,0,0,K,0,0);c2.globalCompositeOperation='source-over';c2.globalAlpha=1;c2.filter='none';
    const pz=c.ini?1-freia(entre(s,0,.2)):0,z=1+.13*pz,dz=e=>c2.drawImage(R.domElement,W/2-W/2*e,H*.36-H*.36*e,W*e,H*e);dz(z);if(z>1.004){c2.globalAlpha=.4;dz(z*1.05);c2.globalAlpha=.25;dz(z*1.1);c2.globalAlpha=1}
    lx.filter='blur(9px) brightness(.9) contrast(1.5)';lx.drawImage(R.domElement,0,0,W/4,H/4);c2.globalCompositeOperation='screen';c2.globalAlpha=.3;c2.drawImage(lo,0,0,W,H);
    po.forEach(([x,y,r,al,i])=>{c2.globalAlpha=al;const X=((x+t*(1+i%3)/DUR)%1)*W,Y=((y-t*(1+i%2)/DUR+2)%1)*H,g=c2.createRadialGradient(X,Y,0,X,Y,r*2);g.addColorStop(0,'#fff');g.addColorStop(1,'transparent');c2.fillStyle=g;c2.fillRect(X-r*2,Y-r*2,r*4,r*4)});
    c2.globalCompositeOperation='source-over';c2.globalAlpha=1;let g=c2.createLinearGradient(0,H*.56,0,H*.82);[[0,0],[.15,.06],[.3,.24],[.5,.6],[.7,.86],[1,.96]].forEach(([a,b])=>g.addColorStop(a,`rgba(4,4,5,${b})`));c2.fillStyle=g;c2.fillRect(0,H*.55,W,H);
    g=c2.createRadialGradient(W/2,H*.38,H*.25,W/2,H*.38,H*.62);g.addColorStop(0,'transparent');g.addColorStop(1,'rgba(0,0,0,.6)');c2.fillStyle=g;c2.fillRect(0,0,W,H);
    const cp=G.findLast(x=>x[0][1]<=t+.04)||(t<1?G[0]:null);if(cp){const fnt=h=>h?'italic 78px Destaque':'800 56px Inter',it=cp.map(w=>[w[0].replace(/[.,:;]$/,''),forte.has(limpa(w[0])),w[1]]);let tw=0;const wd=it.map(([w,h])=>{c2.font=fnt(h);const m=c2.measureText(w).width;tw+=m+14;return m});tw-=14;const sc=Math.min(1,620/tw);
      c2.save();c2.translate(W/2,H*.715);c2.scale(sc,sc);let x=-tw/2;c2.textAlign='left';it.forEach(([w,h,a],i)=>{const k=cp===G[0]?1:freia(entre(t,a-.05,a+.13));if(k>0){c2.globalAlpha=k;c2.filter=k<1?`blur(${(1-k)*7*K}px)`:'none';c2.font=fnt(h);c2.shadowColor='rgba(0,0,0,.85)';c2.shadowBlur=14*K;c2.fillStyle=h?cor.destaque:'#fff';const y=(1-k)*12;c2.fillText(w,x,y);if(h)c2.fillRect(x,y+13,wd[i]*k,3);c2.shadowBlur=0}x+=wd[i]+14});c2.restore();c2.filter='none';c2.globalAlpha=1}
  };
  // quanto o conteúdo passa das laterais da tela (1 = encosta na borda)
  window.largura=t=>{window.desenha(t);const c=C.findLast(s=>t>=s.ini)||C[0],v=new T.Vector3();let m=0;c.q.raiz.updateMatrixWorld(true);c.q.cam.updateMatrixWorld();
    const ve=o=>{if(!o.visible)return;if(o.isMesh&&!o.userData.livre){o.geometry.boundingBox||o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;for(let i=0;i<8;i++){v.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyMatrix4(o.matrixWorld).project(c.q.cam);if(v.z<1)m=Math.max(m,Math.abs(v.x))}}o.children.forEach(ve)};c.q.raiz.children.forEach(ve);return m};
  window.foto=t=>{window.desenha(t);return o.toDataURL('image/jpeg',.94)};window.pronto=1}
const limpa=s=>String(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}%$ -]/gu,'').trim();
