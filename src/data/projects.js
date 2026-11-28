// Projetos do carrossel (Figma "Projetos — showcase (imagens estáticas)", 49:103).
// media.type:
//   'logo'  → fundo na cor da marca + logo em SVG centralizado (variante Tipo=Logo)
//   'image' → a imagem ocupa o card inteiro (variante Tipo=Imagem)
// shape/gradient = shape-tema do título (shapes.gallery), ao lado do nome do projeto.
import resilienceLogo from '@/assets/projects/resilience-logo.svg'
import rastroLogo from '@/assets/projects/rastro-logo.svg'
import pressetsLogo from '@/assets/projects/pressets-logo.svg'
import lutra1920 from '@/assets/projects/lutra-cover-1920.webp'
import lutra960 from '@/assets/projects/lutra-cover-960.webp'

export const PROJECTS = [
  {
    id: 'resilience',
    name: 'Resilience',
    title: 'Resilience — identidade visual',
    tools: ['Identidade visual', 'Logo', 'Branding'],
    shape: 'csquare',
    gradient: 'resilience',
    caseUrl: null, // pendente: página do case
    media: {
      type: 'logo',
      background: '#3d3bf3',
      logo: resilienceLogo,
      alt: 'Logotipo da Resilience',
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
