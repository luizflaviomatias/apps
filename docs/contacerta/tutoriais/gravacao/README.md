# Gravação do tutorial do LivreSim

O vídeo da seção **Tutorial** de `docs/livresim/` (`../contacerta-tutorial.*`) sai destes scripts: o Playwright dirige
o app web do LivreSim numa tela de celular, com o tema claro, e o screencast do navegador vira MP4 (H.264 + AAC),
WebM (VP9 + Opus), poster e as legendas WebVTT (falas e capítulos). Cada legenda é narrada por voz neural feminina
(`pt-BR-FranciscaNeural`, via edge-tts), e a cena seguinte só começa quando a fala termina.

Os nomes dos arquivos continuam com `contacerta` (nome antigo do app) porque a página aponta para eles.
O método é o mesmo do tutorial do KimePro (`kimepro-site-tutoriais/tutoriais/gravacao/`).

| Arquivo | O que faz |
| --- | --- |
| `gravador.mjs` | Abre o navegador, captura a tela, mostra o toque, cartelas, legendas, capítulos e o tempo das falas; gera os arquivos com o ffmpeg |
| `narrador.mjs` | Transforma as falas do roteiro em áudio antes de gravar (com cache) e mede a duração de cada uma |
| `roteiro-livresim.mjs` | O roteiro, com valores de exemplo e a data do navegador fixa em 23/11/2026; `PRONUNCIA` faz a voz ler "Livre Sim" |
| `gravar.mjs` | Roda um roteiro: `node gravar.mjs <roteiro> <pasta-de-saida> [--sem-narracao]` |
| `montar-secao.mjs` | Gera o HTML dos capítulos e da transcrição a partir das legendas |

## Regravar

Requisitos: Node, ffmpeg (`winget install Gyan.FFmpeg`), Microsoft Edge, Python com `edge-tts`
(`python -m pip install --user edge-tts`) e o repositório `kimepro-app` ao lado (o `playwright-core` vem dele).
O texto das falas vai para o serviço de voz da Microsoft: escreva no roteiro só texto do tutorial, nunca dados de alguém.

O app para na tela de assinatura. A gravação precisa de um módulo **fora deste repositório**, indicado em
`PREPARO_DA_GRAVACAO`, que exporta `preparar(contexto)` e deixa uma licença valendo só no navegador da gravação
(um `addInitScript` do Playwright). Ele nunca vai para o Git, e a chave real do app não muda.
O roteiro bloqueia qualquer pedido que não seja ao servidor local.

```bash
# 1. O app (repositório contacerta) servido na porta 5174
cd ../../../../../contacerta
node ferramentas/servidor.mjs 5174 &

# 2. Grava numa pasta temporária (FFMPEG e PLAYWRIGHT_CORE só se não estiverem no lugar padrão)
cd ../apps/docs/contacerta/tutoriais/gravacao
PREPARO_DA_GRAVACAO=/caminho/fora/do/repo/preparo.mjs node gravar.mjs roteiro-livresim.mjs /tmp/tutorial-livresim

# 3. Confira os quadros, copie os arquivos para .. e gere os capítulos e a transcrição
cp /tmp/tutorial-livresim/contacerta-tutorial* ..
node montar-secao.mjs .. contacerta-tutorial
```

O cache das falas fica em `<pasta-de-saida>/.narracao/` (ignorado pelo Git). Os horários dos capítulos
(`data-tempo`) em `docs/livresim/index.html` mudam a cada gravação: atualize-os com a saída do passo 3.
A página lista só os seis capítulos do app; o capítulo final "Pronto!" fica só no `-capitulos.vtt`.
