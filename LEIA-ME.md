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
