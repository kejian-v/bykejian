import './style.css';
import {published} from '../lib/studio'
import {media} from '../lib/model.mjs'
export const dynamic = 'force-dynamic'


const stories = [
  {
    title: 'TOKYO',
    date: 'OCT 2026',
    subtitle: 'A city of contrasts',
    image: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1400&q=85'
  },
  {
    title: 'MT. FUJI',
    date: 'OCT 2026',
    subtitle: 'Closer to the clouds',
    image: 'https://images.unsplash.com/photo-1490806843957-31f4c9a91c65?auto=format&fit=crop&w=1400&q=85'
  },
  {
    title: 'ARANYA · GUANGZHOU',
    date: 'SEP 2026',
    subtitle: 'A weekend escape',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85'
  },
  {
    title: 'SHENZHEN',
    date: 'DAILY',
    subtitle: 'Moments in between',
    image: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1400&q=85'
  }
];

const galleries = [
  ['CITY', 'Architecture / Street', 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=900&q=85'],
  ['TRAVEL', 'Places / Landscapes', 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=85'],
  ['MOMENTS', 'Daily Life', 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=900&q=85'],
  ['NIGHT', 'Low Light / Atmosphere', 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=85'],
  ['PORTRAIT', 'People / Emotion', 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=900&q=85'],
];

export default async function Home() {
  const {live,hero} = await published()
  const cover = live.find(x => x.id === hero)
  const posts = live.filter(x => x.kind === 'post')
  const albums = live.filter(x => x.kind === 'album')
  const picks = live.filter(x => x.featured)
  const highlights = [...picks,...posts.filter(x => !x.featured)].slice(0,4)
  const route = item => '/journal/' + item.id
  return (
    <main>
      <section className="hero" id="home">
        <div className="hero-bg" style={cover ? {backgroundImage:"url("+media(cover.photos[0].id)+")"} : undefined} />
        <div className="hero-shade" />
        <header className="nav shell">
          <a className="brand" href="#home">BY KEJIAN</a>
          <nav className="nav-links">
            <a href="#home">HOME</a>
            <a href="#photography">PHOTOGRAPHY</a>
            <a href="#travel">TRAVEL</a>
            <a href="#journal">JOURNAL</a>
            <a href="#about">ABOUT</a>
          </nav>
          <div className="socials">
            <span>◎</span><span>▶</span><span>⌕</span>
          </div>
        </header>

        <div className="hero-copy shell">
          <p className="eyebrow">PHOTOGRAPHY · TRAVEL · JOURNAL</p>
          <h1>BY KEJIAN</h1>
          <p className="tagline">Stories from places I’ve been.</p>
          <a className="outline-btn" href="#travel">EXPLORE <span>→</span></a>
        </div>

        <div className="hero-meta shell">
          <span>{cover ? 'COVER' : '01 / 05'}</span>
          {cover ? <a href={route(cover)}>{cover.title}<br/>{cover.place} · {cover.date}</a> : <span>Mt. Fuji<br/>Japan, 2026</span>}
        </div>
      </section>

      <section className="section shell" id="travel">
        <div className="section-head">
          <h2>FEATURED STORIES</h2>
          <a href="#journal">VIEW ALL →</a>
        </div>
        <div className="stories-grid">
          {highlights.length ? highlights.map(item => (
            <a className="story-card" key={item.id} href={route(item)}>
              {item.photos.length > 0 && <img src={media(item.photos[0].id)} alt={item.title}/>}
              <div className="story-overlay"/>
              <div className="story-copy"><h3>{item.title}</h3><p className="date">{item.date}</p><p className="story-sub">{item.place}</p></div>
              <span className="arrow">→</span>
            </a>
          )) : stories.map((s) => (
            <article className="story-card" key={s.title}>
              <img src={s.image} alt={s.title}/>
              <div className="story-overlay" />
              <div className="story-copy">
                <h3>{s.title}</h3>
                <p className="date">{s.date}</p>
                <p className="story-sub">{s.subtitle}</p>
              </div>
              <span className="arrow">→</span>
            </article>
          ))}
        </div>
      </section>

      <section className="section shell" id="photography">
        <div className="section-head">
          <h2>PHOTOGRAPHY</h2>
          <a href="#photography">EXPLORE GALLERIES →</a>
        </div>
        <div className="gallery-grid">
          {albums.length ? albums.map(item => (
            <a className="gallery-card" key={item.id} href={route(item)}>
              <img loading="lazy" src={media(item.photos[0].id)} alt={item.title}/>
              <h3>{item.title}</h3><p>{item.place} · {item.photos.length} photos</p>
            </a>
          )) : galleries.map(([title, sub, image]) => (
            <article className="gallery-card" key={title}>
              <img src={image} alt={title}/>
              <h3>{title}</h3>
              <p>{sub}</p>
            </article>
          ))}
        </div>
      </section>

      {live.length > 0 && <section id="journal" className="section shell">
        <div className="section-head"><h2>JOURNAL</h2><a href="#home">BACK TO TOP ↑</a></div>
        {live.map(x => <a key={x.id} className="journal-row" href={route(x)}>
          <time>{x.date}</time><strong>{x.title}</strong><span>{x.kind === 'album' ? 'ALBUM' : x.place} ↗</span>
        </a>)}
      </section>}
      <section className="manifesto" id={live.length ? undefined : 'journal'}>
        <div className="manifesto-copy">
          <h2>A CALMER<br/>WAY TO SEE<br/>THE WORLD.</h2>
          <p>TRAVEL FURTHER&nbsp;&nbsp; / &nbsp;&nbsp;SHOOT DEEPER&nbsp;&nbsp; / &nbsp;&nbsp;LIVE BRIGHTER</p>
        </div>
        <div className="manifesto-image">
          <img src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1400&q=85" alt="Quiet travel moment"/>
        </div>
        <div className="signature-panel" id="about">
          <div className="signature">Kejian</div>
          <p>PHOTOGRAPHY<br/>TRAVEL<br/>JOURNAL</p>
        </div>
      </section>

      <footer>
        <div className="shell footer-inner">
          <div>
            <strong>BY KEJIAN</strong> <a className="studio-link" href="/admin">创作室</a>
            <p>© 2026 BY KEJIAN. ALL RIGHTS RESERVED.</p>
          </div>
          <nav>
            <a href="#home">HOME</a>
            <a href="#photography">PHOTOGRAPHY</a>
            <a href="#travel">TRAVEL</a>
            <a href="#journal">JOURNAL</a>
            <a href="#about">ABOUT</a>
          </nav>
          <div className="footer-icons"><a href="#home">↑</a></div>
        </div>
      </footer>
    </main>
  );
}
