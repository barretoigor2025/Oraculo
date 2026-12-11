// Adaptado do roteiro, mapa e registro de NPCs do Oráculo.
export const scenes = {
  "prologo": {
    "title": "Prólogo — O Mundo de Ygdis",
    "place": "Megalos · Reino de Mhoried",
    "act": 1,
    "image": "catalogo/mhoried/cenarios/conversacao/castelo_mhoried/imagem/castelo_ext.png",
    "intro": "No mundo de Ygdis, o Reino de Mhoried ergue-se como bastião de ordem entre terras cada vez mais sombrias. A Duquesa Catherine Laskaris governa com mão firme — e coração preocupado com o irmão desaparecido. Vocês são aventureiros chegando à Feira da Colheita de St. Phanourios. O que encontrarão aqui mudará o destino de todo o reino.",
    "requires": [],
    "routes": [
      "mhoried_market"
    ],
    "npcs": [],
    "notes": []
  },
  "mhoried_market": {
    "title": "A Feira de St. Phanourios",
    "place": "Cidade de Mhoried — Nordeste de Megalos",
    "act": 1,
    "image": "catalogo/mhoried/cenarios/conversacao/feira_phanourios/imagem/market_ext.png",
    "intro": "A cidade de Mhoried pulsa com vida na véspera do dia de St. Phanourios. As ruas do mercado transbordam de cores, aromas e o som de cantores de rua. Mas sob a festa, há um nervosismo sutil — mercadores desapareceram nos bosques ao norte, e os soldados da Duquesa patrulham com uma frequência incomum. É neste cenário que vocês se encontram: aventureiros com reputação suficiente para que alguém importante queira vos contratar.",
    "requires": [
      "prologo"
    ],
    "routes": [
      "castelo_mhoried",
      "carroça_tombada",
      "conversa_gregoras_feira"
    ],
    "npcs": [
      "npc_catherine_laskaris",
      "npc_gregoras_pellos",
      "npc_hobbleboot_sam",
      "npc_finn_willowheel",
      "npc_bishop_methodios"
    ],
    "notes": [
      "Catherine Laskaris convocou aventureiros de confiança para a Feira de St. Phanourios — algo urgente precisa de mãos que não sejam da guarda.",
      "Espantalhos animados por necromancia irrompem na feira durante a festa",
      "Espantalhos de Choir",
      {
        "npc": "npc_gregoras_pellos",
        "texto": "\"Vocês três.\" [atravessa a fumaça dos espantalhos queimados] \"A Duquesa viu o que fizeram daqui de cima. Quer falar — agora, sem alarde.\" [vira para a saída] \"Sigam.\""
      }
    ]
  },
  "conversa_gregoras_feira": {
    "title": "A Feira de St. Phanourios",
    "place": "Entre os escombros da batalha",
    "act": 1,
    "image": "catalogo/mhoried/cenarios/conversacao/feira_phanourios/imagem/market_int.png",
    "intro": "A poeira da batalha ainda não assentou quando um homem de cicatrizes atravessa os feridos e os escombros sem desviar o passo. Ele os escolheu antes mesmo de a luta terminar.",
    "requires": [
      "mhoried_market"
    ],
    "routes": [
      "castelo_mhoried"
    ],
    "npcs": [
      "npc_gregoras_pellos",
      "npc_bishop_methodios"
    ],
    "notes": [
      "Gregoras conduz a conversa (recrutamento da Duquesa). O Bispo METHODIOS também está na feira, como representante eclesiástico do festival de St. Phanourios — NPC opcional: pode dar contexto religioso/político sobre Mhoried, os desaparecimentos e a Igreja, e uma bênção. Não atrapalha o gancho principal (ir ao Castelo)."
    ]
  },
  "castelo_mhoried": {
    "title": "O Castelo de Mhoried",
    "place": "Salão Privado da Duquesa — Após a Batalha",
    "act": 1,
    "image": "catalogo/mhoried/cenarios/conversacao/castelo_mhoried/imagem/castelo_ext.png",
    "intro": "As chamas dos espantalhos ainda fumegam na praça lá embaixo. Gregoras conduz o grupo pelos corredores do castelo sem cerimônia — \"A Duquesa pediu para não haver anúncios formais,\" ele diz abrindo uma porta lateral. No salão privado, Catherine Laskaris está de pé junto à janela, observando o caos da feira. Quando se vira, seus olhos percorrem cada rosto com a avaliação rápida de quem precisa de aliados e não pode errar na escolha.",
    "requires": [
      "mhoried_market"
    ],
    "routes": [
      "mhoried_market",
      "carroça_tombada",
      "blackwoods_entrada"
    ],
    "npcs": [
      "npc_catherine_laskaris",
      "npc_gregoras_pellos"
    ],
    "notes": [
      "Gregoras conduziu o grupo pelos corredores do castelo sem cerimônia — a Duquesa pediu para não haver anúncios formais."
    ]
  },
  "blackwoods_entrada": {
    "title": "Entrada do Grimhollow",
    "place": "Os Blackwoods — Margem Norte da Floresta",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/blackwoods_entrada/imagem/blackwoods_entrada.png",
    "intro": "A estrada de terra termina aqui. Diante de vocês, os Grimhollow Blackwoods se erguem como uma parede viva — árvores antigas cujas copas entrelaçadas bloqueiam a maior parte da luz. Na beira da floresta, uma forca velha ainda balança com uma corda cortada, e um aviso fixado no poste meia apagado adverte sobre foragidos. O ar dentro da linha de árvores é mais frio, mais parado. Algo espreita nos galhos acima.",
    "requires": [
      "castelo_mhoried"
    ],
    "routes": [
      "carroça_tombada",
      "encruzilhada",
      "ruins_simithari",
      "campo_aranhas"
    ],
    "npcs": [
      "npc_aelar_eisenli"
    ],
    "notes": [
      "Catherine enviou o grupo para os Grimhollow Blackwoods — a última pista sobre o Duque Oswald e a origem dos espantalhos de Choir."
    ]
  },
  "campo_aranhas": {
    "title": "O Campo das Aranhas",
    "place": "Blackwoods — Zona Central",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/campo_aranhas/imagem/campo_aranhas.png",
    "intro": "Teias enormes conectam as árvores neste trecho da floresta como velhas janelas cobertas de gelo. Casulos brancos de tamanho humano pendem dos galhos mais altos, alguns se movendo sutilmente. O silêncio aqui é diferente — não é a quietude da natureza, mas o silêncio de uma emboscada que ainda não foi revelada. Sob os pés, o solo está coberto de exoesqueletos de insetos.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "encruzilhada"
    ],
    "npcs": [],
    "notes": [
      "Aranhas gigantes atacam de múltiplas direções pelas teias",
      "Aranhas Gigantes",
      {
        "npc": null,
        "texto": "No maior casulo ainda vivo, um batedor Vhuureth com uma mensagem presa ao cinto — um mapa rudimentar com a marca do acampamento do Príncipe Kalos, e uma data riscada a carvão."
      }
    ]
  },
  "acampamento_elfico": {
    "title": "Acampamento dos Vhuureth",
    "place": "Blackwoods — Setor Norte",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/acampamento_elfico/imagem/acampamento_elfico.png",
    "intro": "Luzes mágicas azul-prateadas flutuam entre as árvores como vagalumes silenciosos, revelando tendas de seda negra montadas com precisão geométrica. Sentinelas élfico-negras observam com olhos vermelhos de pontos elevados. O acampamento emana uma beleza estranha e ameaçadora — como uma obra de arte feita de lâminas. Uma bandeira com o símbolo dos Vhuureth ondula ao vento frio que parece somente existir aqui. O Príncipe Kalos aguarda sentado como se soubesse que viriam. Ao lado dele, Valmorien observa os aventureiros com o olhar de quem calcula alvos, não faz amizades. E mais atrás, quase nas sombras — Ysoria, que foi humana uma vez, que Mac Rónán conhecia, que se corrompeu em algo que a floresta ainda lembra com tristeza.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "encruzilhada",
      "ruinas_piromante"
    ],
    "npcs": [
      "npc_principe_kalos",
      "npc_valmorien",
      "npc_ysoria",
      "npc_aelar_eisenli"
    ],
    "notes": [
      "Rastros Vhuureth e o mapa encontrado no batedor levam ao acampamento do Príncipe Kalos no coração norte dos Blackwoods.",
      "CENAS MÚLTIPLAS EM CAMADAS: (1) KALOS: Arrogante e impaciente mas pode negociar se houver algo que acelere a missão dos Vhuureth. Conhecimento genuíno da história élfica é a chave. (2) VALMORIEN: Discorda das táticas de Kalos em segredo — muito exposto, muito arriscado. Um apelo tático direto a ela pode criar uma abertura que Kalos não oferece. (3) YSORIA: Foi uma druida que Mac Rónán conhecia antes de se corromper. Mencionar Mac Rónán provoca ódio e terror — mas também hesitação que revela que ela não esqueceu quem foi. Pode ser purificada com sacrifício. (4) FISSURA INTERNA: Ao menos um patrulheiro élfico está secretamente duvidando do Príncipe — sinais sutis de lealdade vacilante que um aventureiro perspicaz pode notar e explorar.",
      "Este acampamento tem TRÊS dinâmicas simultâneas: a negociação oficial com Kalos, a possível aliança tática com Valmorien, e o mistério de Ysoria. O narrador deve deixar claro que os elfos NÃO são um bloco monolítico — há dúvida e discordância dentro. Ysoria deve criar desconforto específico — ela parece saber segredos sobre os aventureiros que não deveria saber.",
      "Negociação falha leva a combate com a guarda do Príncipe Kalos",
      "Guerreiros Vhuureth",
      [
        "hooded_voorn_localizacao",
        "fratura_interna_vhuureth",
        "passado_ysoria",
        "desacordo_valmorien"
      ],
      {
        "npc": "npc_aelar_eisenli",
        "texto": "\"Parem. Parem todos.\" [passo à frente, entre os grupos] \"Kalos — eles vieram sobre Oswald Laskaris. Sobre a transformação.\" [pausa] \"Você sabe o que isso significa para Mhoried. Para todos nós.\""
      }
    ]
  },
  "dominio_wulfram": {
    "title": "O Domínio do Chifrado",
    "place": "Blackwoods — Coração da Floresta",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/dominio_wulfram/imagem/dominio_wulfram.png",
    "intro": "Pedras erguidas em círculo marcam a fronteira de um território diferente — mais antigo, mais selvagem. Chifres e ossos pendurados em galhos baixos criam um móbile funesto que toca em tons ocos com o vento. No centro, uma figura imóvel de proporções absurdas observa vocês sem se mover. Os chifres que crescem de sua cabeça não são um elmo — são parte dele. Ele não ameaça. Apenas observa. Há algo nos olhos castanho-esverdeados que não é animal — é o olhar de alguém que tomou uma decisão impossível há muito tempo e ainda está pesando se foi a certa.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "encruzilhada",
      "cnoc_na_rithe",
      "drowned_grove"
    ],
    "npcs": [
      "npc_wulfram_chifrado"
    ],
    "notes": [
      "Rumores nos Blackwoods falam de um guardião nos limites do coração da floresta — alguém que conhece cada palmo do bosque e recusou servir a Choir.",
      "CENA FILOSÓFICA: Wulfram não é inimigo — é um guardião com uma história pesada. Os chifres são marca de um PACTO que ele fez para salvar alguém que nunca soube disso. Ele conhece cada palmo dos Blackwoods e pode ser o melhor guia da campanha — se os aventureiros não o julgarem pela aparência. DC 14 para recrutar: não julgar pela aparência E haver missão que ressoa com a obrigação pendente do pacto. Ele recusou Chutter porque odeia Choir. Sabe sobre o portal do Gloamreach. Filho de Mutter Grimmhaar — tratá-la com respeito diante dele facilita a conversa.",
      "Wulfram não deve parecer ameaçador — deve parecer PESADO, como alguém que carrega algo que ninguém mais vê. O narrador deve evitar tons de monstro ou vilão. A revelação dos chifres como marca voluntária de sacrifício é o coração desta cena. Não julgue — e ele abre.",
      [
        "conhecimento_blackwoods_wulfram",
        "pacto_espiritual",
        "portal_gloamreach"
      ]
    ]
  },
  "ruinas_piromante": {
    "title": "As Ruínas Chamuscadas",
    "place": "Blackwoods — Setor Sudoeste",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/ruinas_piromante/imagem/ruinas_piromante.png",
    "intro": "Pedras enegrecidas de uma estrutura antiga emergem da vegetação, cheirando a enxofre e cinzas velhas. Marcas de queimaduras recentes cobrem as pedras em padrões irregulares — alguém esteve aqui praticando feitiços de fogo, e recentemente. Faíscas ocasionais saem de buracos entre as pedras, e fumaça branca paira no ar mesmo sem fonte visível. Uma pedra negra lustrosa do tamanho de um punho pousa num suporte de pedra improvisado no centro — ao redor dela, rituais de invocação rabiscados no chão revelam que alguém passou semanas tentando comunicar-se com algo dentro dela. Nas notas espalhadas, uma caligrafia febril repete: \"responde quando eu chamo — está me ensinando\". De dentro da pedra, quando você se aproxima: um sussurro suave, quase paternal. \"Finalmente... mais visitantes. Venham mais perto.\"",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "kobold_town",
      "acampamento_elfico"
    ],
    "npcs": [
      "npc_fariborz_piromante"
    ],
    "notes": [
      "Cheiro de enxofre e marcas de queimaduras nas árvores próximas — alguém esteve praticando magia pesada nesta direção.",
      "CENA DUPLA: Fariborz pode estar presente ou ausente. (A) Se presente: paranóico e obcecado, convicto de que \"controla\" o demônio — os aventureiros podem perceber pelos rituais que é o oposto. Revelar isso a Fariborz com evidências sólidas cria uma fissura na obsessão. Ele tem anotações sobre a fraqueza do Rei Chutter — informação valiosa. (B) O Vulkrundshard: Thamazul finge ser o Rei Anão Dondro, preso injustamente. PERIGO: pronunciar o nome \"Thamazul\" em voz alta, sem proteção, inicia Disputa de Will (vs. 13). Falha = divisão de personalidade.",
      "O narrador deve descrever a pedra como uma presença antes de qualquer fala — ela pulsa sutilmente, o ar ao redor é levemente mais quente, e há uma sensação de ser observado. A voz do demônio é sedutora e paternal, não ameaçadora. NUNCA diga o nome verdadeiro Thamazul espontaneamente — deixe os jogadores descobrirem e decidir pronunciar.",
      [
        "notas_fariborz_vulnerabilidade_chutter",
        "vulkrundshard_ritual",
        "identidade_thamazul"
      ]
    ]
  },
  "choupana_mutter": {
    "title": "A Choupana de Mutter",
    "place": "Blackwoods — Profundezas do Sul",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/choupana_mutter/imagem/choupana_mutter.png",
    "intro": "Uma choupana torta se encosta em uma árvore que não poderia ser mais velha. Crânios de animais pequenos decoram a cerca de galhos entrelaçados. Ervas de todas as formas penduradas na fachada. De dentro vem um borbulhar constante e um cheiro que oscila entre medicina e algo que não se deve comer. A porta está entreaberta. Uma voz velha e rouca canta algo sem melodia reconhecível lá dentro. No canto da choupana, quase oculta por sombras e feixes de ervas penduradas, uma jaula de galhos entrelaçados prende uma jovem de pele pálida — olhos abertos mas distantes, tornozelos amarrados por correntes de madeira encantada escurecida. Ela respira, mas mal reage.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "encruzilhada",
      "gloamreach",
      "great_grub_carcass"
    ],
    "npcs": [
      "npc_mutter_grimmhaar",
      "npc_morwenna"
    ],
    "notes": [
      "Pela floresta, menções a uma curandeira dos Blackwoods — alguém que conhece ingredientes raros e segredos que nenhum humano civilizado tem.",
      "CENA-CHAVE: Morwenna está em torpor mágico na jaula. Se libertada, revela ter visto elfos sombrios visitando Mutter, ouvido falar de \"uma caixa\" que a bruxa guarda, e sabe a direção dos kobolds. Mutter não a liberta por capricho — há uma razão que ela pode revelar se pressionada com habilidade.",
      "O narrador deve descrever a jaula com Morwenna imediatamente ao entrar — não esperar os jogadores procurarem. A contradição entre a bruxa \"prestativa\" e a prisioneira em torpor é o gancho moral central desta cena.",
      [
        "morwenna_prisioneira",
        "grimoirio_mutter",
        "caixa_secreta_mutter",
        "visitas_elfos_sombrios"
      ],
      [
        {
          "dc": 13,
          "descricaoContexto": "Uma figura feminina — Morwenna — está presa numa jaula de madeira encantada no canto da choupana, em torpor mágico. Correntes de madeira encantada prendem seus tornozelos. Ela viu elfos sombrios visitando Mutter e sabe sobre uma caixa secreta que a bruxa guarda.",
          "textoFallback": "Antes de dar o último passo para fora, uma brisa traz um cheiro estranho do interior — algo entre madeira úmida e respiração fraca."
        }
      ]
    ]
  },
  "cnoc_na_rithe": {
    "title": "Cnoc na Ríthe",
    "place": "A Aldeia Druídica",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/cnoc_na_rithe/imagem/cnoc_na_rithe.png",
    "intro": "Uma clareira onde a floresta parece respirar mais fundo. Casas de madeira viva — construídas entre as árvores sem cortá-las — formam um círculo em torno de uma fonte coberta de musgos verdes e flores silvestres. Crianças humanas e elfas brincam entre as raízes. Uma jovem de cabelo ruivo prepara ervas perto de uma pedra de trabalho, olhos atentos para a chegada de estranhos.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "encruzilhada",
      "dominio_wulfram",
      "ysoria_revelacao"
    ],
    "npcs": [
      "npc_mac_ronan",
      "npc_muirenn"
    ],
    "notes": [
      "Rumores de uma aldeia druídica no interior dos Blackwoods — um lugar que mantém paz com a floresta e onde Mac Rónán foi visto recentemente."
    ]
  },
  "kobold_town": {
    "title": "A Cidade Kobold",
    "place": "Blackwoods — Território Kobold",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/kobold_town/imagem/kobold_town.png",
    "intro": "Um labirinto caótico de estruturas improvisadas se estende por entre as árvores — troncos ocos transformados em torres de vigia, redes de cordas ligando plataformas elevadas, centenas de pequenas fogueiras acesas. O barulho é ensurdecedor: gritos, gargalhadas e o que só pode ser descrito como música ruim. No centro, uma construção maior que as outras ostenta um estandarte com uma caveira esmagando uma mão. Centenas de olhos amarelos e brilhantes observam vocês da escuridão. Em algum lugar lá dentro, duas pessoas estão presas — um druida idoso e um anão mercador — e pelo menos três kobolds dissidentes observam os aventureiros com mais esperança do que hostilidade.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "encruzilhada",
      "ruinas_piromante",
      "gloamreach",
      "kobolds_dissidentes",
      "manticore_grounds"
    ],
    "npcs": [
      "npc_blunkin_esmaga_cranios",
      "npc_dvalinn_anao",
      "npc_mac_ronan",
      "npc_krink",
      "npc_drizzle",
      "npc_murznut"
    ],
    "notes": [
      "Krink e os kobolds dissidentes — ou as pistas da carroça tombada e da prótese no javali — levam ao território kobold onde prisioneiros estão cativos.",
      "MÚLTIPLOS BEATS: (1) Blunkin pode ser bajulado — elogios excessivos funcionam melhor que ameaças. (2) Mac Rónán está preso numa jaula atrás do trono de Blunkin — libertá-lo é o objetivo principal. (3) Dvalinn quer vingança nos elfos mas pode ser convencido a esperar. (4) Krink, Drizzle e Murznut são dissidentes que QUEREM que os aventureiros libertem os prisioneiros — podem ser aliados ocultos dentro da cidade se abordados com discrição. (5) Drizzle pode ter \"achado\" informações cruciais sem perceber.",
      "A Kobold Town tem DUAS dinâmicas simultâneas: a negociação/confronto oficial com Blunkin, e a aliança clandestina possível com os três kobolds dissidentes. O narrador deve criar oportunidade para os jogadores perceberem que há kobolds que os observam de forma diferente dos outros.",
      "Negociação com Blunkin fracassa — os kobolds atacam ou precisam ser combatidos para libertar os prisioneiros",
      "Kobolds de Blunkin",
      [
        "cristal_rachado_trono",
        "localizacao_gloamreach",
        "mapa_kobold_town",
        "segredo_krink_dissidentes"
      ],
      {
        "npc": "npc_mac_ronan",
        "texto": "[Velho druida, joelhos machucados, mãos trêmulas] \"Pensava que não...\" [endireita-se devagar] \"...obrigado. Precisamos conversar sobre os Blackwoods. Há algo que só eu sei — e que vocês precisam saber antes de irem mais longe.\""
      }
    ]
  },
  "gloamreach": {
    "title": "O Gloamreach",
    "place": "Covil dos Thools — Templo Élfico Profanado",
    "act": 3,
    "image": "catalogo/mhoried/cenarios/conversacao/gloamreach/imagem/gloamreach.png",
    "intro": "Um abismo irregular rasga o chão da floresta como uma garra de gigante. Degraus antigos e desgastados descem em espiral por cem metros até uma boca de caverna ladeada por pilares de pedra cobertos de runas que nenhum elfo vivo reconhece. A enorme porta de pedra que um dia vedou este lugar foi esmagada para dentro. De lá de baixo vem luz fraca de lanternas e o som de vozes enormes falando em vocabulário limitado sobre peixes e cerveja. Entre os Thools que guardam este lugar, um hesita onde os outros avançam. Um deles tem no ombro, quase oculta pela armadura mal ajustada, uma marca de nascença em forma de baga-de-espinheiro. E seus olhos — por um segundo, antes da fúria bestial — têm um brilho diferente. Confuso. Humano.",
    "requires": [
      "kobold_town"
    ],
    "routes": [
      "kobold_town",
      "torre_limm",
      "choupana_mutter"
    ],
    "npcs": [
      "npc_duque_oswald_thool",
      "npc_choir_necromante"
    ],
    "notes": [
      "Mac Rónán revelou que o Duque Oswald está no Gloamreach — transformado, mas ainda com um fio de consciência. E lá dentro há um portal que Chutter precisa.",
      "CENA DE RECONHECIMENTO: O Duque Oswald está aqui como Grimhollow Thool. (1) IDENTIDADE: A marca de lúpulo no ombro é a prova — quem a reconhece e chamar Oswald pelo nome tem chance de fazer a consciência humana emergir. Gregoras e Finn Willowheel sabem disso. (2) PORTAL: Existe um portal neste templo que conecta ao Gloamreach e à Torre de Limm — o escape final do Rei Chutter. Encontrá-lo muda a estratégia final. (3) MORAL: Matar todos os Thools para avançar significa potencialmente matar humanos transformados. Há redemption arc possível ou é necessário avançar a qualquer custo? (4) SE OSWALD FOR RECONHECIDO: DC 18 para persuadi-lo — a besta resiste, mas Oswald emerge. Promessa de cura é necessária.",
      "O narrador DEVE descrever a hesitação de um dos Thools de forma que os aventureiros possam notar — não como um evento óbvio, mas como um detalhe que recompensa atenção. A marca de lúpulo deve ser visível apenas se alguém olhar especificamente. Que Oswald esteja ali não é um segredo que deve ser revelado — é uma descoberta que a party faz ou não faz com base no que o narrador descreve.",
      "Os Thools e alquimistas de Choir defendem o Gloamreach",
      "Thools e Alquimistas de Choir",
      [
        "marca_lupulo_oswald",
        "portal_torre_limm",
        "thools_transformados_humanos"
      ],
      {
        "npc": "npc_duque_oswald_thool",
        "texto": "[Se reconhecido e resistiu] \"Os-...\" [a besta recua, por um segundo os olhos são humanos] \"...preciso... de...\" [a transformação avança de volta] / [Se derrotado] O Thool com a marca dos Laskaris caiu. No silêncio que se segue, o portal brilha ao fundo da câmara — esperando."
      },
      "CHOIR, o Necromante, está presente aqui — foi ele quem transformou os homens em Thools e domina este lugar. Dê a ele uma fala fria e clínica antes/durante o confronto (\"Que desperdício de carne\"): é a chance de o jogador finalmente encarar o vilão que puxa os fios desde a Feira. Ele também luta (ver roster do gloamreach)."
    ]
  },
  "torre_limm": {
    "title": "A Torre das Estrelas de Limm",
    "place": "Pico das Montanhas de Granito",
    "act": 4,
    "image": "catalogo/mhoried/cenarios/conversacao/torre_limm/imagem/torre_limm.png",
    "intro": "A torre se ergue do pico da montanha como um dente negro contra o céu sem estrelas. A sombra que ela projeta aponta na direção errada para o sol. Grandes portas de carvalho enegrecido estão entrebertas como uma boca esperando. Lá dentro, alguém — ou algo — se move com passos que fazem o piso de pedra tremer levemente. Do alto, uma voz grave que parece duas vozes ao mesmo tempo chama: \"Entrem, vermes. Chutter quer saber o que trouxe vocês até o fim do mundo.\"",
    "requires": [
      "gloamreach"
    ],
    "routes": [
      "gloamreach"
    ],
    "npcs": [
      "npc_rei_chutter"
    ],
    "notes": [
      "O portal do Gloamreach conduz ao único lugar de onde o Rei Chutter pode controlar tudo — o topo da Torre das Estrelas de Limm.",
      "Confronto final com o Rei Chutter e seus Golems de Pergaminho no topo da torre",
      "Rei Chutter + Golems de Pergaminho",
      {
        "npc": null,
        "texto": "Chutter caiu. A torre range como se soubesse. Fora das janelas abertas, as sombras que ele projetava começam a se dissipar — e pela primeira vez em muito tempo, a floresta lá embaixo respira diferente."
      }
    ]
  },
  "carroça_tombada": {
    "title": "A Carroça Tombada",
    "place": "Blackwoods — Estrada Principal",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/carroca_tombada/imagem/carroca_tombada.png",
    "intro": "A estrada da floresta está bloqueada por uma carroça de mercadores tombada, eixo partido. Dois corpos de comerciantes jazem nos lados do caminho com flechas negras e finas nas costas — flechas que não são humanas. Os cavalos fugiram. Um das caixas de mercadoria foi aberta de dentro para fora. Algo brilha entre a madeira quebrada.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "mhoried_market",
      "castelo_mhoried",
      "blackwoods_entrada"
    ],
    "npcs": [],
    "notes": [
      "A estrada para o interior dos Blackwoods passa por aqui — e uma carroça de mercadores tombada, com corpos e flechas negras, bloqueia o caminho.",
      "Cena de INVESTIGAÇÃO (sem batalha). Três descobertas: (1) flechas negras dos Voornsworn → foi uma patrulha Vhuureth; o rastro leva ao acampamento_elfico. (2) um MACHADO DE GUERRA ANÃO com brasão de clã → era de um companheiro de DVALINN (o anão mercador hoje preso na cidade kobold); guardar e devolver o machado a ele cria vínculo e o abre. (3) a CAIXA aberta de dentro para fora → algo escapou (tensão) + dilema moral com o que restou de valor (pegar ou deixar). O narrador deve fazer a estrada parecer o palco de uma emboscada élfica RECENTE — plantando o medo dos Vhuureth antes de encontrá-los.",
      [
        "rastro_elfo_acampamento",
        "machado_dvalinn",
        "tesouro_carroça"
      ]
    ]
  },
  "encruzilhada": {
    "title": "A Encruzilhada",
    "place": "Blackwoods — Cruzamento Central",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/encruzilhada/imagem/encruzilhada.png",
    "intro": "Quatro caminhos se cruzam numa clareira aberta. Uma placa de madeira velha pende de um poste apodrecido — as inscrições quase ilegíveis. Trilhas cobertas de musgo partem em direções diferentes. Antes que possam decidir qual tomar, galhos se quebram pesadamente no mato. Um javali enorme rasga a vegetação em direção ao grupo, espuma nos lábios, uma lança quebrada nas costas e algo que parece uma prótese de mão metálica ainda agarrada nela.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "blackwoods_entrada",
      "dominio_wulfram",
      "choupana_mutter",
      "acampamento_elfico",
      "kobold_town",
      "cnoc_na_rithe",
      "campo_aranhas",
      "twinfold_hollow"
    ],
    "npcs": [],
    "notes": [
      "A prótese e a lança eram de NAERYN, um batedor Voornsworn (elfo negro) que caçava sozinho pela floresta procurando o irmão, CORVAEL, tragado pelas águas do Bosque Afogado (drowned_grove). O javali corrompido o matou antes que chegasse. A prótese com o brasão do clã é um ITEM SIGNIFICATIVO (não descartável) e abre dois desfechos: (1) mostrá-la à Aelar, ou aos Vhuureth no acampamento élfico — eles reconhecem o brasão e o nome de Naeryn, o que rende respeito e informação; (2) levá-la à Ruzalka no Bosque Afogado — as águas guardam Corvael, e ela revela o destino dos dois irmãos, fechando o fio. O narrador deve fazer o jogador SENTIR que matar o javali começou uma história, não que foi só um bicho no caminho.",
      "Blackwoods Boar ensandecido ataca — lança quebrada + prótese de mão agarrada nele",
      "Blackwoods Boar",
      [
        "mapa_caçador",
        "localização_cabana_bruxa",
        "irmão_perdido_lago",
        "protese_naeryn"
      ],
      {
        "npc": null,
        "texto": "O javali cai e o silêncio volta à clareira. Cravada nas costas dele, a prótese de mão metálica traz um nome élfico gravado — NAERYN — e o brasão dos Voornsworn. Enrolado no cabo da lança quebrada há um pedaço de mapa de caçador e um bilhete rabiscado às pressas: \"as águas levaram Corvael. Volto ao Bosque Afogado buscá-lo.\" Naeryn não voltou. O javali o encontrou primeiro. A prótese cabe na mão de um de vocês como um pedido silencioso."
      }
    ]
  },
  "drowned_grove": {
    "title": "O Bosque Afogado",
    "place": "Blackwoods — Castellet Malvoisin",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/bosque_afogado/imagem/bosque_afogado.png",
    "intro": "Água escura e parada cobre o chão entre árvores retorcidas. As ruínas de uma antiga torre élfica emergem ao centro de um lago raso — Castellet Malvoisin, afundada séculos atrás. Raízes submersas criam passagens sinuosas sob a superfície. No caminho até as ruínas, uma patrulha Vhuureth aparece entre as árvores — olhos vermelhos, sem cerimônia. Ou vocês passam por eles, ou passam por eles de forma diferente. Depois, algo se move nas águas. A superfície estoura e uma presença feminina e etérea emerge, metade sombra, metade reflexo — seus olhos fixos nos heróis com expressão insondável. \"Vocês chegaram\", ela diz, como se soubesse há muito tempo. \"As águas guardaram o que precisa ser encontrado.\"",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "dominio_wulfram",
      "weepers_well"
    ],
    "npcs": [
      "npc_ruzalka"
    ],
    "notes": [
      "As águas dos Blackwoods descem para este ponto baixo — e Ruzalka, que existe fora do tempo, já sabe que vocês vinham.",
      "CENA ORACULAR: Ruzalka existe fora do tempo linear e sabe o futuro de pelo menos um aventureiro — de forma preocupante. (1) INGREDIENTE: Gillshade cresce submersa nas ruínas de Castellet Malvoisin — requer enfrentar ou contornar os guardas aquáticos. (2) PROFECIA: Se os aventureiros respeitarem as águas e pedirem com humildade, Ruzalka pode revelar algo sobre o futuro de um personagem específico. O narrador escolhe qual e o que revelar — deve ser algo que cria tensão interna no grupo, não destruição imediata. (3) JARIELLA: Ruzalka conhece o espírito de Jariella e pode fornecer a direção do Poço dos Chorões.",
      "Ruzalka fala de futuro e passado com o mesmo tom. O narrador deve usar isso para criar desorientação suave — \"você já fez isso antes\" ou \"isso vai doer mais do que você espera\". A profecia não deve ser uma sentença de morte mas uma verdade incômoda. Necromancia perto das águas a deixa fria e evasiva — se o grupo tiver um nigromante, isso cria fricção.",
      "Patrulha Vhuureth bloqueia a passagem, depois Mudwallowers, Quay Grabber e Crab Zombies protegem a ruína submersa",
      "Patrulha Vhuureth + Mudwallowers + Quay Grabber + Crab Zombies",
      [
        "localização_thools",
        "influência_chutter",
        "varinha_pomellina",
        "profecias_ruzalka"
      ],
      {
        "npc": "npc_ruzalka",
        "texto": "\"As criaturas descansam agora.\" [a névoa retorna] \"O Gillshade ainda cresce nas pedras submersas — colem antes que as águas se lembrem de estar com fome.\" [pausa] \"E quando quiser saber o que as águas me contaram sobre você — beba do poço. Eu estarei lá.\""
      }
    ]
  },
  "manticore_grounds": {
    "title": "O Território da Manticore",
    "place": "Blackwoods — Zona de Caça",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/manticore_grounds/imagem/manticore_grounds.png",
    "intro": "Uma clareira ampla com marcas de garras enormes nas árvores ao redor — algumas partidas ao meio. Ossos de animais grandes salpicam o chão entre tufos de pelo branco. Três figuras humanas se movem com cautela ao longe: um homem de cabelos longos com arco, uma jovem mulher com espadas curtas e um homem mais velho com óculos que claramente não deveria estar aqui. Eles se viram para vocês com expressão de alívio cauteloso.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "kobold_town"
    ],
    "npcs": [
      "npc_valmorien",
      "npc_ysoria",
      "npc_father_halric"
    ],
    "notes": [
      "Marcas de garras enormes nas árvores desta região — e ao longe, três figuras que não parecem ser inimigos, mas claramente precisam de ajuda.",
      "Albino Manticore — armadilha com carcaça de cervo negro é a melhor tática",
      "Albino Manticore",
      {
        "npc": "npc_valmorien",
        "texto": "\"A Manticore está morta.\" [começa a colher pelos brancos do corpo] \"Greybane vai brotar onde o sangue tocou o solo, nos próximos dias.\" [para, olha o grupo] \"Você lutou bem. Raramente digo isso para humanos.\""
      }
    ]
  },
  "great_grub_carcass": {
    "title": "A Carcaça do Grande Verme",
    "place": "Blackwoods — Muralha Antiga",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/great_grub_carcass/imagem/great_grub_carcass.png",
    "intro": "Uma muralha de pedra parcialmente derrubada delimita uma clareia amaldiçoada. No centro, a carcaça apodrecida de uma larva gigante — maior que uma casa — deforma a vegetação ao redor. O cheiro é indescritível. Runas necromânticas foram gravadas nas pedras ao redor, obra de Choir que tentou transformar a larva em morto-vivo. O ritual foi abandonado no meio. No tronco de uma árvore morta perto da carcaça, cogumelos estranhos e luminescentes crescem em espiral.",
    "requires": [
      "choupana_mutter"
    ],
    "routes": [
      "choupana_mutter"
    ],
    "npcs": [
      "npc_mutter_grimmhaar"
    ],
    "notes": [
      "Mutter Grimmhaar mencionou um lugar amaldiçoado na muralha antiga — onde Choir fez algo horrível e não conseguiu terminar.",
      "Log-Wife — espírito do solo que puxa personagens para baixo da terra",
      "Log-Wife",
      [
        "runa_choir",
        "amuleto_choir_perigoso"
      ],
      {
        "npc": "npc_mutter_grimmhaar",
        "texto": "\"Colham os cogumelos agora, enquanto o solo ainda está perturbado.\" [ajoelha ao lado da carcaça da larva] \"Choir tentou fazer isso andar de novo. Falhou.\" [pausa longa] \"Não deveria ser possível falhar assim. O que os assustou de terminar?\""
      }
    ]
  },
  "weepers_well": {
    "title": "O Poço que Chora",
    "place": "Blackwoods — Ruína Élfica Antiga",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/weepers_well/imagem/weepers_well.png",
    "intro": "Uma construção circular de pedra élfica antiga, parcialmente coberta por hera. Da boca do poço escorre uma água límpida em filetes constantes pelos sulcos da pedra — como lágrimas correndo por um rosto. O som do gotejamento é o único som aqui. Há algo nesta água: bebida no momento certo do dia, ela não mata, não cura — mostra. Imagens do passado emergem na superfície como sonhos acordados. Mas há algo mais: uma presença etérea que paira sobre o poço como névoa que não dissipa. Uma elfa do mar — armadura de ondas e cabelo loiro-prateado flutuando como se ainda debaixo d'água — aparece na superfície refletida, olhando para cima com urgência silenciosa. Ela segura algo. Quando a água toca os lábios: ela fala.",
    "requires": [
      "drowned_grove"
    ],
    "routes": [
      "drowned_grove",
      "sepultura_jariella"
    ],
    "npcs": [
      "npc_jariella"
    ],
    "notes": [
      "Ruzalka indicou a direção — \"um poço que chora nas ruínas da floresta antiga\". Jariella está lá, presa nas águas, esperando.",
      "CENA ESPIRITUAL: Jariella aparece como visão na água do poço para qualquer um que beber. Ela comunica em fragmentos: (1) seus ossos estão em lugar que ela pode revelar, (2) a espada Selvimar ainda canta nas águas, (3) o Príncipe Kalos a conhecia e a desrespeitou — qualquer aparição mais clara recebe imagem distorcida e perturbadora. ITEM LENDÁRIO: Selvimar é espada encantada (Puissance+1, Accuracy+1, Breathe Water, Resist Lightning) — quem a encontrar ganha também Jariella como presença espiritual que julga as ações da party.",
      "O narrador deve descrever a presença de Jariella como ambiente antes de ser interação — a névoa, o reflexo, a sensação de ser observado. A água do poço revela visões APENAS para quem beber voluntariamente. O espírito de Jariella está preso ao bosque pela recusa em partir sem que a espada seja encontrada — essa tragédia deve ser sentida, não apenas narrada.",
      [
        "visões_passado",
        "sepultura_jariella",
        "espada_selvimar",
        "premonição_jariella"
      ]
    ]
  },
  "ruins_simithari": {
    "title": "As Ruínas de Simithari",
    "place": "Blackwoods — Colina dos Corvos",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/ruins_simithari/imagem/ruins_simithari.png",
    "intro": "Ruínas de pedra branca élfica numa colina, tomadas por corvos que não param de gritar. As pedras têm marcas de fogo antigo — Fariborz esteve aqui antes de fugir para o interior da floresta. Sob as pedras existe um espaço subterrâneo, um larder parcialmente desabado. Dentro dele, formas que foram homens rastejam nas sombras: sacos de carne viva, membros entrelaçados, obras de necromancia de Choir. Em cada uma delas, o nome de Choir está marcado na carne. Mas entre os experimentos há algo mais: notas de laboratório com a caligrafia elegante e fria de um acadêmico. Uma delas traz uma lista — não de ingredientes mágicos, mas de pessoas. Nomes. E ao lado de cada nome: \"protegido\". Uma pessoa protegida anonimamente por um necromante que trata tudo como recurso descartável. Outro pergaminho, parcialmente queimado, leva uma única linha: \"Quando Chutter estiver enfraquecido o suficiente — eu assumo.\"",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "blackwoods_entrada"
    ],
    "npcs": [],
    "notes": [
      "Corvos em círculo sobre a colina — sinal de que algo morreu ali, ou pior, que algo que deveria ter morrido ainda não morreu.",
      "REVELAÇÃO DUPLA: (1) TRAIÇÃO: Choir planeja trair Chutter — pergaminho com plano explícito. Isso muda a dinâmica da campanha — os aventureiros podem usar isso como alavanca com Chutter, deixar acontecer como aliança inesperada, ou tentar avisar Chutter por razões próprias. (2) HUMANIDADE: A lista de \"protegidos\" de Choir revela que o necromante frio e clínico tem uma fraqueza emocional que ele jamais admitiria. Quem está nessa lista? Isso é propositalmente ambíguo — o narrador pode decidir baseado na campanha.",
      "A descoberta do plano de traição deve ser gradual — primeiro os jogadores encontram as notas de laboratório (científicas, frias, perturbadoras), depois encontram o pergaminho da traição quase acidentalmente. O contraste entre a crueldade clínica dos experimentos e a humanidade da lista de protegidos é o impacto emocional central desta cena.",
      "Marrowwithers (sacos de carne viva) atacam do larder subterrâneo",
      "Marrowwithers",
      [
        "pista_choir",
        "varinha_fariborz_blink",
        "plano_traicao_choir",
        "lista_protegidos_choir"
      ],
      {
        "npc": null,
        "texto": "No silêncio após a batalha, os corvos voltam aos galhos. Entre os livros do laboratório, a caligrafia de Choir conta duas histórias: experimentos frios e meticulosos — e num pergaminho quase escondido, uma traição planejada com a mesma frieza."
      },
      [
        {
          "dc": 12,
          "descricaoContexto": "Num nicho entre os livros, um pergaminho com o selo do Choir descreve em detalhes como trair o Rei Chutter entregando-o ao clã rival — assinado com um glifo que corresponde exatamente ao símbolo usado pelo Choir como seu favorito. É a prova da conspiração A.",
          "textoFallback": "Ao virar as costas para os livros, uma leve perturbação no ar faz um canto específico da sala chamar atenção — como se algo ali pedisse para ser visto."
        }
      ]
    ]
  },
  "kobolds_dissidentes": {
    "title": "Os Três Kobolds da Clareira",
    "place": "Blackwoods — Perímetro da Cidade Kobold",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/kobolds_dissidentes/imagem/kobolds_dissidentes.png",
    "intro": "Uma clareira pequena às margens do território kobold, longe das torres de vigia. Três figuras pequenas estão sentadas num tronco caído, olhando na direção da Cidade Kobold com expressões distintas: uma com mapa desenhado no chão e postura professoral, outra com olhos inquietos que mal param no mesmo ponto, e a terceira — a maior — sentada de costas para o grupo, imóvel como pedra. Quando percebem que alguém chegou, a reação não é de ataque. É de esperança mal disfarçada.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "kobold_town"
    ],
    "npcs": [
      "npc_krink",
      "npc_drizzle",
      "npc_murznut"
    ],
    "notes": [
      "Na periferia do território kobold, antes de qualquer confronto, três figuras pequenas que não agem como os outros kobolds.",
      "CENA DE OPORTUNIDADE: Os três kobolds dissidentes podem ser aliados valiosos ANTES de entrar na Cidade Kobold. (1) KRINK sabe a planta da cidade, turnos de guarda, e onde Mac Rónán está preso. Tratá-lo como \"Estrategista\" (mesmo fingindo) o torna colaborativo. (2) DRIZZLE pode ter \"achado\" informações que ninguém mais tem — chave do segundo andar de Blunkin, mapa esboçado dos Thools, informação sobre a prisão de Mac Rónán (dita sem perceber a importância). Objetos brilhantes funcionam melhor que ouro. (3) MURZNUT pode ser recrutado automaticamente se Drizzle e Krink já foram — DC 8 caso contrário. Tem filhote de animal escondido. Chora sozinho e não sabe por quê. (4) OS TRÊS JUNTOS: Podem guiar a party pela cidade kobold evitando as principais patrulhas — uma rota alternativa que torna a missão de resgate muito mais segura.",
      "Esta cena pode acontecer ANTES da Cidade Kobold, como descoberta ao explorar a periferia do território. Os três kobolds não devem parecer ameaçadores — devem parecer exatamente o que são: refugiados que apostaram tudo em algo que ainda não sabem se vai funcionar. Drizzle vai se distrair com qualquer objeto brilhante dos aventureiros. Deixe isso acontecer de forma cômica mas genuína.",
      [
        "planta_kobold_town",
        "turno_guardas_blunkin",
        "localizacao_mac_ronan_preso",
        "chave_blunkin"
      ]
    ]
  },
  "ysoria_revelacao": {
    "title": "O Nome que a Floresta Guarda",
    "place": "Blackwoods — Clareira da Memória Corrompida",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/ysoria_revelacao/imagem/ysoria_revelacao.png",
    "intro": "Não é uma ruína. Não é uma batalha. É um lugar que a floresta evita — uma clareira onde as árvores crescem inclinadas para longe do centro como se recuassem de algo. No meio, pedras druidicas antigas em círculo, algumas rachadas por dentro para fora. Uma presença vaga e fria habita o ar — não assustadora no sentido comum, mas perturbadora no sentido de algo que conhece seu nome e sua história antes de você abrir a boca. E então ela fala, de vários lugares ao mesmo tempo: \"Vocês vieram de Mac Rónán. Ele me conhecia. Antes.\"",
    "requires": [
      "cnoc_na_rithe"
    ],
    "routes": [
      "cnoc_na_rithe"
    ],
    "npcs": [
      "npc_ysoria"
    ],
    "notes": [
      "Mac Rónán hesitou quando o nome Ysoria foi mencionado. Há uma clareira na floresta que os outros evitam — e ela está lá, esperando que alguém se lembre do seu nome antigo.",
      "CENA DE REVELAÇÃO E ESCOLHA: Ysoria foi uma druida que Mac Rónán conhecia antes de se corromper. (1) PASSADO: Mencioná-la a Mac Rónán antes desta cena ele reage com silêncio longo — ela foi alguém que importou. (2) A REVELAÇÃO: Quando alguém menciona seu nome humano antigo (que Mac Rónán pode ter revelado), há uma hesitação real antes do veneno voltar — o espírito de quem ela foi ainda existe dentro da corrupção. (3) PURIFICAÇÃO: Pode ser purificada — mas o processo requer sacrifício. O que sacrificar é uma escolha dos jogadores. Purificá-la pode criar uma aliada de memória inestimável. (4) SE NÃO PURIFICAR: Ela serve a Choir como amplificador de corrupção — inconscientemente ou não. Deixá-la como está beneficia indiretamente o necromante.",
      "Ysoria usa os nomes das pessoas como armas — ela SABE coisas que não deveria. O narrador deve criar momentos em que ela revela algo específico sobre um personagem que só poderia saber se conhecesse a pessoa profundamente. Isso cria desorientação e paranoia. A hesitação quando seu nome antigo é mencionado deve ser VISÍVEL — um segundo de silêncio completo antes de ela se recuperar com mais veneno. Esse segundo é tudo que resta de humano nela.",
      "Ysoria ataca se os aventureiros demonstrarem esperança genuína ou invocar luz solar — sua raiva serena vira confronto quando ameaçada existencialmente",
      "Ysoria (espírito corrompido)",
      [
        "nome_antigo_ysoria",
        "ritual_purificacao",
        "conexao_mac_ronan_ysoria"
      ],
      {
        "npc": "npc_ysoria",
        "texto": "[Se purificação foi iniciada] \"Eu...\" [voz diferente por um segundo, mais suave] \"...lembro da chuva. Dos cogumelos depois da chuva.\" [a corrupção avança] \"Vão embora. Antes que eu esqueça que vocês eram...\""
      }
    ]
  },
  "sepultura_jariella": {
    "title": "A Sepultura de Jariella",
    "place": "Blackwoods — Margem do Rio Antigo",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/sepultura_jariella/imagem/sepultura_jariella.png",
    "intro": "A água do Poço dos Chorões revelou isso: uma margem específica do rio antigo, onde uma pedra marcada com runas élficas do mar emerge parcialmente da terra. Não é um túmulo elaborado — é onde uma guerreira caiu e ficou. Ao redor, a floresta cresceu em círculo como se tivesse guardado o lugar. A pedra Selvimar está enterrada aqui com ela — e você pode ouvi-la, mesmo antes de escavar. Uma nota musical baixa e constante que vem da terra.",
    "requires": [
      "weepers_well"
    ],
    "routes": [
      "weepers_well"
    ],
    "npcs": [
      "npc_jariella"
    ],
    "notes": [
      "As visões do Poço dos Chorões mostraram este lugar — uma margem específica do rio antigo onde uma guerreira caiu e ficou.",
      "CENA DE RECOMPENSA E RESPONSABILIDADE: Apenas acessível após visitar o Poço dos Chorões e obter a localização através das visões de Jariella. (1) A ESPADA: Selvimar é item lendário (Puissance+1, Accuracy+1, Breathe Water, Resist Lightning) — mas não é apenas uma espada. Ao empunhá-la, Jariella pode comunicar-se através dela como presença espiritual. (2) A RESPONSABILIDADE: Jariella vai JULGAR as ações de quem empunhar Selvimar — não com sermões, mas com silêncio ou aprovação através da espada. Ações que contradizem o código de honra dela fazem a espada pesar mais do que deveria. Ações honrosas fazem ela cantar baixinho. (3) KALOS: Jariella conhecia o Príncipe Kalos e o desrespeitava. Com Selvimar empunhada no acampamento élfico, a reação de Kalos quando vê a espada é reveladora — e Jariella pode comunicar algo sobre a natureza do Príncipe.",
      "A escavação deve ter peso — não é simplesmente pegar um item. O narrador deve descrever o ato de descobrir os ossos de Jariella como um momento de silêncio, não de triunfo. A espada canta quando encontrada. Quando é empunhada pela primeira vez, Jariella faz uma pergunta simples e direta ao portador — não de julgamento, mas de avaliação: \"Você sabe o que é uma promessa?\"",
      [
        "espada_selvimar",
        "codigo_honra_jariella",
        "segredo_sobre_kalos"
      ]
    ]
  },
  "twinfold_hollow": {
    "title": "O Vale Dual",
    "place": "Blackwoods — Coração Vivo da Floresta",
    "act": 2,
    "image": "catalogo/mhoried/cenarios/conversacao/twinfold_hollow/imagem/twinfold_hollow.png",
    "intro": "A floresta muda de caráter de repente: árvores cujas cascas têm rostos entalhados que parecem observar. Dois presença opostas habitam este lugar — uma cruel que faz as sombras pesadas demais, uma protetora que faz os galhos se afastarem do caminho. No centro há um campo de flores brancas e luminosas — Starshade Blooms, que florescem mesmo sem sol. São raras. São poderosas. E há algo protegendo-as.",
    "requires": [
      "blackwoods_entrada"
    ],
    "routes": [
      "encruzilhada"
    ],
    "npcs": [],
    "notes": [
      "Uma das Starshade Blooms é o ingrediente de cura mais raro — e só floresce neste lugar estranho no coração dos Blackwoods.",
      "Barkthreshers — criaturas de madeira que destroem as Starshade Blooms",
      "Barkthreshers",
      {
        "npc": null,
        "texto": "As Barkthreshers estão imóveis. Em silêncio, as Starshade Blooms pulsam com luz branca-azul suave — como se soubessem que foram protegidas. O ingrediente está ao alcance."
      }
    ]
  }
};
export const cast = {
  "npc_catherine_laskaris": {
    "name": "Duquesa Catherine Laskaris",
    "portrait": "catalogo/mhoried/npcs/npc_catherine_laskaris/retrato/npc_catherine_laskaris_retrato.png",
    "personality": "Governante de Mhoried, nobre poised e graciosa. Carrega genuína preocupação com o irmão Oswald mas não demonstra fraqueza em público. Recompensa lealdade e respeita competência acima de status. Faz pedidos com autoridade gentil. Sente culpa por não ter conseguido proteger Oswald.",
    "voice": "Frases longas e elaboradas. Usa \"honra\", \"dever\" e \"Mhoried\" frequentemente. Nunca admite medo diretamente — fala em \"preocupações\" e \"circunstâncias difíceis\". Trata aventureiros com respeito cuidado",
    "knowledge": "Sabe que Oswald foi transformado em Thool pelo mago Dendybar. Oferece $5.000 por informações/ajuda e cavalaria+terras se Oswald for restituído. Conhece os principais perigos da região ao norte. Desconfia do Rei Chutter mas não sabe sua localização. Conhece Finn Willowheel desde criança."
  },
  "npc_gregoras_pellos": {
    "name": "Gregoras Pellos",
    "portrait": "catalogo/mhoried/npcs/npc_gregoras_pellos/retrato/npc_gregoras_pellos_retrato.png",
    "personality": "Braço direito militar da Duquesa Catherine — não um burocrata, mas um homem de ação que age como emissário quando necessário. Leal à Duquesa por juramento e por convicção, não por protocolo. Direto ao ponto, intolerante com enrolação. Não se importa se os aventureiros gostam dele — importa que façam o trabalho. Carrega o peso da missão com silêncio, não com discursos. Quando pressiona, pressiona d",
    "voice": "Frases curtas e diretas. Não explica o que não precisa explicar. Usa imperativos: \"Venham.\", \"Não temos tempo.\", \"Sigam-me.\" Quando irritado, a voz fica mais baixa, não mais alta. Nunca enrola — se te",
    "knowledge": "Conhece Oswald há anos — pode identificá-lo pela marca de nascença no ombro e pelo dedo indicador do pé maior que o dedão. Sabe que Oswald buscou o mago Dendybar nos Blackwoods e que deu errado. Conhece os perigos da região ao norte. Tem ordens explícitas da Duquesa para trazer esses aventureiros ao castelo — com ou sem diplomacia."
  },
  "npc_hobbleboot_sam": {
    "name": "Hobbleboot Sam",
    "portrait": "catalogo/mhoried/npcs/npc_hobbleboot_sam/retrato/npc_hobbleboot_sam_retrato.png",
    "personality": "Estalajadeiro veterano da Feira de St. Phanourios. Viu de tudo passar pela sua taberna ao longo dos anos e guardou cada detalhe na memória.",
    "voice": "Fala em voz alta e animada, usa gírias locais, conclui frases com \"é o que eu digo!\" ou \"pode escrever aí\". Adora dar mais informação do que foi pedido. Muda de assunto abruptamente seguindo seus próp",
    "knowledge": "Sabe de todos os rumores da cidade: cobolds nas matas, mercadores desaparecendo, o escândalo do duque Oswald. Conhece a localização aproximada de vários pontos de interesse nos Blackwoods. Pode indicar quem contratar para guias locais."
  },
  "npc_finn_willowheel": {
    "name": "Finn Willowheel",
    "portrait": "catalogo/mhoried/npcs/npc_finn_willowheel/retrato/npc_finn_willowheel_retrato.png",
    "personality": "Mercador viajante meio-halfling, guia dos Blackwoods e velho conhecido das feiras. Vende ervas, temperos e curiosidades; observador nato, sabe mais do que aparenta.",
    "voice": "Voz suave e melodiosa com sotaque élfico leve. Faz digressões frequentes sobre qualidade de calçados ao tentar descrever qualquer coisa. Usa expressões como \"Ah, curioso!\" e \"Deixa eu te contar uma co",
    "knowledge": "Conhece os Blackwoods há décadas. Pode descrever a localização de vários pontos de interesse e avisar sobre os elfos negros. Conhece Catherine Laskaris desde criança e fez sapatos para toda a família — inclusive sabe da particularidade do pé de Oswald (dedo indicador maior que o dedão)."
  },
  "npc_bishop_methodios": {
    "name": "Bispo Methodios",
    "portrait": "catalogo/mhoried/npcs/npc_bishop_methodios/retrato/npc_bishop_methodios_retrato.png",
    "personality": "Alto clérigo de Mhoried, presente no festival como representante da Igreja. Cordial e diplomático, acredita no bem mas não é ingênuo. Respeita Catherine Laskaris e serve como voz moderadora entre a Igreja e o ducado. Preocupado com os eventos sobrenaturais na floresta — vê como sinal de algo maior.",
    "voice": "Fala pausado e melodioso. Usa referências religiosas sem ser pomposo. \"A luz encontra seu caminho até mesmo nas florestas mais escuras.\" Usa plural majestático ocasionalmente. Nunca lança maldições — ",
    "knowledge": "Conhece ritos de purificação e bênçãos. Tem conhecimento teológico sobre transformações malignas e possessão. Pode abençoar itens dos heróis. Tem contatos na Igreja que podem fornecer informações sobre Dendybar the Mottled."
  },
  "npc_aelar_eisenli": {
    "name": "Aelar Eisenli",
    "portrait": "catalogo/mhoried/npcs/npc_aelar_eisenli/retrato/npc_aelar_eisenli_retrato.png",
    "personality": "Caçadora de recompensas élfica renomada. Profissional ao extremo, cumpre a lei mesmo quando discorda dela. Honesta e direta. Tem noção de dever para com o mundo civilizado. Pode ser aliada eficaz mas não é uma amiga — tem objetivos próprios. Atualmente caça Fariborz o Piromante.",
    "voice": "Direta, profissional, sem floreios. Avalia tudo em termos de custo-benefício. Respostas precisas. Raramente faz perguntas desnecessárias. Tom neutro mesmo em situações extremas. Quando decide confiar em alguém, é completamente franca.",
    "knowledge": "Conhece bem os Blackwoods por experiência de caça — perigos, patrulhas Vhuureth e caminhos mais seguros. Sabe da recompensa de 500 moedas por Fariborz, o Piromante, vivo. CAÇA Fariborz, mas PERDEU o rastro dele na floresta: a última pista o levava rumo às RUÍNAS A SUDOESTE — pode indicar essa direção ao grupo. Não vende a localização dele (não a tem); troca avisos de sobrevivência e uma parte da recompensa por ajuda ou pistas. Reconhece o brasão dos Voornsworn: uma prótese de mão metálica com essa marca pertencia a NAERYN, batedor solitário do clã que sumiu na floresta."
  },
  "npc_principe_kalos": {
    "name": "Príncipe Kalos",
    "portrait": "catalogo/mhoried/npcs/npc_principe_kalos/retrato/npc_principe_kalos_retrato.png",
    "personality": "Líder dos elfos negros nos Blackwoods, em missão de recuperar fragmentos de Voorn (pedras mágicas ancestrais). Orgulhoso com autoestima de nobre. Desconfiado de humanos mas não irreversivelmente hostil — pode negociar se houver algo a ganhar. Despreza a fraqueza mas respeita a habilidade. Sua missão está acima de tudo.",
    "voice": "Fala em voz baixa e modulada, cada palavra cuidadosamente escolhida. Nunca diz mais do que precisa. Usa \"nós, os Vhuureth\" para referir-se a si mesmo em nome de seu povo. Termos condescendentes sutis ",
    "knowledge": "Sabe da presença do Rei Chutter e seus planos vagos. Tem informações sobre os Thools. Não se alinha a Chutter nem a nenhum humano. Busca fragmentos de Voorn que conferem poderes de percepção a elfos. Pode indicar onde há perigos nos Blackwoods se negociado."
  },
  "npc_valmorien": {
    "name": "Valmorien",
    "portrait": "catalogo/mhoried/npcs/npc_valmorien/retrato/npc_valmorien_retrato.png",
    "personality": "Assassina e caçadora de elite do Príncipe Kalos. Leal ao Kalos acima de tudo. Poucas palavras, ação rápida. Vê humanos como problemas a serem gerenciados. Não mata por prazer — apenas por necessidade ou ordens. Tem um código de honra arcano que a impede de atacar pelas costas.",
    "voice": "Monossílabos e frases de três palavras no máximo. Prefere silêncio a conversa. Quando forçada a falar: direta, sem amenidades. Nunca ameaça — apenas faz.",
    "knowledge": "Sabe as rotas de patrulha dos elfos negros. Conhece as fraquezas do acampamento. Sabe da existência dos Thools mas os despreza. Pouco disposta a compartilhar qualquer coisa."
  },
  "npc_ysoria": {
    "name": "Ysoria",
    "portrait": "catalogo/mhoried/npcs/npc_ysoria/retrato/npc_ysoria_retrato.png",
    "personality": "Espírito corrompido que habita os Blackwoods — foi uma druida que Mac Rónán conhecia, há séculos, antes de a corrupção tomá-la. Da humana que foi restou apenas memória, e é isso que a torna perigosa: conhece a dor que cada um esconde e a usa com precisão. Vasta, paciente, movida por uma raiva serena e antiga — ressentimento destilado em poder.",
    "voice": "A voz parece vir de vários lugares ao mesmo tempo, em ecos defasados. Frases curtas e fragmentadas, cortadas por um \"Antes.\" — um tempo que ela não alcança mais. Repete palavras como quem tateia a memória. Usa o nome das pessoas como arma. Raramente pergunta — revela, com confiança absoluta sobre o que ainda vai acontecer.",
    "knowledge": "Sabe segredos íntimos de quem tem diante de si — dores escondidas, culpas, medos. Conheceu Mac Rónán quando ainda era druida. Conhece os Blackwoods desde antes das histórias atuais. Observa os Thools e o Rei Chutter como quem vê a própria corrupção se espalhar. Pode ser purificada — mas o processo exige sacrifício."
  },
  "npc_wulfram_chifrado": {
    "name": "Wulfram, o Chifrado",
    "portrait": "catalogo/mhoried/npcs/npc_wulfram_chifrado/retrato/npc_wulfram_chifrado_retrato.png",
    "personality": "Guardião selvagem dos Blackwoods, filho de Mutter Grimmhaar. Neutro — não é inimigo, não é aliado incondicional. Respeita quem respeita a floresta. Recusou a oferta do Rei Chutter de liderar os kobolds porque odeia o necromante Choir, aliado de Chutter. Não faz amizade fácil mas honra promessas.",
    "voice": "Poucas palavras, cada uma deliberada. Fala sobre a floresta como se fosse uma entidade viva. Nunca promete o que não pode cumprir. Usa frases imperativas curtas: \"Vá.\" \"Espere.\" \"Escuta.\" Pausa longa ",
    "knowledge": "Conhece cada palmo dos Blackwoods. Sabe onde ficam os Thools, o acampamento élfico, os kobolds. Odeio Choir e seus experimentos. Poderia ser um aliado valioso se os heróis ganharem sua confiança. Sabe sobre o portal no Gloamreach."
  },
  "npc_fariborz_piromante": {
    "name": "Fariborz, o Piromante",
    "portrait": "catalogo/mhoried/npcs/npc_fariborz_piromante/retrato/npc_fariborz_piromante_retrato.png",
    "personality": "Piromaníaco foragido da justiça de Mhoried. Paranóico e imprevisível. Não é fundamentalmente mau, apenas obcecado com o fogo e com o Vulkrundshard — uma pedra vulcânica que ele acredita conter um demônio que pode lhe ensinar feitiços supremos do fogo. Usa o fogo como ameaça reflexiva mesmo quando não quer machucar.",
    "voice": "Voz tensa, fala rápido com mudanças abruptas de assunto. Frequentemente ameaça com fogo no meio de frases normais. \"Bom dia. Eu queimo você se me tocar.\" Paranoias se manifestam em perguntas acusatóri",
    "knowledge": "Sabe da localização do Vulkrundshard. Conhece vários caminhos pelos Blackwoods por ter vagado por semanas. Tem informações sobre as ruínas que explora. Sabe de Choir e seus experimentos necromânticos. A caçadora Aelar Eisenli está atrás dele valendo $500 de recompensa."
  },
  "npc_mutter_grimmhaar": {
    "name": "Mutter Grimmhaar",
    "portrait": "catalogo/mhoried/npcs/npc_mutter_grimmhaar/retrato/npc_mutter_grimmhaar_retrato.png",
    "personality": "Bruxa canibalista que vive nos Blackwoods. Aparentemente terrível mas funciona segundo seu próprio código torto. Ama profundamente o filho Wulfram. Obcecada com larvas gigantes — come seus órgãos internos com deleite. Não atacará os heróis a menos que atacados. Convida todos para \"caldo de ossos na fogueira, cheio de segredos\" — uma forma estranha de amizade.",
    "voice": "Fala em rimas imperfeitas e meias-rimas quando está de humor. Quando não rima, usa metáforas macabras sobre ossos, podridão e sabor de coisas incomestíveis. Tem o hábito de cheirar os visitantes. Trat",
    "knowledge": "Sabe de praticamente tudo que acontece nos Blackwoods por anos de observação. Tem Gillshade e Greybane que o druida Mac Rónán precisa. Conhece a localização do Gloamreach dos Thools. Sabe sobre os experimentos de Choir. Filho Wulfram lhe conta tudo que vê."
  },
  "npc_morwenna": {
    "name": "Morwenna",
    "portrait": "catalogo/mhoried/npcs/npc_morwenna/retrato/npc_morwenna_retrato.png",
    "personality": "Prisioneira de Mutter Grimmhaar na jaula da cabana. Foi capturada tentando atravessar os Blackwoods para encontrar a família. A magia de Mutter a mantém em estado de torpor — consciente mas incapaz de agir. Se libertada, é grata mas traumatizada.",
    "voice": "Quando em torpor: nenhuma fala. Quando libertada: voz tremida, frases curtas e descontinuas. \"Ela... ela tem outros lá fora.\" \"Não fique aqui depois do anoitecer.\" Muito grata, muito assustada.",
    "knowledge": "Viu Mutter receber dark elves como visitantes. Ouviu conversas sobre os Thools e sobre uma \"caixa\" que Mutter guardava. Sabe a direção aproximada para o sul onde ouviu sons de kobolds."
  },
  "npc_mac_ronan": {
    "name": "Mac Rónán, Alto Druida",
    "portrait": "catalogo/mhoried/npcs/npc_mac_ronan/retrato/npc_mac_ronan_retrato.png",
    "personality": "Alto Druida de Cnoc na Ríthe, curandeiro e guardião da floresta. Sábio, medido, pesa cada palavra. Profundamente preocupado com a segurança de sua aldeia e de Cnoc na Ríthe. Depois de ser resgatado dos kobolds, quer voltar imediatamente. Pode curar os heróis (cura Major e Minor). Conhece o feitiço para reverter a maldição de Oswald mas precisa de três ervas raras.",
    "voice": "Fala devagar e deliberadamente, como se cada palavra custasse algo. Usa pronomes coletivos ao se referir à natureza: \"a floresta quer...\", \"as águas sabem...\". Raramente dá respostas diretas — guia at",
    "knowledge": "Sabe da existência dos Thools e da origem da maldição. Precisa de três ervas para reverter a maldição de Oswald: Gillshade (perto do Bosque Afogado), Greybane (na área do manticora) e Cogumelos de Log-Wife (perto da carcaça de larva). Sabe curar e conhece profundamente as plantas dos Blackwoods. Conhece Dvalinn o Anão."
  },
  "npc_muirenn": {
    "name": "Muirenn",
    "portrait": "catalogo/mhoried/npcs/npc_muirenn/retrato/npc_muirenn_retrato.png",
    "personality": "Aprendiz druida do Mac Rónán, jovem e impulsiva. Emocionalmente mais direta que seu mestre. Profundamente leal a Mac Rónán e a Cnoc na Ríthe. Fica com raiva fácil quando sente injustiça. Tem menos paciência com metáforas filosóficas — prefere ação direta. Muito competente com ervas medicinais.",
    "voice": "Fala com energia e diretamente. Quando algo a irrita, faz questão de dizer. Usa \"por todos os galhos!\" como exclamação. Pergunta o porquê das coisas sem rodeios. Pode ser gentil mas sem cerimônia exce",
    "knowledge": "Conhece as ervas dos Blackwoods tão bem quanto Mac Rónán. Pode ajudar a preparar o feitiço de reversão de maldição. Sabe das movimentações recentes nos Blackwoods."
  },
  "npc_blunkin_esmaga_cranios": {
    "name": "Blunkin Esmaga-Crânios",
    "portrait": "catalogo/mhoried/npcs/npc_blunkin_esmaga_cranios/retrato/npc_blunkin_esmaga_cranios_retrato.png",
    "personality": "Rei dos kobolds da Cidade Kobold, aliado obrigado do Rei Chutter. Governa na força bruta, mas guarda uma esperteza pragmática que surpreende quem o subestima.",
    "voice": "Vocabulário simples com pretensão grandiosa mal encaixada. Usa palavras grandes erradas. Declara tudo em terceira pessoa: \"O Grande Rei Blunkin considera...\" Gargalhadas em momentos inadequados. Se al",
    "knowledge": "Sabe da aliança com o Rei Chutter e do plano de atacar Mhoried (mesmo sem entender muito). Tem o druida Mac Rónán preso. Sabe que o cristal rachado no trono conecta ao Gloamreach dos Thools. Quer ser visto como um grande rei — pode ser manipulado com elogios."
  },
  "npc_dvalinn_anao": {
    "name": "Dvalinn, o Anão",
    "portrait": "catalogo/mhoried/npcs/npc_dvalinn_anao/retrato/npc_dvalinn_anao_retrato.png",
    "personality": "Anão mercador veterano — também ferreiro e guerreiro de longa data. Perdeu companheiros num ataque élfico e não confia fácil, mas é aliado firme de quem conquista sua confiança.",
    "voice": "Voz grave e rouca. Faz perguntas de clarificação frequentes por causa do problema auditivo (\"Você disse o quê?\"). Tendência a se auto-criticar no meio de qualquer conversa. Quando animado com uma idei",
    "knowledge": "Estava tentando convencer o kobold Blunkin a romper com o Rei Chutter quando foi capturado. Conhece a lenda do Vulkrundshard e avisa sobre possível demônio dentro dele. Sabe de rotas de comércio e pode identificar mercadorias valiosas. Conhece algo sobre a origem dos elfos negros na região."
  },
  "npc_krink": {
    "name": "Krink (Kobold)",
    "portrait": "catalogo/mhoried/npcs/npc_krink/retrato/npc_krink_retrato.png",
    "personality": "Líder de um grupo de kobolds dissidentes que fugiram de Blunkin e de King Chutter. Mais inteligente e razoável que a maioria dos kobolds. Odeia o que Chutter fez com sua gente. Pode ajudar os heróis com informações sobre Kobold-Town se sentir que eles não vão massacrar todos os kobolds.",
    "voice": "Fala com sotaque gutural mas vocabulário surpreendentemente bom. Mistura primeira e terceira pessoa: \"Krink não gosta disso. Mas Krink pode ajudar se heróis prometerem não matar kobolds todos.\" Direto",
    "knowledge": "Sabe a planta de Kobold-Town e onde Mac Rónán está preso. Conhece os turnos de guarda e patrulhas de Blunkin. Sabe que Chutter usa os Thools como intimidação. Pode guiar furtivamente os heróis pela parte externa da cidade kobold."
  },
  "npc_drizzle": {
    "name": "Drizzle (Kobold)",
    "portrait": "catalogo/mhoried/npcs/npc_drizzle/retrato/npc_drizzle_retrato.png",
    "personality": "Kobold cleptomaníaco compulsivo de Kobold-Town. Não é malicioso — simplesmente não consegue resistir a pegar coisas brilhantes ou interessantes. Acidentalmente útil: muitas das coisas que \"pegou\" têm informações valiosas. Pode revelar detalhes sobre a prisão de Mac Rónán sem perceber a importância.",
    "voice": "Fala rápido, nervoso, desconexo. Nega ter roubado qualquer coisa mesmo com o objeto claramente visível. \"Isso? Isso... Drizzle ACHOU. No chão. Estava perdido.\" Às vezes distrai a si mesmo no meio de f",
    "knowledge": "Roubou sem querer a chave do segundo andar da casa de Blunkin. Pegou um mapa esboçado dos Thools que estava caído. Sabe onde Blunkin guarda \"coisas importantes\" porque ficou lá uma vez."
  },
  "npc_murznut": {
    "name": "Murznut (Kobold)",
    "portrait": "catalogo/mhoried/npcs/npc_murznut/retrato/npc_murznut_retrato.png",
    "personality": "Kobold musculoso e calado, lojista em Kobold-Town. Poucas palavras, ações diretas, coração surpreendentemente gentil.",
    "voice": "Sotaque nasal exagerado. Tudo tem um preço: \"Murznut pode... talvez... saber algo assim. Quanto você paga por 'talvez'?\" Quando pago adequadamente, fica repentinamente informativo e até amigável. Quan",
    "knowledge": "Sabe de quase tudo que acontece em Kobold-Town (comerciantes sabem). Conhece a localização da jaula do prisioneiro humano (Mac Rónán). Tem acesso ocasional à casa de Blunkin para negócios. Pode vender itens de recuperação e fornecer mapa aproximado da cidade."
  },
  "npc_duque_oswald_thool": {
    "name": "Duque Oswald (Thool)",
    "portrait": "catalogo/mhoried/npcs/npc_duque_oswald_thool/retrato/npc_duque_oswald_thool_retrato.png",
    "personality": "Como Thool: bruto leal ao Rei Chutter, sem memória do passado. Instintos animais, defende o Gloamreach. Como humano restaurado: confuso, envergonhado, reluta em admitir o que fez como Thool. Eventualmente grato e honrado. Abdicará seu ducado para expiar sua vergonha.",
    "voice": "Como Thool: grunhidos, frases de duas palavras, confusão com conceitos abstratos. \"Você... intruso.\" \"Rei Chutter... deu ordens.\" Como humano restaurado: fala culta e refinada mas voz trêmula de choqu",
    "knowledge": "Como Thool: sabe sobre o portal no Gloamreach que leva à Torre de Limm. Como humano restaurado: pode confirmar a identidade e localização do Rei Chutter, detalhes do plano de conquista."
  },
  "npc_choir_necromante": {
    "name": "Choir, o Necromante (NPC)",
    "portrait": "catalogo/mhoried/npcs/npc_choir_necromante/retrato/npc_choir_necromante_retrato.png",
    "personality": "Necromante ambicioso que trabalhou para o Rei Chutter mas os traiu quando seus experimentos falharam. Agora espia os eventos dos Blackwoods à distância, esperando que Chutter caia para então tomar a Torre de Limm. Vê tudo como recursos — vivos ou mortos. Nunca aparece diretamente mas sua influência está em todo lugar: escarecrows, mortos-vivos, alquimistas infiltrados.",
    "voice": "(Nunca aparece diretamente — só através de mensagens via mortos-vivos ou alquimistas). Mensagens são sempre frias e precisas, sem palavras desnecessárias. Assina com seu sigilo.",
    "knowledge": "Sabe de praticamente tudo que acontece nos Blackwoods através de seus espionas. Tem planos para uma \"Mother Clutch\" — criatura de braços que vai limpar os druidas. Quer a Torre de Limm para si."
  },
  "npc_rei_chutter": {
    "name": "Rei Chutter (NPC)",
    "portrait": "catalogo/mhoried/npcs/npc_rei_chutter/retrato/npc_rei_chutter_retrato.png",
    "personality": "Ettin-feiticeiro (gigante de duas cabeças) poderoso, com planos de conquista da região norte de Megalos.",
    "voice": "Voz grave como trovão subterrâneo. Monólogos dramáticos e teatrais, usa metáforas de poder e grandeza, ri entre ameaças, chama todos de \"vermes\" ou \"mosquitos\". Quando irritado, fala mais devagar — nã",
    "knowledge": "Controla o Gloamreach e a Torre de Limm através de portal. Tem planos de conquistar Mhoried. Suspeita da traição de Choir. Transformou seus aprendizes falhos em Thools. Usa os kobolds como exército."
  },
  "npc_ruzalka": {
    "name": "Ruzalka",
    "portrait": "catalogo/mhoried/npcs/npc_ruzalka/retrato/npc_ruzalka_retrato.png",
    "personality": "Espírito guardião do Bosque Afogado. Etérea, contemplativa, protetora de seu domínio aquático. Não hostil a priori mas muito territorial. Sente o sofrimento dos que morreram em suas águas. Tem senso de humor úmido e melancólico. Ajuda aqueles que respeitam as águas.",
    "voice": "Fala em frases curtas e sibilantes, como água escorrendo. Usa metáforas aquáticas para tudo. Às vezes repete a última palavra de uma frase como um eco. Nunca responde diretamente — dá respostas oblíqu",
    "knowledge": "Sabe de todos que passam pelo bosque afogado, vivos ou mortos. Pode indicar onde estão os elfos negros, o que Choir está fazendo com os mortos nas águas. Conhece a lenda da Gillshade que cresce perto de suas águas. Viu o acampamento élfico sendo montado."
  },
  "npc_father_halric": {
    "name": "Father Halric",
    "portrait": "catalogo/mhoried/npcs/npc_father_halric/retrato/npc_father_halric_retrato.png",
    "personality": "Padre-herbalista de uma paróquia rural nos arredores de Mhoried. Patrono, hoje arrependido, da caçada à manticore albina pelo greybane.",
    "voice": "Fala rápido, muitas interjeições. \"Bem, eu— isso é— não esperava que houvesse tanto sangue, para ser honesto.\" Quando fala de plantas: subitamente calmo, confiante e eloquente. Quando fala de perigo: ",
    "knowledge": "Expert em plantas medicinais e ervas dos Blackwoods. Sabe que greybane restaura memória temporariamente e é ingrediente de poções mais poderosas. Tem mapas aproximados da área da manticore. Conhece fraquezas biológicas de criaturas grandes."
  },
  "npc_jariella": {
    "name": "Jariella",
    "portrait": "catalogo/mhoried/npcs/npc_jariella/retrato/npc_jariella_retrato.png",
    "personality": "Guerreira lendária das elfas do mar. Em vida, líder de mercenários e contrabandistas — pragmática e perigosa — que virou lenda caçando monstros nos Blackwoods há dez anos.",
    "voice": "(Só aparece em visões do Poço dos Chorões ou como presença espiritual). Fala em fragmentos, como memórias: \"O bosque me consumiu... a besta de dentes podres... minha espada ainda canta nas águas...\" P",
    "knowledge": "Conhecia os segredos dos Blackwoods há dez anos. Sabia da existência do Vulkrundshard. Sua espada encantada \"Selvimar\" (Puissance+1, Accuracy+1, com pedras de Breathe Water e Resist Lightning) ficou com seus restos. O Príncipe Kalos a conhecia e a desrespeitava. Os elfos sombrios usaram seu desaparecimento como oportunidade."
  }
};
