// Generated from server/curriculum/prof.mjs (the official professional-course programmes):
// only each module's number and title, and whether it is optional.
// Mandatory modules are the course's core; optional ones are chosen by the student (and the school).
export interface ProfModule { n: string; title: string; optional: boolean }
export interface ProfProgramme { title: string; modules: ProfModule[]; /** How many optional modules to choose (if the programme says). */ pick?: number }

export const PROF_PROGRAMMES: Record<string, ProfProgramme> = {
 "socio_portugues": {
  "title": "Português",
  "modules": [
   {
    "n": "1",
    "title": "Textos de Carácter Autobiográfico",
    "optional": false
   },
   {
    "n": "2",
    "title": "Textos Expressivos e Criativos e Textos Poéticos",
    "optional": false
   },
   {
    "n": "3",
    "title": "Texto dos Media I",
    "optional": false
   },
   {
    "n": "4",
    "title": "Textos Narrativos/Descritivos I",
    "optional": false
   },
   {
    "n": "5",
    "title": "Textos dos Media II",
    "optional": false
   },
   {
    "n": "6",
    "title": "Textos Argumentativos",
    "optional": false
   },
   {
    "n": "7",
    "title": "Textos de Teatro I",
    "optional": false
   },
   {
    "n": "8",
    "title": "Textos Narrativos/Descritivos e Textos Líricos",
    "optional": false
   },
   {
    "n": "9",
    "title": "Textos Líricos",
    "optional": false
   },
   {
    "n": "10",
    "title": "Textos Épicos e Épico-líricos",
    "optional": false
   },
   {
    "n": "11",
    "title": "Textos de Teatro II",
    "optional": false
   },
   {
    "n": "12",
    "title": "Textos Narrativos/Descritivos II",
    "optional": false
   }
  ]
 },
 "socio_ingles": {
  "title": "Inglês - Continuação",
  "modules": [
   {
    "n": "1",
    "title": "Eu e o Mundo Profissional",
    "optional": false
   },
   {
    "n": "2",
    "title": "Um Mundo de Muitas Línguas",
    "optional": false
   },
   {
    "n": "3",
    "title": "O Mundo Tecnológico",
    "optional": false
   },
   {
    "n": "4",
    "title": "Os Media e a Comunicação Global",
    "optional": false
   },
   {
    "n": "5",
    "title": "Os Jovens na Era Global",
    "optional": false
   },
   {
    "n": "6",
    "title": "O Mundo à Nossa Volta",
    "optional": false
   },
   {
    "n": "7",
    "title": "Os Jovens e o Consumo",
    "optional": false
   },
   {
    "n": "8",
    "title": "O Mundo do Trabalho",
    "optional": false
   },
   {
    "n": "9",
    "title": "A Comunicação no Mundo Profissional",
    "optional": false
   }
  ]
 },
 "socio_tic": {
  "title": "Tecnologias Informação Comunicação",
  "modules": [
   {
    "n": "1",
    "title": "Conceitos Essenciais e Sistema Operativo em Ambiente Gráfico",
    "optional": false
   },
   {
    "n": "2",
    "title": "Utilização da Internet",
    "optional": false
   },
   {
    "n": "3",
    "title": "Processamento de Texto",
    "optional": false
   },
   {
    "n": "4",
    "title": "Criação de Apresentações",
    "optional": false
   }
  ]
 },
 "cien_matematica": {
  "title": "Matemática",
  "modules": [
   {
    "n": "A1",
    "title": "Geometria",
    "optional": false
   },
   {
    "n": "A2",
    "title": "Funções Polinomiais",
    "optional": false
   },
   {
    "n": "A3",
    "title": "Estatística",
    "optional": false
   },
   {
    "n": "A4",
    "title": "Funções Periódicas",
    "optional": false
   },
   {
    "n": "A5",
    "title": "Funções Racionais",
    "optional": false
   },
   {
    "n": "A6",
    "title": "Taxa de Variação",
    "optional": false
   },
   {
    "n": "A7",
    "title": "Probabilidade",
    "optional": false
   },
   {
    "n": "A8",
    "title": "Modelos Discretos",
    "optional": false
   },
   {
    "n": "A9",
    "title": "Funções de Crescimento",
    "optional": false
   },
   {
    "n": "A10",
    "title": "Optimização",
    "optional": false
   },
   {
    "n": "B1",
    "title": "Funções Periódicas e Não Periódicas",
    "optional": true
   },
   {
    "n": "B2",
    "title": "Estatística Computacional",
    "optional": true
   },
   {
    "n": "B3",
    "title": "Modelos de Funções",
    "optional": true
   },
   {
    "n": "B4",
    "title": "Programação Linear",
    "optional": true
   },
   {
    "n": "B5",
    "title": "Jogos e Matemática",
    "optional": true
   },
   {
    "n": "B6",
    "title": "Padrões Geométricos",
    "optional": true
   }
  ]
 },
 "cien_fisica_quimica": {
  "title": "Física Química",
  "modules": [
   {
    "n": "F1",
    "title": "Forças e Movimentos",
    "optional": false
   },
   {
    "n": "F2",
    "title": "Hidrostática e Hidrodinâmica",
    "optional": false
   },
   {
    "n": "F3",
    "title": "Luz e Fontes de Luz",
    "optional": false
   },
   {
    "n": "F4",
    "title": "Circuitos Eléctricos",
    "optional": true
   },
   {
    "n": "F5",
    "title": "Termodinâmica",
    "optional": true
   },
   {
    "n": "F6",
    "title": "Som",
    "optional": true
   },
   {
    "n": "Q1",
    "title": "Estrutura Atómica. Tabela Periódica. Ligação Química",
    "optional": false
   },
   {
    "n": "Q2",
    "title": "Soluções",
    "optional": false
   },
   {
    "n": "Q3",
    "title": "Reacções Químicas. Equilíbrio Químico Homogéneo.",
    "optional": false
   },
   {
    "n": "Q4",
    "title": "Equilíbrio Ácido-base",
    "optional": true
   },
   {
    "n": "Q5",
    "title": "Equilíbrio de Oxidação-redução",
    "optional": true
   },
   {
    "n": "Q6",
    "title": "Estado Físico das Substâncias e Interacções Moleculares. Estado Gasoso.",
    "optional": true
   },
   {
    "n": "Q7",
    "title": "Compostos Orgânicos. Reacções Químicas.",
    "optional": true
   }
  ]
 },
 "cien_geografia": {
  "title": "Geografia",
  "modules": [
   {
    "n": "A1",
    "title": "Portugal – espaços internos e externos",
    "optional": false
   },
   {
    "n": "B1",
    "title": "O Quadro Natural de Portugal – O Relevo",
    "optional": true
   },
   {
    "n": "B2",
    "title": "O Quadro Natural de Portugal – O Clima",
    "optional": true
   },
   {
    "n": "A2",
    "title": "O Quadro Natural de Portugal – A cobertura vegetal",
    "optional": false
   },
   {
    "n": "B3",
    "title": "O Quadro Natural de Portugal – A Água",
    "optional": true
   },
   {
    "n": "B4",
    "title": "Portugal – A População",
    "optional": true
   },
   {
    "n": "B5",
    "title": "Portugal – As Áreas Urbanas",
    "optional": true
   },
   {
    "n": "B6",
    "title": "Portugal – As Áreas Rurais",
    "optional": true
   },
   {
    "n": "B7",
    "title": "Portugal – A Mobilidade de Pessoas e de Bens",
    "optional": true
   },
   {
    "n": "B8",
    "title": "O Turismo no Mundo Actual – Uma Indústria Globalizante",
    "optional": true
   },
   {
    "n": "B9",
    "title": "Portugal e a União Europeia - Problemas e Desafios",
    "optional": true
   },
   {
    "n": "A3",
    "title": "A Geografia e a Geoinformação",
    "optional": false
   }
  ]
 },
 "cien_economia": {
  "title": "Economia",
  "modules": [
   {
    "n": "1",
    "title": "A Economia e o Problema Económico",
    "optional": false
   },
   {
    "n": "2",
    "title": "Agentes Económicos e Actividades Económicas",
    "optional": false
   },
   {
    "n": "3",
    "title": "Mercados de Bens e Serviços e de Factores Produtivos",
    "optional": false
   },
   {
    "n": "4",
    "title": "Moeda e Financiamento da Actividade Económica",
    "optional": false
   },
   {
    "n": "5",
    "title": "O Estado e a Actividade Económica",
    "optional": false
   },
   {
    "n": "6",
    "title": "A Interdependência das Economias Actuais",
    "optional": false
   },
   {
    "n": "7",
    "title": "Crescimento, Desenvolvimento e Flutuações da Actividade Económica",
    "optional": false
   },
   {
    "n": "8",
    "title": "A Economia Portuguesa na Actualidade",
    "optional": false
   }
  ]
 },
 "cien_psicologia": {
  "title": "Psicologia",
  "modules": [
   {
    "n": "1",
    "title": "Descobrindo a Psicologia",
    "optional": false
   },
   {
    "n": "2",
    "title": "O Desenvolvimento Humano",
    "optional": false
   },
   {
    "n": "3",
    "title": "Processos Cognitivos, Emocionais e Motivacionais",
    "optional": false
   },
   {
    "n": "4",
    "title": "Processos Relacionais e Comportamento Profissional",
    "optional": false
   },
   {
    "n": "5",
    "title": "Factores e Processos de Aprendizagem",
    "optional": false
   },
   {
    "n": "6",
    "title": "Da Diferença dos Comportamentos à Diferenciação na Intervenção",
    "optional": false
   },
   {
    "n": "7",
    "title": "Construção do Futuro e Gestão de Carreira",
    "optional": false
   }
  ]
 },
 "cien_estudo_movimento": {
  "title": "Estudo Movimento",
  "modules": [
   {
    "n": "1",
    "title": "Osteologia e Artrologia",
    "optional": false
   },
   {
    "n": "2",
    "title": "Miologia",
    "optional": false
   },
   {
    "n": "3",
    "title": "Controlo e coordenação do movimento",
    "optional": false
   },
   {
    "n": "4",
    "title": "Fundamentos de mecânica para análise do movimento",
    "optional": false
   },
   {
    "n": "5",
    "title": "Análise da participação muscular no movimento",
    "optional": false
   },
   {
    "n": "6",
    "title": "Constituição e funcionamento dos sistemas da vida orgânica interna",
    "optional": false
   },
   {
    "n": "7",
    "title": "Qualidades físicas: Força, Velocidade, Flexibilidade e Resistência",
    "optional": false
   }
  ]
 },
 "cien_biologia": {
  "title": "Biologia",
  "modules": [
   {
    "n": "A1",
    "title": "Diversidade e Unidade Biológica",
    "optional": false
   },
   {
    "n": "A2",
    "title": "Obtenção de Matéria",
    "optional": false
   },
   {
    "n": "A3",
    "title": "Utilização de Matéria",
    "optional": false
   },
   {
    "n": "A4",
    "title": "Renovação Celular",
    "optional": false
   },
   {
    "n": "A5",
    "title": "Evolução e Classificação",
    "optional": false
   },
   {
    "n": "B1",
    "title": "Regulação do Meio Interno",
    "optional": true
   },
   {
    "n": "B2",
    "title": "Processos de Reprodução",
    "optional": true
   },
   {
    "n": "B3",
    "title": "Hereditariedade",
    "optional": true
   }
  ]
 },
 "psi_psi": {
  "title": "Programação e Sistemas de Informação",
  "modules": [
   {
    "n": "1",
    "title": "Introdução à Programação e Algoritmia",
    "optional": false
   },
   {
    "n": "2",
    "title": "Mecanismos de Controlo de Execução",
    "optional": false
   },
   {
    "n": "3",
    "title": "Programação Estruturada",
    "optional": false
   },
   {
    "n": "4",
    "title": "Estruturas de Dados Estáticas",
    "optional": false
   },
   {
    "n": "5",
    "title": "Estruturas de Dados Compostas",
    "optional": false
   },
   {
    "n": "6",
    "title": "Estruturas de Dados Dinâmicas",
    "optional": false
   },
   {
    "n": "7",
    "title": "Tratamento de Ficheiros",
    "optional": false
   },
   {
    "n": "8",
    "title": "Conceitos Avançados de Programação",
    "optional": false
   },
   {
    "n": "9",
    "title": "Introdução à Programação Orientada a Objectos",
    "optional": false
   },
   {
    "n": "10",
    "title": "Programação Orientada a Objectos",
    "optional": false
   },
   {
    "n": "11",
    "title": "Programação Orientada a Objectos Avançada",
    "optional": false
   },
   {
    "n": "12",
    "title": "Introdução aos Sistemas de Informação",
    "optional": false
   },
   {
    "n": "13",
    "title": "Técnicas de Modelação de Dados",
    "optional": false
   },
   {
    "n": "14",
    "title": "Linguagem de Manipulação de Dados",
    "optional": false
   },
   {
    "n": "15",
    "title": "Linguagem de Definição de Dados",
    "optional": false
   },
   {
    "n": "16",
    "title": "Projecto de Software",
    "optional": false
   },
   {
    "n": "OP1",
    "title": "Tecnologias de Acesso a Bases de Dados",
    "optional": true
   }
  ]
 },
 "psi_redes": {
  "title": "Redes de Comunicação",
  "modules": [
   {
    "n": "1",
    "title": "Comunicação de Dados",
    "optional": false
   },
   {
    "n": "2",
    "title": "Redes de Computadores",
    "optional": false
   },
   {
    "n": "3",
    "title": "Redes de Computadores Avançado",
    "optional": false
   },
   {
    "n": "4",
    "title": "Desenvolvimento de Páginas Web Estáticas",
    "optional": false
   },
   {
    "n": "5",
    "title": "Desenvolvimento de Páginas Web Dinâmicas",
    "optional": false
   },
   {
    "n": "6",
    "title": "Programação de Sistemas de Comunicação",
    "optional": false
   },
   {
    "n": "OP1",
    "title": "Acesso a Bases de Dados via Web",
    "optional": true
   },
   {
    "n": "OP2",
    "title": "Arquitecturas Cliente-Servidor",
    "optional": true
   },
   {
    "n": "OP3",
    "title": "Serviços de Redes",
    "optional": true
   }
  ],
  "pick": 2
 },
 "psi_so": {
  "title": "Sistemas Operativos",
  "modules": [
   {
    "n": "1",
    "title": "Introdução aos Sistemas Operativos",
    "optional": false
   },
   {
    "n": "2",
    "title": "Sistema Operativo Cliente",
    "optional": false
   },
   {
    "n": "3",
    "title": "Sistema Operativo Servidor",
    "optional": false
   },
   {
    "n": "4",
    "title": "Sistema Operativo Open Source",
    "optional": false
   },
   {
    "n": "OP1",
    "title": "Configuração Avançada de Sistemas Operativos Servidores",
    "optional": true
   }
  ]
 },
 "psi_arq": {
  "title": "Arquitetura de Computadores",
  "modules": [
   {
    "n": "1",
    "title": "Sistemas Digitais",
    "optional": false
   },
   {
    "n": "2",
    "title": "Montagem e Configuração de Computadores",
    "optional": false
   },
   {
    "n": "3",
    "title": "Técnicas de Detecção de Avarias",
    "optional": false
   },
   {
    "n": "OP1",
    "title": "Arquitetura de Microprocessadores",
    "optional": true
   }
  ]
 },
 "gei_eletronica": {
  "title": "Eletrónica Fundamental",
  "modules": [
   {
    "n": "1",
    "title": "Noções Básicas de Electricidade",
    "optional": false
   },
   {
    "n": "2",
    "title": "Análise de Circuitos em Corrente Continua",
    "optional": false
   },
   {
    "n": "3",
    "title": "Análise de Circuitos em Corrente Alternada",
    "optional": false
   },
   {
    "n": "4",
    "title": "Introdução aos Semicondutores e Díodos",
    "optional": false
   },
   {
    "n": "5",
    "title": "Transístores Bipolares em Regime Estático",
    "optional": false
   },
   {
    "n": "6",
    "title": "Amplificadores com Transístores Bipolares",
    "optional": false
   },
   {
    "n": "7",
    "title": "Amplificadores Operacionais",
    "optional": false
   },
   {
    "n": "8",
    "title": "Tecnologias de Electricidade",
    "optional": false
   },
   {
    "n": "9",
    "title": "Circuitos Impressos",
    "optional": false
   }
  ]
 },
 "gei_sdac": {
  "title": "Sistemas Digitais e Arquitetura de Computadores",
  "modules": [
   {
    "n": "1",
    "title": "Sistemas de Numeração",
    "optional": false
   },
   {
    "n": "2",
    "title": "Álgebra e Lógica Booleana",
    "optional": false
   },
   {
    "n": "3",
    "title": "Circuitos Combinatórios",
    "optional": false
   },
   {
    "n": "4",
    "title": "Circuitos Sequenciais",
    "optional": false
   },
   {
    "n": "5",
    "title": "Introdução à Lógica Programável",
    "optional": false
   },
   {
    "n": "6",
    "title": "Fundamentos de Programação",
    "optional": false
   },
   {
    "n": "7",
    "title": "Arquitectura de Computadores",
    "optional": false
   },
   {
    "n": "8",
    "title": "Análise de Equipamentos Informáticos",
    "optional": false
   },
   {
    "n": "9",
    "title": "Arquitectura de Microprocessadores",
    "optional": false
   },
   {
    "n": "10",
    "title": "Programação de Microprocessadores",
    "optional": false
   }
  ]
 },
 "gei_dados": {
  "title": "Comunicação de Dados",
  "modules": [
   {
    "n": "1",
    "title": "Introdução às Redes e Transmissão de Dados",
    "optional": false
   },
   {
    "n": "2",
    "title": "Caracterização de Redes e Comunicação de Dados",
    "optional": false
   },
   {
    "n": "3",
    "title": "Protocolos de Rede",
    "optional": false
   },
   {
    "n": "4",
    "title": "Meios e Equipamentos de Transmissão de Dados",
    "optional": false
   },
   {
    "n": "5",
    "title": "Instalação e Configuração de Redes",
    "optional": false
   }
  ]
 },
 "tur_info": {
  "title": "Turismo - Informação e Animação Turística",
  "modules": [
   {
    "n": "1",
    "title": "Conceitos e Fundamentos do Turismo",
    "optional": false
   },
   {
    "n": "2",
    "title": "Procura e Motivações Turísticas",
    "optional": false
   },
   {
    "n": "3",
    "title": "Organização do Acolhimento em Turismo",
    "optional": false
   },
   {
    "n": "4",
    "title": "Potencialidades dos Destinos Turísticos",
    "optional": false
   },
   {
    "n": "5",
    "title": "Turismo – Património Local e Regional",
    "optional": false
   },
   {
    "n": "6",
    "title": "Técnicas de Informação Turística",
    "optional": false
   },
   {
    "n": "7",
    "title": "Itinerários e Destinos Turísticos",
    "optional": false
   },
   {
    "n": "8",
    "title": "Animação em Turismo",
    "optional": false
   },
   {
    "n": "9",
    "title": "Marketing do Turismo",
    "optional": false
   },
   {
    "n": "10",
    "title": "Legislação Turística",
    "optional": false
   },
   {
    "n": "11",
    "title": "Qualidade nos Destinos Turísticos",
    "optional": false
   },
   {
    "n": "12",
    "title": "Animação em Destinos Turísticos",
    "optional": false
   },
   {
    "n": "13",
    "title": "TIC Aplicadas ao Turismo",
    "optional": false
   }
  ]
 },
 "tur_operacoes": {
  "title": "Operações Técnicas em Empresas Turísticas",
  "modules": [
   {
    "n": "1",
    "title": "As Empresas Turísticas - Tipologia",
    "optional": false
   },
   {
    "n": "2",
    "title": "A Organização da Indústria Turística",
    "optional": false
   },
   {
    "n": "3",
    "title": "Agências de Viagens e Transportes",
    "optional": false
   },
   {
    "n": "4",
    "title": "Operações Técnicas em Agências de Viagens",
    "optional": false
   },
   {
    "n": "5",
    "title": "Estrutura e Organização de Unidades de Acolhimento",
    "optional": false
   },
   {
    "n": "6",
    "title": "Atendimento e Informações em Empreendimentos Turísticos",
    "optional": false
   },
   {
    "n": "7",
    "title": "Operações Técnicas de Serviços de Recepção em Alojamento",
    "optional": false
   },
   {
    "n": "8",
    "title": "Sistemas Globais de Distribuição",
    "optional": false
   },
   {
    "n": "9",
    "title": "Empresas de Animação Turística e Desportiva",
    "optional": false
   },
   {
    "n": "10",
    "title": "Princípios Básicos de Organização e Gestão de Eventos",
    "optional": false
   },
   {
    "n": "11",
    "title": "Operações Técnicas em Empresas de Animação e Organização",
    "optional": false
   },
   {
    "n": "12",
    "title": "Marketing Territorial e Empresarial",
    "optional": false
   }
  ]
 },
 "coz_cozinha": {
  "title": "Serviços de Cozinha - Pastelaria (variante com o mesmo nome)",
  "modules": [
   {
    "n": "1",
    "title": "Introdução à Cozinha",
    "optional": false
   },
   {
    "n": "2",
    "title": "Organização Geral da Cozinha",
    "optional": false
   },
   {
    "n": "3",
    "title": "Matérias-Primas",
    "optional": false
   },
   {
    "n": "4",
    "title": "Legumes e Tubérculos",
    "optional": false
   },
   {
    "n": "5",
    "title": "Caldos, Fumets e Molhos",
    "optional": false
   },
   {
    "n": "6",
    "title": "Aplicações Práticas de Fundos de Cozinha e Molhos Base",
    "optional": false
   },
   {
    "n": "7",
    "title": "Sopas, Cremes e Aveludados",
    "optional": false
   },
   {
    "n": "8",
    "title": "Confecções de Base",
    "optional": false
   },
   {
    "n": "9",
    "title": "Noções Básicas de Pastelaria",
    "optional": false
   },
   {
    "n": "10",
    "title": "Entradas e Preparações Similares I",
    "optional": false
   },
   {
    "n": "11",
    "title": "Entradas e Preparações Similares II",
    "optional": false
   },
   {
    "n": "12",
    "title": "Peixes e Mariscos",
    "optional": false
   },
   {
    "n": "13",
    "title": "Peixes, Mariscos e Guarnições",
    "optional": false
   },
   {
    "n": "14",
    "title": "Carnes, Aves e Caça",
    "optional": false
   },
   {
    "n": "15",
    "title": "Carnes, Aves, Caça e Guarnições",
    "optional": false
   },
   {
    "n": "16",
    "title": "Técnicas de Pastelaria",
    "optional": false
   },
   {
    "n": "17",
    "title": "Doçaria Tradicional Portuguesa",
    "optional": false
   },
   {
    "n": "18",
    "title": "Ementas, Cartas e Capitações",
    "optional": false
   },
   {
    "n": "19",
    "title": "Cozinha Tradicional Portuguesa I",
    "optional": false
   },
   {
    "n": "20",
    "title": "Cozinha Tradicional Portuguesa II",
    "optional": false
   },
   {
    "n": "21",
    "title": "Cozinha Internacional I",
    "optional": false
   },
   {
    "n": "22",
    "title": "Cozinha Internacional II",
    "optional": false
   },
   {
    "n": "23",
    "title": "Artes Decorativas I",
    "optional": false
   },
   {
    "n": "24",
    "title": "Artes Decorativas II",
    "optional": false
   },
   {
    "n": "25",
    "title": "Novas Tendências da Cozinha",
    "optional": false
   }
  ]
 },
 "ges_contabilidade": {
  "title": "Contabilidade e Fiscalidade",
  "modules": [
   {
    "n": "1",
    "title": "Contabilidade e Informação Financeira",
    "optional": false
   },
   {
    "n": "2",
    "title": "Representação e Movimentação das Contas",
    "optional": false
   },
   {
    "n": "3",
    "title": "Introdução ao Sistema de Normalização Contabilística",
    "optional": false
   },
   {
    "n": "4",
    "title": "Normas Contabilísticas e Contabilização dos Inventários e Activos Biológicos",
    "optional": false
   },
   {
    "n": "5",
    "title": "Impostos Indirectos",
    "optional": false
   },
   {
    "n": "6",
    "title": "Impostos Directos",
    "optional": false
   },
   {
    "n": "7",
    "title": "Contabilização de Operações de Carácter Financeiro",
    "optional": false
   },
   {
    "n": "8",
    "title": "Investimentos",
    "optional": false
   },
   {
    "n": "9",
    "title": "Operações com Gastos e Rendimentos",
    "optional": false
   },
   {
    "n": "10",
    "title": "Rectificação de Contas e Apuramento do Resultado",
    "optional": false
   },
   {
    "n": "11",
    "title": "Elaboração das Contas Anuais e Modelos",
    "optional": false
   },
   {
    "n": "12",
    "title": "Informatização de Documentos Contabilísticos",
    "optional": false
   },
   {
    "n": "13",
    "title": "Âmbito da Contabilidade Analítica",
    "optional": false
   },
   {
    "n": "14",
    "title": "Repartição dos Gastos",
    "optional": false
   },
   {
    "n": "15",
    "title": "Sistemas de Custeio",
    "optional": false
   },
   {
    "n": "16",
    "title": "Controlo Orçamental",
    "optional": false
   }
  ]
 },
 "ges_gestao": {
  "title": "Gestão",
  "modules": [
   {
    "n": "1",
    "title": "Estrutura e Comunicação Organizacional",
    "optional": false
   },
   {
    "n": "2",
    "title": "Gestão de Recursos Humanos",
    "optional": false
   },
   {
    "n": "3",
    "title": "Aplicações Informáticas de Gestão de Pessoal",
    "optional": false
   },
   {
    "n": "4",
    "title": "Gestão da Produção/Qualidade",
    "optional": false
   },
   {
    "n": "5",
    "title": "Gestão de Stocks",
    "optional": false
   },
   {
    "n": "6",
    "title": "Gestão Comercial",
    "optional": false
   },
   {
    "n": "7",
    "title": "Marketing",
    "optional": false
   },
   {
    "n": "8",
    "title": "Aplicações Informáticas de Gestão – Área Comercial",
    "optional": false
   },
   {
    "n": "9",
    "title": "Estudos de Mercado",
    "optional": false
   },
   {
    "n": "10",
    "title": "Comunicação Empresarial",
    "optional": false
   },
   {
    "n": "11",
    "title": "Métodos e Técnicas de Análise Económica e Financeira",
    "optional": false
   },
   {
    "n": "12",
    "title": "Controlo de Tesouraria",
    "optional": false
   },
   {
    "n": "13",
    "title": "Aplicações Informáticas de Gestão Financeira",
    "optional": false
   },
   {
    "n": "14",
    "title": "Plano de Negócios",
    "optional": false
   },
   {
    "n": "15",
    "title": "Análise de Projectos",
    "optional": false
   },
   {
    "n": "16",
    "title": "Inovação e Empreendedorismo",
    "optional": false
   }
  ]
 },
 "ges_calculo": {
  "title": "Cálculo Financeiro e Estatística Aplicada",
  "modules": [
   {
    "n": "1",
    "title": "Sistema Financeiro Simples",
    "optional": false
   },
   {
    "n": "2",
    "title": "Sistema Financeiro Composto",
    "optional": false
   },
   {
    "n": "3",
    "title": "Estatística Aplicada",
    "optional": false
   }
  ]
 }
}
