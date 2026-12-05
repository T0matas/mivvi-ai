import LegalPage, { H2, P, List, B, Mail } from './LegalPage'

// The Mivvi privacy policy, as its own page (/privacidade). Public, so it can
// be linked from the sign-in screen, the account page and the app stores.

export default function PrivacyPolicy() {
  return (
    <LegalPage title="Política de Privacidade" version="2026-12-05">
      <H2>Resumo</H2>
      <P>Esta política explica que dados pessoais o Mivvi recolhe quando usas a app, porque os recolhemos, com quem os partilhamos, durante quanto tempo os guardamos e que direitos tens. Foi escrita para ser lida, por isso cada secção diz de forma simples o que acontece.</P>
      <List items={[
        'Recolhemos só o necessário para preparar as tuas lições e guardar o teu progresso.',
        'Sem conta, os teus dados ficam apenas no teu dispositivo.',
        'Não vendemos os teus dados, não mostramos anúncios e não os usamos para publicidade.',
        'Podes descarregar ou apagar os teus dados a qualquer momento em Conta e privacidade.',
        <>Dúvidas ou pedidos: <Mail />.</>,
      ]} />

      <H2>1. Quem somos</H2>
      <P>O Mivvi é uma app de estudo da Codevantum ("nós"), que é a responsável pelo tratamento dos dados pessoais descritos nesta política, nos termos do Regulamento Geral sobre a Proteção de Dados da UE (RGPD) e da lei portuguesa de proteção de dados. Para qualquer questão de privacidade, para exercer os teus direitos ou para comunicar um problema, contacta-nos em <Mail />. Respondemos a todos os pedidos, normalmente no prazo de um mês.</P>

      <H2>2. Âmbito</H2>
      <P>Esta política aplica-se à app Mivvi (no browser e instalada no telemóvel) e aos servidores que usamos para ela. Não se aplica a sites ou serviços de outras empresas a que chegues através de ligações no Mivvi, como a Wikipédia; esses têm as suas próprias políticas de privacidade.</P>

      <H2>3. Os dados que recolhemos</H2>
      <List items={[
        <><B>Perfil:</B> o nome que escolhes, o ano escolar, o curso, as disciplinas e, nos cursos profissionais, os módulos.</>,
        <><B>Progresso:</B> as lições que fazes, as tuas respostas, os exames e a tua biblioteca de resumos.</>,
        <><B>Conta Google</B> (só se criares conta): nome, email e fotografia, usados para iniciares sessão.</>,
        <><B>Funcionalidades sociais</B> (só se as usares): o teu nome público, ano e foto, os teus amigos e grupos, as mensagens, ficheiros e chamadas com eles.</>,
        <><B>Conversas com o Mivvi:</B> as mensagens, fotos e áudio que envias ao tutor de IA.</>,
        <><B>Dados técnicos:</B> o identificador das notificações (se ligares os lembretes), a data da tua última atividade e registos de erros da app.</>,
      ]} />
      <P>Não recolhemos a tua localização, os contactos do telemóvel nem dados de saúde, e não usamos cookies de publicidade ou de seguimento.</P>

      <H2>4. Para que usamos os dados</H2>
      <List items={[
        'Preparar lições, exercícios e planos que seguem o programa do teu ano e curso.',
        'Guardar o teu progresso e sincronizá-lo entre dispositivos, se tiveres conta.',
        'Permitir-te falar e estudar com os teus amigos.',
        'Enviar-te um lembrete quando passas alguns dias sem estudar, se o ligares.',
        'Manter a app segura: moderar conteúdo reportado e corrigir erros.',
      ]} />
      <P>Tratamos estes dados porque são necessários para te prestar o serviço que pediste (execução do contrato) e, no caso dos lembretes e da moderação, com base no teu consentimento e no nosso interesse legítimo em manter a app segura.</P>

      <H2>5. Inteligência artificial</H2>
      <P>Quando falas com o Mivvi, as tuas mensagens, as fotos que anexas e o áudio do microfone são enviados a um fornecedor de IA apenas para gerar a resposta. Usamos a <B>Groq</B> e, se esta falhar, um fornecedor de reserva como a <B>Google (Gemini)</B> ou a <B>Cerebras</B>.</P>
      <P>As lições e os exercícios são gerados sem dados pessoais teus. Não usamos as tuas conversas para treinar modelos de IA e não as guardamos nos nossos servidores. Evita partilhar dados pessoais sensíveis nas conversas.</P>

      <H2>6. Com quem partilhamos</H2>
      <P>Não vendemos nem alugamos os teus dados. Só os partilhamos com os prestadores que nos ajudam a pôr a app a funcionar, e apenas no que for necessário:</P>
      <List items={[
        <><B>Google Firebase</B> — contas, base de dados, ficheiros e notificações.</>,
        <><B>Vercel</B> — alojamento da app e dos nossos servidores.</>,
        <><B>Groq, Google Gemini e Cerebras</B> — respostas do tutor de IA (ver secção 5).</>,
        <><B>Wikimedia</B> — as imagens das lições vêm da Wikipédia e são carregadas diretamente pelo teu dispositivo.</>,
      ]} />
      <P>Os teus amigos veem o teu nome público, ano, foto e progresso, e as mensagens só são vistas por quem está na conversa. Podemos divulgar dados se a lei o exigir.</P>

      <H2>7. Onde e durante quanto tempo guardamos</H2>
      <P>Sem conta, o teu perfil e progresso ficam apenas no armazenamento local do teu dispositivo. Com conta, guardamos uma cópia no Firebase (Google Cloud). Alguns prestadores podem tratar dados fora da União Europeia; nesses casos, usam as garantias previstas no RGPD, como as cláusulas contratuais-tipo.</P>
      <P>Guardamos os teus dados enquanto usares o Mivvi. Os reports e os registos de erros ficam só o tempo necessário para moderar a app e corrigir problemas. Quando nos pedes para apagar a conta, apagamos os dados associados, exceto o que a lei nos obrigue a guardar.</P>

      <H2>8. Segurança</H2>
      <P>Usamos ligações cifradas (HTTPS), regras de acesso que impedem que outras pessoas leiam os teus dados e verificação da identidade em cada pedido aos nossos servidores. Nenhum sistema é 100% seguro, mas se acontecer uma falha que afete os teus dados, avisamos-te e às autoridades, como manda a lei.</P>

      <H2>9. Os teus direitos</H2>
      <P>Pelo RGPD, tens direito a:</P>
      <List items={[
        <><B>Aceder</B> aos teus dados e <B>levá-los contigo</B> — em Conta e privacidade, "Descarregar os meus dados".</>,
        <><B>Corrigir</B> dados errados — muda o nome, o ano e as disciplinas no teu perfil.</>,
        <><B>Apagar</B> os teus dados — "Apagar todos os dados" limpa o teu dispositivo; para apagar também a conta, escreve-nos.</>,
        <><B>Opor-te</B> ou <B>retirar o consentimento</B> — por exemplo, desligando os lembretes no perfil.</>,
      ]} />
      <P>Para exercer qualquer direito, contacta-nos em <Mail />. Se achares que não tratámos bem os teus dados, podes apresentar queixa à Comissão Nacional de Proteção de Dados (CNPD), em cnpd.pt.</P>

      <H2>10. Menores de idade</H2>
      <P>O Mivvi é feito para estudantes do 1.º ao 12.º ano. Em Portugal, quem tem menos de 13 anos precisa da autorização de um pai, mãe ou encarregado de educação para criar uma conta. Os pais e encarregados de educação podem pedir-nos, a qualquer momento, para ver ou apagar os dados do seu educando.</P>

      <H2>11. Armazenamento no dispositivo</H2>
      <P>O Mivvi usa o armazenamento local do browser para guardar o teu perfil, progresso, preferências e planos de lições, para a app funcionar mesmo sem internet. Não usamos cookies de publicidade nem ferramentas de análise de terceiros.</P>

      <H2>12. Alterações a esta política</H2>
      <P>Podemos atualizar esta política quando a app mudar. Se a mudança for importante, avisamos-te na app antes de ela contar. A versão em vigor é sempre a que está nesta página, com a data indicada no topo.</P>
    </LegalPage>
  )
}
