# MasterRolePlay

Projeto independente dentro do Oráculo. Um motor narrativo em português brasileiro, com cartuchos de campanhas versionados e uma campanha original completa do primeiro nível ao desfecho: **Os Sinos de Âmbar**, no arquipélago de Véspera.

## Jogar e desenvolver

- Abra `index.html` através de HTTP(S) (por exemplo, `python3 -m http.server 8080` a partir de MasterRolePlay).
- Crie um personagem, escolha uma classe, explore o mapa pelas rotas disponíveis e resolva as missões. É possível adicionar até três aliados no modo solo.
- Para cooperação experimental, crie uma sala nova, envie o convite inteiro aos convidados e inicie. Uma pessoa controla cada personagem. A partida segue o turno mostrado na ficha.
- A interface usa uma cena, narração paginada e composição Ação/Fala, com mapa, missões e fichas em janelas. Cada classe permite escolher aparência masculina ou feminina.
- A fala permite dialogar com NPCs presentes, sem exigir rolagem. A ação livre exige uma perícia e usa d20; a dificuldade padrão é 12. Nas missões, os testes têm dificuldades próprias e consequências explícitas.
- A configuração Groq é opcional, somente no modo local, para texto auxiliar; não controla a verdade, as rolagens ou os estados. O núcleo funciona sem IA. O modelo pode exigir atualização se for descontinuado.
- Exportar/importar JSON permite guardar o progresso solo. Não publique convites nem chaves de API.

## Arquitetura

| Arquivo | Responsabilidade |
|---|---|
| src/campaign.js | Cartucho original: regiões, rotas, 3 atos, 10 missões, 8 NPCs, 3 facções, 5 adversários e 3 finais |
| src/engine.js | Regras determinísticas, d20, progressão, recursos, missão e arena em grid |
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
