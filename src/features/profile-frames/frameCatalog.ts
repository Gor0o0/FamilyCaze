export const profileFrames = [
  {id:'burgundy-gold',name:'Burgundy & Gold',theme:'Classic',description:'Warm gold corners over the classic burgundy window trim.',art:'/assets/profile-frames/burgundy-gold.svg'},
  {id:'winter-frost',name:'Winter Frost',theme:'Winter',description:'Icy blue trim with a little frost in the corners.',art:'/assets/profile-frames/winter-frost.svg'},
  {id:'royal-velvet',name:'Royal Velvet',theme:'Premium style',description:'Plum enamel and a small crown. No subscription required.',art:'/assets/profile-frames/royal-velvet.svg'},
] as const

export type ProfileFrame = typeof profileFrames[number]
export type ProfileFrameId = ProfileFrame['id']
export const profileFrameStorageKey='caze-profile-frame-v1'
export const getProfileFrame=(id:string|null|undefined)=>profileFrames.find(frame=>frame.id===id)??null

export function findProfileFrames(query:string) {
  const tokens=query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean)
  return profileFrames.filter(frame=>{
    const haystack=`${frame.name} ${frame.theme}`.toLocaleLowerCase()
    return tokens.every(token=>haystack.includes(token))
  })
}
