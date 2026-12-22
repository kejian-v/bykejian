import {media} from '../lib/model.mjs'
import './reader.css'
export default function Reader({item}) {
  const album = item.kind === 'album'
  function render(p,first=false) {
    return <figure key={p.id}>
      <a href={media(p.id)} target="_blank" rel="noreferrer">
        <img src={media(p.id)} loading={first?'eager':'lazy'} alt={p.caption || item.title}/>
      </a>
      {p.caption && <figcaption>{p.caption}</figcaption>}
    </figure>
  }
  return <article className="reading">
    <header><small>{album ? 'PHOTOGRAPHY' : 'JOURNAL'}　/　{item.date}</small>
      <h1>{item.title || '未命名'}</h1>{item.place && <span>{item.place}</span>}
    </header>
    {item.photos[0] && render(item.photos[0],true)}
    {item.body && <div className="prose">{item.body}</div>}
    <div className={album?'prints':''}>{item.photos.slice(1).map(p=>render(p))}</div>
  </article>
}
