// Temporary alpha allowance; store ownership and past spending remain intact.
export const starterCoins=1_000_000

export const shopCatalog=[
  {id:'neon-noir',name:'Neon Noir',kind:'frame',theme:'Neon',price:1800,description:'Cyan edges with a deep violet glow for your avatar.',art:'/assets/shop/neon-noir.svg'},
  {id:'amber-arcade',name:'Amber Arcade',kind:'frame',theme:'Arcade',price:2600,description:'Amber corners and a warm copper finish for your avatar.',art:'/assets/shop/amber-arcade.svg'},
  {id:'emerald-club',name:'Emerald Club',kind:'frame',theme:'Club',price:4200,description:'Emerald enamel and bright metal trim for your avatar.',art:'/assets/shop/emerald-club.svg'},
  {id:'after-hours',name:'After Hours',kind:'banner',theme:'Night',price:3400,description:'A violet skyline after closing time. Appears behind your About Me panel.',art:'/assets/shop/after-hours.svg'},
  {id:'rose-frequency',name:'Rose Frequency',kind:'banner',theme:'Signal',price:4600,description:'An old broadcast in rose and gold. Appears behind your About Me panel.',art:'/assets/shop/rose-frequency.svg'},
] as const
export type ShopItem=typeof shopCatalog[number]
export const findShopItem=(id:unknown)=>shopCatalog.find(item=>item.id===id)
export type Wallet={coins:number;owned:string[];frame:string|null;banner:string|null}
export type ShopAction={action:'buy'|'frame'|'banner';id:string|null}
export const emptyWallet=():Wallet=>({coins:starterCoins,owned:[],frame:null,banner:null})
export const formatCoins=(coins:number)=>new Intl.NumberFormat('en-US').format(coins)
