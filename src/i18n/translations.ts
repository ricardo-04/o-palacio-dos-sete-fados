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
    pt: 'Ato II — A Biblioteca e o Gabinete de Curiosidades',
    en: 'Act II — The Library & Cabinet of Curiosities',
  },
  'game.premise': {
    pt: 'Convocado como etnógrafo por uma carta selada a lacre, o Dr. Duarte Álvares vê-se encerrado no Palácio de Val-da-Névoa. Decifre os mecanismos oitocentistas, apazigue O Fradinho da Mão Furada e descubra a Escada de Serviço antes da Sétima Badalada.',
    en: 'Summoned as an ethnographer by a wax-sealed letter, Dr. Duarte Álvares finds himself locked inside Palácio de Val-da-Névoa. Decipher 19th-century mechanisms, appease O Fradinho da Mão Furada, and uncover the hidden Escada de Serviço before the Seventh Toll.',
  },

  // Buttons & Menus
  'ui.play': { pt: 'Entrar no Palácio', en: 'Enter the Palace' },
  'ui.resume': { pt: 'Continuar', en: 'Resume' },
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

  // Dynamic Objectives
  'obj.explore': {
    pt: 'Investigue a Biblioteca e o Gabinete de Curiosidades. Leia a carta de Vasconcelos e abra o Contador Indo-Português.',
    en: 'Investigate the Library and Cabinet of Curiosities. Read the Vasconcelos letter and unlock the Indo-Portuguese Contador.',
  },
  'obj.daguerreotype': {
    pt: 'Inspecione o Daguerreótipo em 3D e incline-o à luz do luar para revelar o código da Esfera Armilar.',
    en: 'Inspect the Daguerreotype in 3D and tilt it under moonlight to uncover the Armillary Sphere alignment code.',
  },
  'obj.armillary': {
    pt: 'Alinhe os 3 anéis da Esfera Armilar (III · VI · IX) para obter o Selo de Cera e vedar a fechadura.',
    en: 'Align the 3 rings of the Brass Armillary Sphere (III · VI · IX) to claim the Sealing Wax and seal the keyhole.',
  },
  'obj.azulejo': {
    pt: 'Complete o Silhar de Azulejos deslizante na Biblioteca para abrir a Estante Secreta.',
    en: 'Solve the sliding Azulejo tile mosaic in the Library to open the Secret Bookcase.',
  },
  'obj.migas': {
    pt: 'Combine o Pires da Vista Alegre com Pão e Vinho do Porto no Inventário e coloque a Oferenda de Migas na lareira para apaziguar O Fradinho.',
    en: 'Combine the Vista Alegre Saucer with Breadcrumbs & Port Wine in Inventory, then place the Migas Offering at the hearth to appease O Fradinho.',
  },
  'obj.escape': {
    pt: 'Recolha a Marca III (Chave de Paletão do Fradinho) e destranque a Porta da Escada de Serviço atrás da Estante Secreta!',
    en: 'Claim Ward III (Fradinho Skeleton Key) and unlock the Escada de Serviço exit door behind the Secret Bookcase!',
  },

  // Verbs
  'verb.examine': { pt: 'Inspecionar', en: 'Examine' },
  'verb.pickup': { pt: 'Recolher', en: 'Take' },
  'verb.slide': { pt: 'Deslizar', en: 'Slide' },
  'verb.rotate': { pt: 'Rodar', en: 'Rotate' },
  'verb.use': { pt: 'Interagir', en: 'Use' },
  'verb.door': { pt: 'Abrir', en: 'Open' },
  'verb.toggle': { pt: 'Mover', en: 'Toggle' },

  // Interactable World Labels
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
    pt: 'Porta da Escada de Serviço',
    en: 'Escada de Serviço Door',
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

  // Items — Names & Descriptions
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
  'item.chave_gabinete.name': {
    pt: 'Chave da Cristaleira',
    en: 'Vitrine Brass Key',
  },
  'item.chave_gabinete.desc': {
    pt: 'Pequena chave de latão escondida no segredo do Contador Indo-Português. Abre a cristaleira do Gabinete de Curiosidades.',
    en: 'Delicate brass key hidden inside the Indo-Portuguese Contador secret tray. Unlocks the Cabinet of Curiosities vitrine.',
  },
  'item.pente_ouro.name': {
    pt: 'Pente de Ouro Verdadeiro',
    en: 'Authentic Golden Comb',
  },
  'item.pente_ouro.desc': {
    pt: 'Relíquia mourisca com pátina genuína e marca de ourives de Silves, roubada pelo 3.º Visconde à Moura Encantada da Cisterna.',
    en: 'Genuine tarnished Moorish comb bearing Silves goldsmith marks, stolen by the 3rd Viscount from Zuleica of the Cistern.',
  },
  'item.selo_cera.name': {
    pt: 'Selo de Cera Carmesim',
    en: 'Crimson Sealing Wax',
  },
  'item.selo_cera.desc': {
    pt: 'Bastão de lacre aquecido com o sinete dos Vasconcelos. Veda fechaduras contra a intrusão d’O Fradinho da Mão Furada.',
    en: 'Warm crimson sealing wax bearing the Vasconcelos signet. Plugs keyholes to block O Fradinho da Mão Furada.',
  },
  'item.daguerreotipo.name': {
    pt: 'Daguerreótipo do Solstício',
    en: 'Solstice Daguerreotype',
  },
  'item.daguerreotipo.desc': {
    pt: 'Placa de cobre prateado em estojo de veludo (c. 1854). Incline a superfície espelhada à luz oblíqua na inspeção 3D.',
    en: 'Silvered copperplate portrait in a velvet case (c. 1854). Tilt its reflective plate at an oblique angle during 3D inspection.',
  },
  'item.pocket_watch.name': {
    pt: 'Relógio de Bolso Savonnette',
    en: 'Savonnette Pocket Watch',
  },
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
  'item.signo_saimao.name': {
    pt: 'Amuleto Signo-Saimão',
    en: 'Silver Signo-Saimão Amulet',
  },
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
    pt: 'Chave de paletão em latão enegrecido cedida pelo Fradinho apaziguado. Destranca a Porta da Escada de Serviço para o Torreão.',
    en: 'Tarnished brass skeleton key yielded by the appeased Fradinho. Unlocks the Escada de Serviço door leading toward the Torreão.',
  },

  // Toasts & Feedback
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
  'toast.no_salt_left': {
    pt: 'Recolha primeiro a Bolsa de Sal Grosso na mesa lateral da Biblioteca.',
    en: 'Collect the Coarse Sea Salt Pouch from the Library side table first.',
  },
  'toast.drapes_closed': {
    pt: 'Cortinados de veludo corridos — o luar frio de Sintra foi cortado.',
    en: 'Heavy velvet drapes drawn shut — the cold Sintra moonlight is blocked.',
  },
  'toast.drapes_opened': {
    pt: 'Cortinados abertos — feixes de luar atravessam o salão.',
    en: 'Velvet drapes opened — shafts of cold moonlight spill across the room.',
  },

  // Codex Entries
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

  // Bestiary Entries (All 5 Portuguese Folklore Antagonists!)
  'codex.bestiary_fradinho.title': {
    pt: 'O Fradinho da Mão Furada (Ativo nesta Ala)',
    en: 'O Fradinho da Mão Furada (Active in This Wing)',
  },
  'codex.bestiary_fradinho.body': {
    pt: 'Duende doméstico do folclore português (documentado por Teófilo Braga e Leite de Vasconcelos). Enverga burel franciscano roto e um carapuço vermelho pontiagudo, com um furo circular em brasa atravessando-lhe a palma esquerda.\n\n• Comportamento: Escoa-se por fechaduras destapadas, esconde artefactos e desalinhará mecanismos.\n• Contramedidas: Vede fechaduras com Selo de Cera Carmesim; espalhe Sal Grosso (cai de joelhos num ciclo de contagem pois os grãos caem pela mão furada); ofereça Migas em Vinho do Porto na lareira para obter a Marca III.',
    en: 'Iconic Portuguese household imp (documented by Teófilo Braga & Leite de Vasconcelos). Wears tattered Franciscan burel and an oversized vivid crimson pointed hood, bearing a glowing circular ember hole straight through his left palm.\n\n• Behavior: Slips through unsealed keyholes, rattles cabinets, and scrambles dials.\n• Counterplay: Plug keyholes with Crimson Sealing Wax; scatter Coarse Salt (locks him in an endless counting loop as salt pours through his pierced hand); offer Migas & Port Wine at the hearth to claim Ward III.',
  },
  'codex.bestiary_moura.title': {
    pt: 'A Moura Encantada — "Zuleica"',
    en: 'A Moura Encantada — "Zuleica"',
  },
  'codex.bestiary_moura.body': {
    pt: 'Espírito liminar das águas da Cisterna de Silves, evocada na Noite de São João. Flutua em seda encharcada penteando cabelos negros com um Pente de Ouro.\n\n• Perigo: Deixa armadilhas de Ouro Falso que cintilam sem marca de ourives.\n• Contramedidas: Inspecione sempre ouro suspeito em 3D antes de o recolher; cubra espelhos tremó; devolva o verdadeiro Pente de Ouro com Alecrim na Cisterna (Ato II/III).',
    en: 'Liminal water-spirit from Silves’ Moorish cistern, awakening on St. John’s Eve in waterlogged silk with a golden comb.\n\n• Hazard: Leaves gleaming Ouro Falso traps lacking hallmarks.\n• Counterplay: Always inspect suspicious gold in 3D before taking it; drape gilded tremó mirrors; return her authentic Golden Comb with Rosemary at the Cisterna.',
  },
  'codex.bestiary_coca.title': {
    pt: 'A Coca de Val-da-Névoa',
    en: 'A Coca de Val-da-Névoa',
  },
  'codex.bestiary_coca.body': {
    pt: 'Dragão processional da Festa da Coca de Monção (Corpo de Deus), fundido com escamas fluviais na Adega do Subsolo. Mandíbula articulada a molas de ferro e brinco de prata na orelha esquerda.\n\n• Contramedidas: Abrigue-se em nichos escuros, atordoe com o Sino de São Jorge e atinja o seu brinco de prata para conquistar a Marca I.',
    en: 'Processional dragon from Monção’s Festa da Coca, fused with wet river scales in the vaulted Adega cellar. Features iron-spring jaws and a tarnished silver hoop earring.\n\n• Counterplay: Duck into dark alcoves, stun with the Bell of São Jorge, and sever its silver earring to claim Ward I.',
  },
  'codex.bestiary_lobisomem.title': {
    pt: 'O Lobisomem — Dom Afonso, O Sétimo Filho',
    en: 'O Lobisomem — Dom Afonso, The Seventh Son',
  },
  'codex.bestiary_lobisomem.body': {
    pt: 'Sétimo filho varão do Visconde, fadado após erro no baptismo a correr sete adros sob o luar. Corre pelo Salão de Baile e Torreão arrastando uma algema partida que faz faíscas na pedra.\n\n• Contramedidas: Corra os cortinados de veludo para cortar o luar; quebre o fado queimando a sua casaca virada do avesso ou fazendo-lhe sangue com uma lanceta de prata (Marca IV).',
    en: 'The Viscount’s seventh consecutive son, cursed after a botched baptism to run seven churchyards under moonlight. Stalks the Ballroom and Torreão dragging a sparking iron wrist-chain.\n\n• Counterplay: Pull velvet drapes shut to cut moonlight; break his fado by burning his inverted frock coat or drawing blood with a silver lancet (Ward IV).',
  },
  'codex.bestiary_procissao.title': {
    pt: 'A Procissão das Almas — "A Companha"',
    en: 'A Procissão das Almas — "A Companha"',
  },
  'codex.bestiary_procissao.body': {
    pt: 'Cortejo espectral do Padre Baltazar e criados da casa emergindo da Cripta e Capela com círios que derretem em fémures humanos a arder em chama ciano-violeta.\n\n• Contramedidas: Apague o candeeiro de azeite e desvie o olhar; proteja-se com o Amuleto Signo-Saimão ou círculo de sal; toque o Sino da Capela três vezes com alecrim ardente (Marca V).',
    en: 'Spectral penitent column of Padre Baltazar and retainers gliding up from the Crypt and Chapel bearing tallow tapers melting into burning human femurs.\n\n• Counterplay: Snuff your oil lantern and avert your gaze; shelter with the silver Signo-Saimão amulet or salt circle; toll the Chapel Bell thrice with burning rosemary (Ward V).',
  },
  'codex.blueprint_overview.title': {
    pt: 'Planta do Palácio de Val-da-Névoa (4 Pisos)',
    en: 'Blueprint of Palácio de Val-da-Névoa (4 Tiers)',
  },
  'codex.blueprint_overview.body': {
    pt: '• Piso 4 — Torreão / Miradouro / Sótão (Esfera Armilar Mestre)\n• Piso 3 — Andar Nobre: Escadaria Nobre → Sala Azul → Salão de Baile → Sala de Jantar · [ALA ATUAL: Biblioteca ↔ Gabinete de Curiosidades → Escada de Serviço]\n• Piso 2 — Piso Térreo: Saguão (Signo-Saimão), Capela Privada, Jardim de Inverno, Cozinha & Corredor de Criados\n• Piso 1 — Subsolo: Adega, Cisterna Subterrânea, Cripta Familiar & Túnel de Fuga',
    en: '• Level 4 — Torreão / Miradouro / Sótão (Master Armillary Sphere)\n• Level 3 — Andar Nobre: Grand Staircase → Sala Azul → Ballroom → Dining Room · [CURRENT WING: Library ↔ Cabinet of Curiosities → Escada de Serviço]\n• Level 2 — Ground Floor: Saguão (Signo-Saimão), Private Chapel, Winter Garden, Kitchen & Servants’ Corridor\n• Level 1 — Subsolo: Vaulted Adega, Underground Cistern, Family Crypt & Escape Tunnel',
  },

  // Victory Screen
  'victory.title': {
    pt: 'A Escada de Serviço Abre-se!',
    en: 'The Hidden Passage Opens!',
  },
  'victory.subtitle': {
    pt: 'Ato II Concluído — Marca III Conquistada',
    en: 'Act II Complete — Ward III Claimed',
  },
  'victory.body': {
    pt: 'Com O Fradinho da Mão Furada apaziguado pelo antigo pacto das migas e o Silhar de Azulejos restaurado, o Dr. Duarte Álvares atravessa a Estante Neo-Manuelina rumo à estreita Escada de Serviço. Acima, na bruma de Sintra, o Torreão aguarda a próxima badalada…',
    en: 'With O Fradinho da Mão Furada pacified by the old migas pact and the Azulejo mosaic restored, Dr. Duarte Álvares steps past the Neo-Manueline Bookcase into the narrow Escada de Serviço. Above in the Sintra mist, the Torreão awaits the next midnight toll…',
  },
  'victory.stat_time': { pt: 'Tempo Decorrido', en: 'Time Elapsed' },
  'victory.stat_puzzles': { pt: 'Mecanismos Resolvidos', en: 'Mechanisms Solved' },
  'victory.stat_codex': { pt: 'Entradas no Códice', en: 'Codex Entries Found' },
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
