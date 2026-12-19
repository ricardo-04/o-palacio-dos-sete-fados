# O Palácio dos Sete Fados · *The Palace of Seven Fates*

<p align="center">
  <img src="./public/art/poster.jpg" alt="O Palácio dos Sete Fados — Key Art Poster" width="380" />
</p>

<p align="center">
  <strong>Jogo 3D de Fuga e Mistério Gótico em Primeira Pessoa (Three.js + TypeScript)</strong><br />
  <em>First-Person 3D Atmospheric Escape-Mystery &amp; Portuguese Folklore Horror (Three.js + TypeScript)</em>
</p>

<p align="center">
  <a href="https://ricardo-04.github.io/o-palacio-dos-sete-fados/"><strong>🎮 Jogar no Browser · Play Live on GitHub Pages</strong></a>
</p>

---

## 🇵🇹 Sinopse & Enredo *(Véspera de São João, 23 de Junho de 1884)*

Convocado por uma carta selada a lacre carmesim com o brasão dos Vasconcelos, o jovem etnógrafo lisboeta **Dr. Duarte Álvares** chega ao nevoento **Palácio de Val-da-Névoa**, na Serra de Sintra, para catalogar o espólio folclórico do falecido 3.º Visconde. Assim que atravessa o portão de ferro forjado, a névoa do solstício encerra o palácio — e os mecanismos oitocentistas e entidades do folclore português despertam.

Este protótipo jogável (**Marco 2 — 7 Espaços Interligados**) dá vida à **Biblioteca**, ao **Gabinete de Curiosidades**, à secreta **Escada de Serviço**, ao **Saguão Principal** (com o *Signo-Saimão* e o *Portão Nobre*), ao **Salão de Baile (Sala dos Espelhos)** com o *Piano Erard*, e ao **Subsolo** (**Adega Abobadada** e **Cisterna Subterrânea**), com texturas PBR procedurais de azulejos *Viúva Lamego*, *pedra lioz*, madeira *pau-santo*, inspeção 3D de artefactos, áudio Web Audio procedural (com *Guitarra Portuguesa* sintetizada) e comutação instantânea **PT-PT / EN**.

### 🇬🇧 Premise & Overview *(St. John's Eve, June 23, 1884)*

Summoned by a crimson wax-sealed letter bearing the Vasconcelos crest, young Lisbon ethnographer **Dr. Duarte Álvares** arrives at mist-shrouded **Palácio de Val-da-Névoa** in the Sintra hills to catalog the late 3rd Viscount's folklore estate. Stepping inside on St. John's Eve seals the gates in solstice mist, awakening 19th-century architectural mechanisms and entities rooted in authentic Portuguese mythology.

This playable prototype (**Milestone 2 — 7 Interconnected Spaces**) brings to life the **Biblioteca**, **Gabinete de Curiosidades**, hidden **Escada de Serviço**, **Grand Saguão** (*Signo-Saimão* & *Portão Nobre*), **Salão de Baile** (*Erard Grand Piano* & gilded *Tremó* mirrors), and subterranean **Adega** & **Cisterna**, built with procedural Canvas2D PBR *azulejo* & *lioz* limestone textures, isolated 3D artefact inspection, synthesized Web Audio foley & *Guitarra Portuguesa* ambience, and live **PT-PT / EN** language switching.

---

## 🕯️ Entidades do Folclore Português · *Portuguese Folklore Entities*

