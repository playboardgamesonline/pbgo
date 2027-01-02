import { privacyDoc, termsDoc, type Units } from "./build"

// The legal pages in Spanish, word for word the English ones (`privacy.en.tsx`, `terms.en.tsx`), addressing the reader as "usted"

const units: Units = { days: (n) => `${n} ${n === 1 ? "día" : "días"}`, months: (n) => `${n} ${n === 1 ? "mes" : "meses"}` }

export const PRIVACY_ES = privacyDoc(
  "es",
  {
    title: "Política de privacidad",
    description: "Qué datos personales recoge {site}, por qué, quién los ve, cuánto tiempo se conservan y qué puede hacer usted al respecto.",
    intro:
      "Esta política explica qué datos personales recoge {site} cuando usted utiliza el sitio, por qué, quién los ve, cuánto tiempo los conservamos y qué puede hacer al respecto. Lo que el sitio guarda en su dispositivo está en [[cookies|Cookies]].",
    whoWeAre: {
      title: "Quiénes somos",
      text: "{site} lo publica {publisher}, que decide por qué y cómo se usan los datos descritos aquí. Para cualquier pregunta o solicitud sobre sus datos, escriba a [[mail]].",
    },
    collect: {
      title: "Qué recogemos",
      visit: ["Cuando visita el sitio", "Como cualquier sitio web, nuestros servidores reciben su dirección IP, su navegador y la página que solicita, para enviársela y bloquear los abusos."],
      play: [
        "Cuando juega",
        "El nombre y la foto con los que juega, las mesas en las que se sienta y lo que ocurre en ellas (jugadas, puntuaciones, resultados), y una cookie que le reconoce en su mesa. El chat llega a los jugadores de su mesa y no se guarda. Si comparte la imagen de una partida terminada en una red social, la imagen, con los nombres de la mesa, se guarda en una página que puede ver cualquiera que tenga su enlace.",
      ],
      search: [
        "Cuando busca un juego",
        "Las palabras que escribe en la búsqueda, contadas por día sin su nombre, su cuenta ni su dirección IP, para elegir los próximos juegos (nuestro interés legítimo). Si indica que le interesa un juego que aún no tenemos, guardamos ese juego con su cuenta o, como invitado, con un código aleatorio de su dispositivo.",
      ],
      account: {
        sub: "Cuando tiene una cuenta",
        items: [
          "**Inicio de sesión.** Su dirección de correo electrónico, o lo que Google, Discord o Steam nos comparten (un identificador, su nombre y su foto). Nunca vemos su contraseña.",
          "**Su perfil.** Su nombre de usuario, su foto y su nivel, y lo que usted decida añadir. Es público; puede reservarlo a sus amigos y ocultar su actividad.",
          "**Sus partidas.** Sus resultados, rangos y cifras en cada juego, y los juegos que añade a sus favoritos.",
          "**Sus ajustes.** Sus preferencias y, si los indica, su país y su fecha de nacimiento. Su fecha de nacimiento solo se pide para los juegos con límite de edad y nunca se muestra a otros jugadores. También guardamos qué versión de nuestras condiciones ha aceptado y cuándo.",
          "**Amigos y mensajes.** Sus amigos, sus grupos y sus mensajes. Solo usted y su amigo ven un mensaje, pero los mensajes no están cifrados de extremo a extremo.",
          "**Seguridad.** Sus sesiones y un registro de sus inicios de sesión, con su dirección IP.",
          "**Presencia.** La última vez que se le vio, para mostrar a sus amigos que está conectado.",
        ],
      },
      emails: ["Correos electrónicos", "Lo que su cuenta necesita, los cambios en nuestras condiciones y, solo si usted lo acepta, el boletín o el aviso de que un juego que espera ya está disponible."],
      feedback: ["Comentarios", "Lo que envía con el botón de comentarios o en una encuesta: su mensaje y, si los añade, su dirección de correo electrónico y una captura de pantalla."],
      stats: {
        sub: "Estadísticas",
        on: "Cómo se usa el sitio: páginas, clics, errores y lo que ocurre en las mesas. Lo que le sigue de una visita a otra, solo si usted lo acepta. Consulte [[cookies|Cookies]].",
        off: "Los tableros de juego cuentan las visitas sin cookie y sin guardar ningún identificador.",
      },
    },
    why: {
      title: "Cómo usamos sus datos",
      intro: "La ley exige un motivo para cada uso de datos personales. Los nuestros son:",
      service: "**Prestarle el servicio**: sentarle en una mesa, iniciar su sesión, guardar sus ajustes, sus partidas y su rango, y comprobar su edad cuando un juego lo exige.",
      interest:
        "**Nuestro interés legítimo** en un sitio seguro que funcione: limitar las solicitudes, bloquear los abusos, los registros técnicos, los comentarios, contar lo que ocurre en las mesas para corregir los juegos y conservar una cuenta eliminada durante {n} por si cambia de opinión. Puede oponerse a ello.",
      consentWithStats:
        "**Su consentimiento** para el identificador de estadísticas y las grabaciones de sesiones, el boletín, el correo de un juego que ha pedido y el país o la región que indique. Puede retirarlo en cualquier momento.",
      consent: "**Su consentimiento** para el boletín, el correo de un juego que ha pedido y el país o la región que indique. Puede retirarlo en cualquier momento.",
      outro: "Los datos de una cuenta son necesarios para tenerla, y su fecha de nacimiento solo para jugar a un juego que la pida. No tomamos ninguna decisión automatizada que tenga efectos jurídicos o similares sobre usted.",
    },
    who: {
      title: "Quién ve sus datos",
      items: [
        "**Los jugadores de su mesa** ven su nombre, su foto y sus mensajes del chat.",
        "**Cualquier visitante** puede ver su perfil público, una mesa pública que espera jugadores con los nombres y fotos de quienes están sentados, y los mejores jugadores de cada juego.",
        "**Sus amigos** ven si está conectado y a qué juego juega, nunca una mesa ni su código. **Los miembros de su grupo** ven lo mismo, además de su nombre y su foto. Alguien a quien bloquea no ve nada de usted.",
        "**La persona que gestiona el sitio** puede leer la base de datos y los comentarios.",
      ],
      processors: "Algunas empresas nos ayudan a gestionar el sitio y tratan los datos según nuestras instrucciones. Los proveedores de inicio de sesión actúan por su cuenta, según sus propias políticas.",
      head: ["Servicio", "Qué hace", "Dónde"],
      rows: [
        ["Aloja el sitio y ejecuta sus servidores", "París"],
        ["Base de datos, inicio de sesión y actualizaciones en directo de las mesas", "París"],
        ["Envía los correos del sitio y el boletín", "Estados Unidos"],
        ["Avisa a la persona que gestiona el sitio de una cuenta nueva (nombre, dirección de correo, página desde la que se creó) y de una partida que empieza", "Estados Unidos"],
        ["Estadísticas", "Unión Europea"],
        ["Guarda algunos vídeos de partidas, sin ningún nombre", "Estados Unidos"],
        ["Almacena los textos, imágenes y vídeos de los juegos", "Red mundial"],
        ["Encuentra las ciudades del perfil, a partir de las letras que envía nuestro servidor", "Chipre"],
        ["Encuentra juegos en la búsqueda, a partir de las palabras que envía nuestro servidor", "Estados Unidos"],
        ["Inicio de sesión y cuentas vinculadas, solo si los usa", "Los suyos"],
      ],
      providers: "Google, Discord, Steam (Valve), Twitch",
      noSale: "No vendemos sus datos. Solo los entregamos a una autoridad cuando la ley lo exige.",
    },
    cookies: {
      title: "Cookies",
      intro:
        "Llamamos «cookies» a las cookies y a los espacios de almacenamiento similares de su navegador. No se guarda nada cuando llega, solo cuando hace algo que lo necesita. Sin publicidad y sin seguimiento de un sitio a otro.",
      needSub: "Lo que el sitio necesita",
      needText: "Hacen funcionar el sitio, por lo que no requieren consentimiento.",
      head: ["Para qué sirve", "Duración"],
      rows: [
        ["Reconocerle en su mesa", "30 días"],
        ["Mantener su sesión iniciada", "Mientras siga conectado"],
        ["Completar un inicio de sesión con Steam o la verificación de una dirección de correo", "10 minutos"],
        ["Recordar su respuesta al aviso de cookies", "13 meses"],
        ["Conservar su búsqueda de mesa", "Hasta que cierre la pestaña"],
        ["Conservar la mesa que abre o a la que se une mientras inicia sesión, o su elección de continuar como invitado", "Hasta que cierre la pestaña"],
        ["Recordar los juegos que le interesan", "Hasta que borre los datos de su navegador"],
      ],
      choicesSub: "Sus preferencias en este dispositivo",
      choicesText: "Recuerdan sus preferencias (su idioma, su nombre y su avatar de invitado, sus ajustes de visualización, su sonido, los avisos que ha cerrado) durante un año, o hasta que borre los datos de su navegador.",
      statsSub: "Estadísticas",
      statsOn:
        "Elija lo que elija, contamos las visitas y lo que ocurre en las mesas, sin nada en su dispositivo que le siga. Solo si usted lo acepta guardamos un identificador en su dispositivo y grabamos algunas visitas, con lo que escribe oculto. Si lo rechaza, no se guarda nada. Si lo ha aceptado y ha iniciado sesión, ese identificador se vincula a su cuenta, para poder activarle una novedad antes que a los demás.",
      statsOff: "Los tableros de juego cuentan las visitas de forma anónima, sin cookie.",
      change: "Puede cambiar su respuesta en cualquier momento con [[consent|este enlace]].",
      browser: "También puede eliminar las cookies en los ajustes de su navegador.",
    },
    security: {
      title: "Seguridad",
      text: "La conexión al sitio está cifrada. Su navegador no puede leer la base de datos: solo nuestros servidores pueden. Las contraseñas se guardan cifradas, las capturas de pantalla en un espacio privado y el chat no se guarda en absoluto.",
    },
    howLong: {
      title: "Cuánto tiempo los conservamos",
      head: ["Datos", "Conservación"],
      account: ["Su cuenta y todo lo que contiene", "Hasta que la elimine, y después {n} por si cambia de opinión"],
      table: ["Una mesa", "Hasta que se va su último jugador, {n} como máximo"],
      chat: ["El chat", "No se guarda"],
      unranked: ["Partidas no clasificatorias", "{n}, después solo quedan sus totales"],
      messages: "Mensajes",
      shares: "Imágenes de partidas compartidas",
      requests: "Solicitudes de amistad sin respuesta",
      invitations: "Invitaciones",
      groups: ["Grupos", "{n} sin actividad como máximo"],
      presence: "Su última conexión",
      searches: "Las palabras buscadas y los juegos que le interesan",
      feedback: ["Comentarios y capturas de pantalla", "{n}"],
      stats: ["Estadísticas", "12 meses; grabaciones de sesiones, 30 días. Algunos vídeos de partidas, sin ningún nombre, pueden conservarse más tiempo como parte de la historia del sitio."],
      signupNotice: "El aviso que recibimos cuando crea una cuenta",
      sessions: ["Sesiones", "Hasta que cierre la sesión"],
    },
    deleting: {
      title: "Eliminar su cuenta",
      text: "Usted elimina su cuenta en sus ajustes. Se cierra de inmediato y le enviamos por correo un enlace que la reabre durante {n}. Después se elimina con todo lo que contiene, y sus partidas anteriores dejan de mostrar su nombre y su foto.",
      rest: "Las estadísticas, el registro de los correos enviados y los registros técnicos se conservan durante su propio plazo. Escríbanos si desea que se borren antes.",
    },
    children: {
      title: "Menores",
      text: "El sitio está destinado a personas de 13 años o más. Si cree que un menor de 13 años nos ha dado datos, escriba a [[mail]] y los eliminaremos.",
    },
    rights: {
      title: "Sus derechos",
      text: "Puede pedir ver los datos que tenemos sobre usted, corregirlos, eliminarlos, limitar su uso o recibirlos en un formato reutilizable, y puede oponerse a lo que hacemos sobre la base de nuestro interés legítimo.",
      consent: "Puede retirar su consentimiento a las estadísticas en cualquier momento con [[consent|este enlace]].",
      how: "Escriba a [[mail]], desde la dirección de su cuenta si tiene una (para una cuenta de Steam, envíe el enlace de su perfil de Steam). Respondemos en el plazo de un mes. Como invitado, usted es solo un código aleatorio: solo podemos encontrar sus datos si nos da el enlace de la mesa y el apodo que usó.",
      complain: "Si cree que no respetamos sus derechos, puede presentar una reclamación ante la [[cnil|CNIL]], la autoridad francesa de protección de datos, o ante la de su país.",
    },
    transfers: {
      title: "Transferencias fuera de la UE",
      withStats:
        "Nuestros servidores y nuestra base de datos están en Francia, y la nube de PostHog está en la UE. Pero varias de las empresas anteriores tienen su sede en Estados Unidos o una empresa matriz allí, Loops guarda allí sus registros, y las imágenes de los juegos y de los jugadores proceden de servidores de todo el mundo. Estas transferencias están amparadas por las cláusulas contractuales tipo de la Comisión Europea o por el Marco de Privacidad de Datos UE-EE. UU.",
      text: "Nuestros servidores y nuestra base de datos están en Francia. Pero varias de las empresas anteriores tienen su sede en Estados Unidos o una empresa matriz allí, Loops guarda allí sus registros, y las imágenes de los juegos y de los jugadores proceden de servidores de todo el mundo. Estas transferencias están amparadas por las cláusulas contractuales tipo de la Comisión Europea o por el Marco de Privacidad de Datos UE-EE. UU.",
    },
    changes: {
      title: "Cambios en esta política",
      text: "Actualizamos esta política cuando el sitio cambia lo que hace con sus datos. Si un cambio le afecta, lo indicamos en el sitio antes de que se aplique.",
    },
    contact: { title: "Contacto", text: "Para cualquier pregunta sobre esta política o sobre sus datos, escriba a [[mail]]. Respondemos en el plazo de un mes." },
  },
  units,
  "2027-01-02",
)

