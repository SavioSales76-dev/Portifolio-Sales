// Dados do site. Pendência (CONTEXTO.md §7): trocar pelos contatos reais.
export const CONTACT = {
  email: 'seu@email.com',
  whatsapp: '+55 (00) 00000-0000',
  instagram: 'https://instagram.com/',
  instagramHandle: '@seu.instagram',
  agenda: 'Disponível em 2027',
}

// Link do WhatsApp a partir do número exibido (só dígitos, com DDI).
export const whatsappUrl = (n = CONTACT.whatsapp) => `https://wa.me/${n.replace(/\D/g, '')}`

// Canais da seção de Contato (Figma "Contato — redesenho"): uma linha por canal.
// type 'copy' = o clique copia o valor (e-mail); 'link' = abre em nova aba.
export const CHANNELS = [
  { id: 'email', label: 'E-mail', value: CONTACT.email, caption: 'Projetos e orçamentos', type: 'copy', href: `mailto:${CONTACT.email}` },
  { id: 'whatsapp', label: 'WhatsApp', value: CONTACT.whatsapp, caption: 'Conversa rápida', type: 'link', href: whatsappUrl() },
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
