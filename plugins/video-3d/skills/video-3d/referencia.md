# Referência do cenas.js

```js
import {caixa,grupo,entre,suave,...} from 'motor';
export default {
  cores:{destaque:'#5cc8ff', fundo:'#2b3a4a'},   // também: claro, escuro, tinta, erro
  destaques:['palavra'],                          // ganham cor na legenda, uma a cada frase no máximo
  promessa:'trecho exato que é falado',
  cenas:[ {fala, objeto, movimento, monta, anda, sons}, ... ]
};
```

**Cada cena**
- `fala`: as primeiras palavras da frase, iguais à narração. É isso que marca o início; as cenas seguem a ordem da fala e cada uma vai até a próxima começar.
- `objeto`: nome do que aparece. Não pode repetir.
- `movimento`: um só, sem "e" nem vírgula.
- `monta(raiz)`: cria os objetos uma vez e devolve o que vai se mexer: `return {g}`.
- `anda({g}, t, {dur, F, camera})`: chamada a cada quadro. `t` são os segundos desde o início da cena, `dur` a duração dela. **Tudo tem de sair de `t`**: nada de `Math.random()`, relógio ou somar no valor anterior.
- `F('palavra')`: em que segundo da cena a palavra é falada (sem pontuação; `F('x',2)` é a segunda vez). Faça o movimento bater nela. A palavra precisa estar na fala desta cena.
- `sons`: `[[segundo,'nome',volume]]`, ou `(F,dur)=>[...]`.

**Espaço.** Chão em `y=0`, `x` para a direita, `z` para perto. Com a câmera a `z=13` cabe `x` de -2.2 a 2.2 e `y` de 0 a 5. Objeto largo: afaste a câmera (`z=16`). `camera([x,y,z],[alvoX,alvoY,alvoZ])`; o normal é `camera([-1,3.6,14],[0,1.6,0])` andando pouco e devagar. Alvo com `y` de 1.3 a 1.8 mantém a base do objeto acima da legenda; alvo mais alto empurra o objeto para cima dela. Objeto principal com 2,5 a 4 unidades de altura.

**Movimento** (todos devolvem número)
- `entre(t,a,b)`: vai de 0 a 1 entre os segundos a e b. Base de tudo.
- `suave(k)` acelera e freia, `freia(k)` chega macio, `quica(k)` passa um pouco e volta.
- `mistura(a,b,k)`: do valor a ao b.
- `surge(t,a)`: escala de aparecer. `pancada(t,a)`: impulso rápido em a. `treme(t,a)`: tremida que morre, para somar em rotação ou posição.
- O movimento deve durar até perto do corte: use `dur`, ou some um giro leve (`g.rotation.y=t*.2`).
- Exemplo, cair em `y=0` quando a palavra é dita: `g.position.y=mistura(5,0,entre(t,F('cai')-.5,F('cai'))**2)`.

**Formas** (último argumento é o grupo; devolvem a peça, com centro na origem)
`caixa(w,h,d,raio,material,g)`, `cilindro(rTopo,rBase,h,material,g)`, `esfera(r,material,g)`, `anel(raio,espessura,material,g)`, `perfil([[x,y],...],profundidade,material,g)` recorta um desenho plano com espessura, `malha(geometria,material,g)` aceita qualquer geometria do three.js (`T`), `grupo(pai,x,y,z)`.

**Materiais**: `mat.metal, escuro, claro, preto, destaque, erro, papel, madeira, vidro`, ou `material('#cor',metal,aspereza,{...})`. Cor viva que parece acesa: `brilho('#22d468')` (até .35; acima disso fica leitosa). Transparente: `material('#cor',.05,.1,{transparent:true,opacity:.5,depthWrite:false})`.

**Objetos prontos** (nascem no chão; `g.position`, `g.rotation`, `g.scale` mexem neles)

| Função | Extras |
|---|---|
| `pedestal(r)` | apoio redondo, topo em y=0.62 |
| `celular(r,desenha)` / `monitor(r,desenha,w,h)` / `notebook(r,desenha)` | `desenha(x,w,h,t)` pinta a tela em 2D; chame `g.tela(t)` no `anda` |
| `texto3d('texto',w,h,r)` | placa centrada na origem (suba com `position.y`); `g.escreve('novo')` |
| `balao('fala',r)` | balão de conversa; `g.escreve` |
| `carimbo('ERRO',r)` | placa vermelha centrada na origem |
| `papel(['Título','linha'],r)` | `g.escreve(linhas,quantas)` |
| `relogio(r)` | `g.marca(hora)`: 3.5 é três e meia |
| `botao(r)` | `g.aperta(0 a 1)` |
| `grafico([3,5,9],r)` | `g.sobe(t,inicio)` |
| `cadeado(r)` | `g.abre(0 a 1)` |
| `engrenagem(r,raio,dentes)` | `g.gira(angulo)` |
| `lampada(r)` | `g.acende(0 a 1)` |
| `foguete(r)` | `g.fogo` é a chama |
| `ondas(r)` | anéis de som; `g.pulsa(t)` |
| `bateria(r,cor)` | `g.enche(0 a 1)` |
| `medidor(r)` | velocímetro; `g.marca(0 a 1)` |
| `termometro(r,cor)` | `g.sobe(0 a 1)` |
| `torneira(r,cor)` | `g.abre(0 a 1,t)` |
| `ampulheta(r,cor)` | `g.escorre(0 a 1)` |
| `tomada(r)` | `g.solta(0 a 1)` tira o plugue |
| `placa(r,'80')` | placa de trânsito; `g.gira(angulo)` |
| `carro(r,cor)` | anda para +z; 3,4 de comprimento |
| `moeda(r,'$')`, `pacote(r,'texto')`, `seta(r)` (cursor), `lupa(r)`, `microfone(r)` | |

Tema específico pede objeto específico: monte com 3 a 10 formas. Uma silhueta clara vale mais que detalhe. Em tela 2D use `retangulo(x,a,b,w,h,raio,cor)` e `escreve(x,'texto',a,b,tamanho,cor,peso,alinhamento,larguraMax)`, com letra de 40 ou mais.

**Sons**: `impacto` (batida forte), `baque`, `vento` (já entra em todo corte), `clique`, `estalo` (aparecer), `tique`, `sino` (acerto), `erro`, `subida`, `teclas`, `moeda`, `papel`, `motor`. Volume de .3 a .9. Um ou dois por cena, no instante exato do movimento.

**Primeira cena**: comece com o objeto já na tela e em movimento (use `entre(t,-.3,.5)`). O primeiro quadro é a vitrine.

**Repetir um objeto dentro da cena** é permitido (`[-1,0,1].map(...)`). Entre cenas, não.
