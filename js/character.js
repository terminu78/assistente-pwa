// Personagem: 3 modos
//  - default: mascote vetorial (SVG) com olhos que piscam e boca animada
//  - single : 1 imagem do usuário, animada por transformações (animação limitada)
//  - poses  : várias imagens (uma por estado) + troca boca aberta/fechada ao falar
// Só usamos transform/opacity nas animações (rodam na GPU, sem travar a página).

export const POSES = [
  { id: 'idle', label: 'Normal', hint: 'parado(a), olhando para a frente' },
  { id: 'talk', label: 'Falando', hint: 'boca aberta' },
  { id: 'happy', label: 'Feliz', hint: 'sorrindo, comemorando' },
  { id: 'think', label: 'Pensando', hint: 'mão no queixo, olhando para cima' },
  { id: 'surprise', label: 'Surpreso(a)', hint: 'olhos arregalados' },
  { id: 'sleep', label: 'Dormindo', hint: 'olhos fechados' },
];

const STATES = ['idle', 'talk', 'happy', 'think', 'surprise', 'sleep', 'pet', 'sad', 'eat'];

// SVG estático (sem dados do usuário) — seguro para innerHTML.
const MASCOT_SVG = `
<svg class="mascot" viewBox="0 0 200 200" aria-hidden="true">
  <defs>
    <radialGradient id="mg" cx="40%" cy="32%" r="75%">
      <stop class="s1" offset="0"/>
      <stop class="s2" offset="1"/>
    </radialGradient>
  </defs>
  <g class="m-ant"><line class="m-ant-line" x1="100" y1="38" x2="100" y2="16" stroke-width="5" stroke-linecap="round"/><circle class="m-ant-ball" cx="100" cy="13" r="8"/></g>
  <path class="m-body" d="M100 36c44 0 70 30 70 74 0 44-28 66-70 66S30 154 30 110c0-44 26-74 70-74z" fill="url(#mg)"/>
  <ellipse cx="78" cy="64" rx="16" ry="9" fill="#fff" opacity=".25"/>
  <g class="m-eyes">
    <g class="m-eye-open"><ellipse cx="78" cy="102" rx="10" ry="13" fill="#1b1530"/><ellipse cx="122" cy="102" rx="10" ry="13" fill="#1b1530"/><circle cx="82" cy="97" r="3.5" fill="#fff"/><circle cx="126" cy="97" r="3.5" fill="#fff"/></g>
    <g class="m-eye-happy"><path d="M67 104q11-13 22 0M111 104q11-13 22 0" stroke="#1b1530" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g class="m-eye-closed"><path d="M67 104q11 8 22 0M111 104q11 8 22 0" stroke="#1b1530" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g class="m-eye-wide"><circle cx="78" cy="100" r="14" fill="#fff"/><circle cx="122" cy="100" r="14" fill="#fff"/><circle cx="78" cy="101" r="7" fill="#1b1530"/><circle cx="122" cy="101" r="7" fill="#1b1530"/></g>
  </g>
  <ellipse cx="62" cy="124" rx="10" ry="6" fill="#ff7aa8" opacity=".45"/>
  <ellipse cx="138" cy="124" rx="10" ry="6" fill="#ff7aa8" opacity=".45"/>
  <g class="m-mouths">
    <path class="m-mouth-smile" d="M88 128q12 12 24 0" stroke="#1b1530" stroke-width="5" fill="none" stroke-linecap="round"/>
    <g class="m-mouth-talk"><ellipse cx="100" cy="132" rx="11" ry="9" fill="#1b1530"/><ellipse cx="100" cy="137" rx="6" ry="3.5" fill="#ff6f8f"/></g>
    <path class="m-mouth-big" d="M84 126q16 22 32 0z" fill="#1b1530"/>
    <ellipse class="m-mouth-o" cx="100" cy="134" rx="7" ry="8" fill="#1b1530"/>
    <path class="m-mouth-flat" d="M90 132h20" stroke="#1b1530" stroke-width="5" stroke-linecap="round"/>
  </g>
</svg>`;

export class Character {
  constructor(root) {
    this.root = root;              // #charWrap
    this.state = 'idle';
    this.mode = 'default';
    this.urls = {};                // pose -> objectURL
    this.talkTimer = null;
    this.stateTimer = null;
    this.render();
  }

  // images: { single?: Blob, poses?: { idle: Blob, ... } }
  setImages(mode, images) {
    this.revoke();
    this.mode = mode;
    if (mode === 'single' && images.single) {
      this.urls.idle = URL.createObjectURL(images.single);
    } else if (mode === 'poses' && images.poses) {
      for (const [k, b] of Object.entries(images.poses)) if (b) this.urls[k] = URL.createObjectURL(b);
      if (!this.urls.idle) {
        const first = Object.keys(this.urls)[0];
        if (first) this.urls.idle = this.urls[first];
      }
    }
    if (mode !== 'default' && !this.urls.idle) this.mode = 'default';
    this.render();
  }

  revoke() {
    const seen = new Set();
    for (const u of Object.values(this.urls)) if (!seen.has(u)) { seen.add(u); URL.revokeObjectURL(u); }
    this.urls = {};
  }

  render() {
    this.root.replaceChildren();
    this.root.dataset.mode = this.mode;
    const body = document.createElement('div');
    body.className = 'char-body';
    if (this.mode === 'default') {
      this.img = null;
      body.innerHTML = MASCOT_SVG;
    } else {
      this.img = document.createElement('img');
      this.img.alt = '';
      this.img.decoding = 'async';
      this.img.draggable = false;
      this.img.src = this.urls.idle;
      body.append(this.img);
    }
    const shadow = document.createElement('div');
    shadow.className = 'char-shadow';
    const zzz = document.createElement('div');
    zzz.className = 'zzz';
    zzz.textContent = 'z Z z';
    this.root.append(shadow, body, zzz);
    this.body = body;
    this.onRender?.(body); // camada de roupinhas (jogo)
    this.apply();
  }

  poseUrl(s) {
    if (this.mode !== 'poses') return this.urls.idle;
    const map = { pet: 'happy', eat: 'happy', sad: 'idle' };
    return this.urls[s] || this.urls[map[s]] || this.urls.idle;
  }

  apply() {
    for (const s of STATES) this.root.classList.toggle('st-' + s, s === this.state);
    clearInterval(this.talkTimer);
    this.talkTimer = null;
    if (this.img) {
      this.img.src = this.poseUrl(this.state);
      // Falando com poses: alterna boca aberta/fechada
      if (this.state === 'talk' && this.mode === 'poses' && this.urls.talk) {
        let open = true;
        this.talkTimer = setInterval(() => {
          open = !open;
          this.img.src = open ? this.urls.talk : this.urls.idle;
        }, 170);
      }
    }
  }

  set(state, holdMs = 0, after = 'idle') {
    if (!STATES.includes(state)) state = 'idle';
    clearTimeout(this.stateTimer);
    if (state !== this.state) {
      this.state = state;
      this.apply();
    }
    if (holdMs > 0) this.stateTimer = setTimeout(() => this.set(after), holdMs);
  }

  // Pausa os timers quando o app sai da tela (economia de bateria)
  pause() { clearInterval(this.talkTimer); this.talkTimer = null; }
  resume() { this.apply(); }
}
