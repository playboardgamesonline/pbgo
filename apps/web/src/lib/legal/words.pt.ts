import { privacyDoc, termsDoc, type Units } from "./build"

// The legal pages in Portuguese, word for word the English ones (`privacy.en.tsx`, `terms.en.tsx`), addressing the reader as "você"

const units: Units = { days: (n) => `${n} ${n === 1 ? "dia" : "dias"}`, months: (n) => `${n} ${n === 1 ? "mês" : "meses"}` }

export const PRIVACY_PT = privacyDoc(
  "pt",
  {
    title: "Política de Privacidade",
    description: "Quais dados pessoais o {site} coleta, por quê, quem os vê, por quanto tempo são guardados e o que você pode fazer a respeito.",
    intro:
      "Esta política explica quais dados pessoais o {site} coleta quando você usa o site, por quê, quem os vê, por quanto tempo os guardamos e o que você pode fazer a respeito. O que o site guarda no seu dispositivo está em [[cookies|Cookies]].",
    whoWeAre: {
      title: "Quem somos",
      text: "O {site} é publicado por {publisher}, que decide por que e como os dados descritos aqui são usados. Para qualquer pergunta ou pedido sobre os seus dados, escreva para [[mail]].",
    },
    collect: {
      title: "O que coletamos",
      visit: ["Quando você visita o site", "Como qualquer site, nossos servidores recebem seu endereço IP, seu navegador e a página que você pede, para enviá-la a você e bloquear abusos."],
      play: [
        "Quando você joga",
        "O nome e a foto com que você joga, as mesas em que se senta e o que acontece nelas (jogadas, pontuações, resultados), e um cookie que reconhece você na sua mesa. O chat vai para os jogadores da sua mesa e não é guardado. Se você compartilha a imagem de uma partida terminada em uma rede social, a imagem, com os nomes da mesa, fica em uma página que qualquer pessoa com o link pode ver.",
      ],
      search: [
        "Quando procura um jogo",
        "As palavras que escreve na pesquisa, contadas por dia sem o seu nome, a sua conta nem o seu endereço IP, para escolher os próximos jogos (o nosso interesse legítimo). Se indicar que tem interesse num jogo que ainda não temos, guardamos esse jogo com a sua conta ou, como convidado, com um código aleatório do seu dispositivo.",
      ],
      account: {
        sub: "Quando você tem uma conta",
        items: [
          "**Login.** Seu endereço de e-mail, ou o que o Google, o Discord ou a Steam compartilham conosco (um identificador, seu nome e sua foto). Nunca vemos sua senha.",
          "**Seu perfil.** Seu nome de usuário, sua foto e seu nível, e o que você escolher acrescentar. Ele é público; você pode reservá-lo aos seus amigos e ocultar sua atividade.",
          "**Suas partidas.** Seus resultados, ranques e números em cada jogo, e os jogos que você adiciona aos favoritos.",
          "**Suas configurações.** Suas preferências e, se você os informar, seu país e sua data de nascimento. Sua data de nascimento só é pedida para jogos com limite de idade e nunca é mostrada a outros jogadores. Também guardamos qual versão dos nossos termos você aceitou e quando.",
          "**Amigos e mensagens.** Seus amigos, seus grupos e suas mensagens. Só você e seu amigo veem uma mensagem, mas as mensagens não são criptografadas de ponta a ponta.",
          "**Segurança.** Suas sessões e um registro dos seus logins, com seu endereço IP.",
          "**Presença.** Quando você foi visto pela última vez, para mostrar aos seus amigos que você está aí.",
        ],
      },
      emails: ["E-mails", "O que sua conta precisa, as mudanças em nossos termos e, só se você aceitar, a newsletter ou o aviso de que um jogo que você espera foi lançado."],
      feedback: ["Feedback", "O que você envia com o botão de feedback ou em uma pesquisa: sua mensagem e, se você os acrescentar, seu endereço de e-mail e uma captura de tela."],
      stats: {
        sub: "Estatísticas",
        on: "Como o site é usado: páginas, cliques, erros e o que acontece nas mesas. O que acompanha você de uma visita para outra, só se você aceitar. Veja [[cookies|Cookies]].",
        off: "Os tabuleiros dos jogos contam as visitas sem cookie e sem guardar nenhum identificador.",
      },
    },
    why: {
      title: "Como usamos seus dados",
      intro: "A lei exige um motivo para cada uso de dados pessoais. Os nossos são:",
      service: "**Prestar o serviço a você**: sentar você em uma mesa, fazer seu login, guardar suas configurações, suas partidas e seu ranque, e verificar sua idade quando um jogo exige.",
      interest:
        "**Nosso interesse legítimo** em um site seguro e que funcione: limitar pedidos, bloquear abusos, registros técnicos, feedback, contar o que acontece nas mesas para corrigir os jogos e guardar uma conta excluída por {n} caso você mude de ideia. Você pode se opor a isso.",
      consentWithStats:
        "**Seu consentimento** para o identificador de estatísticas e as gravações de sessões, a newsletter, o e-mail sobre um jogo que você pediu e o país ou a região que você informar. Você pode retirá-lo a qualquer momento.",
      consent: "**Seu consentimento** para a newsletter, o e-mail sobre um jogo que você pediu e o país ou a região que você informar. Você pode retirá-lo a qualquer momento.",
      outro: "Os dados de uma conta são necessários para tê-la, e sua data de nascimento só para jogar um jogo que a pede. Não tomamos nenhuma decisão automatizada que tenha efeitos jurídicos ou semelhantes sobre você.",
    },
    who: {
      title: "Quem vê seus dados",
      items: [
        "**Os jogadores da sua mesa** veem seu nome, sua foto e suas mensagens do chat.",
        "**Qualquer visitante** pode ver seu perfil público, uma mesa pública que espera jogadores com os nomes e fotos de quem está nela, e os melhores jogadores de cada jogo.",
        "**Seus amigos** veem se você está online e o jogo que está jogando, nunca uma mesa nem seu código. **Os membros do seu grupo** veem o mesmo, além do seu nome e da sua foto. Alguém que você bloqueia não vê nada sobre você.",
        "**A pessoa que mantém o site** pode ler o banco de dados e os feedbacks.",
      ],
      processors: "Algumas empresas nos ajudam a manter o site e tratam os dados segundo nossas instruções. Os provedores de login agem por conta própria, segundo suas próprias políticas.",
      head: ["Serviço", "O que faz", "Onde"],
      rows: [
        ["Hospeda o site e executa seus servidores", "Paris"],
        ["Banco de dados, login e atualizações ao vivo das mesas", "Paris"],
        ["Envia os e-mails do site e a newsletter", "Estados Unidos"],
        ["Avisa a pessoa que administra o site sobre uma nova conta (nome, endereço de e-mail, página de onde foi criada) e uma partida que começa", "Estados Unidos"],
        ["Estatísticas", "União Europeia"],
        ["Guarda alguns vídeos de partidas, sem nenhum nome", "Estados Unidos"],
        ["Armazena os textos, imagens e vídeos dos jogos", "Rede mundial"],
        ["Encontra as cidades do perfil, a partir das letras que nosso servidor envia", "Chipre"],
        ["Encontra jogos na pesquisa, a partir das palavras que o nosso servidor envia", "Estados Unidos"],
        ["Login e contas vinculadas, só se você os usar", "Os deles"],
      ],
      providers: "Google, Discord, Steam (Valve), Twitch",
      noSale: "Não vendemos seus dados. Só os entregamos a uma autoridade quando a lei exige.",
    },
    cookies: {
      title: "Cookies",
      intro:
        "Chamamos de “cookies” os cookies e os espaços de armazenamento semelhantes do seu navegador. Nada é guardado quando você chega, só quando você faz algo que precisa disso. Sem publicidade e sem rastreamento de um site para outro.",
      needSub: "O que o site precisa",
      needText: "Eles fazem o site funcionar, por isso não exigem consentimento.",
      head: ["Para que serve", "Duração"],
      rows: [
        ["Reconhecer você na sua mesa", "30 dias"],
        ["Manter você conectado", "Enquanto você continuar conectado"],
        ["Concluir um login com a Steam ou a verificação de um endereço de e-mail", "10 minutos"],
        ["Lembrar sua resposta ao aviso de cookies", "13 meses"],
        ["Manter sua busca por uma mesa", "Até você fechar a aba"],
        ["Guardar a mesa que você está abrindo ou em que está entrando enquanto entra na conta, ou sua escolha de continuar como convidado", "Até você fechar a aba"],
        ["Lembrar os jogos que lhe interessam", "Até limpar os dados do seu navegador"],
      ],
      choicesSub: "Suas escolhas neste dispositivo",
      choicesText: "Eles lembram suas preferências (seu idioma, seu nome e sua imagem de convidado, suas configurações de exibição, seu som, os avisos que você fechou) por um ano, ou até você limpar os dados do navegador.",
      statsSub: "Estatísticas",
      statsOn:
        "Seja qual for sua escolha, contamos as visitas e o que acontece nas mesas, sem nada no seu dispositivo que acompanhe você. Só se você aceitar guardamos um identificador no seu dispositivo e gravamos algumas visitas, com o que você digita mascarado. Se você recusar, nada é guardado. Se você aceitou e está conectado, esse identificador fica ligado à sua conta, para que possamos ativar uma novidade para você antes de todos.",
      statsOff: "Os tabuleiros dos jogos contam as visitas de forma anônima, sem cookie.",
      change: "Você pode mudar sua resposta a qualquer momento com [[consent|este link]].",
      browser: "Você também pode apagar os cookies nas configurações do seu navegador.",
    },
    security: {
      title: "Segurança",
      text: "A conexão com o site é criptografada. Seu navegador não pode ler o banco de dados: só nossos servidores podem. As senhas são guardadas criptografadas, as capturas de tela em um espaço privado, e o chat não é guardado de forma alguma.",
    },
    howLong: {
      title: "Por quanto tempo guardamos",
      head: ["Dados", "Guardados"],
      account: ["Sua conta e tudo o que ela contém", "Até você excluí-la, depois {n} caso você mude de ideia"],
      table: ["Uma mesa", "Até o último jogador sair, no máximo {n}"],
      chat: ["O chat", "Não é guardado"],
      unranked: ["Partidas não ranqueadas", "{n}, depois só ficam seus totais"],
      messages: "Mensagens",
      shares: "Imagens de partidas compartilhadas",
      requests: "Pedidos de amizade sem resposta",
      invitations: "Convites",
      groups: ["Grupos", "No máximo {n} sem atividade"],
      presence: "Quando você esteve online pela última vez",
      searches: "As palavras pesquisadas e os jogos que lhe interessam",
      feedback: ["Feedbacks e capturas de tela", "{n}"],
      stats: ["Estatísticas", "12 meses; gravações de sessões, 30 dias. Alguns vídeos de partidas, sem nenhum nome, podem ser guardados por mais tempo como parte da história do site."],
      signupNotice: "O aviso que recebemos quando você cria uma conta",
      sessions: ["Sessões", "Até você sair"],
    },
    deleting: {
      title: "Excluir sua conta",
      text: "Você mesmo exclui sua conta, nas suas configurações. Ela é fechada na hora e enviamos por e-mail um link que a reabre durante {n}. Depois ela é excluída com tudo o que contém, e suas partidas anteriores deixam de mostrar seu nome e sua foto.",
      rest: "As estatísticas, o registro dos e-mails enviados e os registros técnicos ficam pelo seu próprio prazo. Escreva para nós se quiser que sejam apagados antes.",
    },
    children: {
      title: "Crianças",
      text: "O site é destinado a pessoas com 13 anos ou mais. Se você acha que uma criança com menos de 13 anos nos deu dados, escreva para [[mail]] e nós os apagaremos.",
    },
    rights: {
      title: "Seus direitos",
      text: "Você pode pedir para ver os dados que temos sobre você, corrigi-los, excluí-los, limitar seu uso ou recebê-los em um formato reutilizável, e pode se opor ao que fazemos com base em nosso interesse legítimo.",
      consent: "Você pode retirar seu consentimento às estatísticas a qualquer momento com [[consent|este link]].",
      how: "Escreva para [[mail]], a partir do endereço da sua conta se você tiver uma (para uma conta Steam, envie o link do seu perfil Steam). Respondemos em até um mês. Como convidado, você é apenas um código aleatório: só conseguimos encontrar seus dados se você nos der o link da mesa e o apelido que usou.",
      complain: "Se você acha que não respeitamos seus direitos, pode fazer uma reclamação à [[cnil|CNIL]], a autoridade francesa de proteção de dados, ou à do seu país.",
    },
    transfers: {
      title: "Transferências para fora da UE",
      withStats:
        "Nossos servidores e nosso banco de dados ficam na França, e a nuvem da PostHog fica na UE. Mas várias das empresas acima têm sede ou uma empresa controladora nos Estados Unidos, a Loops guarda lá seus registros, e as imagens dos jogos e dos jogadores vêm de servidores do mundo todo. Essas transferências são protegidas pelas cláusulas contratuais padrão da Comissão Europeia ou pelo Data Privacy Framework UE–EUA.",
      text: "Nossos servidores e nosso banco de dados ficam na França. Mas várias das empresas acima têm sede ou uma empresa controladora nos Estados Unidos, a Loops guarda lá seus registros, e as imagens dos jogos e dos jogadores vêm de servidores do mundo todo. Essas transferências são protegidas pelas cláusulas contratuais padrão da Comissão Europeia ou pelo Data Privacy Framework UE–EUA.",
    },
    changes: {
      title: "Mudanças nesta política",
      text: "Atualizamos esta política quando o site muda o que faz com seus dados. Se uma mudança afetar você, avisamos no site antes de ela valer.",
    },
    contact: { title: "Contato", text: "Para qualquer pergunta sobre esta política ou sobre seus dados, escreva para [[mail]]. Respondemos em até um mês." },
  },
  units,
  "2027-01-02",
)

