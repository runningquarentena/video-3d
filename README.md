# video-3d

A receita que o Claude segue para fazer vídeo curto em 3D, com voz, legenda, música e efeitos, sem gravar e sem editar. É a do vídeo "Esses erros eu já cometi por você", do [Marlon RKN](https://www.youtube.com/channel/UC-VVJvUGmxPtawTTIVZn3aQ).

**Página com o vídeo e o passo a passo:** https://runningquarentena.github.io/video-3d/

## Como instalar

Faça no computador. Depois de instalada, funciona também no celular.

**Pelo aplicativo do Claude** ou pelo site

1. Em **Configurações > Recursos**, ligue a criação de arquivos e a execução de código.
2. Abra **Personalizar > Plugins** e escolha **Adicionar marketplace**.
3. Cole `https://github.com/runningquarentena/video-3d` e confirme.
4. Escolha a **video-3d** e instale. O botão pode dizer Instalar ou Adicionar.

**Sem marketplace:** baixe o `video-3d.zip` desta página e, em **Plugins > Adicionar**, escolha enviar o arquivo.

**Pelo Claude Code**, com dois comandos:

```
/plugin marketplace add runningquarentena/video-3d
/plugin install video-3d@marlonrkn
```

Os nomes dos menus podem mudar um pouco conforme a versão e o idioma. A Anthropic não revisa plugins adicionados por endereço.

## Como usar

Abra uma conversa nova e escreva:

> Usa a skill video-3d e faz um vídeo de 30 segundos sobre **seu tema**.

Ele mostra o roteiro, espera o seu ok, testa a voz e entrega o vídeo pronto para postar.

- **Voz:** já vem uma gratuita, um pouco robótica. Fica bem melhor se você gravar o roteiro no celular e mandar o áudio.
- **Tempo:** conte uns 15 a 30 minutos por vídeo.
- **Consumo:** um vídeo gasta bastante do limite do plano. No gratuito, pode não terminar de uma vez.
- **Internet:** na primeira vez ele baixa a voz e o teste de voz do GitHub. Se o seu Claude estiver sem acesso, ele avisa e pede para você ouvir a narração.

## As cinco regras

Voz testada antes. Começo com promessa. Sem repetir imagem. Uma frase, um objeto. Um movimento por cena.

Feito por Marlon RKN com o Claude. Não é um produto da Anthropic.
