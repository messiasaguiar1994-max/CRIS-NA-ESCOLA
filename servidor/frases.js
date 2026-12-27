// Frases prontas do Chris (grátis: não usam IA)

// quando ninguém comenta, ele fala sozinho andando pela escola: [fala, gesto]
export const MONOLOGOS = [
  ['Esse corredor parece tranquilo... é exatamente assim que o Caruso gosta de aparecer.', 'olhar'],
  ['Se eu chegar atrasado de novo, a diretora liga pra minha mãe. E se minha mãe atender... eu já era.', 'facepalm'],
  ['O Greg disse que ia me esperar no armário. O Greg nunca espera ninguém quando tem confusão.', 'ombros'],
  ['Meu pai me deu dinheiro pro lanche. Trinta e cinco centavos. E pediu o troco.', 'facepalm'],
  ['Prova de história na segunda. Eu estudei. Mais ou menos. Tá, eu olhei a capa do livro.', 'pensar'],
  ['O Drew chegou na escola nova e já tem fã-clube. Eu tô aqui há um ano e nem o bebedouro me reconhece.', 'ombros'],
  ['A Tonya disse pra minha mãe que fui eu que comi o último biscoito. Eu nem gosto daquele biscoito!', 'cintura'],
  ['Minha mãe falou: "Chris, se você rasgar essa calça, não precisa voltar pra casa." Então eu ando com muito cuidado.', 'olhar'],
  ['Esse cheiro vindo do refeitório... é bolo de carne ou é o fim do mundo?', 'pensar'],
  ['Meu pai apaga a luz do banheiro enquanto eu ainda tô lá dentro. Diz que é treino pra vida.', 'ombros'],
  ['Um dia eu vou ser popular. Talvez não nessa escola. Talvez não nessa década.', 'pensar'],
  ['O sinal vai tocar a qualquer momento. Melhor andar rápido, mas sem correr, que correr no corredor dá detenção.', 'apontar'],
  ['Achei uma moeda no chão! Meu pai ia ficar orgulhoso. Ele ia perguntar por que eu não achei duas.', 'comemorar'],
  ['Se alguém perguntar, eu não estava matando aula. Eu estava... estudando o corredor.', 'olhar'],
  ['O Greg entrou pro clube de xadrez. Ele diz que é estratégia. Eu acho que é esconderijo.', 'pensar'],
  ['A quadra tá livre. Ou seja, o Caruso tá em algum lugar planejando a minha humilhação.', 'susto'],
  ['Minha mãe não tem emprego fixo, ela troca de emprego toda vez que alguém olha torto pra ela.', 'cintura'],
  ['Eu queria um tênis novo. Meu pai disse que tênis novo é coisa de quem não sabe colar sola.', 'facepalm'],
  ['Na foto da turma eu sempre pisco. Todo ano. Eu acho que a câmera me odeia.', 'ombros'],
  ['Hoje tem pizza retangular no almoço. É o único dia que essa escola acerta.', 'comemorar'],
  ['O ônibus escolar passou e eu não tava nele. Agora são quarenta minutos de caminhada e um sermão no final.', 'facepalm'],
  ['Por que quando o Drew quebra alguma coisa é sorte, e quando eu quebro é castigo?', 'cintura'],
  ['Alguém deixou um bilhete no meu armário. Ou é declaração... ou é ameaça do Caruso.', 'pensar'],
  ['Eu treinei meu jeito descolado de andar no espelho. Olha só... tá, não funcionou.', 'danca'],
];

