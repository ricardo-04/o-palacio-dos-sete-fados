import type { BilingualText, Language } from '../types';

export const TRANSLATIONS: Record<string, BilingualText> = {
  // Title & Core Branding
  'game.title': {
    pt: 'O Palácio dos Sete Fados',
    en: 'The Palace of Seven Fates',
  },
  'game.subtitle': {
    pt: 'Véspera de São João, 1884 · Palácio de Val-da-Névoa, Sintra',
    en: "St. John's Eve, 1884 · Palácio de Val-da-Névoa, Sintra",
  },
  'game.slice_tag': {
    pt: 'Marco 2 — Biblioteca, Saguão, Salão de Baile, Adega & Cisterna',
    en: 'Milestone 2 — Library, Saguão, Ballroom, Adega & Cistern',
  },
  'game.premise': {
    pt: 'Convocado como etnógrafo na Véspera de São João, o Dr. Duarte Álvares fica encerrado no Palácio de Val-da-Névoa. Percorra o Andar Nobre e o Subsolo, enfrente O Fradinho, A Coca e A Moura Encantada, e reúna as 3 Marcas no Signo-Saimão do Saguão para abrir o Portão Nobre antes do amanhecer.',
    en: "Summoned as an ethnographer on St. John's Eve, Dr. Duarte Álvares is sealed inside Palácio de Val-da-Névoa. Traverse the Noble Floor and Subterranean Vaults, outwit O Fradinho, A Coca, and A Moura Encantada, and socket all 3 Wards into the Saguão's Signo-Saimão to unbar the Portão Nobre before dawn.",
  },

  // Buttons & Menus
  'ui.play': { pt: 'Entrar no Palácio', en: 'Enter the Palace' },
  'ui.continue': { pt: 'Continuar Exploração', en: 'Continue Game' },
  'ui.new_game': { pt: 'Novo Jogo', en: 'New Game' },
  'ui.resume': { pt: 'Continuar', en: 'Resume' },
  'ui.return_home': { pt: 'Página Principal', en: 'Main Menu (Home)' },
  'ui.restart': { pt: 'Recomeçar', en: 'Restart' },
  'ui.settings': { pt: 'Definições', en: 'Settings' },
  'ui.close': { pt: 'Fechar', en: 'Close' },
  'ui.inspect_3d': { pt: 'Inspecionar em 3D', en: 'Inspect in 3D' },
  'ui.combine': { pt: 'Combinar', en: 'Combine' },
  'ui.cancel_combine': { pt: 'Cancelar', en: 'Cancel' },
  'ui.use': { pt: 'Usar / Equipar', en: 'Use / Equip' },
  'ui.control_mode': { pt: 'Modo de Câmara', en: 'Camera Controls' },
  'ui.mode_pointerlock': {
    pt: 'Primeira Pessoa (Pointer Lock)',
    en: 'First-Person (Pointer Lock)',
  },
  'ui.mode_freecursor': {
    pt: 'Cursor Livre (Arrastar Botão Direito)',
    en: 'Free Cursor (Right-Click Drag)',
  },
  'ui.language': { pt: 'Idioma', en: 'Language' },
  'ui.head_bob': { pt: 'Oscilação ao Caminhar', en: 'Walking Head-Bob' },
  'ui.reduced_flicker': {
    pt: 'Reduzir Cintilação (Conforto)',
    en: 'Reduced Flicker (Comfort)',
  },
  'ui.master_volume': { pt: 'Volume Geral', en: 'Master Volume' },
  'ui.mute': { pt: 'Silenciar Áudio', en: 'Mute Audio' },
  'ui.paused_title': { pt: 'Pausa', en: 'Paused' },
  'ui.click_to_lock': {
    pt: 'Clique no ecrã para retomar o controlo · [Esc] Pausa',
    en: 'Click viewport to resume look · [Esc] Pause',
  },
  'ui.freecursor_hint': {
    pt: 'Cursor Livre ativo: Arraste com botão direito para olhar · Clique para interagir',
    en: 'Free Cursor active: Right-drag to look · Click objects to interact',
  },

  // Room Names
  'room.biblioteca': { pt: 'Biblioteca', en: 'Library' },
  'room.gabinete': { pt: 'Gabinete de Curiosidades', en: 'Cabinet of Curiosities' },
  'room.escada_servico': { pt: 'Escada de Serviço', en: 'Servants’ Passage' },
  'room.saguao': { pt: 'Saguão Principal', en: 'Grand Vestibule (Saguão)' },
  'room.salao_baile': { pt: 'Salão de Baile (Sala dos Espelhos)', en: 'Ballroom (Hall of Mirrors)' },
  'room.adega': { pt: 'Subsolo — Adega Abobadada', en: 'Subsolo — Vaulted Adega' },
  'room.cisterna': { pt: 'Subsolo — Cisterna Subterrânea', en: 'Subsolo — Underground Cistern' },

  // Ward Tracker HUD
  'hud.wards_title': { pt: 'Marcas do Desencanto', en: 'Wards of Unbinding' },
  'hud.ward_1_short': { pt: 'I · Brinco', en: 'I · Earring' },
  'hud.ward_2_short': { pt: 'II · Pente', en: 'II · Comb' },
  'hud.ward_3_short': { pt: 'III · Chave', en: 'III · Key' },

  // Controls Legend
  'controls.move': { pt: 'WASD — Mover', en: 'WASD — Move' },
  'controls.crouch': { pt: 'Ctrl / C — Agachar', en: 'Ctrl / C — Crouch' },
  'controls.interact': { pt: 'E / Clique — Interagir', en: 'E / Click — Interact' },
  'controls.lantern': { pt: 'F / Roda — Candeeiro', en: 'F / Scroll — Oil Lantern' },
  'controls.inventory': { pt: 'I / Tab — Inventário', en: 'I / Tab — Inventory' },
  'controls.codex': { pt: 'J — Códice do Palácio', en: 'J — Palace Codex' },
  'controls.quickslots': { pt: '1–4 / Q — Amuletos', en: '1–4 / Q — Folklore Tools' },

  // Lantern HUD
  'lantern.title': { pt: 'Candeeiro de Azeite', en: 'Brass Oil Lantern' },
  'lantern.snuffed': { pt: 'Apagado', en: 'Snuffed' },
  'lantern.low': { pt: 'Brasa Baixa', en: 'Low Ember' },
  'lantern.standard': { pt: 'Chama Viva', en: 'Bright Flame' },
  'lantern.flare': { pt: 'Clarão!', en: 'Flare!' },

  // HUD & Modals
  'hud.objective_label': { pt: 'Objetivo Atual', en: 'Current Objective' },
  'hud.inventory_title': { pt: 'Alforge do Etnógrafo', en: "Ethnographer's Satchel" },
  'hud.inventory_empty': {
    pt: 'Ainda não recolheu nenhum artefacto.',
    en: 'No artefacts collected yet.',
  },
  'hud.combine_hint': {
    pt: 'Selecione outro artefacto para combinar…',
    en: 'Select a second artefact to combine…',
  },
  'hud.codex_title': { pt: 'Códice de Val-da-Névoa', en: 'Codex of Val-da-Névoa' },
  'hud.tab_correspondence': { pt: 'Correspondência & Pistas', en: 'Letters & Clues' },
  'hud.tab_bestiary': { pt: 'Bestiário Folclórico', en: 'Folklore Bestiary' },
  'hud.tab_blueprint': { pt: 'Planta & Galeria', en: 'Blueprint & Gallery' },
  'hud.inspect_controls': {
    pt: 'Arraste para Rodar · Roda do Rato para Aproximar · Clique em Pontos Brilhantes · [Esc] Fechar',
    en: 'Drag to Rotate · Scroll to Zoom · Click Glowing Hotspots · [Esc] Close',
  },
  'hud.radar_keyhole': {
    pt: 'Arranhar na Fechadura…',
    en: 'Scratching at Keyhole…',
  },
  'hud.radar_prowl': {
    pt: 'Risinhos na Sombra…',
    en: 'Giggling in the Shadows…',
  },
  'hud.radar_counting': {
    pt: 'A Contar Sal Grosso!',
    en: 'Counting Coarse Salt!',
  },
  'hud.radar_coca_patrol': {
    pt: 'Molas e Escamas na Adega…',
    en: 'Iron Springs in the Vault…',
  },
  'hud.radar_coca_lunge': {
    pt: 'A Coca Prepara Investida!',
    en: 'A Coca Coils to Lunge!',
  },
  'hud.radar_coca_stunned': {
    pt: 'A Coca Atordoada pelo Sino!',
    en: 'A Coca Stunned by the Bell!',
  },
  'hud.radar_moura_chant': {
    pt: 'Canto Mourisco nas Águas…',
    en: 'Moorish Lullaby on the Water…',
  },
  'hud.radar_moura_wrath': {
    pt: 'Ira da Moura Encantada!',
    en: 'Wrath of A Moura Encantada!',
  },

  // Dynamic Objectives (Milestone 1 -> Milestone 2 seamless arc)
  'obj.explore': {
    pt: 'Investigue a Biblioteca e o Gabinete. Leia a carta de Vasconcelos e abra o Contador Indo-Português.',
    en: 'Investigate the Library and Cabinet. Read the Vasconcelos letter and unlock the Indo-Portuguese Contador.',
  },
  'obj.daguerreotype': {
    pt: 'Inspecione o Daguerreótipo em 3D e incline-o à luz do luar para revelar o código da Esfera Armilar.',
    en: 'Inspect the Daguerreotype in 3D and tilt it under moonlight to uncover the Armillary Sphere code.',
  },
  'obj.armillary': {
    pt: 'Alinhe os 3 anéis da Esfera Armilar (III · VI · IX) para obter o Selo de Cera e vedar a fechadura.',
    en: 'Align the 3 rings of the Brass Armillary Sphere (III · VI · IX) to claim the Sealing Wax.',
  },
  'obj.azulejo': {
    pt: 'Complete o Silhar de Azulejos deslizante na Biblioteca para abrir a Estante Secreta.',
    en: 'Solve the sliding Azulejo tile mosaic in the Library to open the Secret Bookcase.',
  },
  'obj.migas': {
    pt: 'Combine o Pires da Vista Alegre com Pão e Vinho do Porto no Inventário e coloque as Migas na lareira para apaziguar O Fradinho.',
    en: 'Combine the Vista Alegre Saucer with Breadcrumbs & Port Wine, then place the Migas at the hearth to appease O Fradinho.',
  },
  'obj.open_saguao': {
    pt: 'Com a Marca III (Chave do Fradinho), destranque a Porta da Escada de Serviço para aceder ao Saguão Principal.',
    en: 'With Ward III (Fradinho Key), unlock the Escada de Serviço door to enter the Grand Saguão.',
  },
  'obj.salao_piano': {
    pt: 'No Saguão, recolha o Sino de São Jorge. Entre no Salão de Baile, cubra os espelhos, colha Alecrim e toque a Modinha no Piano Erard para obter a Chave da Adega.',
    en: 'Collect the Bell of São Jorge in the Saguão. Enter the Ballroom, drape mirrors, gather Rosemary, and play the Modinha on the Erard Piano for the Cellar Key.',
  },
  'obj.adega_coca': {
    pt: 'Desça à Adega com a Chave da Adega. Alinhe o Espelho Ótico, toque o Sino de São Jorge quando A Coca avançar e acione a Lança de São Jorge para conquistar a Marca I.',
    en: 'Descend to the Adega. Align the Optical Mirror, ring the Bell of São Jorge when A Coca approaches, and pull the Pike Lever to claim Ward I.',
  },
  'obj.cisterna_moura': {
    pt: 'Avance da Adega até à Cisterna Subterrânea. Evite o Ouro Falso e ofereça o Pente de Ouro + Alecrim no rebordo de mármore para apaziguar Zuleica e obter a Marca II.',
    en: 'Proceed from the Adega to the Cisterna. Ignore the sunken Ouro Falso and offer the Golden Comb + Rosemary on the marble lip to appease Zuleica for Ward II.',
  },
  'obj.saguao_ritual': {
    pt: 'Regresse ao Saguão e coloque as 3 Marcas nos pedestais do Signo-Saimão para dissipar a névoa do Portão Nobre!',
    en: 'Return to the Saguão and socket all 3 Wards into the Signo-Saimão pedestals to shatter the mist on the Portão Nobre!',
  },
  'obj.escape_portao': {
    pt: 'O Portão Nobre está livre! Abra os portões de ferro forjado para escapar para a aurora de São João!',
    en: "The Portão Nobre is unbarred! Open the wrought-iron gates to escape into St. John's Day dawn!",
  },

  // Verbs
  'verb.examine': { pt: 'Inspecionar', en: 'Examine' },
  'verb.pickup': { pt: 'Recolher', en: 'Take' },
  'verb.slide': { pt: 'Deslizar', en: 'Slide' },
  'verb.rotate': { pt: 'Rodar', en: 'Rotate' },
  'verb.use': { pt: 'Interagir', en: 'Use' },
  'verb.door': { pt: 'Abrir', en: 'Open' },
  'verb.toggle': { pt: 'Mover', en: 'Toggle' },

  // Interactable World Labels (Milestone 1)
  'interact.biblioteca_keyhole': {
    pt: 'Fechadura de Paletão (Biblioteca)',
    en: 'Brass Keyhole (Library Door)',
  },
  'interact.biblioteca_keyhole_sealed': {
    pt: 'Fechadura Selada a Lacre',
    en: 'Wax-Sealed Keyhole',
  },
  'interact.biblioteca_hearth': {
    pt: 'Lareira de Pedra Lioz',
    en: 'Lioz Stone Hearth',
  },
  'interact.biblioteca_drapes': {
    pt: 'Cortinados de Veludo (Biblioteca)',
    en: 'Velvet Drapes (Library)',
  },
  'interact.gabinete_drapes': {
    pt: 'Cortinados de Veludo (Gabinete)',
    en: 'Velvet Drapes (Cabinet)',
  },
  'interact.secret_bookcase': {
    pt: 'Estante Neo-Manuelina',
    en: 'Neo-Manueline Bookcase',
  },
  'interact.escape_door': {
    pt: 'Porta da Escada de Serviço (→ Saguão)',
    en: 'Escada de Serviço Door (→ Saguão)',
  },
  'interact.gabinete_vitrine': {
    pt: 'Cristaleira Trancada',
    en: 'Locked Display Vitrine',
  },
  'interact.contador_drawer': {
    pt: 'Gaveta do Contador Indo-Português',
    en: 'Indo-Portuguese Contador Drawer',
  },
  'interact.contador_segredo': {
    pt: 'Pilastra Oculta (Segredo)',
    en: 'Hidden Pilaster Latch (Segredo)',
  },
  'interact.armillary_ring_0': {
    pt: 'Esfera Armilar — Anel da Eclíptica',
    en: 'Armillary Sphere — Ecliptic Ring',
  },
  'interact.armillary_ring_1': {
    pt: 'Esfera Armilar — Anel do Solstício',
    en: 'Armillary Sphere — Solstice Ring',
  },
  'interact.armillary_ring_2': {
    pt: 'Esfera Armilar — Anel do Meridiano',
    en: 'Armillary Sphere — Meridian Ring',
  },
  'interact.azulejo_tile': {
    pt: 'Azulejo Viúva Lamego (Deslizar)',
    en: 'Viúva Lamego Azulejo Tile (Slide)',
  },

  // Interactable World Labels (Milestone 2)
  'interact.saguao_sino_niche': {
    pt: 'Nicho — Sino de São Jorge',
    en: 'Vestry Niche — Bell of São Jorge',
  },
  'interact.saguao_relogio': {
    pt: 'Relógio de Caixa Alta (Ajustar Ponteiros)',
    en: 'Grandfather Clock (Adjust Hands)',
  },
  'interact.saguao_pedestal_1': {
    pt: 'Pedestal I — Marca da Coca',
    en: 'Pedestal I — Ward of A Coca',
  },
  'interact.saguao_pedestal_2': {
    pt: 'Pedestal II — Marca da Moura',
    en: 'Pedestal II — Ward of A Moura',
  },
  'interact.saguao_pedestal_3': {
    pt: 'Pedestal III — Marca do Fradinho',
    en: 'Pedestal III — Ward of O Fradinho',
  },
  'interact.saguao_portao_nobre': {
    pt: 'Portão Nobre (Saída do Palácio)',
    en: 'Portão Nobre (Palace Exit)',
  },
  'interact.saguao_adega_door': {
    pt: 'Grade de Ferro do Subsolo (→ Adega)',
    en: 'Subsolo Iron Cellar Gate (→ Adega)',
  },
  'interact.piano_key_0': { pt: 'Piano Erard — Tecla Dó (I)', en: 'Erard Piano — Key C4 (I)' },
  'interact.piano_key_1': { pt: 'Piano Erard — Tecla Mi (III)', en: 'Erard Piano — Key E4 (III)' },
  'interact.piano_key_2': { pt: 'Piano Erard — Tecla Fá (IV)', en: 'Erard Piano — Key F4 (IV)' },
  'interact.piano_key_3': { pt: 'Piano Erard — Tecla Sol (V)', en: 'Erard Piano — Key G4 (V)' },
  'interact.piano_key_4': { pt: 'Piano Erard — Tecla Lá (VI)', en: 'Erard Piano — Key A4 (VI)' },
  'interact.salao_mirror': {
    pt: 'Espelho Tremó Dourado (Reflexo de Zuleica)',
    en: 'Gilded Tremó Mirror (Zuleica’s Ripple)',
  },
  'interact.salao_mirror_drape': {
    pt: 'Cortina de Veludo do Espelho Tremó',
    en: 'Tremó Mirror Velvet Drape',
  },
  'interact.salao_window_drapes': {
    pt: 'Cortinados do Salão de Baile',
    en: 'Ballroom Velvet Drapes',
  },
  'interact.adega_optical_mirror': {
    pt: 'Espelho Ótico Dourado (Rodar Feixe)',
    en: 'Gilded Optical Mirror (Rotate Beam)',
  },
  'interact.adega_pike_lever': {
    pt: 'Alavanca da Lança de São Jorge',
    en: 'Pike of São Jorge Mechanism Lever',
  },
  'interact.cisterna_offering_lip': {
    pt: 'Rebordo de Mármore da Cisterna de Silves',
    en: 'Silves Cistern Marble Offering Lip',
  },
  'interact.cisterna_ouro_falso': {
    pt: 'Moedas Douradas Submersas (Cintilação Suspeita)',
    en: 'Submerged Golden Coins (Suspicious Glint)',
  },

  // Items — Names & Descriptions (Milestone 1)
  'item.sal_grosso.name': { pt: 'Bolsa de Sal Grosso', en: 'Coarse Sea Salt Pouch' },
  'item.sal_grosso.desc': {
    pt: 'Sal marinho grosso da cozinha do palácio. Espalhado no chão, obriga o Fradinho a contar grãos que caem eternamente pela sua mão furada.',
    en: 'Coarse Portuguese sea salt. Scattered on the floor, it traps O Fradinho in an endless counting loop as grains pour straight through his pierced palm.',
  },
  'item.pires_vista_alegre.name': {
    pt: 'Pires da Vista Alegre',
    en: 'Vista Alegre Porcelain Saucer',
  },
  'item.pires_vista_alegre.desc': {
    pt: 'Porcelana portuguesa de 1860 com friso azul-cobalto e ouro fino. Adequado para servir uma oferenda tradicional junto à lareira.',
    en: '1860s Portuguese porcelain with cobalt-blue and fine gold bands. Proper vessel for a traditional hearth offering.',
  },
  'item.pao_vinho.name': {
    pt: 'Pão e Vinho do Porto Doce',
    en: 'Breadcrumbs & Sweet Port Wine',
  },
  'item.pao_vinho.desc': {
    pt: 'Pedaços de broa e um pequeno decantador de Vinho do Porto velho guardado na cristaleira. Pode ser combinado num pires.',
    en: 'Coarse bread and a small decanter of aged sweet Port wine from the vitrine. Can be prepared on a porcelain saucer.',
  },
  'item.migas.name': {
    pt: 'Oferenda de Migas ao Fradinho',
    en: 'Migas & Port Wine Offering',
  },
  'item.migas.desc': {
    pt: 'Migas embebidas em Vinho do Porto sobre porcelana da Vista Alegre — o antigo pacto doméstico que apazigua O Fradinho da Mão Furada.',
    en: 'Breadcrumbs steeped in sweet Port wine on Vista Alegre porcelain — the ancient domestic pact that pacifies O Fradinho da Mão Furada.',
  },
  'item.chave_gabinete.name': { pt: 'Chave da Cristaleira', en: 'Vitrine Brass Key' },
  'item.chave_gabinete.desc': {
    pt: 'Pequena chave de latão escondida no segredo do Contador Indo-Português. Abre a cristaleira do Gabinete de Curiosidades.',
    en: 'Delicate brass key hidden inside the Indo-Portuguese Contador secret tray. Unlocks the Cabinet of Curiosities vitrine.',
  },
  'item.pente_ouro.name': { pt: 'Pente de Ouro Verdadeiro', en: 'Authentic Golden Comb' },
  'item.pente_ouro.desc': {
    pt: 'Relíquia mourisca com pátina genuína e marca de ourives de Silves, roubada pelo 3.º Visconde à Moura Encantada da Cisterna.',
    en: 'Genuine tarnished Moorish comb bearing Silves goldsmith marks, stolen by the 3rd Viscount from Zuleica of the Cistern.',
  },
  'item.selo_cera.name': { pt: 'Selo de Cera Carmesim', en: 'Crimson Sealing Wax' },
  'item.selo_cera.desc': {
    pt: 'Bastão de lacre aquecido com o sinete dos Vasconcelos. Veda fechaduras contra a intrusão d’O Fradinho da Mão Furada.',
    en: 'Warm crimson sealing wax bearing the Vasconcelos signet. Plugs keyholes to block O Fradinho da Mão Furada.',
  },
  'item.daguerreotipo.name': { pt: 'Daguerreótipo do Solstício', en: 'Solstice Daguerreotype' },
  'item.daguerreotipo.desc': {
    pt: 'Placa de cobre prateado em estojo de veludo (c. 1854). Incline a superfície espelhada à luz oblíqua na inspeção 3D.',
    en: 'Silvered copperplate portrait in a velvet case (c. 1854). Tilt its reflective plate at an oblique angle during 3D inspection.',
  },
  'item.pocket_watch.name': { pt: 'Relógio de Bolso Savonnette', en: 'Savonnette Pocket Watch' },
  'item.pocket_watch.desc': {
    pt: 'Relógio de prata gravado do Visconde, parado exatamente à meia-noite de 23 de Junho. Clique no fecho na inspeção 3D.',
    en: "The Viscount's engraved silver hunter-case watch, stopped at midnight on June 23. Click the clasp in 3D inspection.",
  },
  'item.letter_vasconcelos.name': {
    pt: 'Carta Selada de Vasconcelos',
    en: 'Wax-Sealed Vasconcelos Letter',
  },
  'item.letter_vasconcelos.desc': {
    pt: 'A convocatória lacrada que atraiu o Dr. Duarte Álvares ao Palácio de Val-da-Névoa.',
    en: 'The crimson-sealed summons that drew Dr. Duarte Álvares to Palácio de Val-da-Névoa.',
  },
  'item.signo_saimao.name': { pt: 'Amuleto Signo-Saimão', en: 'Silver Signo-Saimão Amulet' },
  'item.signo_saimao.desc': {
    pt: 'Talismã português de prata com estrela de cinco pontas, lua crescente e figa. Afasta o olhar da Procissão das Almas.',
    en: 'Traditional Portuguese silver apotropaic talisman with pentalfa star, crescent moon, and figa. Wards off the Procissão das Almas.',
  },
  'item.ouro_falso.name': {
    pt: 'Chave Dourada Suspeita (Ouro Falso)',
    en: 'Gleaming Golden Key (Ouro Falso)',
  },
  'item.ouro_falso.desc': {
    pt: 'Brilha com um fulgor esmeralda antinatural e não tem contraste de ourives. Armadilha de ganância da Moura Encantada!',
    en: 'Shimmers with unnatural emerald water ripples and lacks any Portuguese hallmark. A greed trap left by A Moura Encantada!',
  },
  'item.ward_iii.name': {
    pt: 'Marca III — Chave de Paletão do Fradinho',
    en: "Ward III — Fradinho's Skeleton Key",
  },
  'item.ward_iii.desc': {
    pt: 'Chave de paletão cedida pelo Fradinho apaziguado. Destranca a Escada de Serviço para o Saguão e serve como a Terceira Marca do Signo-Saimão.',
    en: 'Tarnished brass skeleton key yielded by the appeased Fradinho. Unlocks the Escada de Serviço to the Saguão and serves as Ward III for the Signo-Saimão.',
  },

  // Items — Names & Descriptions (Milestone 2)
  'item.sino_sao_jorge.name': { pt: 'Sino de São Jorge (Monção)', en: 'Bell of São Jorge (Monção)' },
  'item.sino_sao_jorge.desc': {
    pt: 'Campainha de bronze gravada com a efígie de São Jorge. O seu toque ressoa no crânio oco d’A Coca, atordoando-a durante 7 segundos.',
    en: 'Engraved bronze handbell of São Jorge. Its resonant chime stuns A Coca for 7 seconds inside the vaulted Adega.',
  },
  'item.partitura_modinha.name': {
    pt: 'Partitura de Modinha Oitocentista',
    en: '19th-Century Modinha Sheet Music',
  },
  'item.partitura_modinha.desc': {
    pt: 'Partitura manuscrita para Piano Erard com a sequência assinalada: Dó – Mi – Sol – Fá – Lá (I · III · V · IV · VI).',
    en: 'Handwritten score for the Erard Grand Piano marking the harmonic sequence: C – E – G – F – A (I · III · V · IV · VI).',
  },
  'item.chave_adega.name': { pt: 'Chave de Ferro da Adega', en: 'Forged-Iron Cellar Key' },
  'item.chave_adega.desc': {
    pt: 'Pesada chave de ferro forjado escondida na caixa de ressonância do Piano Erard. Abre a grade do Subsolo no Saguão.',
    en: 'Heavy forged-iron key hidden inside the Erard Piano soundboard. Unlocks the Subsolo cellar gate off the Saguão.',
  },
  'item.alecrim.name': { pt: 'Ramo de Alecrim Fresco', en: 'Fresh Rosemary Sprig (Alecrim)' },
  'item.alecrim.desc': {
    pt: 'Erva purificadora da tradição de São João. Colocada com o Pente de Ouro Verdadeiro no rebordo da Cisterna, liberta A Moura Encantada.',
    en: "Purifying St. John's Eve herb. Placed alongside the Authentic Golden Comb on the Cisterna marble lip, it releases A Moura Encantada.",
  },
  'item.ward_i.name': {
    pt: 'Marca I — O Brinco da Coca',
    en: 'Ward I — Silver Earring of A Coca',
  },
  'item.ward_i.desc': {
    pt: 'Brinco de prata em filigrana arrancado à orelha esquerda d’A Coca segundo o Rito de Monção. Primeira Marca para o Signo-Saimão do Saguão.',
    en: "Filigree silver hoop earring severed from A Coca's left ear in the Monção Rite. First Ward for the Saguão Signo-Saimão.",
  },
  'item.ward_ii.name': {
    pt: 'Marca II — A Chave da Cisterna (Pente Abençoado)',
    en: 'Ward II — Key of the Cistern (Blessed Comb)',
  },
  'item.ward_ii.desc': {
    pt: 'Relíquia abençoada pelas águas serenas de Zuleica após o Desencantamento. Segunda Marca para o Signo-Saimão do Saguão.',
    en: "Relic blessed by Zuleica's calmed waters after her Desencantamento. Second Ward for the Saguão Signo-Saimão.",
  },

  // Toasts & Feedback (Milestone 1)
  'toast.contador_segredo_exposed': {
    pt: 'Algo estalou! As gavetas 2 e 4 libertaram a pilastra oculta lateral do Contador.',
    en: 'A spring clicked! Drawers 2 and 4 released the hidden side pilaster of the Contador.',
  },
  'toast.contador_segredo_opened': {
    pt: 'Segredo revelado! A bandeja oculta contém a Chave da Cristaleira e o Pente de Ouro Verdadeiro.',
    en: 'Secret tray opened! Inside lie the Vitrine Brass Key and the Authentic Golden Comb.',
  },
  'toast.vitrine_locked': {
    pt: 'A cristaleira está trancada. Procure uma pequena chave de latão no Contador.',
    en: 'The vitrine is locked. Search for a small brass key inside the Contador.',
  },
  'toast.vitrine_unlocked': {
    pt: 'Cristaleira destrancada! Pode agora recolher o Pão e Vinho do Porto.',
    en: 'Vitrine unlocked! You can now collect the Breadcrumbs & Sweet Port Wine.',
  },
  'toast.daguerreotype_decoded': {
    pt: 'Inscrição revelada à luz oblíqua: Eclíptica III · Solstício VI · Meridiano IX! Registado no Códice.',
    en: 'Hidden etching caught in the moonlight: Ecliptic III · Solstice VI · Meridian IX! Logged in Codex.',
  },
  'toast.watch_opened': {
    pt: 'No interior da tampa lê-se: "Gavetas II e IV acordam o segredo. Jamais negues migas ao Fradinho."',
    en: 'Engraved inside the watch lid: "Drawers II & IV wake the secret. Never deny migas to O Fradinho."',
  },
  'toast.armillary_solved': {
    pt: 'A Esfera Armilar alinhou-se ao Solstício! O compartimento abriu: recolha o Selo de Cera Carmesim.',
    en: 'The Armillary Sphere locked onto the Solstice! Base opened: collect the Crimson Sealing Wax.',
  },
  'toast.keyhole_needs_wax': {
    pt: 'Uma fechadura larga de paletão… precisa de Selo de Cera Carmesim para impedir a entrada do Fradinho.',
    en: 'A wide skeleton keyhole… you need Crimson Sealing Wax to stop O Fradinho from slipping through.',
  },
  'toast.keyhole_sealed': {
    pt: 'Fechadura vedada com lacre carmesim! O Fradinho já não consegue entrar por esta porta.',
    en: 'Keyhole sealed with crimson wax! O Fradinho can no longer slip through this door.',
  },
  'toast.azulejo_solved': {
    pt: 'O Silhar de Azulejos encaixou! Ferrolhos recuam e a Estante Secreta abre a Escada de Serviço!',
    en: 'The Azulejo mosaic clicked into alignment! Iron bolts retract and the Secret Bookcase swings open!',
  },
  'toast.azulejo_hint': {
    pt: 'Dica subtil: ordene os azulejos de 1 a 8 da esquerda para a direita, de cima para baixo.',
    en: 'Subtle hint: arrange tiles 1–8 left-to-right, top-to-bottom (highlighted tile can move next).',
  },
  'toast.migas_crafted': {
    pt: 'Combinado: Oferenda de Migas preparada sobre o Pires da Vista Alegre!',
    en: 'Combined: Migas & Port Wine Offering prepared on the Vista Alegre Saucer!',
  },
  'toast.combine_invalid': {
    pt: 'Estes dois artefactos não parecem combinar entre si.',
    en: 'These two artefacts do not seem to combine.',
  },
  'toast.hearth_needs_migas': {
    pt: 'As brasas da lareira ainda aquecem a pedra. Um prato tradicional de Migas apaziguaria o duende doméstico.',
    en: 'Warm embers still glow in the hearth. A traditional saucer of Migas would appease the household imp.',
  },
  'toast.hearth_migas_placed': {
    pt: 'Oferenda de Migas colocada junto à lareira! O Fradinho aproxima-se para selar o antigo pacto…',
    en: 'Migas Offering placed by the hearth! O Fradinho steps out to honor the old pact…',
  },
  'toast.fradinho_pacified': {
    pt: 'O Fradinho inclina-se, ri baixinho e deixa cair a Marca III (Chave de Paletão) junto à lareira!',
    en: 'O Fradinho bows mockingly and drops Ward III (Skeleton Key) beside the hearth!',
  },
  'toast.fradinho_salt_loop': {
    pt: 'Sal Grosso espalhado! O Fradinho cai de joelhos tentando contar grãos que escorrem pela mão furada!',
    en: 'Coarse Salt scattered! O Fradinho drops to his knees as every grain pours endlessly through his pierced palm!',
  },
  'toast.fradinho_mischief': {
    pt: 'Um risinho ecoa atrás de si — O Fradinho desalinhou um anel da Esfera Armilar!',
    en: 'A wicked giggle echoes behind you — O Fradinho nudged an Armillary ring out of alignment!',
  },
  'toast.fradinho_blocked': {
    pt: 'O Fradinho arranha a fechadura lacrada e guincha de fúria sem conseguir passar!',
    en: 'O Fradinho scratches furiously at the wax-sealed keyhole and shrieks, unable to slip inside!',
  },
  'toast.moura_trap': {
    pt: 'Ouro Falso! Um sussurro húmido da Moura Encantada faz tremer o candeeiro… inspecione ouro suspeito antes de o apanhar!',
    en: 'Ouro Falso! A drowned whisper from A Moura Encantada makes your lantern flicker… inspect suspicious gold first!',
  },
  'toast.moura_rejected': {
    pt: 'Sem contraste de ourives e com reflexos de água! Recusou com sabedoria o Ouro Falso da Moura Encantada.',
    en: 'No goldsmith hallmark and rippling water caustics! You wisely rejected A Moura Encantada’s fake gold trap.',
  },
  'toast.escape_locked': {
    pt: 'A Porta da Escada de Serviço exige a Marca III — a Chave de Paletão do Fradinho.',
    en: "The Escada de Serviço door requires Ward III — O Fradinho's Brass Skeleton Key.",
  },
  'toast.escape_opened_saguao': {
    pt: 'Porta da Escada de Serviço destrancada! Avance para o Saguão Principal do palácio.',
    en: 'Escada de Serviço door unlocked! Step forward into the Grand Saguão of the palace.',
  },
  'toast.no_salt_left': {
    pt: 'Recolha primeiro a Bolsa de Sal Grosso ou o Sino de São Jorge.',
    en: 'Collect the Coarse Sea Salt Pouch or Bell of São Jorge first.',
  },
  'toast.drapes_closed': {
    pt: 'Cortinados de veludo corridos — o luar frio de Sintra foi cortado.',
    en: 'Heavy velvet drapes drawn shut — the cold Sintra moonlight is blocked.',
  },
  'toast.drapes_opened': {
    pt: 'Cortinados abertos — feixes de luar atravessam o salão.',
    en: 'Velvet drapes opened — shafts of cold moonlight spill across the room.',
  },

  // Toasts & Feedback (Milestone 2)
  'toast.sino_collected': {
    pt: 'Recolheu o Sino de São Jorge! Use-o nos atalhos (1–4) na Adega para atordoar A Coca.',
    en: 'Collected the Bell of São Jorge! Ring it from quick-slots (1–4) in the Adega to stun A Coca.',
  },
  'toast.relogio_tick': {
    pt: 'Os ponteiros do Relógio de Caixa Alta avançam com um tique-taque profundo…',
    en: 'The Grandfather Clock hands advance with a resonant brass chime…',
  },
  'toast.relogio_midnight': {
    pt: 'Meia-Noite de São João! O pêndulo abre-se revelando uma inscrição do Signo-Saimão no Códice.',
    en: "St. John's Midnight! The pendulum niche opens, logging the Signo-Saimão ritual inscription in your Codex.",
  },
  'toast.mirror_draped': {
    pt: 'Cortina de veludo corrida sobre o espelho tremó — o reflexo de Zuleica dissipa-se.',
    en: 'Velvet drape pulled over the tremó mirror — Zuleica’s shimmering portal is sealed.',
  },
  'toast.mirror_undraped': {
    pt: 'Cortina afastada — a superfície prateada do espelho volta a ondular.',
    en: 'Drape pulled aside — the silvered mirror surface begins rippling again.',
  },
  'toast.mirror_gaze': {
    pt: 'Água fria ondula no espelho… puxe a cortina de veludo lateral para selar a aparição de Zuleica!',
    en: 'Cold water ripples inside the glass… pull the side velvet drape to seal Zuleica’s apparition!',
  },
  'toast.piano_wrong': {
    pt: 'Acorde dissonante… consulte a Partitura de Modinha (Dó · Mi · Sol · Fá · Lá).',
    en: 'Dissonant chord… check the Modinha Sheet Music (C · E · G · F · A).',
  },
  'toast.piano_solved': {
    pt: 'A Modinha ressoa pelo Salão de Baile! A tampa do Piano Erard abre revelando a Chave de Ferro da Adega!',
    en: 'The Modinha resonates through the Ballroom! The Erard soundboard unlocks, revealing the Forged-Iron Cellar Key!',
  },
  'toast.adega_locked': {
    pt: 'A grade do Subsolo está trancada. Procure a Chave de Ferro da Adega no Piano Erard do Salão de Baile.',
    en: 'The Subsolo cellar gate is locked. Find the Forged-Iron Cellar Key inside the Ballroom Erard Piano.',
  },
  'toast.adega_unlocked': {
    pt: 'Grade do Subsolo aberta! Desça com cautela à Adega Abobadada — ouvem-se molas de ferro lá em baixo…',
    en: 'Subsolo gate unlocked! Descend cautiously into the Vaulted Adega — iron coil springs groan below…',
  },
  'toast.adega_mirror_rotated': {
    pt: 'Espelho Ótico rodado — continue a ajustá-lo até focar a luz no corredor da Lança de São Jorge.',
    en: 'Optical Mirror rotated — keep adjusting until the beam focuses across the Pike of São Jorge lane.',
  },
  'toast.adega_mirror_aligned': {
    pt: 'Feixe dourado alinhado sobre o corredor da Lança! Toque o Sino de São Jorge quando A Coca se aproximar.',
    en: 'Golden sanctuary beam locked onto the Pike lane! Ring the Bell of São Jorge when A Coca approaches.',
  },
  'toast.coca_bell_stun': {
    pt: 'O Sino de São Jorge ecoa no crânio d’A Coca! Ela recua atordoada — puxe a Alavanca da Lança agora!',
    en: "The Bell of São Jorge rings inside A Coca's hollow skull! She reels stunned — pull the Pike Lever now!",
  },
  'toast.coca_bell_far': {
    pt: 'O sino ressoa pelas pedras — aproxime-se mais d’A Coca na Adega para a atordoar.',
    en: 'The bronze bell echoes through the stone — get closer to A Coca in the Adega to stun her.',
  },
  'toast.pike_needs_setup': {
    pt: 'A Lança de São Jorge precisa primeiro do Espelho Ótico alinhado e d’A Coca atordoada pelo Sino no corredor!',
    en: 'The Pike of São Jorge requires the Optical Mirror aligned AND A Coca stunned by the Bell in the pike lane!',
  },
  'toast.coca_banished': {
    pt: 'Rito de Monção cumprido! A Lança decepa o brinco esquerdo d’A Coca — recolha a Marca I: O Brinco da Coca!',
    en: "Monção Rite fulfilled! The spring pike severs A Coca's left silver earring — collect Ward I: Silver Earring of A Coca!",
  },
  'toast.coca_lunge_pushback': {
    pt: 'As mandíbulas d’A Coca estalam na pedra! Recuou por um triz para o limiar da Adega — nada se perdeu.',
    en: "A Coca's iron jaws snap shut! You scramble back to the Adega threshold — all progress remains intact.",
  },
  'toast.cisterna_needs_items': {
    pt: 'Para libertar Zuleica sem despertar a sua ira, precisa do Pente de Ouro Verdadeiro (do Contador) e de Alecrim (do Salão de Baile).',
    en: 'To release Zuleica peacefully, bring both the Authentic Golden Comb (from the Contador) and Fresh Rosemary (from the Ballroom).',
  },
  'toast.cisterna_ouro_wrath': {
    pt: 'A ganância desperta a serpente! As águas revoltam-se e empurram-no para a entrada da Cisterna — não toque no Ouro Falso!',
    en: 'Greed awakens the water-serpent! Surging ripples push you back to the Cisterna archway — leave the Ouro Falso untouched!',
  },
  'toast.moura_appeased': {
    pt: 'O Desencantamento! Zuleica entoa um canto sereno, baixa as águas da Cisterna e oferece a Marca II: A Chave da Cisterna!',
    en: 'O Desencantamento! Zuleica sings a peaceful lament, drains the Cisterna waters, and yields Ward II: Key of the Cistern!',
  },
  'toast.pedestal_needs_ward': {
    pt: 'Este pedestal do Signo-Saimão aguarda a Marca correspondente.',
    en: 'This Signo-Saimão pedestal awaits its matching Ward.',
  },
  'toast.ward_socketed': {
    pt: 'Marca encaixada no Signo-Saimão! Uma linha de ouro desperta na pedra lioz.',
    en: 'Ward socketed into the Signo-Saimão! A golden geometric seam ignites across the lioz stone.',
  },
  'toast.portao_unbarred': {
    pt: 'As Três Marcas ressoam em uníssono! A névoa do solstício estilhaça-se — o Portão Nobre está aberto!',
    en: 'All Three Wards resonate in unison! The solstice mist shatters — the Portão Nobre is unbarred!',
  },
  'toast.portao_sealed': {
    pt: 'O Portão Nobre está selado pela névoa de São João. Encaixe as 3 Marcas nos pedestais do Signo-Saimão.',
    en: "The Portão Nobre is sealed by St. John's mist. Socket all 3 Wards into the Signo-Saimão pedestals first.",
  },

  // Codex Entries (Milestone 1 + Milestone 2)
  'codex.letter_vasconcelos.title': {
    pt: 'Carta de Convocatória — 20 de Junho de 1884',
    en: 'Summons Letter — June 20, 1884',
  },
  'codex.letter_vasconcelos.body': {
    pt: 'Exmo. Sr. Dr. Duarte Álvares,\n\nAntes que a Coroa confisque o espólio do falecido 3.º Visconde de Val-da-Névoa, urge catalogar as peças folclóricas guardadas na Biblioteca e no Gabinete de Curiosidades. Comece pelo Contador Indo-Português — o Visconde ocultava segredos atrás das gavetas pares — e jamais deixe uma fechadura aberta após a meia-noite da Véspera de São João.',
    en: 'Dear Dr. Duarte Álvares,\n\nBefore the Crown confiscates the late 3rd Viscount of Val-da-Névoa’s estate, his folklore collection in the Library and Cabinet of Curiosities must be cataloged. Begin with the Indo-Portuguese Contador — the Viscount hid secrets behind the even drawers — and never leave a keyhole unsealed past midnight on St. John’s Eve.',
  },
  'codex.watch_clue.title': {
    pt: 'Nota do Relógio Savonnette',
    en: 'Savonnette Watch Inscription',
  },
  'codex.watch_clue.body': {
    pt: 'Gravado no verso da caixa de prata parada às 00:00:\n\n"Gavetas II e IV soltam a mola da pilastra do Contador. O retrato de cobre revela o alinhamento do solstício quando inclinado para a lua. E lembra-te do antigo pacto: pão em vinho doce sobre Vista Alegre apazigua o Fradinho da Mão Furada."',
    en: 'Engraved inside the silver watch case frozen at 00:00:\n\n"Drawers II and IV release the Contador’s hidden pilaster. The copperplate portrait reveals the solstice alignment when tilted toward moonlight. And remember the old pact: bread steeped in sweet Port on Vista Alegre porcelain pacifies O Fradinho da Mão Furada."',
  },
  'codex.solstice_code.title': {
    pt: 'Código do Solstício (Daguerreótipo)',
    en: 'Solstice Code (Daguerreotype)',
  },
  'codex.solstice_code.body': {
    pt: 'Ao inclinar o Daguerreótipo sob a luz oblíqua, surgiram algarismos gravados na prata:\n\n• Anel da Eclíptica: III (3)\n• Anel do Solstício: VI (6)\n• Anel do Meridiano: IX (9)\n\nAlinhe a Esfera Armilar no Gabinete de Curiosidades para abrir o compartimento do Selo de Cera.',
    en: 'Tilting the silvered Daguerreotype at an oblique angle revealed etched numerals:\n\n• Ecliptic Ring: III (3)\n• Solstice Ring: VI (6)\n• Meridian Ring: IX (9)\n\nAlign the Brass Armillary Sphere in the Cabinet of Curiosities to release the Sealing Wax compartment.',
  },
  'codex.azulejo_clue.title': {
    pt: 'Esquema do Silhar de Azulejos',
    en: 'Azulejo Dado Alignment Note',
  },
  'codex.azulejo_clue.body': {
    pt: 'Encontrado sob a base da Esfera Armilar:\n\n"O painel da Fábrica Viúva Lamego na parede nascente da Biblioteca esconde o trinco da Estante Neo-Manuelina. Restaure a sequência dos oito azulejos numerados (I a VIII) em torno do vazio inferior direito para abrir a Escada de Serviço."',
    en: 'Found beneath the Armillary Sphere base:\n\n"The Viúva Lamego tile panel on the Library’s east wall conceals the latch to the Neo-Manueline Bookcase. Restore the sequence of eight numbered tiles (I–VIII) around the lower-right void to unlock the Escada de Serviço."',
  },
  'codex.modinha_clue.title': {
    pt: 'Partitura de Modinha — Piano Erard',
    en: 'Modinha Sheet Music — Erard Grand Piano',
  },
  'codex.modinha_clue.body': {
    pt: 'Anotação a lápis no Salão de Baile:\n\n"Para libertar a Chave de Ferro da Adega oculta na caixa de ressonância do Piano Erard, toque as cinco teclas assinaladas pela ordem da antiga modinha de Sintra:\n\n  1. Dó (I)  →  2. Mi (III)  →  3. Sol (V)  →  4. Fá (IV)  →  5. Lá (VI)"',
    en: 'Penciled marginalia in the Ballroom:\n\n"To unlatch the Forged-Iron Cellar Key hidden inside the Erard Piano soundboard, play the five marked keys in the order of the old Sintra modinha:\n\n  1. C4 (I)  →  2. E4 (III)  →  3. G4 (V)  →  4. F4 (IV)  →  5. A4 (VI)"',
  },
  'codex.relogio_ritual.title': {
    pt: 'Inscrição do Signo-Saimão (Relógio de Caixa Alta)',
    en: 'Signo-Saimão Ritual Note (Grandfather Clock)',
  },
  'codex.relogio_ritual.body': {
    pt: 'Descoberta no pêndulo do Relógio de Caixa Alta do Saguão:\n\n"Para quebrar a névoa de São João sobre o Portão Nobre, restitui as Três Marcas nos pedestais do Signo-Saimão:\n• Marca I: O Brinco da Coca (na Adega — foca o Espelho Ótico, atordoa-a com o Sino de São Jorge e aciona a Lança).\n• Marca II: A Chave da Cisterna (oferece o Pente de Ouro Verdadeiro + Alecrim a Zuleica sem tocar no Ouro Falso).\n• Marca III: A Chave de Paletão do Fradinho."',
    en: 'Discovered inside the Saguão Grandfather Clock pendulum niche:\n\n"To break St. John’s mist over the Portão Nobre, restore the Three Wards to the Signo-Saimão pedestals:\n• Ward I: Silver Earring of A Coca (in the Adega — align the Optical Mirror, stun her with the Bell of São Jorge, and pull the Pike Lever).\n• Ward II: Key of the Cistern (offer the Authentic Golden Comb + Rosemary to Zuleica without touching the Ouro Falso).\n• Ward III: Fradinho’s Brass Skeleton Key."',
  },

  // Bestiary Entries (All 5 Portuguese Folklore Antagonists!)
  'codex.bestiary_fradinho.title': {
    pt: 'O Fradinho da Mão Furada (Biblioteca & Gabinete)',
    en: 'O Fradinho da Mão Furada (Library & Cabinet)',
  },
  'codex.bestiary_fradinho.body': {
    pt: 'Duende doméstico do folclore português (documentado por Teófilo Braga e Leite de Vasconcelos). Enverga burel franciscano roto e um carapuço vermelho pontiagudo, com um furo circular em brasa atravessando-lhe a palma esquerda.\n\n• Comportamento: Escoa-se por fechaduras destapadas, esconde artefactos e desalinhará mecanismos.\n• Contramedidas: Vede fechaduras com Selo de Cera Carmesim; espalhe Sal Grosso (cai de joelhos num ciclo de contagem pois os grãos caem pela mão furada); ofereça Migas em Vinho do Porto na lareira para obter a Marca III.',
    en: 'Iconic Portuguese household imp (documented by Teófilo Braga & Leite de Vasconcelos). Wears tattered Franciscan burel and an oversized vivid crimson pointed hood, bearing a glowing circular ember hole straight through his left palm.\n\n• Behavior: Slips through unsealed keyholes, rattles cabinets, and scrambles dials.\n• Counterplay: Plug keyholes with Crimson Sealing Wax; scatter Coarse Salt (locks him in an endless counting loop as salt pours through his pierced hand); offer Migas & Port Wine at the hearth to claim Ward III.',
  },
  'codex.bestiary_coca.title': {
    pt: 'A Coca de Val-da-Névoa (Ativa na Adega)',
    en: 'A Coca de Val-da-Névoa (Active in Adega)',
  },
  'codex.bestiary_coca.body': {
    pt: 'Dragão processional da secular Festa da Coca de Monção (Corpo de Deus), fundido com escamas fluviais na Adega do Subsolo. Corpo articulado de lona e arcos de castanheiro, mandíbula a molas de ferro e brinco de prata em filigrana na orelha esquerda.\n\n• Comportamento: Patrulha o corredor abobadado; ataca em linha reta se detetar luz forte ou passos apressados.\n• Contramedidas: Abrigue-se atrás das pipas de vinho; alinhe o Espelho Ótico, atordoe-a por 7s tocando o Sino de São Jorge (recolhido no Saguão) e puxe a Alavanca da Lança de São Jorge para cortar o seu brinco e conquistar a Marca I.',
    en: 'Processional dragon from Monção’s centuries-old Festa da Coca, fused with wet river scales inside the vaulted Adega cellar. Features an articulated canvas-and-barrel-hoop spine, iron-spring snapping jaw, and a filigree silver hoop earring in its left ear.\n\n• Behavior: Patrols the barrel-vaulted aisle; coils and lunges in a straight line toward bright lantern light.\n• Counterplay: Shelter in oak wine-cask alcoves; align the Optical Mirror, stun her for 7s by ringing the Bell of São Jorge (from the Saguão), and pull the Pike Lever to sever her earring and claim Ward I.',
  },
  'codex.bestiary_moura.title': {
    pt: 'A Moura Encantada — "Zuleica" (Salão & Cisterna)',
    en: 'A Moura Encantada — "Zuleica" (Ballroom & Cistern)',
  },
  'codex.bestiary_moura.body': {
    pt: 'Espírito liminar das águas da Cisterna de Silves, evocada na Noite de São João. Flutua em seda marfim encharcada com cáusticas esmeralda-ouro e manifesta-se nos espelhos tremó do Salão de Baile.\n\n• Perigo: Deixa armadilhas de Ouro Falso que cintilam sem marca de ourives; tocar-lhes desperta a sua forma de serpente aquática.\n• Contramedidas: Corra as cortinas sobre os espelhos do Salão de Baile; rejeite o Ouro Falso; ofereça o verdadeiro Pente de Ouro (do Contador) e Alecrim fresco (do Salão de Baile) no rebordo de mármore da Cisterna para a libertar e receber a Marca II.',
    en: 'Liminal water-spirit from Silves’ Moorish cistern, awakening on St. John’s Eve in waterlogged ivory-gold silk with emerald caustics and haunting the Ballroom’s gilded tremó mirrors.\n\n• Hazard: Leaves gleaming Ouro Falso traps lacking goldsmith marks; touching them awakens her coiling water-serpent wrath.\n• Counterplay: Drape the Ballroom mirrors with velvet curtains; leave Ouro Falso untouched; place her authentic Golden Comb (from the Contador) and fresh Rosemary (from the Ballroom) on the Cisterna marble lip to release her and receive Ward II.',
  },
  'codex.bestiary_lobisomem.title': {
    pt: 'O Lobisomem — Dom Afonso, O Sétimo Filho',
    en: 'O Lobisomem — Dom Afonso, The Seventh Son',
  },
  'codex.bestiary_lobisomem.body': {
    pt: 'Sétimo filho varão do Visconde, fadado após erro no baptismo a correr sete adros sob o luar. Corre pelo Salão de Baile e Torreão arrastando uma algema partida que faz faíscas na pedra.\n\n• Contramedidas: Corra os cortinados de veludo para cortar o luar; quebre o fado queimando a sua casaca virada do avesso ou fazendo-lhe sangue com uma lanceta de prata (Marca IV — Ato III).',
    en: 'The Viscount’s seventh consecutive son, cursed after a botched baptism to run seven churchyards under moonlight. Stalks the upper wings and Torreão dragging a sparking iron wrist-chain.\n\n• Counterplay: Pull velvet drapes shut to cut moonlight; break his fado by burning his inverted frock coat or drawing blood with a silver lancet (Ward IV — Act III).',
  },
  'codex.bestiary_procissao.title': {
    pt: 'A Procissão das Almas — "A Companha"',
    en: 'A Procissão das Almas — "A Companha"',
  },
  'codex.bestiary_procissao.body': {
    pt: 'Cortejo espectral do Padre Baltazar e criados da casa emergindo da Cripta e Capela com círios que derretem em fémures humanos a arder em chama ciano-violeta.\n\n• Contramedidas: Apague o candeeiro de azeite e desvie o olhar; proteja-se com o Amuleto Signo-Saimão ou círculo de sal; toque o Sino da Capela três vezes com alecrim ardente (Marca V — Ato III).',
    en: 'Spectral penitent column of Padre Baltazar and retainers gliding up from the Crypt and Chapel bearing tallow tapers melting into burning human femurs.\n\n• Counterplay: Snuff your oil lantern and avert your gaze; shelter with the silver Signo-Saimão amulet or salt circle; toll the Chapel Bell thrice with burning rosemary (Ward V — Act III).',
  },
  'codex.blueprint_overview.title': {
    pt: 'Planta do Palácio de Val-da-Névoa (Marco 2 — 7 Espaços)',
    en: 'Blueprint of Palácio de Val-da-Névoa (Milestone 2 — 7 Spaces)',
  },
  'codex.blueprint_overview.body': {
    pt: '• Andar Nobre / Piso Térreo: Biblioteca ↔ Gabinete de Curiosidades → Escada de Serviço → Saguão Principal (Signo-Saimão & Portão Nobre) ↔ Salão de Baile (Piano Erard & Espelhos Tremó)\n• Subsolo (via Grade da Adega no Saguão): Adega Abobadada (A Coca & Lança de São Jorge) ↔ Cisterna Subterrânea (A Moura Encantada "Zuleica")\n• Alas Futuras (Marco 3): Capela Privada, Cripta Familiar, Aposentos (Sala Verde) & Torreão/Observatório.',
    en: '• Noble & Ground Floors: Library ↔ Cabinet of Curiosities → Escada de Serviço → Grand Saguão (Signo-Saimão & Portão Nobre) ↔ Ballroom (Erard Piano & Tremó Mirrors)\n• Subsolo (via Cellar Gate in Saguão): Vaulted Adega (A Coca & Pike of São Jorge) ↔ Underground Cistern (A Moura Encantada "Zuleica")\n• Upcoming Wings (Milestone 3): Private Chapel, Family Crypt, Noble Chambers (Sala Verde) & Torreão Observatory.',
  },

  // Victory Screen (Milestone 2 — Portão Nobre Dawn Escape)
  'victory.title': {
    pt: 'A Aurora de São João!',
    en: "St. John's Day Dawn!",
  },
  'victory.subtitle': {
    pt: 'Portão Nobre Libertado — As Três Marcas do Signo-Saimão Restauradas',
    en: 'Portão Nobre Unbarred — All Three Wards Restored to the Signo-Saimão',
  },
  'victory.body': {
    pt: 'Com O Fradinho apaziguado pelas migas, A Coca vencida pelo Rito de Monção e Zuleica libertada nas águas da Cisterna, as Três Marcas reacendem o Signo-Saimão do Saguão. A névoa do solstício estilhaça-se e o Dr. Duarte Álvares atravessa o Portão Nobre para a primeira luz dourada sobre a Serra de Sintra!',
    en: "With O Fradinho pacified by the migas pact, A Coca banished by the Monção Rite, and Zuleica freed in the Cisterna waters, all Three Wards ignite the Saguão's Signo-Saimão. The solstice mist shatters and Dr. Duarte Álvares steps through the wrought-iron Portão Nobre into the golden dawn over Sintra!",
  },
  'victory.stat_time': { pt: 'Tempo Decorrido', en: 'Time Elapsed' },
  'victory.stat_puzzles': { pt: 'Mecanismos & Ritos', en: 'Puzzles & Rites' },
  'victory.stat_codex': { pt: 'Entradas no Códice', en: 'Codex Entries Found' },
  'victory.stat_wards': { pt: 'Marcas Restauradas', en: 'Wards Restored' },
  'victory.play_again': { pt: 'Jogar Novamente', en: 'Play Again' },
};

export function getBilingual(key: string): BilingualText {
  return (
    TRANSLATIONS[key] ?? {
      pt: key,
      en: key,
    }
  );
}

export function t(key: string, lang: Language): string {
  const entry = TRANSLATIONS[key];
  if (!entry) return key;
  return entry[lang];
}

export function pickLang(text: BilingualText, lang: Language): string {
  return text[lang];
}
