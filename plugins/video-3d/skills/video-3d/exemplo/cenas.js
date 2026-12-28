// Exemplo de partida: troque tudo pelo seu tema.
import {T,cor,mat,material,entre,suave,freia,quica,mistura,surge,pancada,treme,malha,caixa,cilindro,esfera,anel,grupo,perfil,
  pintura,retangulo,escreve,cola,texto3d,pedestal,celular,monitor,notebook,seta,botao,moeda,balao,papel,relogio,pacote,grafico,
  cadeado,engrenagem,foguete,lampada,lupa,microfone,carimbo,ondas,
  brilho,bateria,medidor,termometro,torneira,ampulheta,tomada,carro,placa} from 'motor';

const gelo=()=>material('#cfe8f7',.05,.12,{transparent:true,opacity:.82});

export default {
  cores:{destaque:'#5cc8ff',fundo:'#2b3a4a'},
  destaques:['afundar','boia','encolhe','estica','maior','sobe'], // palavras que ganham cor na legenda
  promessa:'você vai entender por que ele boia',                  // frase falada que diz o que a pessoa ganha
  cenas:[
    {fala:'O gelo devia afundar', objeto:'cubo de gelo', movimento:'cai no pedestal',
     monta(r){pedestal(r);const g=grupo(r);caixa(1.9,1.9,1.9,.22,gelo(),g);return{g}},
     anda({g},t,{camera}){const k=entre(t,-.25,.55);g.position.y=mistura(5,1.6,k*k)+.25*pancada(t,.75,.25);g.rotation.y=.5+t*.35;
       camera([mistura(-2,1.2,suave(entre(t,0,2.2))),3.6,mistura(12.5,11,entre(t,0,2.2))])},
     sons:[[.55,'impacto',.9],[.6,'sino',.3]]},

    {fala:'Em quinze segundos', objeto:'relógio', movimento:'ponteiro gira',
     monta(r){return{c:relogio(r)}},
     anda({c},t,{dur,camera}){c.marca(12+freia(entre(t,.2,dur))*.95);c.rotation.y=mistura(-.4,.25,entre(t,0,dur));camera([.6,3.4,13])},
     sons:(F,d)=>[0,1,2,3,4,5].map(i=>[.3+i*.4,'tique',.5])},

    {fala:'Quase tudo encolhe', objeto:'barra de metal', movimento:'barra encurta',
     monta(r){const b=caixa(4.4,1,1,.08,mat.metal,r);b.position.y=1.6;[-1,1].forEach(s=>caixa(.12,2.2,1.6,.04,mat.escuro,r).position.set(s*2.45,1.1,0));return{b}},
     anda({b},t,{F,dur,camera}){const a=F('encolhe');b.scale.x=mistura(1,.72,suave(entre(t,a-.1,a+.6)));camera([mistura(1.6,.4,entre(t,0,dur)),3.6,15.5],[0,1.5,0])},
     sons:F=>[[F('encolhe'),'subida',.4],[F('encolhe')+.5,'clique',.6]]},

    {fala:'A água quando congela', objeto:'copo', movimento:'gelo passa da borda',
     monta(r){const v=malha(new T.CylinderGeometry(1.35,1.1,3,48,1,true),mat.vidro,r);v.position.y=1.55;v.material=mat.vidro.clone();v.material.side=2;cilindro(1.1,1.1,.1,mat.vidro,r).position.y=.05;const a=cilindro(1.26,1.06,1,gelo(),r);return{a}},
     anda({a},t,{F,dur,camera}){const e=F('estica'),k=suave(entre(t,e-.2,e+.55));const h=mistura(2.55,3.5,k);a.scale.y=h;a.position.y=.1+h/2;camera([mistura(-1.4,.6,entre(t,0,dur)),4.3,12.6],[0,1.6,0])},
     sons:F=>[[F('estica')-.1,'subida',.5],[F('estica')+.4,'estalo',.7]]},

    {fala:'Fica maior com o mesmo peso', objeto:'balança', movimento:'cubo grande equilibra',
     monta(r){cilindro(.12,.7,2.6,mat.escuro,r).position.y=1.3;const b=grupo(r,0,2.7,0);caixa(4.2,.14,.3,.05,mat.metal,b);const P=[-1,1].map(s=>{const p=grupo(b,s*1.75,0,0);cilindro(.85,.85,.08,mat.metal,p).position.y=.18;return p});
       caixa(.9,.9,.9,.08,material('#2f7fc4',.1,.2),P[0]).position.y=.68;caixa(1.2,1.2,1.2,.12,gelo(),P[1]).position.y=.83;return{b,P}},
     anda({b,P},t,{camera}){b.rotation.z=.2*Math.cos(t*4)*Math.exp(-t*1.5);P.forEach(p=>p.rotation.z=-b.rotation.z);camera([-.8,3.8,16.5],[0,1.7,0])},
     sons:[[.15,'baque',.5]]},

    {fala:'Mais leve que a água', objeto:'tanque', movimento:'gelo sobe até boiar',
     monta(r){const m=material('#1c6fb8',.1,.1,{transparent:true,opacity:.5,depthWrite:false});caixa(4.2,3,2.2,.05,m,r).position.y=1.5;const g=caixa(1.25,1.25,1.25,.14,gelo(),r);return{g}},
     anda({g},t,{F,camera}){const a=F('sobe');g.position.y=mistura(.75,2.95,quica(entre(t,a-.9,a+.1)))+.05*Math.sin(t*4);g.rotation.z=.12*Math.sin(t*2.4);camera([1.2,4.1,15],[0,1.6,0])},
     sons:F=>[[F('sobe')-.7,'vento',.6],[F('sobe'),'estalo',.7]]},

    {fala:'E você ainda achava que', objeto:'lago congelado', movimento:'câmera recua', // termina no meio da frase: emenda com a primeira ("o gelo devia afundar")
     monta(r){const g=grupo(r);for(let i=0;i<7;i++){const a=cilindro(1.1,1.1,.3,gelo(),g,6);a.position.set(i?Math.cos(i*1.047)*2.05:0,.5,i?Math.sin(i*1.047)*2.05:0)}return{}},
     anda(_,t,{dur,camera}){const k=freia(entre(t,0,dur));camera([mistura(.5,-2,k),mistura(3.5,4.6,k),mistura(11,18,k)],[0,.9,0])},
     sons:[[.1,'vento',.5]]},
  ]
};
