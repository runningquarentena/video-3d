---
name: video-3d
description: Cria um vídeo curto vertical em 3D, com voz, legenda, música e efeitos, sem gravar e sem editar. Use quando a pessoa pedir um vídeo, Short, Reels ou TikTok sobre um tema, ou escrever video-3d.
---

# Vídeo 3D

A pessoa dá um tema. Você entrega um MP4 vertical (1080x1920) pronto para postar, com cenas 3D feitas em código. Quem usa isto geralmente não programa: fale simples, não mostre código nem comandos, e faça tudo você.

## As cinco regras

Cada uma nasceu de um vídeo que ficou ruim. Os scripts barram a gravação quando alguma falha; não contorne, corrija.

1. **Voz testada antes.** Nenhuma cena é feita antes de a narração passar no teste, porque voz de IA gagueja e engole palavra.
2. **Começo com promessa.** Nos primeiros segundos a pessoa ouve o que ganha se ficar.
3. **Sem repetir imagem.** Cada objeto aparece em uma cena só.
4. **Uma frase, um objeto.** Cena com duas ideias vira duas cenas.
5. **Um movimento por cena.** Algo se mexe com motivo, e só uma coisa por vez.

## Passo a passo

`S` é a pasta `scripts` desta skill. Trabalhe em uma pasta nova, nunca dentro da skill.

### 1. Combinar
Se faltar, pergunte em uma mensagem só: qual o tema e para quem; quanto tempo (sugira 30 a 40 segundos); qual voz. Se a pessoa já deu o tema e disse para seguir, siga com o padrão e avise. Vozes possíveis:
- **Gratuita**, já incluída: masculina, em português, um pouco robótica. É o padrão.
- **A própria voz**: ela grava o roteiro no celular e envia o áudio. É a que mais prende.
- **Gerador que ela já usa** (ElevenLabs, por exemplo): se estiver conectado, diga quantos créditos vai gastar e espere o ok. Só clone voz da própria pessoa ou de quem autorizou.

### 2. Escrever o roteiro
- Pesquise antes qualquer número, preço, data ou afirmação técnica. O que não tiver fonte, corte.
- Primeira frase: algo estranho, um erro ou uma pergunta que incomoda. Nada de "olá", "neste vídeo" ou "você sabia".
- A promessa vem até a segunda frase, específica e cumprida antes do fim.
- Fale como alguém contando para um amigo. Frases de 4 a 12 palavras. Sem lista de curso, sem "descubra", "incrível" ou "revolucionário".
- Cada frase precisa caber em um objeto que dá para mostrar. Se não dá para mostrar, reescreva.
- Última frase: um pedido simples ou um pedaço que emende com a primeira, para o vídeo recomeçar sem a pessoa notar.
- Conta rápida: 2,9 palavras por segundo na voz gratuita, 2,7 em voz gravada. 30 segundos dão umas 85 palavras. Ficou curto ou corrido? `narrar` aceita `--ritmo 0.95` (mais lento) até `1.1`.

Agora leia como quem está rolando o feed: em que frase você sairia? Reescreva essa frase. Depois mostre o roteiro e espere o ok da pessoa, a menos que ela já tenha dito para seguir direto.

### 3. Voz
```
python3 S/video.py novo meu-video && cd meu-video
```
Salve o texto aprovado em `roteiro.txt`, uma frase por linha. Números por extenso. Nome estrangeiro ou sigla que sai errado: `{Claude|Clód}` mostra "Claude" na legenda e fala "Clód". Evite "IA" na voz sintética, que costuma gaguejar; diga "inteligência artificial".
```
python3 S/voz.py narrar roteiro.txt                 # só para a voz gratuita
python3 S/voz.py testar roteiro.txt narracao.wav    # ou o áudio que a pessoa enviou
```
- PROBLEMA na lista: troque a palavra ou a frase e gere de novo. Voz paga: refaça só com o ok da pessoa.
- Só use `--aceitar` se o erro for do transcritor (nome próprio, sotaque) e a palavra soar certa para a pessoa.
- Se o teste não puder rodar por falta de internet, diga que a voz não foi testada, peça para a pessoa ouvir e só então rode `voz.py liberar`. Sem internet a voz gratuita também não baixa; use a gravação dela.
- A pessoa gravou e mudou uma palavra? Ajuste o `roteiro.txt` ao que ela disse.

### 4. Cenas
Escreva primeiro a lista: frase, objeto, movimento, uma linha por cena, sem repetir objeto. Prefira o objeto que mostra a ideia ao que só ilustra a palavra: "encolhe" pede uma barra que encurta, não a palavra encolhe em uma placa. Placa com texto em no máximo uma a cada quatro cenas. Uma comparação boa por vídeo basta; três cansam.

Depois edite `cenas.js`, trocando todas as cenas do exemplo. Leia `referencia.md` antes: tem os objetos prontos, o movimento e a câmera. Escolha cores que combinem com o tema em `cores`.

```
python3 S/video.py conferir
python3 S/video.py fotos
```
Olhe a `folha.jpg` de verdade, quadro por quadro. Procure: objeto cortado ou longe demais, tela vazia, texto pequeno, objeto que não dá para reconhecer em um segundo, cena que termina de se mexer cedo e fica parada, legenda em cima do assunto, duas cenas parecidas. Corrija e refaça as fotos. Só siga quando você mesmo não passaria direto pelo primeiro quadro.

### 5. Gravar
```
python3 S/video.py gravar --tempo 480
```
Leva uns 15 segundos por segundo de vídeo; avise a pessoa antes. Rode com o maior limite de tempo que o seu terminal aceitar (por exemplo, 600000 ms) e deixe `--tempo` pelo menos 60 segundos abaixo dele; se o limite for de 2 minutos, use `--tempo 60`. Se aparecer PARCIAL, rode o mesmo comando de novo até terminar: ele continua de onde parou.

Mudou uma cena depois? Só ela é refeita. Mudou a voz, as cores, os destaques ou algo acima de `export default`? Tudo é refeito. Mudou só os sons: `video.py som`.

### 6. Entregar
Tire três fotos do vídeo pronto (início, meio e fim) e confira. Envie o arquivo `video_final.mp4` com um nome que diga o tema, e junto: um título de até 60 caracteres, uma legenda curta para postar e a melhor imagem para capa (`video.py capa 0.6` salva `capa.jpg`). Lembre em uma linha de marcar "conteúdo gerado por IA" ao postar. Se algo ficou abaixo do ideal, diga o quê.

## Limites
- Não faça pessoa real, personagem conhecido, logotipo ou voz de quem não autorizou. Crie um objeto seu.
- Não prometa visualização nem dinheiro.
- Pessoas e animais realistas ficam ruins neste estilo. Conte a história com objetos.
