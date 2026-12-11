(function () {
  'use strict';

  const spanish = {
    'Skip to game': 'Ir al juego', 'How to play': 'Cómo jugar', 'Progress': 'Progreso', 'Settings': 'Ajustes', 'New game': 'Nueva partida',
    'Solo adventure': 'Aventura en solitario', 'Dungeon Duel': 'Duelo en la mazmorra', 'Cursed Rooms': 'Salas malditas',
    'YOUR ADVENTURE': 'TU AVENTURA', 'VITALITY': 'VITALIDAD', 'EQUIPPED WEAPON': 'ARMA EQUIPADA', 'THE JOURNEY': 'EL VIAJE',
    'Dungeon deck': 'Mazo de la mazmorra', 'Current room': 'Sala actual', 'Potion used': 'Poción usada', 'SOLO ADVENTURE': 'AVENTURA EN SOLITARIO',
    'Battle sound': 'Sonido de batalla', 'On': 'Sí', 'Off': 'No', 'Yes': 'Sí', 'No': 'No', 'THE DUNGEON': 'LA MAZMORRA',
    'Enter the room': 'Entra en la sala', 'Choose your encounters wisely.': 'Elige tus encuentros con cuidado.', 'CHOOSE YOUR ENCOUNTERS': 'ELIGE TUS ENCUENTROS',
    'Next room': 'Siguiente sala', 'YOUR NEXT MOVE': 'TU PRÓXIMO MOVIMIENTO', 'Make your choice': 'Elige tu acción',
    'What will you face?': '¿A qué te enfrentarás?', 'Select a card above to see your options.': 'Elige una carta para ver tus opciones.',
    'Avoid this room': 'Evitar esta sala', 'Face the monster.': 'Enfréntate al monstruo.', 'Fight': 'Luchar', 'Barehanded': 'Sin arma',
    'Weapon selected. The higher card wins.': 'Arma elegida. Gana la carta más alta.', 'Choose a weapon card in the room or use your equipped weapon.': 'Elige un arma de la sala o usa tu arma equipada.',
    'A little restoration.': 'Un poco de recuperación.', 'Restore health, up to a maximum of 20.': 'Recupera salud hasta un máximo de 20.', 'Use potion': 'Usar poción',
    'A RECORD OF YOUR DESCENT': 'REGISTRO DE TU DESCENSO', 'Adventure log': 'Registro de aventura', 'Monster': 'Monstruo', 'Weapon': 'Arma', 'Potion': 'Poción',
    'YOUR FIRST DESCENT': 'TU PRIMER DESCENSO', 'Welcome to Scoundrel': 'Bienvenido a Scoundrel',
    'Choose a monster, then a weapon. Their values stay hidden until the fight.': 'Elige un monstruo y después un arma. Sus valores permanecen ocultos hasta la batalla.',
    'Choose your encounters.': 'Elige tus encuentros.', 'Survive the battle.': 'Sobrevive a la batalla.', 'Clear the dungeon.': 'Completa la mazmorra.',
    'Enter the dungeon': 'Entrar en la mazmorra', 'Read the rules': 'Leer las reglas', 'YOUR PREFERENCES': 'TUS PREFERENCIAS',
    'Language': 'Idioma', 'Some game text remains in English.': 'Parte del texto del juego sigue en inglés.', 'Spoken boasts': 'Bravuconadas habladas', 'Reduce motion': 'Reducir movimiento',
    'Solo checkpoint': 'Punto de guardado', 'Save checkpoint': 'Guardar partida', 'Load checkpoint': 'Cargar partida', 'Done': 'Listo',
    'Checkpoint saved on this device.': 'Partida guardada en este dispositivo.', 'No valid checkpoint found.': 'No hay una partida guardada válida.', 'Checkpoint loaded.': 'Partida cargada.',
    'YOUR RECORD': 'TU HISTORIAL', 'Your progress': 'Tu progreso', 'Achievements': 'Logros', 'Best solo scores': 'Mejores puntuaciones', 'Stored on this device.': 'Guardado en este dispositivo.',
    'No completed adventures yet.': 'Todavía no hay aventuras completadas.', 'Close settings': 'Cerrar ajustes', 'Close progress': 'Cerrar progreso', 'Close rules': 'Cerrar reglas',
    'The fight': 'La batalla', 'The monster falls': 'El monstruo cae', 'The monster prevails': 'El monstruo vence', 'Victory': 'Victoria', 'Defeat': 'Derrota', 'Draw': 'Empate',
    'Continue': 'Continuar', 'Next adventure': 'Siguiente aventura', 'View result': 'Ver resultado', 'Weapon wins': 'Gana el arma', 'Monster wins': 'Gana el monstruo',
    'THE WARDEN · DEMO OPPONENT': 'EL GUARDIÁN · OPONENTE DE DEMOSTRACIÓN', 'Leave match': 'Abandonar partida', 'Face the Warden.': 'Enfréntate al Guardián.',
    'Choose your side against the fictional opponent.': 'Elige tu bando contra el oponente ficticio.', 'Start match': 'Iniciar partida', 'Next round': 'Siguiente ronda', 'Swap sides': 'Cambiar de bando', 'Play again': 'Jugar de nuevo',
    'Ambient music': 'Música ambiental', 'Volume': 'Volumen', 'Larger text': 'Texto más grande', 'Higher contrast': 'Mayor contraste',
    'Colorblind-friendly suits': 'Palos distinguibles', 'Gamepad controls': 'Controles de mando', 'Graphics': 'Gráficos', 'Solo difficulty': 'Dificultad en solitario',
    'Difficulty applies to new solo adventures.': 'La dificultad se aplica a nuevas aventuras en solitario.', 'Collect local usage counts': 'Recopilar estadísticas locales',
    'Optional totals stay on this device and are never sent.': 'Los totales opcionales permanecen en este dispositivo y nunca se envían.',
    'Start guided fight': 'Iniciar combate guiado', 'First fight': 'Primer combate', 'End guide': 'Terminar guía',
    'Select a monster card in the room.': 'Selecciona una carta de monstruo en la sala.',
    'Select a weapon card, or choose an equipped weapon if available.': 'Selecciona una carta de arma o elige un arma equipada si está disponible.',
    'Press Fight to reveal both cards.': 'Pulsa Luchar para revelar ambas cartas.', 'Watch the battle, then continue your adventure.': 'Observa la batalla y continúa tu aventura.',
    'Good. Use potions to recover health and clear the dungeon.': 'Bien. Usa pociones para recuperar salud y completar la mazmorra.',
    'Replay': 'Repetición', 'Close replay': 'Cerrar repetición', 'Adventure': 'Aventura', 'Previous': 'Anterior', 'Next': 'Siguiente', 'Share highlight': 'Compartir momento',
    'Export or import a replay': 'Exportar o importar una repetición', 'Replay data': 'Datos de repetición', 'Prepare export': 'Preparar exportación', 'Load replay': 'Cargar repetición',
    'Replay data includes the shuffled deck and reveals hidden cards.': 'Los datos incluyen el mazo barajado y revelan las cartas ocultas.',
    'Local usage': 'Uso local', 'Clear usage counts': 'Borrar estadísticas locales'
  };
  const originals = new WeakMap();
  let language = 'en';

  function translate(value) {
    const trimmed = value.trim();
    let translated = Object.hasOwn(spanish, trimmed) ? spanish[trimmed] : undefined;
    if (!translated) {
      const card = /^(Monster|Weapon|Potion), card (\d+)(, selected)?$/.exec(trimmed);
      if (card) translated = `${spanish[card[1]]}, carta ${card[2]}${card[3] ? ', seleccionada' : ''}`;
    }
    return translated ? value.replace(trimmed, translated) : value;
  }

  function update(node, attribute) {
    const current = attribute ? node.getAttribute(attribute) : node.nodeValue;
    if (current === null) return;
    let entries = originals.get(node);
    if (!entries) { entries = {}; originals.set(node, entries); }
    const key = attribute || 'text';
    const previous = entries[key];
    const source = previous && current === previous.rendered ? previous.source : current;
    const rendered = language === 'es' ? translate(source) : source;
    entries[key] = { source, rendered };
    if (current !== rendered) {
      if (attribute) node.setAttribute(attribute, rendered);
      else node.nodeValue = rendered;
    }
  }

  function visit(root) {
    if (root.nodeType === Node.TEXT_NODE) { update(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE || ['SCRIPT', 'STYLE', 'OPTION'].includes(root.tagName)) return;
    if (root.hasAttribute('aria-label')) update(root, 'aria-label');
    for (const child of root.childNodes) visit(child);
  }

  const observer = new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === 'characterData') update(change.target);
      else if (change.type === 'attributes') update(change.target, change.attributeName);
      else change.addedNodes.forEach(visit);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label'] });
  window.ScoundrelLocale = { setLanguage(value) { language = value === 'es' ? 'es' : 'en'; document.documentElement.lang = language; visit(document.body); } };
})();