export const TERMS_PT = termsDoc(
  "pt",
  {
    title: "Termos de Uso",
    description: "As regras para usar o {site}, como convidado ou com uma conta.",
    intro:
      "Estes termos são as regras para usar o {site}, como convidado ou com uma conta. Ao usar o site, você os aceita; se não os aceitar, pedimos que não o use. Como tratamos seus dados está na [[privacy|Política de Privacidade]].",
    service: {
      title: "O serviço",
      text: "O {site} é um site gratuito em que você joga no navegador adaptações online de jogos de tabuleiro e de cartas, com amigos ou com outros jogadores. Ele é publicado por {publisher}. Contato: [[mail]].",
      changes: "Alguns jogos e recursos aparecem como em breve. Podemos mudar, acrescentar ou retirar jogos e recursos, ou encerrar o site, a qualquer momento.",
    },
    who: {
      title: "Quem pode usar",
      age: "Você precisa ter pelo menos 13 anos para usar o site.",
      older:
        "Alguns jogos e expansões são para uma idade maior e dizem isso na sua página. Para jogá-los, você precisa estar conectado e informar sua data de nascimento. Você a informa uma vez e ela não pode ser alterada (escreva para [[mail]] se estiver errada). Confiamos na sua palavra, então informe sua data de nascimento verdadeira.",
    },
    accounts: {
      title: "Contas",
      text: "Você não precisa de uma conta para jogar: um convidado escolhe um apelido. Uma conta é criada com Google, Discord, Steam ou um endereço de e-mail e uma senha. Você é responsável pelo que acontece na sua conta: mantenha seu acesso seguro e nos avise se outra pessoa a usar.",
      names:
        "Seu nome e sua foto são vistos na sua mesa, e seu perfil por qualquer visitante. Não use o nome de outra pessoa, nem um nome, uma foto ou uma bio ofensivos, de ódio ou ilegais. Podemos mudar um apelido, apagar uma bio ou recusar uma foto que viole esta regra.",
      mail: "Se sua conta tem um endereço de e-mail, escrevemos para ele sobre o que a conta precisa: o acesso, a segurança, o encerramento e as mudanças nestes termos. Nossas novidades são à parte: você só as recebe se aceitar e pode parar a qualquer momento.",
    },
    fair: {
      title: "Jogo limpo",
      intro: "Jogue de boa-fé e com respeito. Você não deve:",
      items: [
        "assediar, ameaçar ou insultar outros jogadores, nem publicar conteúdo de ódio, sexual, violento ou ilegal em um nome, uma bio, o chat, uma mensagem ou um feedback;",
        "trapacear, com scripts, bots ou um bug usado de propósito;",
        "tentar ver o que está escondido de você, contornar os limites do site, perturbá-lo ou sobrecarregá-lo, ou acessar contas, mesas ou dados que não são seus;",
        "fingir ser outra pessoa ou falar em nome do site;",
        "informar uma data de nascimento que não é a sua;",
        "coletar dados do site em massa.",
      ],
      outro:
        "Se alguém se comportar mal, saia da mesa ou bloqueie a pessoa, e nos avise em [[mail]]. Se você violar estas regras ou a lei, podemos avisar você, retirá-lo de uma mesa, bloquear seu acesso ou excluir sua conta.",
    },
    games: {
      title: "Os jogos",
      text: "Os jogos do site são adaptações online gratuitas e não oficiais de jogos criados por seus autores e editoras. Seus nomes, marcas, regras, ilustrações e universos pertencem aos seus donos. O {site} não é afiliado a eles e eles não o endossam.",
      rights: "Se você tem direitos sobre um jogo ou uma imagem do site e quer que mudemos ou retiremos algo, escreva para [[mail]]. Vamos analisar seu pedido e responder.",
    },
    ownership: {
      title: "O que pertence a quem",
      site: "O site, seu design, seu código e seus textos pertencem a {owner} ou a quem permitiu seu uso. Você recebe um direito pessoal e gratuito de usar o site como estes termos dizem, não de copiá-lo, vendê-lo ou republicá-lo, nem os seus jogos.",
      yours:
        "O que você escreve (um nome, uma bio, uma mensagem, um feedback) continua sendo seu. Ao enviá-lo, você nos permite mostrá-lo às pessoas a quem se destina e, no caso de um feedback, usá-lo para melhorar o site, sem pagar você.",
      cities: "As cidades do perfil são encontradas com o [[geoapify|Geoapify]], a partir de dados dos [[osm|© colaboradores do OpenStreetMap]], disponíveis sob a licença Open Database License.",
    },
    price: {
      title: "Preço",
      text: "O site é gratuito. Nada pode ser comprado e nada é cobrado. Antes que um plano pago seja aberto, seu preço, sua cobrança e seu cancelamento serão publicados, e estes termos serão atualizados.",
    },
    responsibility: {
      title: "Responsabilidade",
      text: "Fazemos o possível para manter o site funcionando, mas não podemos prometer que ele estará sempre disponível ou sem erros, e uma partida em andamento pode ser perdida. O site é fornecido como está. Na medida permitida pela lei, não somos responsáveis por perdas indiretas nem pelo que outros jogadores dizem ou fazem.",
      rights: "Nada disso limita os direitos que a lei lhe dá, em especial como consumidor, nem nossa responsabilidade quando a lei não permite limitá-la.",
    },
    leaving: {
      title: "Encerramento",
      text: "Você pode parar de usar o site a qualquer momento e excluir sua conta nas configurações. Ela é fechada na hora, e você tem {n} para reabri-la com o link que enviamos por e-mail. Se não conseguir, escreva para [[mail]]. Podemos suspender ou encerrar seu acesso se você violar estes termos ou a lei, ou se encerrarmos o serviço, e, quando possível, diremos por quê.",
    },
    changes: {
      title: "Mudanças nestes termos",
      text: "Podemos atualizar estes termos à medida que o site evolui. Se uma mudança afetar você, avisamos no site antes de ela valer. Se você tem uma conta, também avisamos por e-mail, se tivermos seu endereço, e pedimos que aceite os novos termos para continuar a usá-la. Sem conta, se continuar usando o site depois disso, você os aceita.",
    },
    contact: { title: "Contato", text: "Para qualquer pergunta sobre estes termos, escreva para [[mail]]." },
  },
  units,
  "2026-12-28",
)
