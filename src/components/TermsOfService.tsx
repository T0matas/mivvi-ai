import { Link } from 'react-router-dom'
import { Box } from '@mui/material'
import LegalPage, { H2, P, List, B, Mail } from './LegalPage'
import { cv } from '../theme'

// The Mivvi terms of service, as its own page (/termos). Public, like the
// privacy policy, so it can be linked from the sign-in screen.

const PolicyLink = () => <Box component={Link} to="/privacidade" sx={{ color: cv.accent, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>Política de Privacidade</Box>

export default function TermsOfService() {
  return (
    <LegalPage title="Termos de Serviço" version="2026-12-05">
      <H2>Resumo</H2>
      <P>Estes termos são as regras para usar o Mivvi. Ao usares a app, aceitas estas regras. Foram escritas para serem lidas, por isso cada secção diz de forma simples o que pode e não pode acontecer.</P>
      <List items={[
        'O Mivvi é gratuito e serve para estudar.',
        'Trata os outros com respeito no chat, nos grupos e nas aulas em grupo.',
        'As respostas da IA podem ter erros: confirma o que é importante com o teu professor ou o manual.',
        'Podes deixar de usar o Mivvi e apagar os teus dados quando quiseres.',
        <>Dúvidas: <Mail />.</>,
      ]} />

      <H2>1. Quem somos</H2>
      <P>O Mivvi é uma app de estudo da Codevantum ("nós"). Estes termos são um acordo entre ti e a Codevantum sobre o uso da app, no browser e instalada no telemóvel. A forma como tratamos os teus dados está explicada na <PolicyLink />, que faz parte destes termos.</P>

      <H2>2. Quem pode usar o Mivvi</H2>
      <P>O Mivvi é feito para estudantes do 1.º ao 12.º ano. Podes usar a app sem conta. Para criar uma conta, se tiveres menos de 13 anos precisas da autorização de um pai, mãe ou encarregado de educação, que deve ler estes termos contigo.</P>

      <H2>3. A tua conta</H2>
      <List items={[
        'Inicias sessão com a tua conta Google; és responsável pelo que acontece nela.',
        'O teu nome no Mivvi é público para os teus amigos e tem de ser único. Não uses o nome de outra pessoa nem nomes ofensivos.',
        'Só podes mudar o nome de 15 em 15 dias.',
        <>Se achares que alguém está a usar a tua conta, termina a sessão e escreve-nos para <Mail />.</>,
      ]} />

      <H2>4. Regras de convivência</H2>
      <P>O chat, os grupos, as chamadas e as aulas em grupo são para falar com amigos e estudar juntos. Não é permitido:</P>
      <List items={[
        'Gozar, ameaçar, assediar ou excluir outras pessoas (bullying).',
        'Enviar conteúdo sexual, violento, discriminatório ou ilegal.',
        'Partilhar dados pessoais de outras pessoas sem autorização, como moradas, telefones ou fotografias.',
        'Enviar spam, publicidade ou ligações enganosas.',
        'Fazer-te passar por outra pessoa.',
        'Tentar aceder a contas ou dados de outros, ou tentar estragar a app.',
      ]} />
      <P>Podes bloquear e reportar quem não cumpre estas regras. Analisamos os reports e podemos apagar conteúdo, limitar funcionalidades ou suspender contas, conforme a gravidade.</P>

      <H2>5. O que partilhas</H2>
      <P>As mensagens, fotos e ficheiros que envias continuam a ser teus. Ao enviá-los, autorizas-nos a guardá-los e a mostrá-los às pessoas da conversa, só para a app funcionar. Só envies o que tens direito de partilhar.</P>

      <H2>6. Inteligência artificial</H2>
      <P>As lições, os exercícios e as respostas do tutor são criados por inteligência artificial com base no programa do teu ano. Esforçamo-nos para que estejam certos, mas <B>a IA pode enganar-se</B>. O Mivvi ajuda-te a estudar, mas não substitui as aulas, os professores nem os manuais. Se encontrares um erro numa lição, reporta-o na própria aula.</P>
      <P>Não uses o Mivvi para fazer batota em testes ou exames, nem para criar conteúdo que viole estas regras.</P>

      <H2>7. Propriedade intelectual</H2>
      <P>O nome Mivvi, o mascote, o design e o código da app pertencem à Codevantum. Podes usar a app para estudar, mas não a podes copiar, vender ou modificar. As imagens das lições vêm da Wikipédia e mantêm as licenças dos seus autores.</P>

      <H2>8. Disponibilidade</H2>
      <P>O Mivvi é gratuito. Fazemos o possível para que funcione sempre, mas pode haver falhas, pausas para manutenção ou funcionalidades que mudam ou deixam de existir. Os serviços de IA que usamos têm limites diários, por isso algumas lições podem demorar ou falhar em alturas de muito uso.</P>

      <H2>9. Responsabilidade</H2>
      <P>Oferecemos o Mivvi tal como está. Na medida permitida pela lei, não somos responsáveis por prejuízos que resultem de erros nas lições, de falhas da app ou do comportamento de outros utilizadores. Nada nestes termos limita os direitos que a lei portuguesa e europeia te garantem como consumidor.</P>

      <H2>10. Terminar</H2>
      <P>Podes deixar de usar o Mivvi a qualquer momento. Em Conta e privacidade podes descarregar e apagar os teus dados deste dispositivo; para apagar também a conta, escreve-nos. Podemos suspender ou terminar uma conta que não cumpra estes termos.</P>

      <H2>11. Alterações a estes termos</H2>
      <P>Podemos atualizar estes termos quando a app mudar. Se a mudança for importante, avisamos-te na app antes de ela contar. A versão em vigor é sempre a que está nesta página, com a data indicada no topo.</P>

      <H2>12. Lei aplicável e contacto</H2>
      <P>Estes termos regem-se pela lei portuguesa. Se tiveres um problema, fala connosco primeiro, em <Mail />; tentamos sempre resolver as coisas a bem. Também podes recorrer aos meios de resolução alternativa de litígios de consumo ou aos tribunais portugueses.</P>
    </LegalPage>
  )
}
