// Dados do site: contatos reais do Sávio.
export const CONTACT = {
  email: 'saviosales.web@gmail.com',
  // Link de mensagem do WhatsApp Business (não expõe o número): na tela aparece o texto abaixo
  whatsapp: 'https://wa.me/message/KG34Z6W3WVTZA1',
  whatsappText: 'Mandar mensagem',
  instagram: 'https://www.instagram.com/savio.sales_/',
  instagramHandle: '@savio.sales_',
  agenda: 'Disponível em 2027',
}

// Canais da seção de Contato (Figma "Contato — redesenho"): uma linha por canal.
// type 'copy' = o clique copia o valor (e-mail); 'link' = abre em nova aba.
export const CHANNELS = [
  { id: 'email', label: 'E-mail', value: CONTACT.email, caption: 'Projetos e orçamentos', type: 'copy', href: `mailto:${CONTACT.email}` },
  { id: 'whatsapp', label: 'WhatsApp', value: CONTACT.whatsappText, caption: 'Conversa rápida', type: 'link', href: CONTACT.whatsapp },
  { id: 'instagram', label: 'Instagram', value: CONTACT.instagramHandle, caption: 'Bastidores e processo', type: 'link', href: CONTACT.instagram },
]

// Links do menu — cada um com o próprio shape no hover (nota "hover dos links" no Figma).
// Contato: quadrantes, provisório (ainda "a definir" no design).
export const NAV = [
  { label: 'Home', href: '#home', shape: 'flower' },
  { label: 'Sobre', href: '#sobre', shape: 'arcsS' },
  { label: 'Projetos', href: '#projetos', shape: 'target' },
  { label: 'Contato', href: '#contato', shape: 'quadrants' },
]
