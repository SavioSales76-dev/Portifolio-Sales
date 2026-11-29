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
/** Lista de imagens do case de um projeto, na ordem do nome do arquivo (01-, 02-…) */
function caseImages(id, alts) {
  const big = Object.keys(caseFiles).filter((k) => k.includes(`/${id}/`) && k.endsWith('-1920.webp')).sort()
  return big.map((k, i) => ({
    src: caseFiles[k],
    srcset: `${caseFiles[k.replace('-1920', '-960')]} 960w, ${caseFiles[k]} 1920w`,
    ratio: 16 / 9,
    alt: alts[i] || '',
  }))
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
    title: 'Rastro — identidade visual', // pendente: descrição definitiva
    tools: ['Identidade visual', 'Logo'], // pendente: ferramentas/tags definitivas
    shape: 'quadrants', // provisório: shape-tema ainda não definido
    gradient: 'rastro',
    caseUrl: null,
    media: {
      type: 'logo',
      background: '#0b0f05',
      logo: rastroLogo,
      alt: 'Logotipo da Rastro',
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
    caseUrl: null,
    media: {
      type: 'logo',
      background: '#17181a',
      logo: pressetsLogo,
      alt: 'Logotipo Sales, em pincel, da loja Pressets',
    },
  },
]
