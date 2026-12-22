/* ==========================================================================
   KeyFlow — Keyboard Layout, Finger Mapping & Progressive Curriculum
   ========================================================================== */

window.KEYFLOW_DATA = (() => {
  const FINGER_NAMES = {
    lp: 'Left Pinky',
    lr: 'Left Ring Finger',
    lm: 'Left Middle Finger',
    li: 'Left Index Finger',
    lt: 'Left Thumb',
    rt: 'Right Thumb',
    ri: 'Right Index Finger',
    rm: 'Right Middle Finger',
    rr: 'Right Ring Finger',
    rp: 'Right Pinky',
    th: 'Either Thumb',
  };

  const FINGER_COLORS = {
    lp: '#a78bfa',
    lr: '#60a5fa',
    lm: '#34d399',
    li: '#2dd4bf',
    lt: '#94a3b8',
    rt: '#94a3b8',
    ri: '#fbbf24',
    rm: '#34d399',
    rr: '#60a5fa',
    rp: '#a78bfa',
    th: '#38bdf8',
  };

  // Standard ANSI laptop keyboard rows
  // Each key: { id, main, sub?, u?, zone, mod?, bump?, chars? }
  const KEYBOARD_ROWS = [
    [
      { id: '`', main: '`', sub: '~', zone: 'lp' },
      { id: '1', main: '1', sub: '!', zone: 'lp' },
      { id: '2', main: '2', sub: '@', zone: 'lr' },
      { id: '3', main: '3', sub: '#', zone: 'lm' },
      { id: '4', main: '4', sub: '$', zone: 'li' },
      { id: '5', main: '5', sub: '%', zone: 'li' },
      { id: '6', main: '6', sub: '^', zone: 'ri' },
      { id: '7', main: '7', sub: '&', zone: 'ri' },
      { id: '8', main: '8', sub: '*', zone: 'rm' },
      { id: '9', main: '9', sub: '(', zone: 'rr' },
      { id: '0', main: '0', sub: ')', zone: 'rp' },
      { id: '-', main: '-', sub: '_', zone: 'rp' },
      { id: '=', main: '=', sub: '+', zone: 'rp' },
      { id: 'Backspace', main: '⌫', u: 1.9, zone: 'rp', mod: true },
    ],
    [
      { id: 'Tab', main: 'Tab', u: 1.45, zone: 'lp', mod: true },
      { id: 'q', main: 'Q', zone: 'lp' },
      { id: 'w', main: 'W', zone: 'lr' },
      { id: 'e', main: 'E', zone: 'lm' },
      { id: 'r', main: 'R', zone: 'li' },
      { id: 't', main: 'T', zone: 'li' },
      { id: 'y', main: 'Y', zone: 'ri' },
      { id: 'u', main: 'U', zone: 'ri' },
      { id: 'i', main: 'I', zone: 'rm' },
      { id: 'o', main: 'O', zone: 'rr' },
      { id: 'p', main: 'P', zone: 'rp' },
      { id: '[', main: '[', sub: '{', zone: 'rp' },
      { id: ']', main: ']', sub: '}', zone: 'rp' },
      { id: '\\', main: '\\', sub: '|', u: 1.45, zone: 'rp' },
    ],
    [
      { id: 'CapsLock', main: 'Caps', u: 1.75, zone: 'lp', mod: true },
      { id: 'a', main: 'A', zone: 'lp' },
      { id: 's', main: 'S', zone: 'lr' },
      { id: 'd', main: 'D', zone: 'lm' },
      { id: 'f', main: 'F', zone: 'li', bump: true },
      { id: 'g', main: 'G', zone: 'li' },
      { id: 'h', main: 'H', zone: 'ri' },
      { id: 'j', main: 'J', zone: 'ri', bump: true },
      { id: 'k', main: 'K', zone: 'rm' },
      { id: 'l', main: 'L', zone: 'rr' },
      { id: ';', main: ';', sub: ':', zone: 'rp' },
      { id: "'", main: "'", sub: '"', zone: 'rp' },
      { id: 'Enter', main: 'Enter', u: 2.15, zone: 'rp', mod: true },
    ],
    [
      { id: 'ShiftLeft', main: 'Shift', u: 2.25, zone: 'lp', mod: true },
      { id: 'z', main: 'Z', zone: 'lp' },
      { id: 'x', main: 'X', zone: 'lr' },
      { id: 'c', main: 'C', zone: 'lm' },
      { id: 'v', main: 'V', zone: 'li' },
      { id: 'b', main: 'B', zone: 'li' },
      { id: 'n', main: 'N', zone: 'ri' },
      { id: 'm', main: 'M', zone: 'ri' },
      { id: ',', main: ',', sub: '<', zone: 'rm' },
      { id: '.', main: '.', sub: '>', zone: 'rr' },
      { id: '/', main: '/', sub: '?', zone: 'rp' },
      { id: 'ShiftRight', main: 'Shift', u: 2.65, zone: 'rp', mod: true },
    ],
    [
      { id: 'ControlLeft', main: 'Ctrl', u: 1.35, zone: 'lp', mod: true },
      { id: 'MetaLeft', main: 'Win', u: 1.2, zone: 'lp', mod: true },
      { id: 'AltLeft', main: 'Alt', u: 1.2, zone: 'lt', mod: true },
      { id: ' ', main: 'Space', u: 6.2, zone: 'th', mod: true },
      { id: 'AltRight', main: 'Alt', u: 1.2, zone: 'rt', mod: true },
      { id: 'Fn', main: 'Fn', u: 1.2, zone: 'rp', mod: true },
      { id: 'ControlRight', main: 'Ctrl', u: 1.35, zone: 'rp', mod: true },
    ],
  ];

  // Build quick lookup: char -> { keyId, zone, shiftNeeded, shiftKeyId, shiftFinger }
  const SHIFT_SYMBOL_MAP = {
    '~': '`', '!': '1', '@': '2', '#': '3', '$': '4', '%': '5',
    '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', '_': '-', '+': '=',
    '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/',
  };

  const CHAR_MAP = {};
  KEYBOARD_ROWS.forEach((row) => {
    row.forEach((k) => {
      if (!k.mod || k.id === ' ') {
        CHAR_MAP[k.id] = { keyId: k.id, zone: k.zone };
      }
      if (k.id.length === 1 && /[a-z]/.test(k.id)) {
        const isLeftHand = k.zone.startsWith('l');
        CHAR_MAP[k.id.toUpperCase()] = {
          keyId: k.id,
          zone: k.zone,
          shiftKeyId: isLeftHand ? 'ShiftRight' : 'ShiftLeft',
          shiftFinger: isLeftHand ? 'rp' : 'lp',
        };
      }
    });
  });

  Object.entries(SHIFT_SYMBOL_MAP).forEach(([shifted, base]) => {
    const baseInfo = CHAR_MAP[base];
    if (!baseInfo) return;
    const isLeftHand = baseInfo.zone.startsWith('l');
    CHAR_MAP[shifted] = {
      keyId: base,
      zone: baseInfo.zone,
      shiftKeyId: isLeftHand ? 'ShiftRight' : 'ShiftLeft',
      shiftFinger: isLeftHand ? 'rp' : 'lp',
    };
  });

  CHAR_MAP['\n'] = { keyId: 'Enter', zone: 'rp' };

  function getKeyInfo(ch) {
    if (ch === ' ') {
      return { keyId: ' ', zone: 'th', finger: 'rt', label: 'Press Space with Either Thumb' };
    }
    const info = CHAR_MAP[ch];
    if (!info) {
      return { keyId: ch.toLowerCase(), zone: 'li', finger: 'li', label: `Press "${ch}"` };
    }
    const finger = info.zone === 'th' ? 'rt' : info.zone;
    const baseName = FINGER_NAMES[finger] || 'Finger';
    if (info.shiftKeyId) {
      const shiftHand = info.shiftKeyId === 'ShiftLeft' ? 'Left Shift' : 'Right Shift';
      return {
        keyId: info.keyId,
        zone: info.zone,
        finger,
        shiftKeyId: info.shiftKeyId,
        shiftFinger: info.shiftFinger,
        label: `${baseName} + ${shiftHand}`,
      };
    }
    return {
      keyId: info.keyId,
      zone: info.zone,
      finger,
      label: `Use ${baseName}`,
    };
  }

  // Progressive Muscle-Memory Curriculum
  const LESSONS = [
    {
      id: 'home-fj',
      num: 'Lesson 1',
      title: 'Home Row (F & J Anchors)',
      keys: 'F J',
      text: 'jjf jff fjf jfj fff jjj jfjf fjfj jjff ffjj jfjf fjf jjf jff fjj jff jfj fjf',
    },
    {
      id: 'home-dk',
      num: 'Lesson 2',
      title: 'Home Row (D & K Middle)',
      keys: 'D K + F J',
      text: 'ddk kkd dkf jkd fdk jkd dfjk kjfd djdk kdjf fjdk kdjf dfk jkd jdkf fkdj dfjk',
    },
    {
      id: 'home-sl',
      num: 'Lesson 3',
      title: 'Home Row (S & L Ring)',
      keys: 'S L + D K F J',
      text: 'ssl lls dsk jsl fsl jkl sld lds sljd flds jskl dlsj flsk jdkls sfjl ldks jfsd',
    },
    {
      id: 'home-full',
      num: 'Lesson 4',
      title: 'Full Home Row + G & H',
      keys: 'A S D F G H J K L ;',
      text: 'ask dad lad sad fall glad half hall dash flash glass flag gag had jag lag; a glad lad had a half glass; dad asks for a dash;',
    },
    {
      id: 'top-ei',
      num: 'Lesson 5',
      title: 'Top Row (E, I, R, U)',
      keys: 'E I R U + Home',
      text: 'red ride fire dear read lead deal real ideal fair hair rule sure pure true idea side tide wide glide drive slide require',
    },
    {
      id: 'top-full',
      num: 'Lesson 6',
      title: 'Full Top Row',
      keys: 'Q W E R T Y U I O P',
      text: 'write your quiet story power tower lower water later paper upper type true try pry you your top pop tip trip grip drop',
    },
    {
      id: 'bottom-full',
      num: 'Lesson 7',
      title: 'Bottom Row & Full Words',
      keys: 'Z X C V B N M , . /',
      text: 'calm mind, quick hands, move back and forth over every key. zero gaze down, just feel the home bumps under your index fingers.',
    },
    {
      id: 'bigrams',
      num: 'Lesson 8',
      title: 'Common Letter Pairs',
      keys: 'TH IN ER AN ON RE',
      text: 'the other another thing think there their weather together inner winner running morning letter better never enter center action',
    },
    {
      id: 'capitals',
      num: 'Lesson 9',
      title: 'Capitals & Punctuation',
      keys: 'Shift + . , ; : ? !',
      text: 'Practice daily, stay relaxed, and trust your fingers! Can you type this sentence without looking? Yes, steady rhythm beats pure speed.',
    },
    {
      id: 'numbers',
      num: 'Lesson 10',
      title: 'Numbers & Everyday Flow',
      keys: '0–9 + Full Keyboard',
      text: 'Order 42 arrived on May 18 at 9:30 AM. Call 555-0194 or send 76 files before 2026 ends. 100% focus builds 65 WPM smoothly.',
    },
  ];

  const SPEED_PASSAGES = [
    'Learning to touch type is one of the highest leverage skills you can build on a laptop. Once your fingers memorize where every letter lives, your thoughts flow straight onto the screen without breaking concentration to look down at the keyboard.',
    'Speed comes naturally from accuracy and steady rhythm. Keep your wrists hovering gently, rest your index fingers on the small bumps of F and J, and let each finger return home after every single press. Slow practice builds fast muscle memory.',
    'The best typists do not think about individual letters anymore. Their hands recognize common words and pairs automatically, moving like a musician playing a familiar chord progression. Ten calm minutes every day beats an hour once a week.',
    'Good posture helps your accuracy more than most people realize. Sit comfortably with the laptop centered in front of you, relax your shoulders, and breathe normally. When you miss a key, smile, reset on the home row, and keep moving forward.',
  ];

  const SAMPLE_PARAGRAPHS = [
    'I am training my fingers to remember every key on my laptop keyboard. No peeking down, only smooth and accurate rhythm from the home row.',
    'Clear mornings make deep work feel effortless. A quiet desk, a steady pace, and relaxed hands turn small daily habits into real skill over time.',
    'Every great writer starts with messy drafts and simple sentences. When your fingers keep up with your thoughts, editing becomes a joy instead of a chore.',
    'Before you press Enter, take a breath and check the rhythm of your hands. Accuracy builds speed naturally, while rushing only trains the wrong movements.',
    'The coffee shop on Fifth Street opens at 7:30 AM sharp. By 8:00, laptops hum quietly near the window as people plan projects, reply to emails, and sketch ideas.',
    'Good keyboard habits protect your wrists during long study or coding sessions. Keep your elbows comfortable, hover your palms lightly, and let each finger do its job.',
    'Technology changes quickly, yet clear communication never goes out of style. Whether writing notes, messages, or documentation, fluent typing saves hours every week.',
    'Small checkpoints keep big goals achievable. Track your weak keys, practice them calmly for five minutes, and watch your confidence grow day after day.',
  ];

  const SAMPLE_CUSTOM_TEXT = SAMPLE_PARAGRAPHS[0];

  function generateWeakKeyDrill(weakKeys) {
    if (!weakKeys || weakKeys.length === 0) {
      return 'the quick brown fox jumps over the lazy dog while calm fingers glide smoothly back to the home row keys';
    }
    const pool = ['a', 'e', 'i', 'o', 'u', 't', 'n', 's', 'r', 'd', 'l', 'h'];
    const words = [];
    for (let i = 0; i < 18; i++) {
      const target = weakKeys[i % weakKeys.length];
      if (i % 3 === 0) {
        // Pure anchor combo with weak key
        const neighbor = pool[(i * 3) % pool.length];
        words.push(`${target}${neighbor}${target}${neighbor}`);
      } else {
        // Pseudo-word embedding the weak key twice
        const p1 = pool[(i * 5 + 1) % pool.length];
        const p2 = pool[(i * 7 + 2) % pool.length];
        const p3 = pool[(i * 3 + 4) % pool.length];
        words.push(`${p1}${target}${p2}${target}${p3}`);
      }
    }
    return words.join(' ');
  }

  return {
    FINGER_NAMES,
    FINGER_COLORS,
    KEYBOARD_ROWS,
    LESSONS,
    SPEED_PASSAGES,
    SAMPLE_CUSTOM_TEXT,
    SAMPLE_PARAGRAPHS,
    getKeyInfo,
    generateWeakKeyDrill,
  };
})();
