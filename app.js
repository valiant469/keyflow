/* ==========================================================================
   KeyFlow — Main Typing Engine & Interactive Modes
   ========================================================================== */

(() => {
  const DATA = window.KEYFLOW_DATA;
  const AUDIO = window.KEYFLOW_AUDIO;
  const STORAGE_KEY = 'keyflow_state_v1';

  // Persistent state
  const defaultStore = {
    theme: 'dark',
    sound: true,
    noPeek: false,
    strict: true,
    currentLessonIdx: 0,
    completedLessons: {}, // lessonId -> { bestWpm, bestAcc }
    keyStats: {},         // lowercaseKey -> { hits, misses }
    bestWpm: 0,
    totalKeys: 0,
    totalHits: 0,
  };

  let store = loadStore();

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultStore);
      return { ...structuredClone(defaultStore), ...JSON.parse(raw) };
    } catch {
      return structuredClone(defaultStore);
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {}
  }

  // Runtime session state
  const state = {
    mode: 'lessons',       // 'lessons' | 'weak' | 'speed' | 'custom' | 'heatmap'
    text: '',
    index: 0,
    startedAt: null,
    finished: false,
    correctCount: 0,
    errorCount: 0,
    streak: 0,
    bestStreak: 0,
    hadErrorAtIndex: new Set(),
    sessionMisses: {},     // key -> count
    speedDuration: 30,
    speedTimerId: null,
    timeLeft: 30,
    speedPassageIdx: 0,
    customText: DATA.SAMPLE_CUSTOM_TEXT,
    activeKeyFlashTimer: null,
  };

  // DOM References
  const el = {
    brandHome: document.getElementById('brandHome'),
    navTabs: document.querySelectorAll('.nav-tab'),
    themeToggle: document.getElementById('themeToggle'),
    soundToggle: document.getElementById('soundToggle'),
    noPeekToggle: document.getElementById('noPeekToggle'),
    strictToggle: document.getElementById('strictToggle'),

    statusRibbon: document.getElementById('statusRibbon'),
    lessonPickerBtn: document.getElementById('lessonPickerBtn'),
    ribbonTitle: document.getElementById('ribbonTitle'),
    speedOptions: document.getElementById('speedOptions'),
    progressContainer: document.getElementById('progressContainer'),
    progressFill: document.getElementById('progressFill'),
    progressText: document.getElementById('progressText'),
    timerChip: document.getElementById('timerChip'),
    metricTimer: document.getElementById('metricTimer'),
    metricWpm: document.getElementById('metricWpm'),
    metricAcc: document.getElementById('metricAcc'),
    metricStreak: document.getElementById('metricStreak'),

    practiceView: document.getElementById('practiceView'),
    customPanel: document.getElementById('customPanel'),
    customTextarea: document.getElementById('customTextarea'),
    startCustomBtn: document.getElementById('startCustomBtn'),
    sampleCustomBtn: document.getElementById('sampleCustomBtn'),

    fingerBadge: document.getElementById('fingerBadge'),
    fingerDot: document.getElementById('fingerDot'),
    fingerLabel: document.getElementById('fingerLabel'),
    promptViewport: document.getElementById('promptViewport'),
    promptLine: document.getElementById('promptLine'),
    virtualKeyboard: document.getElementById('virtualKeyboard'),
    handsSvg: document.getElementById('handsSvg'),

    heatmapView: document.getElementById('heatmapView'),
    heatmapKeyboard: document.getElementById('heatmapKeyboard'),
    hmBestWpm: document.getElementById('hmBestWpm'),
    hmTotalKeys: document.getElementById('hmTotalKeys'),
    hmLessonsDone: document.getElementById('hmLessonsDone'),
    hmOverallAcc: document.getElementById('hmOverallAcc'),
    weakKeysSummary: document.getElementById('weakKeysSummary'),
    trainWeakFromHeatmapBtn: document.getElementById('trainWeakFromHeatmapBtn'),
    resetStatsBtn: document.getElementById('resetStatsBtn'),

    lessonModal: document.getElementById('lessonModal'),
    closeLessonModal: document.getElementById('closeLessonModal'),
    lessonGrid: document.getElementById('lessonGrid'),

    completeModal: document.getElementById('completeModal'),
    completeBadge: document.getElementById('completeBadge'),
    completeTitle: document.getElementById('completeTitle'),
    completeSubtitle: document.getElementById('completeSubtitle'),
    resWpm: document.getElementById('resWpm'),
    resAcc: document.getElementById('resAcc'),
    resStreak: document.getElementById('resStreak'),
    resWeakWrap: document.getElementById('resWeakWrap'),
    resWeakKeys: document.getElementById('resWeakKeys'),
    retryBtn: document.getElementById('retryBtn'),
    practiceWeakAfterBtn: document.getElementById('practiceWeakAfterBtn'),
    nextBtn: document.getElementById('nextBtn'),
  };

  // Map of keyId -> DOM element on main virtual keyboard
  const keyElements = new Map();

  // ---------- Initialization ----------
  function init() {
    applyTheme(store.theme);
    AUDIO.setEnabled(store.sound);
    el.soundToggle.classList.toggle('muted', !store.sound);
    el.noPeekToggle.checked = store.noPeek;
    document.body.classList.toggle('no-peek', store.noPeek);
    el.strictToggle.checked = store.strict;
    el.customTextarea.value = state.customText;

    buildKeyboard(el.virtualKeyboard, keyElements, false);
    bindEvents();
    setMode('lessons');
  }

  function applyTheme(theme) {
    store.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', store.theme);
    saveStore();
  }

  function buildKeyboard(container, mapRef, isHeatmap) {
    container.innerHTML = '';
    DATA.KEYBOARD_ROWS.forEach((row) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'kb-row';
      row.forEach((k) => {
        const keyEl = document.createElement('div');
        keyEl.className = 'key';
        if (k.mod) keyEl.classList.add('mod');
        if (k.bump) keyEl.classList.add('home-bump');
        if (isHeatmap) keyEl.classList.add('hm-key');
        keyEl.style.setProperty('--u', k.u || 1);
        keyEl.dataset.key = k.id;
        keyEl.dataset.zone = k.zone;

        if (k.sub) {
          const subSpan = document.createElement('span');
          subSpan.className = 'key-sub';
          subSpan.textContent = k.sub;
          keyEl.appendChild(subSpan);
        }

        const mainSpan = document.createElement('span');
        mainSpan.className = 'key-main';
        mainSpan.textContent = k.main;
        keyEl.appendChild(mainSpan);

        rowEl.appendChild(keyEl);
        if (mapRef) mapRef.set(k.id, keyEl);
      });
      container.appendChild(rowEl);
    });
  }

  // ---------- Mode Switching ----------
  function setMode(mode) {
    stopSpeedTimer();
    hideModals();
    state.mode = mode;

    el.navTabs.forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    const isHeatmap = mode === 'heatmap';
    el.practiceView.classList.toggle('hidden', isHeatmap);
    el.statusRibbon.classList.toggle('hidden', isHeatmap);
    el.heatmapView.classList.toggle('hidden', !isHeatmap);

    el.customPanel.classList.toggle('hidden', mode !== 'custom');
    el.speedOptions.classList.toggle('hidden', mode !== 'speed');
    el.timerChip.style.display = mode === 'speed' ? 'inline-flex' : 'none';
    el.progressContainer.classList.toggle('hidden', mode === 'speed');

    if (isHeatmap) {
      renderHeatmap();
      return;
    }

    if (mode === 'lessons') {
      const lesson = DATA.LESSONS[store.currentLessonIdx] || DATA.LESSONS[0];
      el.ribbonTitle.textContent = `${lesson.num}: ${lesson.title}`;
      el.lessonPickerBtn.disabled = false;
      el.lessonPickerBtn.querySelector('.chevron-icon').style.display = '';
      startSession(lesson.text);
    } else if (mode === 'weak') {
      const weak = getWeakKeys(6);
      el.ribbonTitle.textContent = weak.length
        ? `Weak Keys Drill (${weak.map((k) => k.toUpperCase()).join(' ')})`
        : 'Weak Keys Drill (Starter Mix)';
      el.lessonPickerBtn.disabled = true;
      el.lessonPickerBtn.querySelector('.chevron-icon').style.display = 'none';
      startSession(DATA.generateWeakKeyDrill(weak));
    } else if (mode === 'speed') {
      el.ribbonTitle.textContent = `Speed Test · ${state.speedDuration}s`;
      el.lessonPickerBtn.disabled = true;
      el.lessonPickerBtn.querySelector('.chevron-icon').style.display = 'none';
      state.timeLeft = state.speedDuration;
      el.metricTimer.textContent = state.timeLeft;
      const passage = DATA.SPEED_PASSAGES[state.speedPassageIdx % DATA.SPEED_PASSAGES.length];
      startSession(passage);
    } else if (mode === 'custom') {
      el.ribbonTitle.textContent = 'Custom Text Practice';
      el.lessonPickerBtn.disabled = true;
      el.lessonPickerBtn.querySelector('.chevron-icon').style.display = 'none';
      startSession(cleanText(state.customText || DATA.SAMPLE_CUSTOM_TEXT));
    }
  }

  function cleanText(raw) {
    return raw.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // ---------- Session Management ----------
  function startSession(text) {
    stopSpeedTimer();
    state.text = text || DATA.LESSONS[0].text;
    state.index = 0;
    state.startedAt = null;
    state.finished = false;
    state.correctCount = 0;
    state.errorCount = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.hadErrorAtIndex = new Set();
    state.sessionMisses = {};
    state.timeLeft = state.speedDuration;

    el.metricWpm.textContent = '0';
    el.metricAcc.textContent = '100%';
    el.metricStreak.textContent = '0';
    el.metricTimer.textContent = state.timeLeft;
    updateProgress();
    renderPrompt();
    updateKeyboardHints();
    refreshKeyboardMasteryTints();
  }

  function stopSpeedTimer() {
    if (state.speedTimerId) {
      clearInterval(state.speedTimerId);
      state.speedTimerId = null;
    }
  }

  function startSpeedTimerIfNeeded() {
    if (state.mode !== 'speed' || state.speedTimerId) return;
    state.speedTimerId = setInterval(() => {
      state.timeLeft = Math.max(0, state.timeLeft - 1);
      el.metricTimer.textContent = state.timeLeft;
      updateLiveMetrics();
      if (state.timeLeft <= 0) {
        stopSpeedTimer();
        finishSession(true);
      }
    }, 1000);
  }

  // ---------- Rendering ----------
  function renderPrompt() {
    const windowBefore = 10;
    const windowAfter = 18;
    const start = Math.max(0, state.index - windowBefore);
    const end = Math.min(state.text.length, start + windowBefore + windowAfter + 1);

    const frag = document.createDocumentFragment();
    for (let i = start; i < end; i++) {
      const ch = state.text[i];
      const span = document.createElement('span');
      span.className = 'char';
      if (ch === ' ') {
        span.classList.add('space');
        span.textContent = i === state.index ? '␣' : '\u00A0';
      } else {
        span.textContent = ch;
      }

      if (i < state.index) {
        span.classList.add(state.hadErrorAtIndex.has(i) ? 'had-error' : 'correct');
      } else if (i === state.index) {
        span.classList.add('active');
      }
      frag.appendChild(span);
    }

    el.promptLine.innerHTML = '';
    el.promptLine.appendChild(frag);
  }

  function updateProgress() {
    const pct = state.text.length ? Math.round((state.index / state.text.length) * 100) : 0;
    el.progressFill.style.width = `${pct}%`;
    el.progressText.textContent = `${pct}%`;
  }

  function getWpm() {
    if (!state.startedAt) return 0;
    const elapsedMin = Math.max((performance.now() - state.startedAt) / 60000, 0.02);
    const words = state.correctCount / 5;
    return Math.round(words / elapsedMin);
  }

  function getAccuracy() {
    const total = state.correctCount + state.errorCount;
    if (total === 0) return 100;
    return Math.round((state.correctCount / total) * 100);
  }

  function updateLiveMetrics() {
    el.metricWpm.textContent = getWpm();
    el.metricAcc.textContent = `${getAccuracy()}%`;
    el.metricStreak.textContent = state.streak;
  }

  function updateKeyboardHints() {
    keyElements.forEach((kEl) => {
      kEl.classList.remove('target', 'target-shift');
    });
    el.handsSvg.querySelectorAll('.finger-shape').forEach((f) => {
      f.classList.remove('active', 'active-shift');
    });

    if (state.index >= state.text.length) {
      el.fingerLabel.textContent = 'Complete!';
      return;
    }

    const ch = state.text[state.index];
    const info = DATA.getKeyInfo(ch);
    const color = DATA.FINGER_COLORS[info.finger] || '#38bdf8';

    el.fingerDot.style.background = color;
    el.fingerDot.style.boxShadow = `0 0 10px ${color}`;
    el.fingerLabel.textContent = info.label;

    const targetEl = keyElements.get(info.keyId);
    if (targetEl) targetEl.classList.add('target');

    const fingerEl = el.handsSvg.querySelector(`.finger-shape[data-finger="${info.finger}"]`);
    if (fingerEl) fingerEl.classList.add('active');

    if (info.shiftKeyId) {
      const shiftEl = keyElements.get(info.shiftKeyId);
      if (shiftEl) shiftEl.classList.add('target-shift');
      const shiftFingerEl = el.handsSvg.querySelector(`.finger-shape[data-finger="${info.shiftFinger}"]`);
      if (shiftFingerEl) shiftFingerEl.classList.add('active-shift');
    }
  }

  function refreshKeyboardMasteryTints() {
    keyElements.forEach((kEl, keyId) => {
      kEl.classList.remove('hm-mastered', 'hm-learning', 'hm-weak');
      if (keyId.length !== 1 || keyId === ' ') return;
      const st = store.keyStats[keyId];
      if (!st) return;
      const total = st.hits + st.misses;
      if (total < 4) return;
      const acc = st.hits / total;
      if (acc >= 0.95) kEl.classList.add('hm-mastered');
      else if (acc >= 0.88) kEl.classList.add('hm-learning');
      else kEl.classList.add('hm-weak');
    });
  }

  function flashKey(keyId, isOk) {
    const kEl = keyElements.get(keyId);
    if (!kEl) return;
    const cls = isOk ? 'press-ok' : 'press-bad';
    kEl.classList.remove('press-ok', 'press-bad');
    void kEl.offsetWidth;
    kEl.classList.add(cls);
    setTimeout(() => kEl.classList.remove(cls), 160);
  }

  // ---------- Typing Input Handler ----------
  function handleKeyDown(e) {
    if (state.mode === 'heatmap') return;
    if (!el.lessonModal.classList.contains('hidden')) {
      if (e.key === 'Escape') closeLessonModal();
      return;
    }
    if (!el.completeModal.classList.contains('hidden')) {
      if (e.key === 'Enter') el.nextBtn.click();
      if (e.key === 'Escape') el.retryBtn.click();
      return;
    }
    // Allow typing normally inside custom text area
    if (document.activeElement === el.customTextarea) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      startSession(state.text);
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      goNextDrill();
      return;
    }

    // Ignore pure modifiers & shortcuts
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      return;
    }

    if (e.key === ' ') e.preventDefault();
    if (state.finished || state.index >= state.text.length) return;

    // Only handle printable single chars
    if (e.key.length !== 1) return;

    if (!state.startedAt) {
      state.startedAt = performance.now();
      startSpeedTimerIfNeeded();
    }

    const expected = state.text[state.index];
    const pressed = e.key;
    const expectedKeyId = DATA.getKeyInfo(expected).keyId;
    const pressedKeyId = pressed === ' ' ? ' ' : pressed.toLowerCase();

    // Update persistent stats bucket on the expected base key
    const statKey = expected === ' ' ? ' ' : expectedKeyId;
    if (!store.keyStats[statKey]) {
      store.keyStats[statKey] = { hits: 0, misses: 0 };
    }

    if (pressed === expected) {
      store.keyStats[statKey].hits += 1;
      store.totalKeys += 1;
      store.totalHits += 1;
      state.correctCount += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.index += 1;

      AUDIO.playClick();
      flashKey(expectedKeyId, true);
      updateProgress();
      updateLiveMetrics();

      if (state.index >= state.text.length) {
        if (state.mode === 'speed' && state.timeLeft > 0) {
          state.speedPassageIdx += 1;
          state.text += ' ' + DATA.SPEED_PASSAGES[state.speedPassageIdx % DATA.SPEED_PASSAGES.length];
        } else {
          finishSession(false);
          saveStore();
          return;
        }
      }

      renderPrompt();
      updateKeyboardHints();
      saveStore();
    } else {
      store.keyStats[statKey].misses += 1;
      store.totalKeys += 1;
      state.errorCount += 1;
      state.streak = 0;
      state.hadErrorAtIndex.add(state.index);
      if (statKey !== ' ') {
        state.sessionMisses[statKey] = (state.sessionMisses[statKey] || 0) + 1;
      }

      AUDIO.playError();
      flashKey(pressedKeyId, false);
      updateLiveMetrics();

      const activeChar = el.promptLine.querySelector('.char.active');
      if (activeChar) {
        activeChar.classList.remove('wrong-flash');
        void activeChar.offsetWidth;
        activeChar.classList.add('wrong-flash');
      }

      if (!store.strict) {
        state.index += 1;
        updateProgress();
        if (state.index >= state.text.length) {
          finishSession(false);
          saveStore();
          return;
        }
        renderPrompt();
        updateKeyboardHints();
      }
      saveStore();
    }
  }

  function finishSession(isTimeUp) {
    stopSpeedTimer();
    state.finished = true;
    AUDIO.playComplete();

    const wpm = getWpm();
    const acc = getAccuracy();
    if (wpm > store.bestWpm) store.bestWpm = wpm;

    if (state.mode === 'lessons') {
      const lesson = DATA.LESSONS[store.currentLessonIdx];
      const prev = store.completedLessons[lesson.id];
      store.completedLessons[lesson.id] = {
        bestWpm: Math.max(wpm, prev ? prev.bestWpm : 0),
        bestAcc: Math.max(acc, prev ? prev.bestAcc : 0),
      };
    }
    saveStore();

    // Populate complete modal
    el.completeBadge.textContent = isTimeUp ? 'Time Up!' : (state.mode === 'lessons' ? 'Lesson Complete' : 'Drill Complete');
    el.completeTitle.textContent = acc >= 96 ? 'Smooth, accurate flow!' : acc >= 88 ? 'Solid progress!' : 'Keep building muscle memory';
    el.completeSubtitle.textContent = acc >= 95
      ? 'Your hands remembered the positions without needing to rush.'
      : 'Slow down slightly and keep your eyes on the screen—accuracy builds speed.';
    el.resWpm.textContent = wpm;
    el.resAcc.textContent = `${acc}%`;
    el.resStreak.textContent = state.bestStreak;

    const missedEntries = Object.entries(state.sessionMisses)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    if (missedEntries.length > 0) {
      el.resWeakWrap.classList.remove('hidden');
      el.resWeakKeys.innerHTML = missedEntries
        .map(([k, count]) => `<span class="weak-pill">${k.toUpperCase()} ×${count}</span>`)
        .join('');
      el.practiceWeakAfterBtn.classList.remove('hidden');
    } else {
      el.resWeakWrap.classList.add('hidden');
      el.practiceWeakAfterBtn.classList.add('hidden');
    }

    if (state.mode === 'lessons') {
      const hasNext = store.currentLessonIdx < DATA.LESSONS.length - 1;
      el.nextBtn.textContent = hasNext ? 'Next Lesson →' : 'Start Speed Test →';
    } else {
      el.nextBtn.textContent = 'New Drill →';
    }

    el.completeModal.classList.remove('hidden');
    refreshKeyboardMasteryTints();
  }

  function goNextDrill() {
    if (state.mode === 'lessons') {
      if (store.currentLessonIdx < DATA.LESSONS.length - 1) {
        store.currentLessonIdx += 1;
        saveStore();
        setMode('lessons');
      } else {
        setMode('speed');
      }
    } else if (state.mode === 'weak') {
      setMode('weak');
    } else if (state.mode === 'speed') {
      state.speedPassageIdx += 1;
      setMode('speed');
    } else if (state.mode === 'custom') {
      loadRandomParagraph();
    } else {
      startSession(state.text);
    }
  }

  function loadRandomParagraph() {
    const list = DATA.SAMPLE_PARAGRAPHS || [DATA.SAMPLE_CUSTOM_TEXT];
    if (list.length <= 1) {
      state.customText = list[0];
    } else {
      const current = cleanText(el.customTextarea.value || state.customText);
      const others = list.filter((p) => p !== current);
      state.customText = others[Math.floor(Math.random() * others.length)];
    }
    el.customTextarea.value = state.customText;
    el.customTextarea.blur();
    startSession(state.customText);
  }

  // ---------- Weak Keys & Heatmap ----------
  function getWeakKeys(limit = 6) {
    return Object.entries(store.keyStats)
      .filter(([k, s]) => k !== ' ' && k.length === 1 && s.hits + s.misses >= 2)
      .map(([k, s]) => ({
        key: k,
        acc: s.hits / (s.hits + s.misses),
        misses: s.misses,
      }))
      .filter((item) => item.acc < 0.94)
      .sort((a, b) => a.acc - b.acc || b.misses - a.misses)
      .slice(0, limit)
      .map((item) => item.key);
  }

  function renderHeatmap() {
    const hmMap = new Map();
    buildKeyboard(el.heatmapKeyboard, hmMap, true);

    el.hmBestWpm.textContent = store.bestWpm;
    el.hmTotalKeys.textContent = store.totalKeys.toLocaleString();
    const doneCount = Object.keys(store.completedLessons).length;
    el.hmLessonsDone.textContent = `${doneCount} / ${DATA.LESSONS.length}`;
    el.hmOverallAcc.textContent = store.totalKeys
      ? `${Math.round((store.totalHits / store.totalKeys) * 100)}%`
      : '—';

    hmMap.forEach((kEl, keyId) => {
      const st = store.keyStats[keyId];
      if (!st || keyId.length !== 1 || keyId === ' ') return;
      const total = st.hits + st.misses;
      if (total < 1) return;
      const pct = Math.round((st.hits / total) * 100);
      if (pct > 95) kEl.classList.add('hm-mastered');
      else if (pct >= 88) kEl.classList.add('hm-learning');
      else kEl.classList.add('hm-weak');

      const pctEl = document.createElement('span');
      pctEl.className = 'hm-pct';
      pctEl.textContent = `${pct}%`;
      kEl.appendChild(pctEl);
    });

    const weak = getWeakKeys(8);
    if (weak.length === 0) {
      el.weakKeysSummary.innerHTML = `<span class="muted">${
        store.totalKeys < 10
          ? 'Complete a lesson to populate your personal key heatmap.'
          : 'Awesome accuracy! No weak keys detected right now.'
      }</span>`;
    } else {
      el.weakKeysSummary.innerHTML = weak
        .map((k) => {
          const st = store.keyStats[k];
          const pct = Math.round((st.hits / (st.hits + st.misses)) * 100);
          return `<span class="weak-pill">${k.toUpperCase()} · ${pct}%</span>`;
        })
        .join('');
    }
  }

  // ---------- Lesson Picker Modal ----------
  function openLessonModal() {
    el.lessonGrid.innerHTML = '';
    DATA.LESSONS.forEach((lesson, idx) => {
      const btn = document.createElement('button');
      const isDone = Boolean(store.completedLessons[lesson.id]);
      const isCurrent = idx === store.currentLessonIdx;
      btn.className = 'lesson-card';
      if (isCurrent) btn.classList.add('current');
      if (isDone) btn.classList.add('done');

      const statusHtml = isDone
        ? `<span class="lesson-status done">${store.completedLessons[lesson.id].bestWpm} WPM · ${store.completedLessons[lesson.id].bestAcc}%</span>`
        : isCurrent
          ? `<span class="lesson-status active">Current</span>`
          : '';

      btn.innerHTML = `
        <div class="lesson-card-top">
          <span class="lesson-num">${lesson.num}</span>
          ${statusHtml}
        </div>
        <div class="lesson-title">${lesson.title}</div>
        <div class="lesson-keys">${lesson.keys}</div>
      `;

      btn.addEventListener('click', () => {
        store.currentLessonIdx = idx;
        saveStore();
        closeLessonModal();
        setMode('lessons');
      });

      el.lessonGrid.appendChild(btn);
    });
    el.lessonModal.classList.remove('hidden');
  }

  function closeLessonModal() {
    el.lessonModal.classList.add('hidden');
  }

  function hideModals() {
    el.lessonModal.classList.add('hidden');
    el.completeModal.classList.add('hidden');
  }

  // ---------- Event Binding ----------
  function bindEvents() {
    document.addEventListener('keydown', handleKeyDown);

    el.brandHome.addEventListener('click', () => setMode('lessons'));

    el.navTabs.forEach((tab) => {
      tab.addEventListener('click', () => setMode(tab.dataset.mode));
    });

    el.themeToggle.addEventListener('click', () => {
      applyTheme(store.theme === 'dark' ? 'light' : 'dark');
    });

    el.soundToggle.addEventListener('click', () => {
      store.sound = !store.sound;
      AUDIO.setEnabled(store.sound);
      el.soundToggle.classList.toggle('muted', !store.sound);
      saveStore();
    });

    el.noPeekToggle.addEventListener('change', (e) => {
      store.noPeek = e.target.checked;
      document.body.classList.toggle('no-peek', store.noPeek);
      saveStore();
    });

    el.strictToggle.addEventListener('change', (e) => {
      store.strict = e.target.checked;
      saveStore();
    });

    el.lessonPickerBtn.addEventListener('click', () => {
      if (state.mode === 'lessons') openLessonModal();
    });

    el.closeLessonModal.addEventListener('click', closeLessonModal);
    el.lessonModal.addEventListener('click', (e) => {
      if (e.target === el.lessonModal) closeLessonModal();
    });

    el.speedOptions.querySelectorAll('.chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        el.speedOptions.querySelectorAll('.chip-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.speedDuration = Number(btn.dataset.duration);
        setMode('speed');
      });
    });

    el.startCustomBtn.addEventListener('click', () => {
      const cleaned = cleanText(el.customTextarea.value);
      if (!cleaned) return;
      state.customText = cleaned;
      el.customTextarea.blur();
      startSession(cleaned);
    });

    el.sampleCustomBtn.addEventListener('click', () => {
      loadRandomParagraph();
    });

    el.retryBtn.addEventListener('click', () => {
      hideModals();
      startSession(state.text);
    });

    el.practiceWeakAfterBtn.addEventListener('click', () => {
      hideModals();
      setMode('weak');
    });

    el.nextBtn.addEventListener('click', () => {
      hideModals();
      goNextDrill();
    });

    el.trainWeakFromHeatmapBtn.addEventListener('click', () => setMode('weak'));

    el.resetStatsBtn.addEventListener('click', () => {
      if (!confirm('Reset all saved KeyFlow stats, heatmap data, and completed lessons?')) return;
      store.keyStats = {};
      store.completedLessons = {};
      store.bestWpm = 0;
      store.totalKeys = 0;
      store.totalHits = 0;
      saveStore();
      renderHeatmap();
      refreshKeyboardMasteryTints();
    });

    el.promptViewport.addEventListener('click', () => {
      el.promptViewport.focus();
    });
  }

  init();
})();