export const TERMS_ES = termsDoc(
  "es",
  {
    title: "Condiciones de uso",
    description: "Las normas para usar {site}, como invitado o con una cuenta.",
    intro:
      "Estas condiciones son las normas para usar {site}, como invitado o con una cuenta. Al usar el sitio, usted las acepta; si no las acepta, le rogamos que no lo use. Cómo tratamos sus datos se explica en la [[privacy|Política de privacidad]].",
    service: {
      title: "El servicio",
      text: "{site} es un sitio gratuito en el que juega en su navegador a adaptaciones en línea de juegos de mesa y de cartas, con amigos o con otros jugadores. Lo publica {publisher}. Contacto: [[mail]].",
      changes: "Algunos juegos y funciones aparecen como próximamente. Podemos cambiar, añadir o retirar juegos y funciones, o cerrar el sitio, en cualquier momento.",
    },
    who: {
      title: "Quién puede usarlo",
      age: "Debe tener al menos 13 años para usar el sitio.",
      older:
        "Algunos juegos y expansiones son para una edad mayor y lo indican en su página. Para jugar a ellos debe haber iniciado sesión e indicar su fecha de nacimiento. La indica una sola vez y no se puede cambiar (escriba a [[mail]] si es incorrecta). Confiamos en su palabra, así que indique su fecha de nacimiento real.",
    },
    accounts: {
      title: "Cuentas",
      text: "No necesita una cuenta para jugar: un invitado elige un apodo. Una cuenta se crea con Google, Discord, Steam o una dirección de correo y una contraseña. Usted es responsable de lo que ocurra con su cuenta: mantenga su acceso seguro y avísenos si otra persona la usa.",
      names:
        "Su nombre y su foto se ven en su mesa, y su perfil lo ve cualquier visitante. No use el nombre de otra persona, ni un nombre, una foto o una biografía ofensivos, de odio o ilegales. Podemos cambiar un apodo, vaciar una biografía o rechazar una foto que incumpla esta norma.",
      mail: "Si su cuenta tiene una dirección de correo, le escribimos para lo que la cuenta necesita: el inicio de sesión, la seguridad, su cierre y los cambios en estas condiciones. Nuestras novedades van aparte: solo las recibe si las acepta, y puede dejar de recibirlas en cualquier momento.",
    },
    fair: {
      title: "Juego limpio",
      intro: "Juegue de buena fe y con respeto. No debe:",
      items: [
        "acosar, amenazar o insultar a otros jugadores, ni publicar contenido de odio, sexual, violento o ilegal en un nombre, una biografía, el chat, un mensaje o un comentario;",
        "hacer trampas, con scripts, bots o un fallo usado a propósito;",
        "intentar ver lo que se le oculta, eludir los límites del sitio, perturbarlo o sobrecargarlo, o acceder a cuentas, mesas o datos que no son suyos;",
        "hacerse pasar por otra persona o hablar en nombre del sitio;",
        "indicar una fecha de nacimiento que no es la suya;",
        "recopilar datos del sitio de forma masiva.",
      ],
      outro:
        "Si alguien se comporta mal, abandone la mesa o bloquéelo, y avísenos en [[mail]]. Si incumple estas normas o la ley, podemos advertirle, retirarle de una mesa, bloquear su acceso o eliminar su cuenta.",
    },
    games: {
      title: "Los juegos",
      text: "Los juegos del sitio son adaptaciones en línea gratuitas y no oficiales de juegos creados por sus autores y editoriales. Sus nombres, marcas, reglas, ilustraciones y universos pertenecen a sus propietarios. {site} no está afiliado a ellos y ellos no lo respaldan.",
      rights: "Si tiene derechos sobre un juego o una imagen del sitio y desea que cambiemos o retiremos algo, escriba a [[mail]]. Estudiaremos su solicitud y le responderemos.",
    },
    ownership: {
      title: "Qué pertenece a quién",
      site: "El sitio, su diseño, su código y sus textos pertenecen a {owner} o a quienes permitieron su uso. Usted obtiene un derecho personal y gratuito a usar el sitio tal como dicen estas condiciones, no a copiarlo, venderlo o volver a publicarlo, ni tampoco sus juegos.",
      yours:
        "Lo que usted escribe (un nombre, una biografía, un mensaje, un comentario) sigue siendo suyo. Al enviarlo, nos permite mostrarlo a las personas a las que va dirigido y, en el caso de un comentario, usarlo para mejorar el sitio, sin pagarle.",
      cities: "Las ciudades del perfil se encuentran con [[geoapify|Geoapify]], a partir de datos de [[osm|© colaboradores de OpenStreetMap]], disponibles bajo la licencia Open Database License.",
    },
    price: {
      title: "Precio",
      text: "El sitio es gratuito. No se puede comprar nada y no se cobra nada. Antes de que se abra un plan de pago, se publicarán su precio, su facturación y su cancelación, y se actualizarán estas condiciones.",
    },
    responsibility: {
      title: "Responsabilidad",
      text: "Hacemos lo posible para que el sitio funcione, pero no podemos prometer que esté siempre disponible ni libre de errores, y una partida en curso puede perderse. El sitio se ofrece tal cual. En la medida en que la ley lo permite, no somos responsables de las pérdidas indirectas ni de lo que digan o hagan otros jugadores.",
      rights: "Nada de esto limita los derechos que la ley le otorga, en particular como consumidor, ni nuestra responsabilidad cuando la ley no permite limitarla.",
    },
    leaving: {
      title: "Baja",
      text: "Puede dejar de usar el sitio en cualquier momento y eliminar su cuenta en sus ajustes. Se cierra de inmediato y tiene {n} para reabrirla con el enlace que le enviamos por correo. Si no puede, escriba a [[mail]]. Podemos suspender o terminar su acceso si incumple estas condiciones o la ley, o si cerramos el servicio, y cuando podamos le diremos por qué.",
    },
    changes: {
      title: "Cambios en estas condiciones",
      text: "Podemos actualizar estas condiciones a medida que el sitio evoluciona. Si un cambio le afecta, lo indicamos en el sitio antes de que se aplique. Si tiene una cuenta, también le avisamos por correo, si tenemos su dirección, y le pedimos que acepte las nuevas condiciones para seguir usándola. Sin cuenta, si sigue usando el sitio después, las acepta.",
    },
    contact: { title: "Contacto", text: "Para cualquier pregunta sobre estas condiciones, escriba a [[mail]]." },
  },
  units,
  "2026-12-28",
)
