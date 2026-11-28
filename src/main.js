import './styles.css';

document.querySelector('#app').innerHTML = `
  <header class="topbar">
    <a class="brand" href="/" aria-label="ResQnet home">
      <span class="brand-mark">R</span>
      <span>ResQnet</span>
    </a>
    <nav aria-label="Main navigation">
      <a href="#resources">Resources</a>
      <a href="#alerts">Alerts</a>
      <a href="#about">About</a>
    </nav>
  </header>

  <main>
    <section class="hero" id="about">
      <div>
        <p class="eyebrow">Offline-first emergency network</p>
        <h1>Find help. Share resources. Stay connected.</h1>
        <p class="intro">
          A simple starting point for disaster information and community resource management.
        </p>
        <div class="actions">
          <a class="button primary" href="#resources">Find resources</a>
          <a class="button secondary" href="#alerts">View alerts</a>
        </div>
      </div>
      <aside class="status-card" aria-label="Network status">
        <span class="status-dot"></span>
        <div>
          <strong>Network ready</strong>
          <small>Local information available</small>
        </div>
      </aside>
    </section>

    <section class="sections" id="resources">
      <article>
        <p class="section-number">01</p>
        <h2>Resources</h2>
        <p>Locate nearby shelters, supplies, medical support, and volunteer teams.</p>
      </article>
      <article id="alerts">
        <p class="section-number">02</p>
        <h2>Alerts</h2>
        <p>Receive and share urgent, location-based disaster updates.</p>
      </article>
      <article>
        <p class="section-number">03</p>
        <h2>Offline access</h2>
        <p>Keep essential information available even when connectivity drops.</p>
      </article>
    </section>
  </main>
`;
