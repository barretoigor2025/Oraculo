# Direção de arte — Roll Master

## Status da direção visual

Em avaliação. Os três estudos do Brutus são alternativas do mesmo personagem.
A escolha do estilo definitivo pertence ao Igor. Depois de aprovada, a arte
selecionada deve se tornar a referência visual obrigatória do universo.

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

## Padrão artístico após aprovação

Registrar aqui paleta, espessura de contorno, técnica de sombra, nível de
textura, acabamento, proporções e diretrizes de perspectiva da opção aprovada.
Usar a mesma referência visual em cada geração. Validar novas artes lado a lado
com Brutus, um humano de estatura média e Finn antes de publicar.

## Estudos

- A: ilustração levemente pixelizada, estética de RPG de console dos anos 1990.
- B: animação de fantasia clássica, traços desenhados e cores de cel.
- C: ilustração de fantasia sombria em estilo anime moderno.
