// Projetos do carrossel (Figma "Projetos — showcase (imagens estáticas)", 49:103).
// media.type:
//   'logo'  → fundo na cor da marca + logo em SVG centralizado (variante Tipo=Logo)
//   'image' → a imagem ocupa o card inteiro (variante Tipo=Imagem)
// shape/gradient = shape-tema do título (shapes.gallery), ao lado do nome do projeto.
import resilienceLogo from '@/assets/projects/resilience-logo.svg'
import rastroLogo from '@/assets/projects/rastro-logo.svg'
import pressetsLogo from '@/assets/projects/pressets-logo.svg'
import lutra1920 from '@/assets/projects/lutra-cover-1920.webp'

// Imagens dos cases: src/assets/projects/<id>/NN-nome-{960,1920}.webp (exportadas do Figma do projeto)
const caseFiles = import.meta.glob('@/assets/projects/*/*.webp', { eager: true, import: 'default' })
/**
 * Lista de imagens do case de um projeto, na ordem do nome do arquivo (01-, 02-…).
 * Cada item de `alts` é o texto alternativo, ou `{ alt, ratio }` quando a imagem não é 16:9.
 */
function caseImages(id, alts) {
  const big = Object.keys(caseFiles).filter((k) => k.includes(`/${id}/`) && k.endsWith('-1920.webp')).sort()
  return big.map((k, i) => {
    const item = typeof alts[i] === 'object' ? alts[i] : { alt: alts[i] }
    return {
      src: caseFiles[k],
      srcset: `${caseFiles[k.replace('-1920', '-960')]} 960w, ${caseFiles[k]} 1920w`,
      ratio: item.ratio || 16 / 9,
      alt: item.alt || '',
    }
  })
}
import lutra960 from '@/assets/projects/lutra-cover-960.webp'

export const PROJECTS = [
  {
    id: 'resilience',
    name: 'Resilience',
    title: 'Resilience — identidade visual',
    tools: ['Identidade visual', 'Logo', 'Branding'],
    shape: 'csquare',
    gradient: 'resilience',
    caseUrl: '/projetos/resilience',
    media: {
      type: 'logo',
      background: '#3d3bf3',
      logo: resilienceLogo,
      alt: 'Logotipo da Resilience',
    },
    // Página do case (/projetos/resilience). Textos provisórios, a partir da apresentação da marca.
    case: {
      description: 'Identidade visual para uma agência de marketing focada em redes sociais de pequenas e médias empresas. A marca parte da ideia de resiliência — se adaptar e voltar mais forte — num símbolo de escudo e um azul próprio, consistente em todos os pontos de contato.',
      year: '2026',
      role: 'Identidade visual',
      deliverables: 'Logo, manual de marca, avatares e favicon',
      url: null, // site ao vivo, quando houver
      images: caseImages('resilience', [
        'Capa da apresentação da identidade visual da Resilience',
        'O símbolo da Resilience: um escudo em duas partes',
        'Construção do logotipo, com as medidas do símbolo e do nome',
        'Versões do logotipo: horizontal, com descritor, vertical e símbolo',
        'Aplicações de cor do logotipo sobre claro, escuro e azul',
        'Paleta de cores da marca',
        'Tipografia da marca',
        'Grafismos de apoio criados a partir do símbolo',
      ]),
    },
  },
  {
    id: 'rastro',
    name: 'Rastro',
    title: 'Rastro — marca e sistema',
    tools: ['Identidade visual', 'UI design', 'Design system'],
    shape: 'quadrants', // provisório: shape-tema ainda não definido
    gradient: 'rastro',
    caseUrl: '/projetos/rastro',
    media: {
      type: 'logo',
      background: '#0b0f05',
      logo: rastroLogo,
      alt: 'Logotipo da Rastro',
    },
    // Página do case (/projetos/rastro). Textos provisórios, a partir do guia de estilo e das telas no Figma.
    // Slides do guia em 16:9; telas do sistema em 16:10 (1440×900 no Figma).
    case: {
      description: 'Marca e interface de um sistema de gestão documental: cada documento com histórico, responsável e prazo. O símbolo é um documento no centro, cercado pelo que o organiza; o lima elétrico sobre o preto-oliva dá identidade, e as cores de estado deixam claro o que está em dia, perto de vencer ou vencido.',
      year: '2026',
      role: 'Identidade visual e UI design',
      deliverables: 'Logo, guia de estilo, telas do sistema (desktop, tablet e mobile), landing page e e-mails',
      url: null, // site ao vivo, quando houver
      images: caseImages('rastro', [
        'Capa do guia de estilo da Rastro: logotipo em lima sobre fundo verde-escuro',
        'O símbolo da Rastro: um documento no centro, cercado pelas áreas que o organizam',
        'Paleta de marca: lima elétrico, lima claro, lima pálido, preto-oliva e verde profundo',
        'Tipografia da marca: Bricolage Grotesque em quatro pesos',
        { alt: 'Dashboard do sistema com totais do acervo, vencimentos próximos e atividade recente', ratio: 16 / 10 },
        { alt: 'Acervo: árvore de pastas e lista de documentos com a situação de cada um', ratio: 16 / 10 },
        { alt: 'Detalhe de um documento: dados, validade, prazo de guarda e arquivo atual', ratio: 16 / 10 },
        { alt: 'Painel de validade com documentos em dia, a vencer e vencidos', ratio: 16 / 10 },
      ]),
    },
  },
  {
    id: 'lutra',
    name: 'Lutra',
    title: 'Lutra — marca e site',
    tools: ['Marca', 'Site', 'E-commerce'],
    shape: 'halfmoons',
    gradient: 'lutra',
    caseUrl: null,
    media: {
      type: 'image',
      src: lutra1920,
      srcset: `${lutra960} 960w, ${lutra1920} 1920w`,
      alt: 'Capa da Lutra: campo dourado ao pôr do sol com o nome Lutra em serifa',
    },
  },
  {
    id: 'pressets',
    name: 'Pressets',
    title: 'Pressets — loja de presets de guitarra',
    tools: ['Identidade visual', 'Site', 'E-commerce'],
    shape: 'arcsS',
    gradient: 'pressets',
    caseUrl: '/projetos/pressets',
    media: {
      type: 'logo',
      background: '#17181a',
      logo: pressetsLogo,
      alt: 'Logotipo Sales, em pincel, da loja Pressets',
    },
    // Página do case (/projetos/pressets). Textos provisórios, a partir do guia da marca e do protótipo da loja.
    case: {
      description: 'Marca e loja de presets de guitarra prontos para pedaleira. A identidade nasce de uma assinatura escrita à mão, rápida e firme como a palheta atacando a corda, e vai do site às embalagens dos acessórios: fundo escuro de palco, laranja só nos destaques e uma compra direta, do preset ao download.',
      year: '2026',
      role: 'Identidade visual e web design',
      deliverables: 'Logo, guia de marca, embalagens, site da loja (desktop, tablet e mobile) e painel admin',
      url: null, // site ao vivo, quando houver
      images: caseImages('pressets', [
        'Capa do guia da marca Sales: a assinatura em prata sobre fundo escuro',
        'O logotipo: a assinatura caligráfica Sales',
        'Versões da marca: positiva, negativa, metálica e sobre laranja',
        'Paleta de cores: Ink, Cream, Navy e Orange',
        'Embalagens dos acessórios: palhetas e correia com a assinatura em prata',
        'A marca no equipamento: case de pedaleira, fretwrap e capotraste',
        'Home da loja: Chega de brigar com o knob',
        'Página de um preset, com plataformas, preço e compra',
      ]),
    },
  },
]
