const mahjongDiscards = [
  {face:'一', mark:'萬', name:'Один символ'}, {face:'●●', mark:'', name:'Два круга'},
  {face:'東', mark:'', name:'Восток'}, {face:'三', mark:'萬', name:'Три символа'},
  {face:'發', mark:'', name:'Зелёный дракон'}, {face:'白', mark:'', name:'Белый дракон'},
]

export function MahjongDiscards({count}: {count:number}) {
  return <div className="spect-tiles" aria-label="Сброшенные кости">{mahjongDiscards.slice(0,count).map(tile =>
    <span key={tile.name} role="img" aria-label={tile.name}><b>{tile.face}</b>{tile.mark && <small>{tile.mark}</small>}</span>
  )}</div>
}
