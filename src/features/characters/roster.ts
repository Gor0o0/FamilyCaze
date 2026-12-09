const art = '/assets/desktop-art/'
export const playableCharacters = [
  { id: 'goro-rey', name: 'Goro Rey', portrait: art + 'profileAvatar.jpg' },
  { id: 'velvet', name: 'Velvet', portrait: art + 'character1.jpg' },
  { id: 'milo', name: 'Milo', portrait: art + 'character2.jpg' },
  { id: 'jpwein-01', name: 'Portrait 01', portrait: '/assets/avatars/jpwein/jpwein-01.webp' },
  { id: 'jpwein-02', name: 'Portrait 02', portrait: '/assets/avatars/jpwein/jpwein-02.webp' },
  { id: 'jpwein-03', name: 'Portrait 03', portrait: '/assets/avatars/jpwein/jpwein-03.webp' },
  { id: 'jpwein-04', name: 'Portrait 04', portrait: '/assets/avatars/jpwein/jpwein-04.webp' },
  { id: 'jpwein-05', name: 'Portrait 05', portrait: '/assets/avatars/jpwein/jpwein-05.webp' },
  { id: 'jpwein-06', name: 'Portrait 06', portrait: '/assets/avatars/jpwein/jpwein-06.webp' },
  { id: 'jpwein-07', name: 'Portrait 07', portrait: '/assets/avatars/jpwein/jpwein-07.webp' },
  { id: 'jpwein-08', name: 'Portrait 08', portrait: '/assets/avatars/jpwein/jpwein-08.webp' },
  { id: 'jpwein-09', name: 'Portrait 09', portrait: '/assets/avatars/jpwein/jpwein-09.webp' },
] as const


export const isPlayableCharacter = (id:unknown) => playableCharacters.some(character=>character.id===id)
