# Direção de arte — Roll Master

## Status da direção visual

Aprovado pelo Igor: **opção B — fantasia clássica desenhada à mão**.
A referência canônica obrigatória é [Brutus B](studies/brutus-b.webp).
As opções A e C permanecem apenas como estudos históricos rejeitados.
Toda arte nova ou refeita deve seguir B; não misturar sua linguagem com pixel art,
anime moderno ou chibi. A migração das artes legadas será feita por personagem.

## Identidade e anatomia

- Cada personagem tem uma identidade facial própria, registrada em sua arte
  de referência. Idade, expressão, estrutura óssea, profissão e história
  orientam as feições. Cabelo e roupa não substituem identidade facial.
- Adultos mantêm anatomia natural. Humanos usam como referência geral a
  proporção de 7 a 8 cabeças de altura, com variações naturais de constituição.
  Raças baixas e monstros podem ter proporções próprias registradas no cadastro.
- Brutus, o bárbaro, é o maior dos jogadores: 200 cm, ombros largos, braços e
  pernas musculosos, rosto adulto e determinado. Preservar a barba, o cabelo
  trançado, o manto de pele avermelhada, o equipamento e o machado original.
- Cabeça, tronco e quadril orientados naturalmente na mesma direção na pose
  neutra. Poses de ação devem respeitar ilustração-base, anatomia e equipamento.
- Para cada personagem, produzir corpo inteiro em pé sobre fundo transparente
  e avatar quadrado derivado do mesmo rosto. Corpo e arma inteiros visíveis.

## Escala visual

- Utilizar a altura canônica em centímetros, inclusive nas conversas, mapas
  e combates. A escala deve ser comum a todos os participantes do quadro.
- Nunca ajustar o tamanho individual pela largura disponível ou altura do
  arquivo PNG. O tamanho da figura é a altura do personagem multiplicada
  pelo valor comum de pixels por centímetro.
- Medir a área visível da arte, da cabeça à sola dos pés, sem a margem
  transparente. A tabela `metrics.js` registra as dimensões e as caixas
  de conteúdo dos sprites atualmente publicados.
- Se não couber, reduzir o quadro inteiro proporcionalmente. Alinhar os
  pés à mesma linha de chão; usar deslocamento de profundidade apenas
  quando explicitamente necessário. Não deformar largura nem altura.
- Exemplo: Brutus (200 cm) e Finn (162 cm) devem manter a razão 200:162;
  Finn deve ter 81% da altura visual de Brutus no mesmo plano.
- `scale.js` fornece o cálculo reutilizável de escala para os quadros.
  A arte definitiva deverá passar por essa normalização antes de entrar no jogo.

## Padrão artístico canônico (B)

- Fantasia clássica de animação desenhada à mão, com estética de cel animation
  dos anos 1980, sem reproduzir personagens ou designs de outras franquias.
- Contorno escuro, firme e limpo, com pesos coerentes: silhueta mais forte,
  detalhes internos mais finos. Não usar traços hiper-realistas, pixelizados,
  cabeçudos, deformados ou excesso de renderização digital.
- Cores locais sólidas, terrosas e quentes quando apropriado; sombras em
  áreas bem delimitadas de duas ou três tonalidades, luz clara e textura
  discreta. Materiais legíveis por forma, cor e desenho, não por ruído.
- Anatomia adulta natural e expressiva; musculatura definida sem perder a
  estrutura corporal. Rostos individualizados, expressão coerente com
  personalidade e situação. Perspectiva e volume consistentes.
- Corpo inteiro em três quartos ou de frente, pés visíveis, fundo transparente.
  Para combate, manter o mesmo rosto, proporções, roupa, arma e paleta em
  uma pose de ação expressiva. Avatares devem derivar da mesma identidade.
- Usar o arquivo Brutus B como referência visual em cada geração. Validar
  novas artes lado a lado com Brutus, um humano de estatura média e Finn
  antes de publicar. Não mudar o estilo sem uma nova aprovação explícita.
- Cenários, objetos e monstros também seguem contorno, cores e sombras
  desse universo. Criaturas podem ter anatomias monstruosas próprias, mas
  nunca mudar a linguagem gráfica para outro estilo.

## Estudos

- A: ilustração levemente pixelizada, estética de RPG de console dos anos 1990.
- **B: animação de fantasia clássica, traços desenhados e cores de cel — APROVADO.**
- C: ilustração de fantasia sombria em estilo anime moderno.


## Cadastro de criaturas

O bestiário original de Mhoried define as espécies e os encontros. O nome da
espécie não muda por deslocamento. Cada criatura recebe um ID de espécie,
um ID de instância e uma posição separada; múltiplos exemplares são numerados.
As quatro primeiras artes adaptadas são Espantalho, Javali Ensandecido,
Quay Grabber e Caranguejo Gigante. Estaturas de apresentação: 190 cm,
150 cm no ombro, 245 cm e 115 cm de altura (200 cm de largura), respectivamente.
A feira preserva as alturas individuais já definidas.
As espécies ainda não adaptadas usam a arte original do catálogo, nunca
um guerreiro genérico. IDs antigos da feira são aceitos para preservar salas.

### Prompts das quatro artes

Geração de imagens integrada, referência Brutus B: corpo inteiro isolado,
transparência real, contorno escuro, sombras em cel, fantasia clássica,
três quartos enfrentando a direita, postura hostil, sem fundo, texto ou moldura.
- Espantalho: estrutura de galhos, face de madeira, olhos de brasa, trapos,
  palha e foice enferrujada.
- Javali: quadrúpede colossal de cerdas escuras, presas grandes, olhos vermelhos,
  lança quebrada e prótese metálica presa às costas.
- Quay Grabber: troll anfíbio verde-musgo, algas, garras membranosas,
  braços compridos e gancho de ferro.
- Caranguejo Gigante: carapaça azul-violeta espinhosa, pinças assimétricas,
  patas segmentadas e olhos em pedúnculos.

### Revisão de traço — dezembro de 2026

A anatomia e os equipamentos são consultados nos `dados.json` e retratos
originais do Oráculo. A primeira tentativa utilizando o retrato original como
segunda referência visual trouxe renderização realista demais. O acabamento
final usa apenas Brutus B como referência visual, com as características do
Oráculo descritas textualmente: contornos finos, cores sólidas e sombras de cel
bem delimitadas, sem gradiente fotográfico, caricatura ou exagero anatômico.
A transparência original é preservada.
A largura de 200 cm do caranguejo é a dimensão canônica publicada no bestiário.
Os 150 cm no ombro do javali e 245 cm do troll são estimativas de adaptação,
pois seu cadastro original indica porte grande, sem altura exata em centímetros.
Para o javali, a base de medição é o ombro, não a lança; para o caranguejo,
a largura da silhueta é calibrada sem deformação. Os demais usam altura total.

### Pose de guerra — padrão para monstros

- Arte de corpo inteiro de inimigos é usada em combate: sempre em postura
  ofensiva com intenção clara de atacar (não em pose neutra de apresentação).
- Use o avatar derivado da identidade aprovada para conversação e ações.
- Preserve a aparência e as proporções da arma, do corpo e dos membros.
  A ação deve ser transmitida pelo centro de gravidade, inclinação, apoio,
  movimento e expressão; não por armas infladas ou perspectiva exagerada.
- Os quatro sprites foram solicitados em investida: espantalho com foice,
  javali em carga, Quay Grabber com gancho e garra, caranguejo com pinça aberta.
