# MasterRolePlay

Projeto independente dentro do Oráculo. Um motor narrativo em português brasileiro, com cartuchos de campanhas versionados e uma campanha original completa do primeiro nível ao desfecho: **Os Sinos de Âmbar**, no arquipélago de Véspera.

## Jogar e desenvolver

- Abra `index.html` através de HTTP(S) (por exemplo, `python3 -m http.server 8080` a partir de MasterRolePlay).
- Crie um personagem, escolha uma classe, explore o mapa pelas rotas disponíveis e resolva as missões. É possível adicionar até três aliados no modo solo.
- Para cooperação experimental, crie uma sala nova, envie o convite inteiro aos convidados e inicie. Uma pessoa controla cada personagem. A partida segue o turno mostrado na ficha.
- A interface imersiva mantém cada cena e personagem em primeiro plano; diálogos, resultados e comandos aparecem sobre o cenário. A composição Ação/Fala abre sob demanda e respeita a área segura e o teclado móvel. Crie seus personagens no menu, com atributos, papéis e poderes originais.
- Cada jogador confirma a leitura de todos os eventos de uma revisão da cena. O Firestore usa uma precondição de atualização, e confirmações concorrentes são reaplicadas na revisão correta. Não há avanço forçado em caso de jogador ausente: ele precisa reconectar e confirmar. O convite é uma chave compartilhada, não autenticação individual.
- O bestiário possui 12 adversários, dos quais sete participam de encontros opcionais de exploração. Os poderes originais são básicos (livres), por encontro ou por descanso; recursos e alcance são verificados pelo motor.
- A fala permite dialogar com NPCs presentes, sem exigir rolagem. A ação livre exige uma perícia e usa d20; a dificuldade padrão é 12. Nas missões, os testes têm dificuldades próprias e consequências explícitas.
- A configuração Groq é opcional, somente no modo local, para texto auxiliar; não controla a verdade, as rolagens ou os estados. O núcleo funciona sem IA. O modelo pode exigir atualização se for descontinuado.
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
| src/ai.js | Narração textual opcional via Groq, sem autoridade sobre a campanha |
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

Os sprites ainda são por classe e aparência, não por raça. A altura relativa varia por raça e classe, mas elfos, anões e meio-orcs utilizam provisoriamente a arte da classe, com aviso na criação. Não confundir estes talentos, valores e raças adaptadas com os dados oficiais dos manuais de D&D. A expansão de classes, artes raciais, poderes adicionais e equipamentos de escolha continua pendente.

### Mestre narrador e combate experimental

- Configure a chave da Groq nas configurações e use **Testar conexão**. A chave permanece no armazenamento local do navegador; não faz parte do convite nem do estado de jogo. O anfitrião pode habilitar o mestre para todos criando a sala com a chave configurada. Jogadores podem ter chave própria.
- As regras de Véspera são próprias, inspiradas em convenções táticas d20 da quarta edição. O motor, não a IA, determina o resultado de testes, ataques (1 natural erra e 20 natural acerta), defesa, dano, alcance, recursos, experiência e progressão. Os PDFs da campanha organizada orientam a estrutura, não substituem os manuais completos.
- Depois da resolução, a IA pode enriquecer a cena ou a fala do NPC; recebe os resultados oficiais, contexto público e histórico recente, jamais a chave no Firebase ou segredos dos NPCs. Falhas de API preservam a ação oficial. No cooperativo, o anfitrião atende pedidos de narração e a barreira de leitura só libera depois que todos confirmarem a mesma cena finalizada.
- O prólogo é paginado e digitado letra por letra; tocar em Continuar enquanto o texto está sendo escrito revela a página atual, sem pular.
- Todas as seis classes têm cartas de combate nos dois visuais, com moldura dourada e tamanho uniforme. Atacante à direita, alvo à esquerda, olhar espelhado quando necessário, avanço da carta e impacto somente com dano confirmado. Texto e rolagem específica no centro. As artes normais não foram substituídas; o adversário usa temporariamente a ilustração já disponível. O renderizador suporta várias ações independentes em um evento conjunto, sem introduzir uma nova regra de ataque coordenado. A escala de criação usa o mesmo pixels por metro para todas as classes e raças.
