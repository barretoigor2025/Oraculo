# MasterRolePlay

Projeto independente dentro do Oráculo. Um motor narrativo em português brasileiro, com cartuchos de campanhas versionados e uma campanha original completa do primeiro nível ao desfecho: **Os Sinos de Âmbar**, no arquipélago de Véspera.

## Jogar e desenvolver

- Abra `index.html` através de HTTP(S) (por exemplo, `python3 -m http.server 8080` a partir de MasterRolePlay).
- Crie um personagem, escolha uma classe, explore o mapa pelas rotas disponíveis e resolva as missões. É possível adicionar até três aliados no modo solo.
- Para cooperação experimental, crie uma sala nova, envie o convite inteiro aos convidados e inicie. Uma pessoa controla cada personagem. A partida segue o turno mostrado na ficha.
- A interface imersiva mantém cada cena e personagem em primeiro plano; diálogos, resultados e comandos aparecem sobre o cenário. A composição Ação/Fala abre sob demanda e respeita a área segura e o teclado móvel. Crie seus personagens no menu, com atributos, papéis e poderes originais.
- Cada jogador confirma a leitura de todos os eventos de uma revisão da cena. O Firestore usa uma precondição de atualização, e confirmações concorrentes são reaplicadas na revisão correta. Não há avanço forçado em caso de jogador ausente: ele precisa reconectar e confirmar. O convite é uma chave compartilhada, não autenticação individual.
- O bestiário possui 12 adversários, dos quais sete participam de encontros opcionais de exploração. Os poderes originais são básicos (livres), por encontro ou por descanso; recursos e alcance são verificados pelo motor.
- Falas e ações simples não exigem rolagem. O mestre identifica riscos distintos e escolhe perícias pela ficha, sem seletor no compositor. Cada risco exige confirmação, d20 vermelho animado, resultado oficial e narração; o próximo risco depende somente de pré-requisitos necessários. Missões mantêm suas dificuldades próprias.
- A Groq é o mestre vivo em solo e cooperativo. Antes de uma ação livre ou fala, decide se existe risco, perícia, dificuldade e testemunhas. O d20 e os modificadores são calculados pelo motor. Sem conexão, a tentativa narrativa não é registrada como se fosse uma resposta real; configure a chave nas opções. A chave do Oráculo é reutilizada no mesmo navegador.
- Exportar/importar JSON permite guardar o progresso solo. Não publique convites nem chaves de API.

## Arquitetura

| Arquivo | Responsabilidade |
|---|---|
| src/campaign.js | Cartucho original: regiões, rotas, 3 atos, 10 missões, 8 NPCs, 3 facções, 12 adversários, 7 encontros opcionais e 3 finais |
| src/engine.js | Regras determinísticas, d20, progressão, recursos, missão, poderes e arena tática |
| src/rules.js | Atributos, papéis, poderes originais por frequência de uso |
| src/sprites.js | Manifesto dos sprites e escala de alturas |
| src/art.js e assets/ | Cartografia, cenários, heróis, NPCs e monstros ilustrados, em WebP |
| src/rooms.js | Cooperação experimental com o Firebase legado, envelopes AES-GCM, precondição de atualização e convites de alta entropia |
| src/ai.js | Transporte Groq, testes de conexão e compatibilidade com respostas antigas |
| src/director.js | Adjudicação dinâmica e narração viva, com memória social e testemunhas |
| src/npc-personas.js | Dossiês individuais: voz, conhecimento, motivação, limites e gatilhos |
| src/app.js | Interface, entradas, localStorage separado, integração |
| tests/ | Testes de campanha, progressão, regras e convites |

`npm test` na pasta executa os testes Node. No repositório raiz, a entrada de Vite inclui MasterRolePlay para o GitHub Pages.

## Referências e limites

Os guias públicos Living Forgotten Realms Campaign Guide (2011) e Meta-Organization Guide (2011) e a estrutura do documento ADCP6-1 serviram exclusivamente como referências de organização: aventuras em atos, facções, recompensas e estado persistente. A campanha e a cartografia são originais; não foram incorporados personagens, textos, mapas, níveis ou enredos proprietários de Forgotten Realms. O arquivo ADCP6-1 é um desfecho, não uma campanha inicial completa.

