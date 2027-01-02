// Cartucho original, separado da engine. IDs estáveis são usados nos saves.
export const campaign = {
 id:'sinos-de-ambar', version:1, title:'Os Sinos de Âmbar', world:'Arquipélago de Véspera',
 premise:'Uma seca impossível assola as ilhas de Véspera. Rotas fecham, poços secam e os relógios de maré param. Cada escolha pode definir o destino das águas.',
 acts:['I · A maré sem retorno','II · O preço da água','III · A última badalada'],
 start:'porto',
 opening:[
  {title:'O arquipélago de Véspera',scene:'porto',visual:'maira-narrando',text:'Já ouviu falar de Véspera? São ilhas entre o mar aberto e as montanhas de bruma. Aqui, as travessias ligam cidades de pedra e aldeias de pescadores. Conheço bem essas rotas: o que acontece num porto logo chega aos outros.'},
  {title:'Povos e caminhos',scene:'mercado',text:'Por nossas estradas passam humanos, elfos, anões e meio-orcs. Há estudiosos, curandeiros, caçadores, guardas e aventureiros sem bandeira. Uns negociam, outros disputam território. Aqui, ninguém nasce obrigado a servir uma facção.'},
  {title:'O idioma da magia',scene:'jardim',text:'A nossa magia está nas runas das pedras, na música dos rituais e nos mecanismos antigos. Os sinos de âmbar ajudam a regular as águas dos campos e das fontes. Pouca gente conhece todos os seus segredos; cada geração aprende um pouco.'},
  {title:'Quem governa as ilhas',scene:'vigilia',text:'A Vigília do Cobre guarda as estradas e os reservatórios. As Tecelãs da Chuva cuidam do conhecimento arcano, e a Liga das Caravanas mantém o comércio entre as ilhas. Nem sempre concordam. Nenhum deles fala por todos nós.'},
  {title:'A maré que não veio',scene:'dique',text:'Mas, há algumas semanas, os relógios de maré pararam. Os sinos se calaram. Os canais secaram, a água faltou nas lavouras e os barcos encalharam. O preço de uma jarra sobe a cada manhã. Até hoje ninguém conseguiu provar por quê.'},
  {title:'As estradas se fecham',scene:'salinas',text:'Agora as caravanas atrasam, as aldeias disputam os últimos barris e os guardas vigiam as reservas. Há trabalho para quem aceita correr riscos, mas as estradas também ficaram perigosas. Não sei como tudo isso vai terminar.'},
  {title:'Um amanhecer em Brumal',scene:'porto',visual:'maira-narrando',text:'Este é o Porto de Brumal. Era daqui que muitos barcos partiam; agora eles estão presos no lodo. O cais virou ponto de distribuição de água. Tenho minhas cartas náuticas e meu instrumento para medir as marés. Preciso conferir algumas coisas por aqui.'}
 ],
 incidentBeats:[
  {title:'Uma manhã no porto',visual:'antes-incidente',text:'Perto do ponto de distribuição de água, a mulher dos mapas caminha pelo cais lendo suas cartas náuticas. Um pequeno instrumento de cobre pende da bolsa. Ao lado, uma carroça parada está carregada com um barril.'},
  {title:'A confusão',visual:'incidente',text:'O eixo da carroça cede. A carroça inclina ali mesmo, e o barril cai e rola pelo chão. A mulher interrompe o passo e percebe que a presilha do instrumento se soltou.'},
  {title:'O instrumento',visual:'instrumento',text:'O pequeno instrumento de cobre está no chão, junto à bota da cartógrafa. Ela olha para ele, ainda com as cartas junto ao peito. Ninguém o recolheu.'},
  {title:'',visual:'play',text:'O instrumento continua sobre as tábuas. A mulher percebeu a queda, enquanto os guardas tentam acalmar a fila de água. Você está perto o bastante para observar a situação. O que faz?'}
 ],
 openingIncident:'O eixo de uma carroça cede junto à fila de água; ela inclina no mesmo lugar e um barril cai e rola pelo chão. Sobressaltada, uma mulher que carrega cartas náuticas percebe que seu pequeno instrumento de cobre se soltou da bolsa e caiu nas tábuas perto dos aventureiros. Ela olha para onde caiu, ainda com as cartas nas mãos, enquanto os guardas tentam conter a fila. O instrumento permanece no chão. O que você faz?',

 factions:{
   vigilia:{name:'Vigília do Cobre',icon:'⚑',description:'Guardiões das rotas e dos reservatórios. Defendem a ordem, mesmo quando ela custa liberdade.'},
   tecelas:{name:'Tecelãs da Chuva',icon:'✧',description:'Engenheiras da música ritual que devolve a água às ilhas. Desejam repartir o conhecimento.'},
   caravanas:{name:'Liga das Caravanas',icon:'⚖',description:'Mercadores e barqueiros. A sobrevivência das pequenas comunidades vem antes dos privilégios.'}
 },
 npcs:{
   maira:{publicName:'Mulher dos mapas',alias:'Maíra',name:'Maíra Vento-Sal',role:'Cartógrafa',faction:'tecelas',voice:'Prática, observadora e direta; fala de medidas e mapas em palavras comuns.',motivation:'Desmascarar o monopólio da água e salvar a irmã desaparecida.',secret:'Guardou uma cópia de uma rota proibida em um instrumento de medida.',line:'A maré devia ter subido faz horas. Olhe onde ficaram os barcos. Tem algo errado, mas ainda não sei o quê.'},
   teodoro:{publicName:'Oficial da guarda',alias:'Teodoro',name:'Capitão Teodoro',role:'Chefe da Vigília',faction:'vigilia',voice:'Direto, contido, sempre exige provas.',motivation:'Proteger os moradores sem mergulhar as ilhas em guerra.',secret:'Sabe que relatórios foram adulterados, mas teme o colapso da ordem.',line:'Não confio em milagres, apenas em gente que volta com evidências.'},
   isela:{publicName:'Mercadora',alias:'Isela',name:'Isela das Pontes',role:'Mecenas das caravanas',faction:'caravanas',voice:'Prática, calorosa, jamais promete o impossível.',motivation:'Fazer a comida e os remédios chegarem aos povoados isolados.',secret:'Pagou clandestinamente pela fuga de famílias presas por dívidas de água.',line:'Um barco vazio é uma promessa que ninguém cumpriu. Vamos encher o próximo.'},
   aru:{publicName:'Guardião das plantas',alias:'Aru',name:'Aru Melífero',role:'Guardião dos jardins',faction:'tecelas',voice:'Calmo, atento a sons e mudanças no tempo.',motivation:'Preservar as sementes e ensinar o ritual sem destruir os aquíferos.',secret:'A música do antigo dique reage ao ferro, não à lua.',line:'Escute primeiro. As raízes lembram o que as pessoas esquecem.'},
   lina:{publicName:'Mulher da oficina',alias:'Lina',name:'Lina Vento-Sal',role:'Hidróloga',faction:'tecelas',voice:'Curiosa, rápida, faz perguntas antes de opinar.',motivation:'Desmontar a rede clandestina de captação.',secret:'O reservatório central pode ser repartido sem romper, mas exige acordos.',line:'A máquina não cria água. Ela escolhe quem fica sem.'},
   corven:{publicName:'Homem de traje oficial',alias:'Corven',name:'Corven Dars',role:'Administrador das cisternas',faction:'vigilia',voice:'Cortês e calculista, apresenta coerção como sacrifício necessário.',motivation:'Manter controle do recurso para preservar a capital e seu poder.',secret:'Ordenou a drenagem para impor contratos de dependência.',line:'Quando a sede chega, todos pedem um único comandante. Eu apenas aceitei a responsabilidade.'},
   nara:{publicName:'Jovem de veste ritual',alias:'Nara',name:'Nara dos Juncos',role:'Tecelã aprendiz',faction:'tecelas',voice:'Idealista e inquieta, prefere exemplos concretos.',motivation:'Provar que o ritual pode ser praticado por qualquer comunidade.',secret:'Tem medo de que a abertura total cause enchentes nos baixios.',line:'Não quero uma chave para trocar de dono. Quero que ninguém precise dela.'},
   olmo:{publicName:'Barqueiro',alias:'Olmo',name:'Olmo Sete-Nós',role:'Barqueiro',faction:'caravanas',voice:'Barqueiro simples e bem-humorado. Fala português cotidiano, sem provérbios, enigmas ou metáforas.',motivation:'Reabrir as travessias e limpar seu nome.',secret:'Transportou caixotes do administrador sem saber o conteúdo.',line:'Olha só os barcos parados. Faz tempo que não vejo uma maré tão baixa. Tá difícil ganhar a vida assim.'}
 },
 enemies:{
   guarda_local:{name:'Guarda local',hp:24,def:13,atk:3,dmg:5,range:1,desc:'Agente da ordem que intervém em agressões públicas.'},
   saqueador:{name:'Cobrador mascarado',hp:16,def:11,atk:2,dmg:4,range:1,desc:'Mercenário que intimida viajantes em nome de credores.'},
   lodo:{name:'Sentinela de lodo',hp:19,def:12,atk:3,dmg:4,range:1,desc:'Massa de argila animada pela pressão de runas hidráulicas.'},
   espectro:{name:'Eco da comporta',hp:22,def:13,atk:4,dmg:5,range:3,desc:'Ressonância mágica que repete comandos esquecidos.'},
   guardiao:{name:'Autômato de cobre',hp:29,def:14,atk:4,dmg:6,range:2,desc:'Máquina defensiva que obedece ao selo da cisterna.'},
   corven:{name:'Corven e seu exotraje',hp:36,def:15,atk:5,dmg:7,range:3,desc:'O administrador usa magia hidráulica para controlar o conselho.'},
   sapo:{name:'Sapo couraçado',hp:16,def:11,atk:2,dmg:3,range:1,desc:'Anfíbio de carapaça endurecida que guarda os canais.'},
   lobo:{name:'Lobo dos Juncos',hp:17,def:12,atk:3,dmg:4,range:1,desc:'Predador das trilhas úmidas, veloz e territorial.'},
   escorpiao:{name:'Escorpião de sal',hp:23,def:13,atk:3,dmg:5,range:1,desc:'Artrópode cujo casco cristalino reflete o sol.'},
   harpia:{name:'Harpia da tempestade',hp:25,def:13,atk:4,dmg:5,range:3,desc:'Criatura alada que protege as correntes de vento.'},
   serpente:{name:'Serpente de canais',hp:22,def:13,atk:4,dmg:5,range:2,desc:'Serpente esmeralda atraída pelas válvulas encantadas.'},
   medusa:{name:'Espírito do sino',hp:27,def:14,atk:4,dmg:5,range:3,desc:'Medusa espectral, vibrante de magia âmbar.'},
   caranguejo:{name:'Caranguejo de bronze',hp:24,def:14,atk:3,dmg:5,range:1,desc:'Crustáceo das docas com pinças endurecidas por minerais.'}
 },
 hunts:{
  docas:{loc:'porto',enemy:'caranguejo',intro:'Sem a maré, os barcos encalharam. Um caranguejo de bronze bloqueia o cais; os pescadores pedem ajuda para alcançar as embarcações.'},
  canais:{loc:'mercado',enemy:'sapo',intro:'Um sapo couraçado saltou para as pontes e ameaça a passagem.'},
  bosque:{loc:'jardim',enemy:'lobo',intro:'Um lobo dos juncos surge entre as estufas.'},
  agua:{loc:'dique',enemy:'serpente',intro:'Uma serpente sente o movimento das válvulas e ergue a cabeça.'},
  cristais:{loc:'salinas',enemy:'escorpiao',intro:'Entre os cristais, um escorpião de sal defende seu território.'},
  torre:{loc:'observatorio',enemy:'harpia',intro:'Uma harpia da tempestade invade a plataforma da torre.'},
  fundo:{loc:'arquivo',enemy:'medusa',intro:'Um espírito em forma de sino se desprende da cúpula.'}
 },
 locations:{
  porto:{name:'Porto de Brumal',area:'Costa Oeste',x:16,y:62,icon:'⚓',desc:'Cais de pedra, velas imóveis e poços rasos.',npcs:['maira','olmo'],routes:['mercado','jardim']},
  mercado:{name:'Mercado das Três Pontes',area:'Costa Oeste',x:26,y:42,icon:'⚖',desc:'Um mercado suspenso sobre canais secos; caravanas dividem o último sal.',npcs:['isela','olmo'],routes:['porto','vigilia','dique']},
  jardim:{name:'Jardim das Campânulas',area:'Bosques do Norte',x:15,y:23,icon:'✧',desc:'Estufas abobadadas, folhas âmbar e raízes sonoras.',npcs:['aru','nara'],routes:['porto','dique','observatorio']},
  vigilia:{name:'Fortaleza do Cobre',area:'Costa Central',x:45,y:53,icon:'⚑',desc:'Muralhas baixas protegem os tanques de água e o arquivo da guarda.',npcs:['teodoro'],routes:['mercado','salinas','conselho']},
  dique:{name:'Dique dos Sussurros',area:'Canal Central',x:41,y:34,icon:'≈',desc:'Portões de metal ressoam ao vento; uma passagem submersa se abre quando a água baixa.',npcs:['aru'],routes:['mercado','jardim','salinas','observatorio']},
  salinas:{name:'Salinas de Vidro',area:'Ilha do Leste',x:66,y:53,icon:'◇',desc:'Cristais brancos se estendem entre ruínas de antigos aquedutos.',npcs:['lina','olmo'],routes:['vigilia','dique','arquivo']},
  observatorio:{name:'Observatório das Brumas',area:'Serra Norte',x:64,y:14,icon:'☾',desc:'Uma torre circular coleta vibrações atmosféricas em lâminas de bronze.',npcs:['nara','maira'],routes:['jardim','dique','arquivo']},
  arquivo:{name:'Arquivo Afogado',area:'Ilha do Leste',x:82,y:37,icon:'⌘',desc:'Estantes escondidas sob uma cúpula antiga; caixas lacradas guardam registros da distribuição.',npcs:['lina'],routes:['salinas','observatorio','conselho']},
  conselho:{name:'Conselho dos Nove',area:'Capital',x:83,y:56,icon:'♜',desc:'Representantes das ilhas se reúnem sobre a plataforma da grande cisterna.',npcs:['teodoro','isela','corven','nara'],routes:['vigilia','arquivo','cisterna']},
  cisterna:{name:'Cisterna do Primeiro Sino',area:'Capital',x:86,y:79,icon:'♛',desc:'O coração da rede: uma câmara enorme de válvulas, engrenagens e água luminosa.',npcs:['corven','lina'],routes:['conselho']}
 },
 quests:[
  {id:'q01',act:1,loc:'porto',npc:'maira',name:'A maré que não veio',brief:'Investigue o instrumento da cartógrafa e descubra por que as marés não obedecem aos mapas.',requires:[],choices:[
   {label:'Examinar as marcas do instrumento',skill:'investigar',dc:10,success:'Você decifra uma rota de drenagem desenhada sob a escala de maré.',failure:'Maíra decifra a rota, mas sua demora permite que um cobrador confisque o instrumento.',faction:'tecelas'},
   {label:'Conversar com os barqueiros',skill:'influencia',dc:10,success:'Olmo confirma que barcos vazios transportavam grandes válvulas.',failure:'O relato chega incompleto. Você anota a rota com ajuda de Maíra.',faction:'caravanas'}],clue:'Rota clandestina de drenagem',xp:60,gold:12},
  {id:'q02',act:1,loc:'mercado',npc:'isela',name:'Água a peso de ouro',brief:'Escolte a distribuição gratuita de água; cobradores ameaçam os moradores.',requires:['q01'],choices:[
   {label:'Negociar a retirada dos cobradores',skill:'influencia',dc:12,success:'Os moradores recebem a água sem violência.',failure:'Os cobradores atacam a caravana antes que o acordo seja aceito.',faction:'caravanas',enemy:'saqueador'},
   {label:'Reorganizar o comboio discretamente',skill:'agilidade',dc:12,success:'A carga chega pelas pontes laterais.',failure:'O comboio é interceptado por um cobrador mascarado.',faction:'caravanas',enemy:'saqueador'}],clue:'Contrato com selo de cobre',xp:80,gold:18},
  {id:'q03',act:1,loc:'jardim',npc:'aru',name:'O idioma das raízes',brief:'Recupere uma sequência de notas nas estufas para entender o mecanismo das comportas.',requires:['q01'],choices:[
   {label:'Interpretar as vibrações das raízes',skill:'investigar',dc:12,success:'Aru ensina a sequência original da comporta.',failure:'Uma ressonância desperta o guardião de argila. A sequência permanece recuperável.',faction:'tecelas',enemy:'lodo'},
   {label:'Acalmar as plantas com estímulos precisos',skill:'destreza',dc:12,success:'As campânulas se abrem e revelam as marcas.',failure:'O guardião adormecido desperta ao ouvir uma nota errada.',faction:'tecelas',enemy:'lodo'}],clue:'Sequência de afinação',xp:80,gold:16},
  {id:'q04',act:1,loc:'vigilia',npc:'teodoro',name:'O selo quebrado',brief:'Apresente seus achados ao capitão e obtenha acesso aos documentos oficiais.',requires:['q02','q03'],choices:[
   {label:'Cruzar o contrato com a rota e as notas',skill:'investigar',dc:13,success:'Teodoro reconhece a fraude e concede um salvo-conduto.',failure:'O capitão fornece um acesso limitado; a investigação será mais demorada.',faction:'vigilia'},
   {label:'Convencer a Vigília a cooperar',skill:'influencia',dc:13,success:'O capitão compromete guardas para proteger testemunhas.',failure:'A Vigília se mantém neutra, mas autoriza sua viagem.',faction:'vigilia'}],clue:'Autorização de investigação',xp:100,gold:20},
  {id:'q05',act:2,loc:'dique',npc:'aru',name:'Dentro do dique',brief:'Inspecione as válvulas que desviam água de uma ilha para outra.',requires:['q04'],choices:[
   {label:'Ajustar a afinação do portão',skill:'investigar',dc:14,success:'O mecanismo abre sem ferir a estrutura.',failure:'Um eco hostil é liberado da engrenagem.',faction:'tecelas',enemy:'espectro'},
   {label:'Destravar a engrenagem manual',skill:'vigor',dc:14,success:'A passagem fica livre e você coleta a chave de manutenção.',failure:'A força desperta o eco que protege o dique.',faction:'vigilia',enemy:'espectro'}],clue:'Chave de manutenção',xp:120,gold:26},
  {id:'q06',act:2,loc:'salinas',npc:'lina',name:'A cartógrafa perdida',brief:'Localize Lina e liberte-a de uma oficina lacrada, antes que a maré artificial volte.',requires:['q05'],choices:[
   {label:'Desarmar a trava pelo duto lateral',skill:'agilidade',dc:14,success:'Lina sai com todos os seus registros.',failure:'O autômato detecta a tentativa e bloqueia a saída.',faction:'tecelas',enemy:'guardiao'},
   {label:'Usar a autorização para interromper a vigília',skill:'influencia',dc:14,success:'Os funcionários liberam a hidróloga.',failure:'Os funcionários recuam e deixam a máquina de contenção ativa.',faction:'vigilia',enemy:'guardiao'}],clue:'Testemunho de Lina',xp:130,gold:30},
  {id:'q07',act:2,loc:'observatorio',npc:'nara',name:'A chuva em dívida',brief:'Calibre um modelo do sistema para saber se dividir a reserva causaria enchentes.',requires:['q05'],choices:[
   {label:'Calcular a pressão dos aquíferos',skill:'investigar',dc:15,success:'Você obtém o plano seguro para repartir a água.',failure:'Nara corrige seus cálculos, mas perde uma noite recuperando as placas.',faction:'tecelas'},
   {label:'Convocar os engenheiros das ilhas',skill:'influencia',dc:15,success:'A equipe confirma o modelo e promete apoiar a reforma.',failure:'Os engenheiros desconfiam, mas entregam seus dados públicos.',faction:'caravanas'}],clue:'Plano de repartição',xp:120,gold:28},
  {id:'q08',act:2,loc:'arquivo',npc:'lina',name:'O livro dos poços',brief:'Encontre os registros que ligam a drenagem às ordens do administrador.',requires:['q06','q07'],choices:[
   {label:'Conferir os registros e selos',skill:'investigar',dc:15,success:'Você encontra as ordens assinadas e as contas adulteradas.',failure:'Um dispositivo protetor apaga parte das cópias; o original está atrás dele.',faction:'vigilia',enemy:'guardiao'},
   {label:'Localizar a sala de cópias',skill:'percepcao',dc:15,success:'O registro íntegro é recuperado.',failure:'A sala está bloqueada por um autômato de cobre.',faction:'tecelas',enemy:'guardiao'}],clue:'Ordens assinadas de drenagem',xp:160,gold:34},
  {id:'q09',act:3,loc:'conselho',npc:'teodoro',name:'A mesa dos nove',brief:'Reúna as facções e apresente as provas. O futuro dos reservatórios depende da coalizão.',requires:['q08'],choices:[
   {label:'Propor uma administração compartilhada',skill:'influencia',dc:16,success:'As ilhas formam uma coalizão para assumir a rede.',failure:'A coalizão é frágil: o conselho adia a decisão, mas autoriza a inspeção.',faction:'caravanas'},
   {label:'Expor todas as provas em público',skill:'investigar',dc:16,success:'Os representantes exigem a renúncia de Corven.',failure:'As evidências são aceitas com reservas; Corven mantém apoiadores.',faction:'vigilia'}],clue:'Mandato do conselho',xp:180,gold:40},
  {id:'q10',act:3,loc:'cisterna',npc:'corven',name:'O primeiro sino',brief:'Confronte Corven na cisterna. Use as provas, a diplomacia ou a força para encerrar o monopólio.',requires:['q09'],choices:[
   {label:'Oferecer rendição com julgamento público',skill:'influencia',dc:17,success:'Corven entrega o selo da cisterna sob a garantia de julgamento.',failure:'Corven ativa seu exotraje hidráulico e tenta expulsá-lo.',faction:'vigilia',enemy:'corven'},
   {label:'Retomar o controle pela sala de válvulas',skill:'destreza',dc:17,success:'O exotraje é desativado antes que Corven reaja.',failure:'O alarme aciona a armadura hidráulica de Corven.',faction:'tecelas',enemy:'corven'},
   {label:'Desafiar Corven diretamente',skill:'vigor',dc:30,success:'O caminho é liberado.',failure:'Corven assume seu exotraje para impedir a passagem.',faction:'caravanas',enemy:'corven'}],clue:'Selo do primeiro sino',xp:240,gold:55}
 ],
 endings:[
  {id:'comum',name:'A água é de todos',desc:'A rede passa a pertencer a um consórcio das ilhas, com fiscalização pública e formação de novas tecelãs.',need:16},
  {id:'pactos',name:'Pactos de cobre',desc:'Uma comissão fiscaliza a administração central. A distribuição melhora, mas a Vigília conserva poder sobre as válvulas.',need:0},
  {id:'livre',name:'Ilhas independentes',desc:'Cada ilha governa sua cisterna. Rotas e acordos voluntários substituem o monopólio, com riscos de desigualdade local.',need:0}
 ]
};
export const questsById=Object.fromEntries(campaign.quests.map(q=>[q.id,q]));


