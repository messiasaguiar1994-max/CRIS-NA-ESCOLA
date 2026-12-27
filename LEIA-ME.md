# Chris no Baile da Escola (versão PC)

O Chris enfeita o baile da escola (refeitório) e conversa com o chat da live, com a mesma personalidade de sempre.
O streamer **Chico** (o mesmo do jogo do Luga) fica na bolinha do canto e comenta de vez em quando.

## Objetivo da live
- A barra **BAILE DA ESCOLA** mostra quanto do salão já foi enfeitado (meta do baile nº 1: 300 enfeites; cada baile seguinte pede 50% a mais).
- Cada diamante de presente traz **1 ajudante** com o nome e a foto de quem mandou (rosa = 1, finger heart = 5 + torta na cara, capivara = 30...).
  Cada ajudante entra pela porta com uma caixinha, coloca um enfeite (balão, bandeirinha, luzinha, docinho, flor, estrela, confete), comemora e vai embora.
- O próprio Chris também enfeita (devagar), então a barra anda mesmo sem presentes.
- Em 10%, 25%, 40%, 55%, 70% e 85% aparecem as peças grandes: faixa, som do DJ, bolo, luzes coloridas, globo espelhado e pista de dança.
- Em 100%: FESTA (luzes, confete, todo mundo dança) e a tela agradece os 5 que mais ajudaram. Depois começa o próximo baile.
- O progresso fica guardado no computador (se fechar o jogo, continua de onde parou).

## Controles (no PC)
- **W A S D** (ou setas): andar · **Espaço**: pular · **Shift**: abaixar · **E**: colocar enfeite onde ele está
- **P**: piloto automático liga/desliga (ele anda sozinho, pega enfeite na caixa, coloca e conversa)
- Sem mexer no teclado por 1 minuto, o piloto automático liga sozinho. Qualquer tecla de andar volta para o teclado.

## Link para a live
Abra no Google Chrome (não precisa instalar nada):
`https://cris-na-escola.onrender.com/?u=SEU_ARROBA&codigo=SEU_CODIGO&auto=1`
No TikTok LIVE Studio: adicione **Captura de janela** e escolha a janela do Chrome (o jogo fica em pé, no meio).
Para jogar com o teclado, clique uma vez dentro da janela do jogo.

## Chaves do servidor (Render → Environment)
- `STREAMER_VOICE_ID`: ID da voz do Chico na Fish Audio (a mesma do jogo do Luga). Sem ela, usa a voz grátis da Microsoft.
- `STREAMER_A_CADA`: o Chico comenta depois de quantas respostas do Chris (padrão 6). `STREAMER=0` desliga o Chico.
- Depois de mudar o código no GitHub: Render → **Manual Deploy → Deploy latest commit** (fora da live).

---

# (versão antiga, celular)
# Chris na Escola

O Chris anda sozinho por uma escola dos anos 80 (corredor com armários, sala 12, refeitório e pátio) e responde o chat da live do TikTok com voz.

## Como funciona

- **Aplicativo (APK):** roda no celular. Ele mostra o jogo e toca a voz.
- **Servidor (Render):** lê a live pelo @, escreve a resposta com a OpenAI e faz a voz com o Fish Audio.

## O que acontece na live

- **Comentário:** aparece um bilhete com a foto, o nome e o comentário. O Chris responde em voz, com balão de fala e um gesto (acenar, dar de ombros, mão na cintura, susto, dancinha…).
- **Presente:** ele agradece pelo nome e comemora. Nos maiores ele dança. Ele nunca fala o nome do presente nem a palavra "presente".
- **Alguém entra:** de vez em quando ele dá boas-vindas.
- **Ninguém comenta:** a cada 40 segundos ele fala sozinho uma frase pronta. Essas frases não gastam IA.
- A câmera troca de ângulo sozinha e fica de frente quando ele fala.
- Nada na tela pede presente, curtida ou seguidor.

## Chaves do servidor (Render → Environment)

| Nome | Para quê |
|---|---|
| `EULER_API_KEY` | Conectar na live do TikTok. |
| `OPENAI_API_KEY` | Respostas com IA. Sem ela, ele usa frases prontas. |
| `FISH_API_KEY` | Voz do Fish Audio (modelo grátis `s2.1-pro-free`). |
| `FISH_VOICE_ID` | ID da voz do Fish. Sem ele, usa a voz grátis da Microsoft. |
| `OPENAI_MODEL` | Já vem `gpt-4o-mini`, o modelo mais barato. |

## No celular

1. Instale o `chris-na-escola.apk`, que fica em **Releases** no GitHub.
2. Abra o app e toque em **Configurações**. Cole o endereço do servidor (ex.: `https://chris-na-escola.onrender.com`) e toque em **Salvar e testar**.
3. Digite o @ da conta e toque em **CONECTAR NA LIVE**.
4. **MODO TESTE:** mostra comentários de exemplo e botões de teste, sem precisar de live.

No plano grátis o Render "dorme" sem uso, então abra o app uns 2 minutos antes da live para ele acordar.

## Para mexer no jogo (avançado)

O código do jogo fica em `src/`. Depois de mudar, rode `npm install` e `sh build.sh` para gerar `www/jogo.bundle.js`. O personagem é `www/modelos/chris.glb`.