| Entidade · *Entity* | Origem · *Folklore Root* | Papel & Contramedida · *Role & Counterplay* |
| :--- | :--- | :--- |
| **O Fradinho da Mão Furada** *(Ativo — Biblioteca & Gabinete)* | *Diabinho da Mão Furada / Trasgo* | Escoa-se por fechaduras destapadas e sabota mecanismos. Vede fechaduras com **Selo de Cera**, espalhe **Sal Grosso** (ciclo infinito de contagem pela mão furada!) ou ofereça **Migas com Vinho do Porto** na lareira para obter a **Marca III**. |
| **A Coca de Val-da-Névoa** *(Ativa — Adega Abobadada)* | *Festa da Coca (Monção)* | Dragão processional articulado de lona e arcos de castanheiro. Alinhe o **Espelho Ótico**, atordoe-a com o **Sino de São Jorge** e acione a **Lança de São Jorge** para conquistar a **Marca I**. |
| **A Moura Encantada ("Zuleica")** *(Ativa — Salão & Cisterna)* | *Cisterna de Silves · Noite de São João* | Cubra os espelhos *tremó*, evite o **Ouro Falso** e ofereça o **Pente de Ouro Verdadeiro + Alecrim** no rebordo da Cisterna para receber a **Marca II**. |
| **O Lobisomem — Dom Afonso** | *O Sétimo Filho (Correr o Fado)* | Feche os **Cortinados de Veludo** para cortar o luar de Sintra. *(Bestiário)* |
| **A Procissão das Almas ("A Companha")** | *Santa Companha (Minho)* | Apague o candeeiro de azeite e proteja-se com o **Amuleto Signo-Saimão**. *(Bestiário)* |

---

## 🎮 Controlos · *Controls*

| Tecla · *Key* | Ação (PT-PT) | Action (EN) |
| :--- | :--- | :--- |
| `W A S D` / Setas | Mover | Move |
| `Shift` | Correr | Sprint |
| `Ctrl` / `C` | Agachar | Crouch |
| `E` / Clique Esquerdo | Interagir / Rodar / Deslizar | Interact / Rotate / Slide |
| `F` / Roda do Rato | Intensidade do Candeeiro (`R` = Clarão) | Oil Lantern Wick (`R` = Flare) |
| `1–4` / `Q` | Usar Ferramentas Folclóricas (*Sal Grosso*, etc.) | Use Quick-Slot Folklore Tools |
| `I` / `Tab` | Inventário & Combinação de Artefactos | Inventory & Item Crafting |
| `J` | Códice do Palácio (*Cartas, Bestiário, Planta*) | Palace Codex (*Letters, Bestiary, Blueprint*) |
| `Esc` | Pausa / Definições (`Continuar`, `Página Principal`, `Cursor Livre`) | Pause / Settings (`Resume`, `Main Menu (Home)`, `Free Cursor`) |

> **Acessibilidade / Accessibility:** Suporta modo **Cursor Livre** (arrastar com botão direito para rodar a câmara), redução de cintilação, desativação de oscilação ao caminhar e **Radar Direcional de Áudio** para avisos do Fradinho.

---

## 🛠️ Executar Localmente · *Run Locally*

Requisitos / Requirements: **Node.js 20+**

```bash
npm install
npm run dev
```

Para compilar a versão de produção / Build for production:

```bash
npm run build
npm run preview
```

---

## 🚀 Publicação no GitHub Pages · *GitHub Pages Deployment*

**Live Demo:** <https://ricardo-04.github.io/o-palacio-dos-sete-fados/>

Este repositório inclui o workflow automático [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) configurado com `base: './'` no Vite.
Ao fazer push para a branch `main` (com **Settings → Pages → Source: GitHub Actions** ativo no repositório), o jogo fica automaticamente publicado e jogável diretamente no browser!

---

## 🧱 Stack Técnica · *Tech Stack*

- **Three.js (WebGL2)** + **TypeScript 5** + **Vite 6**
- **Zustand (vanilla store)** para estado reativo desacoplado do ciclo `requestAnimationFrame`
- **Canvas2D PBR Procedural** (*azulejos* `MeshPhysicalMaterial` com `clearcoat`, *lioz*, *pau-santo*, *estuque* dourado)
- **Web Audio API Procedural** (síntese de foley, vento de Sintra e *Guitarra Portuguesa* sem ficheiros externos)