O motor segue o paradigma d20 e as seis classes do RollMaster, com novos valores e resolução de combate próprios. Não é a reprodução integral do sistema anterior nem de D&D. A ação livre sem IA gera uma consequência mecânica, não uma simulação semântica ilimitada. O catálogo mostra NPCs já visitados, e os segredos ficam no cartucho para o narrador. A campanha é uma campanha curta de 10 missões, não uma aventura de dezenas de sessões.

O modo cooperativo utiliza uma coleção legada sem autenticação individual e com autorização pública de leitura/escrita. O convite é um segredo compartilhado; o estado é cifrado, mas o banco ainda pode sofrer exclusão/sobrescrita por terceiros e participantes com a chave são confiáveis. Serve para testes com amigos, não produção aberta. Não guarde dados pessoais. Não foi necessário alterar regras do Firebase. A sincronização depende da disponibilidade do serviço existente. Recomenda-se autenticação e regras por sala antes de publicar como serviço de produção.

A referência de regras é o [LFR Campaign Guide v2.5](https://www.livingforgottenrealms.com/docs/LFRCampaignGuidev201108DRAFT.pdf), páginas 1 e 3: uma campanha organizada que utiliza D&D 4e e permite recursos oficiais de criação de personagens. O [Meta-Organization Guide](https://www.livingforgottenrealms.com/docs/DRAFT_LFR_MetaOrg_Guide_20110523.pdf) descreve filiação e benefícios de organizações. O ADCP6-1 é uma aventura de encerramento de tier Paragon (níveis 11–20), não um manual de classes para iniciar personagens. MasterRolePlay conserva a campanha autoral Véspera e um sistema d20 simplificado, inspirado em papéis e frequência de poderes, não uma implementação completa das regras proprietárias. Os valores, poderes, personagens, criaturas e enredo deste jogo são próprios.

## Arte e sprites

O manifesto usa 32 WebP canônicos: 12 heróis (seis classes e duas aparências), oito NPCs e doze adversários. Cada herói reutiliza a mesma ilustração de posição normal no diálogo, retrato e batalha, sem trocar de arte. Corven em exotraje é uma entidade de combate distinta, não uma pose alternativa. As pranchas antigas estão sendo substituídas por ilustrações individuais; a direção de arte está registrada em [ART_DIRECTION.md](ART_DIRECTION.md). A escala é relativa à estatura cadastrada, limitada quando necessário pelo espaço de tela, e não equivale a uma medida anatômica exata em toda pose.

O diálogo apresenta o destinatário à esquerda e o emissor à direita, com avatares e sprites de corpo inteiro. O NPC responde em uma página própria e, após todos os jogadores confirmarem a leitura, o próximo jogador recebe a vez. Falar a outro jogador transfere a vez para ele sem fabricar sua resposta, e Passar vez permite não agir. As ações livres continuam submetidas ao d20; a movimentação tática continua parte do mesmo turno de combate.

## Construção e evolução do personagem

As seis classes autorais (guerreiro, mago, ladino, arqueiro, noviço e bárbaro) são a seleção inicial deste jogo, não a lista completa de D&D 4e. As suas três habilidades ativas têm frequência de uso (à vontade, encontro, descanso). Cada classe tem seis talentos passivos de especialização, organizados em dois caminhos de três nós (níveis 1, 3 e 5), com efeitos reais de vida, recursos, defesa, precisão, dano ou cura. Há um ponto por nível; um talento inicial é escolhido durante a criação, e os demais são aprendidos pela ficha durante a campanha, fora de combate e respeitando o turno. A progressão existente é 250 XP por nível.

Os atributos começam em 8, com orçamento comum de 24 pontos para distribuir; cada ponto aumenta um atributo em 1 até o máximo 16 antes dos bônus raciais. É possível usar a recomendação da classe ou redistribuir todo o orçamento. A raça acrescenta três pontos de atributos específicos; humano, elfo, anão e meio-orc são as quatro opções iniciais. Duas perícias treinadas ganham +2 nos testes. Recursos e PV são calculados com os modificadores e talentos. As características são gravadas na ficha e propagadas pelo jogo solo e pelas salas; fichas antigas em campanhas iniciadas continuam válidas. Um perfil antigo sem construção recebe recomendação ao iniciar uma nova campanha. Trocar de classe durante a edição recarrega os valores recomendados daquela classe; raça, nome e visual permanecem.

As 24 combinações entre quatro raças e seis classes são permitidas pelas regras autorais atuais. A elegibilidade é centralizada em `raceClassRules` e usada tanto na criação/edição quanto no formulário de aliados e na validação de fichas. Uma classe incompatível deixa de aparecer na seleção da raça; se a classe selecionada não for mais válida após trocar a raça, a primeira classe permitida será selecionada. A presença ou ausência de ilustração não é uma regra de elegibilidade: nunca substituímos uma raça por um sprite de outra. Quando ainda não houver corpo inteiro, mostramos temporariamente o retrato de ação racial da identidade correta. O suporte espiritual conserva o identificador `novico` e as regras existentes, com os nomes de tradição Noviço (humano), Vidente (elfo), Runista (anão) e Xamã (meio-orc). A direção cultural original está em ART_DIRECTION.md; crenças pessoais e alinhamento não são impostos pela ascendência. Não confundir estes talentos, valores e raças adaptadas com os dados oficiais dos manuais de D&D.

### Mestre narrador e combate experimental

- Configure a chave da Groq nas configurações e use **Testar conexão**. A chave permanece no armazenamento local do navegador; não faz parte do convite nem do estado de jogo. O anfitrião pode habilitar o mestre para todos criando a sala com a chave configurada. Jogadores podem ter chave própria. O transporte consulta e guarda por cinco minutos a lista de modelos compatíveis da Groq; distribui planejamento, narração intermediária e diálogo entre modelos disponíveis; observa os cabeçalhos de cota e `retry-after`, alterna modelos temporariamente limitados e aguarda sem repetição excessiva. Se todos estiverem limitados, a intenção e os dados confirmados ficam salvos no navegador/sala; a solicitação é retomada automaticamente no jogo aberto, no horário informado pelo provedor. Nenhum plano pago é ativado pelo jogo, e o limite da conta continua sendo definido pela Groq.
- As regras de Véspera são próprias, inspiradas em convenções táticas d20 da quarta edição. O motor, não a IA, determina o resultado de testes, ataques (1 natural erra e 20 natural acerta), defesa, dano, alcance, recursos, experiência e progressão. Os PDFs da campanha organizada orientam a estrutura, não substituem os manuais completos.
- Depois da resolução, a IA pode enriquecer a cena ou a fala do NPC; recebe os resultados oficiais, contexto público e histórico recente, jamais a chave no Firebase ou segredos dos NPCs. Falhas de API preservam a ação oficial. No cooperativo, o anfitrião atende pedidos de narração e a barreira de leitura só libera depois que todos confirmarem a mesma cena finalizada.
- O prólogo é paginado e digitado letra por letra; tocar em Continuar enquanto o texto está sendo escrito revela a página atual, sem pular.
- Todas as seis classes têm cartas de combate nos dois visuais, com moldura dourada e tamanho uniforme. Atacante à direita, alvo à esquerda, olhar espelhado quando necessário, avanço da carta e impacto somente com dano confirmado. Texto e rolagem específica no centro. As artes normais não foram substituídas; o adversário usa temporariamente a ilustração já disponível. O renderizador suporta várias ações independentes em um evento conjunto, sem introduzir uma nova regra de ataque coordenado. A escala de criação usa o mesmo pixels por metro para todas as classes e raças.

### Mestre vivo — fluxo social e resolução contextual

O modelo social foi portado dos princípios de `public/narration.html` (Oráculo: persona, conhecimento, objetivos, voz, reações situacionais e investigação com dificuldade contextual) e `MindRolePlay/src/narratorEngine.js` (intervenções de NPCs presentes com memória cumulativa). O visual de Amber e os marcos canônicos existentes foram preservados.

1. O mestre recebe a cena, fatos e posse, ficha, intenção literal e os dossiês individuais. Planeja antes de qualquer dado: automático, teste (ND 6–24) ou bloqueado; escolhe até seis etapas significativas, cada qual com perícia, ND, justificativa, dependências e testemunhas possíveis em sucesso e falha, e incidente. O jogador confirma cada etapa, o dado fica fixo antes da animação e a IA narra sua consequência antes da próxima. As etapas não realizadas e os sucessos parciais permanecem no histórico. A sequência fica salva no navegador ou na sala; uma falha de narração não permite rerrolar.
2. O redutor valida a proposta, calcula d20 + bônus de ficha, registra sucesso/falha e aplica somente efeitos que o motor conhece. Cumprimentos e conversas comuns não precisam de dados. A resistência social pode exigir teste. O d20 não controla a vontade de um NPC.
3. O mestre recebe o resultado oficial, interpreta até quatro intervenções contextualizadas, inclusive gestos próprios em texto livre e ações físicas verificadas sobre objetos registrados na cena. Avisos claros sobre um objeto perdido podem levar seu dono a recolhê-lo por iniciativa própria, sem dado e sem transferir a tarefa ao jogador. Recolher, examinar, deixar, entregar a outro NPC e oferecer ao herói alteram o estado quando cabível; aceitar uma oferta continua sendo decisão do jogador. O destinatário direto responde ou age primeiro. Não há falas fixas na rota de IA e nenhum NPC ausente ou sem acesso ao evento pode responder a ele. A fala de um herói permanece literal e a sua intenção não vira ação adicional. Nomes só passam a ser conhecidos pela apresentação.
4. `socialMemory` mantém resumo, objetivo, atitude, evidências recentes e relações por NPC e por herói (confiança, afinidade, respeito, medo); `sceneHistory` mantém fatos locais além do balão atual. A IA recebe os últimos eventos relevantes e resumos cumulativos, mantendo o contexto compacto. Os dados são salvos junto ao progresso existente, sem redefinir a campanha. Notas privadas do personagem não são autoridade mecânica. O modelo deve limitar-se a segredos e conhecimentos próprios.
5. Uma sessão cooperativa sem chave do convidado envia o pedido ainda não resolvido ao anfitrião. Nenhuma rolagem ou turno é comprometido até a resposta. Em erro, o estado oficial anterior é preservado e a tentativa pode ser repetida. Uma correção de JSON reaproveita o mesmo dado. Não há diálogo roteirizado silencioso na rota viva.

O teste automatizado usa respostas Groq simuladas para conferir memória, vários NPCs, dificuldade variável, consequências, posse, agência e a sala compartilhada. A autonomia física está limitada aos objetos registrados no motor (inicialmente, o instrumento de cobre do Porto de Brumal); novas entidades exigem registro. A qualidade da interpretação real depende do modelo e da conectividade; não há garantia de que toda resposta generativa será perfeita.


### Rodadas cooperativas narrativas (rev. 20261229-3)

Fora do combate tático, de dois a quatro participantes conectados podem declarar
uma ação, fala ou aguardar, todos sobre a mesma cena. O personagem só recebe o
teste pertinente, calculado antes do d20. Cada tentativa permanece em sua própria
sequência e os dados persistem; a sala pública apresenta somente estados de
prontidão. O anfitrião mantém a chave Groq e a sala aberta para avaliar e resolver
a rodada quando todos os heróis ativos confirmarem. O mestre decide a ordem
causal, pode dar iniciativa autônoma a um NPC e aplica a resolução em um único
commit da sala. Dois personagens não podem adquirir o mesmo objeto. A interface
não exibe intenção literal ou dado de outro jogador; consequências secretas
ficam na visão do autor. O combate tático e ações estruturadas continuam com
suas regras anteriores.

Nas salas criadas nesta versão, as intenções pendentes são adicionalmente
cifradas com AES-GCM e chaves individuais RSA-OAEP do autor e do anfitrião.
As chaves privadas ficam no navegador original. O anfitrião é confiável
(mestre local), e não há autenticação separada ou backend autoritativo; salas
antigas mantêm compatibilidade com o convite compartilhado. O histórico interno
do jogo resolvido continua dentro do envelope compartilhado da sala, embora a
interface oculte as informações privadas. Não é um mecanismo antitrapaça.

A faixa de abertura existente começa na capa (o navegador pode exigir o primeiro
clique), permanece durante a criação de personagem, lobby e prólogo, e sofre
fade-out de 1,4 segundo na entrada do cais. O botão de música mantém a preferência
local.

### Canal de voz da sala (rev. 20261229-4)

O microfone no cabeçalho da sala cooperativa é um canal de conversa entre
jogadores, independente das ações, testes, diálogos do personagem e da Groq.
Segure para gravar, solte para enviar; o limite é 5 segundos (a gravação
termina automaticamente). É necessário autorizar o microfone no navegador.
Ao receber mensagens, o navegador reproduz em ordem de chegada, sem
sobrepor clipes, e pausa a fila enquanto o próprio jogador grava. Se o
navegador bloquear reprodução automática, aparece um botão para ouvir.
A música de abertura permanece ligada por padrão e abaixa durante a voz.

Cada sala possui uma fila de voz separada do documento da campanha, cifrada
com a chave do convite. Não há transcrição nem envio de áudio ao mestre.
A fila mantém até oito clipes de no máximo 40 KB cada; mensagens de mais de
dois minutos são ignoradas e removidas da fila na próxima transmissão (não
há exclusão automática do documento quando a sala fica ociosa). Ela não
é um arquivo de voz histórico e uma nova conexão começa a escutar apenas
novas mensagens. O navegador original pode exigir permissão de microfone ou
um toque para liberar reprodução. Compatibilidade de formatos depende do
navegador. O sistema não substitui autenticação por conta individual.

O compositor narrativo mantém um único formato compacto, com os seletores
Ação e Fala, campo de texto e envio sempre visíveis. Durante leitura,
resolução ou espera, os campos ficam desabilitados até a próxima oportunidade;
o combate tático conserva seus controles.

### Continuidade, testes resistidos e Arena (rev. 20261229-5)

A integração segue o documento fundador do Oráculo (Construtor, Narrador,
Catálogo, Arena e Mapa). O contexto do mestre recebe a arquitetura canônica
da campanha, os fios em aberto, as missões desbloqueadas, os caminhos, os
encontros locais e os ganchos já apresentados. A recuperação do instrumento
abre uma oportunidade concreta de investigar a maré; não inicia uma missão,
batalha ou deslocamento sem uma decisão do jogador. As pistas desbloqueadas
por missões ficam acessíveis, e vencer a criatura do cais não resolve por si
só o mistério da maré.

Nas rodadas cooperativas, o anfitrião identifica oposição entre as intenções
confirmadas sem enviar seus dados já lançados para essa etapa de planejamento.
O motor reutiliza testes pertinentes quando possível, ou abre solicitações
privadas de testes resistidos. O total oficial de cada tentativa elegível
determina o vencedor da oposição; empate deixa a vantagem em aberto.
O registro de posse do instrumento impede dois vencedores incompatíveis.
A fase de disputa, testes e resultados permanece no envelope privado de cada
participante até a resolução atômica. A identificação de outros conflitos
narrativos depende do mestre Groq; a exclusividade do instrumento é validada
pelo próprio motor. Iniciativas NPC e obstáculos independentes ainda podem
modificar o resultado da situação. As rodadas táticas da Arena continuam
por turno, não por declaração simultânea.

A Arena apresenta heróis sempre à esquerda e inimigos sempre à direita.
Ataques e poderes ofensivos abrem o D20 para o jogador antes da descrição da
resolução; a perícia, o modificador e a defesa provêm da mesma função usada
pelo motor. Ações sem incerteza própria, como defender ou curar, não recebem
um teste ofensivo artificial. A narração tática é construída somente a partir
dos eventos canônicos da Arena e não usa diálogos sociais aleatórios.

### Abertura cinematográfica e descoberta de pistas (rev. 20270103-4)
A mulher dos mapas conduz as sete páginas do prólogo em primeira pessoa,
sem o nome revelado nem qualquer retrato de jogador. As ilustrações
da abertura e do incidente usam o sprite canônico da cartógrafa e a arte
original do Porto de Brumal como referências visuais, com os cenários
canônicos durante a narração sobre Véspera. O incidente tem três quadros: a carroça carregada e a mulher caminhando,
o acidente com a mesma câmera e a carroça no mesmo lugar, e o close do
instrumento caído perto da bota. O barril fica no chão e a mulher percebe
a perda antes da interação. Sem jogadores até o início da cena jogável.
O desenho preserva a anatomia adulta, contorno fino e sombreamento dos
retratos originais. A música de abertura diminui somente ao entrar no jogo.
O contador interno de páginas e o total de missões não aparecem na cena.
Narração, fala e ação têm paletas azul, verde-petróleo e âmbar, com rótulos.

O registro de pistas (`src/leads.js`) distingue disponibilidade mecânica de
conhecimento do grupo. O diário, as opções de missão e os encontros só mostram
fios descobertos, após a leitura da página que transmite aquela informação.
A recuperação do instrumento pode render uma informação prática sobre a maré
e o acesso bloqueado às embarcações, sem aceitar missão ou iniciar combate.
Conversar com o barqueiro e observar os arredores são alternativas. Os
próximos locais apresentam circunstâncias canônicas quando o grupo chega;
pré-requisitos satisfeitos por si sós não revelam títulos de missões.
A qualidade da fala livre continua sujeita ao modelo Groq.

### Continuidade da posse (rev. 20261229-7)
- O estado do objeto e o inventário são reconciliados pelo motor; propriedade legal não equivale a posse física. A mão do portador não pode ser substituída por um gesto inventado pela IA.
- O narrador recebe uma descrição explícita do portador atual. Gestos/falas incoerentes são rejeitados, e a versão corrigida preserva a resolução oficial sem novo dado. O mecanismo de recuperação pode conservar uma fala válida sem o gesto incorreto.
- O instrumento acompanha o portador em viagens; aliases naturais como pendente, pendante e pingente também são reconhecidos.

### Mestre narrador com cânone da campanha (rev. 20270103-1)
O mestre vivo agora recebe, além da cena e dos dossiês de NPC, o cânone programado de **Os Sinos de Âmbar** de forma compacta (`src/story-architecture.js`): pergunta dramática, verdade central privada, tom de cada ato, facções e reputação, atlas, cadeia das 10 missões e — no ato final — os desfechos. Missões futuras entram só como esqueleto (nome, local, pré-requisitos); resumo e pista só aparecem no contexto depois que o grupo descobre o fio ou conclui a missão, e a regra de divulgação separa cânone privado do mestre, conhecimento do grupo e conhecimento de cada NPC. A verdade central deve emergir por evidências na ordem da campanha, nunca como anúncio ou solução entregue.

A resposta do mestre ganhou o campo `narracao`: 1 a 3 frases de narração de cena em mudança de lugar, consequência, descoberta, viagem, missão resolvida, descanso ou desfecho, na voz definida para a campanha (português literário e direto, detalhe sensorial preciso, custo humano, retorno de pista antiga, motivos como sino calado, âmbar, cobre e maré ausente com parcimônia). Em conversa comum a narração fica vazia e quem carrega a cena é a voz do NPC. Narração inválida ou que tente controlar o herói é descartada sem rerrolar nem perder a fala válida; o motor continua dono de dados, estado, posse, missões e recompensas. A narração de cada etapa de uma sequência também recebe um resumo compacto do ato, das pistas e da voz do narrador. Continua sendo necessária uma chave Groq configurada (ou a do anfitrião, no cooperativo): sem ela, o mestre vivo não responde e a tentativa fica preservada.