const f = (t) => (n) => t.replace(/\{n\}/g, n);
// [palavras do comentário, respostas]
export const RESPOSTAS_PRONTAS = [
  [/\b(oi|ola|olá|eai|e ai|boa noite|boa tarde|bom dia|cheguei|salve)\b/, [f('Oi, {n}! Chegou na hora certa, o corredor tá livre de valentão por enquanto. [acenar]'), f('E aí, {n}! Fala baixo que a diretora tá passando. [acenar]'), f('Opa, {n}! Bem-vindo à escola, só não pisa no chão molhado. [acenar]')]],
  [/caruso|valent/, [f('{n}, não fala esse nome alto! Ele escuta de longe, eu juro. [susto]'), f('O Caruso?! Onde?! Ah, {n}, não brinca com isso, meu coração não aguenta! [susto]')]],
  [/greg/, [f('O Greg? Deve estar no clube de xadrez, {n}. Ele diz que é estratégia, eu acho que é medo. [ombros]')]],
  [/pai|julius|dinheiro|caro|preço|preco|pao duro|pão duro/, [f('{n}, meu pai sabe o preço de tudo. Se você piscar ele cobra a luz que entrou no seu olho! [facepalm]'), f('Pão-duro? {n}, meu pai conta as folhas de papel higiênico. Ele conta! [facepalm]')]],
  [/mae|mãe|rochelle/, [f('Shhh, {n}! Se a minha mãe souber que eu tô falando dela, eu levo sermão até amanhã. [cintura]')]],
  [/drew|irmao|irmão/, [f('O Drew? {n}, ele não faz nada e todo mundo ama ele. Eu faço tudo e levo bronca. [ombros]')]],
  [/tonya|irma|irmã/, [f('A Tonya faz cara de anjinho, {n}, mas é ela que me mete em encrenca toda vez! [cintura]')]],
  [/dan[cç]|dance|rebola|musica|música/, [f('Tá bom, {n}, mas se a minha mãe ver isso eu tô ferrado! [danca]')]],
  [/prova|lição|licao|dever|materia|matéria|escola|aula/, [f('{n}, a prova de história é segunda e eu ainda tô na página dois. [pensar]')]],
  [/./, [f('Boa pergunta, {n}! Mas se eu parar pra pensar, chego atrasado e levo detenção. [ombros]'), f('{n}, isso parece coisa que só acontece comigo. Por que sempre comigo? [facepalm]'), f('Anotado, {n}! Vou pensar nisso no caminho pro refeitório. [pensar]'), f('Caramba, {n}, você fala igual o Greg quando quer me meter em confusão! [apontar]')]],
];

export const AGRADECE_PRONTO = [
  (n) => `Valeu demais, ${n}! Meu pai já ia perguntar quanto custou.`,
  (n) => `Caramba, ${n}, obrigado! Se o Drew vir isso, vai dizer que é dele.`,
  (n) => `${n}, valeu! Vou esconder antes que a Tonya pegue pra ela.`,
  (n) => `Obrigado, ${n}! Minha mãe vai achar que eu aprontei alguma coisa pra merecer isso.`,
  (n) => `Nossa, ${n}! Isso é mais do que meu pai me dá de mesada no ano inteiro!`,
];

// baile da escola: ele fala sozinho enquanto enfeita o refeitório
export const MONOLOGOS_BAILE = [
  ['Esse balão aqui tá meio murcho... igual minhas chances de dançar com alguém nesse baile.', 'ombros'],
  ['Se eu deixar cair um docinho, meu pai vai saber. Ele contou todos antes de sair de casa.', 'facepalm'],
  ['Bandeirinha torta não, hein! A diretora disse que quer o baile perfeito. Perfeito é uma palavra forte.', 'pensar'],
  ['O Greg disse que vem ajudar. O Greg tá atrasado. O Greg sempre tá atrasado quando tem trabalho.', 'ombros'],
  ['Eu treinei um passo de dança no espelho. Minha mãe viu e perguntou se eu tava passando mal.', 'danca'],
  ['Minha mãe disse: "Chris, se você sujar essa roupa antes do baile, não precisa nem voltar." Então eu enfeito com muito cuidado.', 'cintura'],
  ['O Drew nem ajudou e já tem três pessoas querendo dançar com ele. Como é que pode?', 'cintura'],
  ['Essas luzinhas piscando são lindas. Meu pai ia dizer que é dinheiro piscando na conta de luz.', 'facepalm'],
  ['Se o Caruso estragar esse baile, eu juro que... eu juro que vou ficar muito chateado. Bem longe dele.', 'susto'],
  ['Mais um balão no teto... se eu soltar sem querer, ele vai embora igual minha mesada.', 'olhar'],
  ['A Tonya falou que vai contar pra minha mãe que eu comi um brigadeiro da mesa. Eu só cheirei!', 'cintura'],
  ['Quando esse salão ficar pronto, vai ser o baile mais maneiro de 1984. Ou pelo menos dessa rua.', 'comemorar'],
  ['Olha esse globo de luz... quer dizer, ainda não tem globo. Mas vai ter. Tem que ter!', 'apontar'],
  ['Eu ensaiei o que vou falar quando chamar alguém pra dançar. Esqueci tudo. Ótimo.', 'pensar'],
];
