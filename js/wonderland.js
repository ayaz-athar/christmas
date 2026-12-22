(() => {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Core DOM references
    const sceneEl = document.getElementById('wonderlandScene');
    const starsLayer = document.getElementById('starsLayer');
    const bgPinesEl = document.getElementById('bgPines');
    const treeLightsLayer = document.getElementById('treeLightsLayer');
    const treeOrnamentsLayer = document.getElementById('treeOrnamentsLayer');

    const introCurtain = document.getElementById('introCurtain');
    const enterBtn = document.getElementById('enterWonderlandBtn');
    const reactionToast = document.getElementById('reactionToast');

    const christmasTree = document.getElementById('christmasTree');
    const treeStar = document.getElementById('treeStar');
    const winterGirl = document.getElementById('winterGirl');
    const snowmanEl = document.getElementById('snowmanCharacter');

    const musicToggleBtn = document.getElementById('musicToggleBtn');
    const playIcon = document.getElementById('playIcon');
    const pauseIcon = document.getElementById('pauseIcon');
    const musicCrest = document.getElementById('musicCrest');
    const musicStatus = document.getElementById('musicStatus');
    const visualizerBarsWrap = document.getElementById('visualizerBars');
    const visualizerBars = Array.from(visualizerBarsWrap.querySelectorAll('.vis-bar'));
    const muteBtn = document.getElementById('muteBtn');
    const volHighIcon = document.getElementById('volHighIcon');
    const volMuteIcon = document.getElementById('volMuteIcon');
    const volumeSlider = document.getElementById('volumeSlider');

    const treeLightsBtn = document.getElementById('treeLightsBtn');
    const snowToggleBtn = document.getElementById('snowToggleBtn');
    const intensityChips = Array.from(document.querySelectorAll('.intensity-chip'));
    const sparkleTriggerBtn = document.getElementById('sparkleTriggerBtn');

    const audioSourceBtn = document.getElementById('audioSourceBtn');
    const audioModal = document.getElementById('audioModal');
    const closeAudioModalBtn = document.getElementById('closeAudioModalBtn');
    const localAudioFileInput = document.getElementById('localAudioFileInput');
    const useFallbackAudioBtn = document.getElementById('useFallbackAudioBtn');

    // Initialize Canvas Snow & Sparkle Engine
    const fxCanvas = document.getElementById('fxCanvas');
    const fx = new window.WinterFXCanvas(fxCanvas, prefersReducedMotion);
    fx.start();

    // Initialize Audio Engine ("Snowman" by Sia + Web Audio Winter Music Box fallback)
    const audioEngine = new window.ChristmasAudioEngine(window.CHRISTMAS_AUDIO_CONFIG || {});

    // Populate atmospheric sky stars, background pines, tree lights, and ornaments
    populateStars(starsLayer);
    populateBackgroundPines(bgPinesEl);
    populateTreeLights(treeLightsLayer);
    populateTreeOrnaments(treeOrnamentsLayer);

    // Toast notification helper
    let toastTimer = null;
    function showReaction(message, duration = 3200) {
      reactionToast.textContent = message;
      reactionToast.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        reactionToast.classList.remove('is-visible');
      }, duration);
    }

    // Sync Audio UI State
    function syncAudioUI(state) {
      if (state.isPlaying) {
        playIcon.classList.add('hidden');
        pauseIcon.classList.remove('hidden');
        musicCrest.classList.add('is-playing');
        visualizerBarsWrap.classList.add('is-active');
        musicToggleBtn.setAttribute('aria-pressed', 'true');
      } else {
        playIcon.classList.remove('hidden');
        pauseIcon.classList.add('hidden');
        musicCrest.classList.remove('is-playing');
        visualizerBarsWrap.classList.remove('is-active');
        musicToggleBtn.setAttribute('aria-pressed', 'false');
      }

      if (state.isMuted || state.volume === 0) {
        volHighIcon.classList.add('hidden');
        volMuteIcon.classList.remove('hidden');
      } else {
        volHighIcon.classList.remove('hidden');
        volMuteIcon.classList.add('hidden');
      }

      volumeSlider.value = String(Math.round(state.volume * 100));
      musicStatus.textContent =
        state.mode === 'licensed-file'
          ? state.isPlaying
            ? 'Now Playing'
            : 'Track Ready'
          : state.isPlaying
            ? 'Winter Music Box'
            : 'Click Play or + Audio';
    }

    audioEngine.onStateChange = syncAudioUI;
    audioEngine.emitState();

    // Live Visualizer Animation Loop
    function updateVisualizer() {
      const levels = audioEngine.getVisualizerLevels(visualizerBars.length);
      for (let i = 0; i < visualizerBars.length; i++) {
        const px = Math.round(4 + levels[i] * 17);
        visualizerBars[i].style.height = `${px}px`;
      }
      requestAnimationFrame(updateVisualizer);
    }
    requestAnimationFrame(updateVisualizer);

    // 1. Enter Christmas Wonderland Curtain Action
    enterBtn.addEventListener('click', async () => {
      introCurtain.classList.add('is-dismissed');
      sceneEl.classList.add('is-entered');
      await audioEngine.play();

      setTimeout(() => {
        triggerTreeMagic(false);
        showReaction('Tap the tree, ornaments, girl, or snowman for Christmas magic', 4600);
      }, 360);
    });

    // 2. Christmas Tree & Star Click Interactions
    let treeSparkleTimer = null;
    function triggerTreeMagic(withToast = true) {
      christmasTree.classList.add('is-sparkling');
      clearTimeout(treeSparkleTimer);
      treeSparkleTimer = setTimeout(() => {
        christmasTree.classList.remove('is-sparkling');
      }, 1150);

      fx.spawnTreeCascade(christmasTree.getBoundingClientRect());
      const starRect = treeStar.getBoundingClientRect();
      fx.spawnSparkles(
        starRect.left + starRect.width / 2,
        starRect.top + starRect.height / 2,
        30,
        ['#fffdf2', '#ffd166', '#ffbe4d', '#ffffff']
      );
      audioEngine.playTreeMagicGlissando();

      if (withToast) {
        showReaction('The Christmas tree shimmers with golden holiday magic!');
      }
    }

    bindInteractiveClick(christmasTree, (e) => {
      if (e.target && e.target.classList.contains('ornament')) return;
      triggerTreeMagic(true);
    });

    sparkleTriggerBtn.addEventListener('click', () => {
      triggerTreeMagic(true);
    });

    // 3. Individual Clickable Ornament Interactions
    treeOrnamentsLayer.addEventListener('click', (e) => {
      const ornament = e.target.closest('.ornament');
      if (!ornament) return;
      e.stopPropagation();

      const idx = Number(ornament.dataset.index || 0);
      const tone = ornament.dataset.tone || 'gold';
      const nowGlowing = ornament.classList.toggle('is-glowing');

      const rect = ornament.getBoundingClientRect();
      const paletteMap = {
        red: ['#ff8fa3', '#ffd166', '#ffffff'],
        gold: ['#fff6c7', '#ffd166', '#ffae34'],
        silver: ['#ffffff', '#dbeafe', '#93c5fd'],
        white: ['#ffffff', '#ffe8a3', '#e0f2fe'],
      };
      fx.spawnSparkles(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        22,
        paletteMap[tone] || paletteMap.gold
      );
      audioEngine.playOrnamentChime(idx);

      showReaction(
        nowGlowing
          ? `A ${tone} ornament glows brightly on the tree!`
          : `Softly dimmed the ${tone} ornament.`
      );
    });

    // 4. Winter Girl Interaction
    let girlWaveTimer = null;
    bindInteractiveClick(winterGirl, () => {
      winterGirl.classList.remove('is-waving');
      void winterGirl.offsetWidth;
      winterGirl.classList.add('is-waving');
      clearTimeout(girlWaveTimer);
      girlWaveTimer = setTimeout(() => {
        winterGirl.classList.remove('is-waving');
      }, 2200);

      const rect = winterGirl.getBoundingClientRect();
      fx.spawnSparkles(
        rect.left + rect.width * 0.55,
        rect.top + rect.height * 0.38,
        26,
        ['#fff7d6', '#ffd166', '#ffb3c1', '#ffffff']
      );
      audioEngine.playGirlGreetingChime();
      showReaction('She waves warmly and wishes you a Merry Christmas!');
    });

    // 5. Snowman Interaction
    let snowmanTimer = null;
    bindInteractiveClick(snowmanEl, () => {
      snowmanEl.classList.remove('is-excited');
      void snowmanEl.offsetWidth;
      snowmanEl.classList.add('is-excited');
      clearTimeout(snowmanTimer);
      snowmanTimer = setTimeout(() => {
        snowmanEl.classList.remove('is-excited');
      }, 2100);

      const rect = snowmanEl.getBoundingClientRect();
      fx.spawnSparkles(
        rect.left + rect.width * 0.5,
        rect.top + rect.height * 0.25,
        28,
        ['#ffffff', '#cce6ff', '#ffd166', '#e0f2fe']
      );
      audioEngine.playSnowmanJingle();
      showReaction('The snowman tips his black top hat and waves hello!');
    });

    // 6. Music Player Controls
    musicToggleBtn.addEventListener('click', () => {
      audioEngine.togglePlay();
    });

    muteBtn.addEventListener('click', () => {
      audioEngine.toggleMute();
    });

    volumeSlider.addEventListener('input', (e) => {
      audioEngine.setVolume(Number(e.target.value) / 100);
    });

    // Audio Setup Modal & Local Licensed File Selection
    audioSourceBtn.addEventListener('click', () => {
      audioModal.classList.remove('hidden');
    });

    closeAudioModalBtn.addEventListener('click', () => {
      audioModal.classList.add('hidden');
    });

    audioModal.addEventListener('click', (e) => {
      if (e.target === audioModal) {
        audioModal.classList.add('hidden');
      }
    });

    localAudioFileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      await audioEngine.loadLocalFile(file);
      audioModal.classList.add('hidden');
      showReaction(`Playing "${file.name.replace(/\.[^.]+$/, '')}"`);
    });

    useFallbackAudioBtn.addEventListener('click', async () => {
      audioEngine.useMusicBoxFallback();
      if (!audioEngine.isPlaying) {
        await audioEngine.play();
      }
      audioModal.classList.add('hidden');
      showReaction('Playing Winter Music Box arrangement');
    });

    // 7. Tree Lights On/Off Toggle
    let lightsOn = true;
    treeLightsBtn.addEventListener('click', () => {
      lightsOn = !lightsOn;
      sceneEl.classList.toggle('lights-off', !lightsOn);
      treeLightsBtn.classList.toggle('is-active-gold', lightsOn);
      treeLightsBtn.setAttribute('aria-pressed', String(lightsOn));
      showReaction(
        lightsOn ? 'Christmas tree lights glowing warmly!' : 'Tree lights switched off for calm moonlight.'
      );
    });

    // 8. Snowfall Toggle & Intensity Selector
    let snowOn = true;
    snowToggleBtn.addEventListener('click', () => {
      snowOn = !snowOn;
      fx.setSnowEnabled(snowOn);
      snowToggleBtn.classList.toggle('is-active-blue', snowOn);
      snowToggleBtn.setAttribute('aria-pressed', String(snowOn));
      showReaction(snowOn ? 'Snowfall enabled' : 'Snowfall paused');
    });

    intensityChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const level = chip.dataset.intensity;
        intensityChips.forEach((c) => c.classList.remove('is-selected'));
        chip.classList.add('is-selected');
        if (!snowOn) {
          snowOn = true;
          fx.setSnowEnabled(true);
          snowToggleBtn.classList.add('is-active-blue');
          snowToggleBtn.setAttribute('aria-pressed', 'true');
        }
        fx.setIntensity(level);
        const labelMap = {
          gentle: 'Gentle winter snowfall',
          magical: 'Magical Christmas snowfall',
          blizzard: 'Festive winter snow flurry!',
        };
        showReaction(labelMap[level] || 'Snowfall updated');
      });
    });

    // 9. Subtle Pointer Depth Parallax (Desktop only, respects reduced-motion)
    if (!prefersReducedMotion) {
      let targetX = 0;
      let targetY = 0;
      let currX = 0;
      let currY = 0;

      window.addEventListener(
        'pointermove',
        (e) => {
          if (e.pointerType === 'touch') return;
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          targetX = -nx * 14;
          targetY = -ny * 8;
        },
        { passive: true }
      );

      const updateParallax = () => {
        currX += (targetX - currX) * 0.08;
        currY += (targetY - currY) * 0.08;
        document.documentElement.style.setProperty('--px', `${currX.toFixed(2)}px`);
        document.documentElement.style.setProperty('--py', `${currY.toFixed(2)}px`);
        requestAnimationFrame(updateParallax);
      };
      requestAnimationFrame(updateParallax);
    }

    // Escape key closes modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !audioModal.classList.contains('hidden')) {
        audioModal.classList.add('hidden');
      }
    });
  });

  function bindInteractiveClick(el, handler) {
    el.addEventListener('click', handler);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler(e);
      }
    });
  }

  /**
   * Generates twinkling stars across the night sky.
   */
  function populateStars(container) {
    const frag = document.createDocumentFragment();
    const count = 95;
    for (let i = 0; i < count; i++) {
      const star = document.createElement('span');
      const tone = i % 7 === 0 ? 'sky-star--gold' : i % 5 === 0 ? 'sky-star--blue' : '';
      star.className = `sky-star ${tone}`.trim();

      const size = (1.1 + ((i * 37) % 24) / 10).toFixed(1);
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.left = `${((i * 73.13) % 98) + 1}%`;
      star.style.top = `${((i * 41.79) % 92) + 2}%`;
      star.style.setProperty('--dur', `${2.6 + (i % 5) * 0.75}s`);
      star.style.setProperty('--delay', `${-((i * 0.43) % 4)}s`);
      star.style.setProperty('--min-o', `${0.25 + (i % 4) * 0.12}`);
      frag.appendChild(star);
    }
    container.appendChild(frag);
  }

  /**
   * Places distant snow-frosted pine tree silhouettes along the horizon hills.
   */
  function populateBackgroundPines(container) {
    const pines = [
      { left: 2, bottom: 21, w: 48, h: 98, o: 0.75 },
      { left: 6, bottom: 22, w: 62, h: 126, o: 0.85 },
      { left: 12, bottom: 23, w: 44, h: 88, o: 0.65 },
      { left: 19, bottom: 21, w: 58, h: 118, o: 0.78 },
      { left: 25, bottom: 22, w: 42, h: 84, o: 0.62 },
      { left: 32, bottom: 21, w: 54, h: 108, o: 0.72 },
      { left: 39, bottom: 22, w: 46, h: 94, o: 0.64 },
      { left: 56, bottom: 22, w: 48, h: 96, o: 0.66 },
      { left: 63, bottom: 21, w: 58, h: 118, o: 0.75 },
      { left: 70, bottom: 23, w: 44, h: 88, o: 0.65 },
      { left: 77, bottom: 21, w: 66, h: 132, o: 0.86 },
      { left: 84, bottom: 22, w: 52, h: 104, o: 0.74 },
      { left: 90, bottom: 21, w: 64, h: 128, o: 0.84 },
      { left: 95, bottom: 20, w: 46, h: 92, o: 0.72 },
    ];

    const frag = document.createDocumentFragment();
    pines.forEach((p) => {
      const el = document.createElement('div');
      el.className = 'bg-pine';
      el.style.setProperty('--pine-left', `${p.left}%`);
      el.style.setProperty('--pine-bottom', `${p.bottom}vh`);
      el.style.setProperty('--pine-w', `${p.w}px`);
      el.style.setProperty('--pine-h', `${p.h}px`);
      el.style.setProperty('--pine-o', String(p.o));

      for (let t = 1; t <= 3; t++) {
        const tier = document.createElement('div');
        tier.className = `bg-pine-tier bg-pine-tier--${t}`;
        el.appendChild(tier);
      }
      frag.appendChild(el);
    });
    container.appendChild(frag);
  }

  /**
   * Distributes twinkling multicolored fairy lights strictly within the tree canopy silhouette.
   */
  function populateTreeLights(container) {
    const bulbPalette = [
      { c: '#ffd166', g: 'rgba(255, 209, 102, 0.85)' },
      { c: '#ff4d6d', g: 'rgba(255, 77, 109, 0.85)' },
      { c: '#52e3a4', g: 'rgba(82, 227, 164, 0.82)' },
      { c: '#6ec5ff', g: 'rgba(110, 197, 255, 0.85)' },
      { c: '#fff3c4', g: 'rgba(255, 243, 196, 0.9)' },
    ];

    // Coordinates [left%, top%] carefully constrained inside the 6 evergreen tiers
    const lightCoords = [
      [48, 12],
      [53, 16],
      [44, 21],
      [55, 24],
      [40, 29],
      [49, 31],
      [59, 32],
      [35, 39],
      [45, 41],
      [54, 39],
      [64, 41],
      [31, 49],
      [41, 51],
      [51, 48],
      [61, 51],
      [69, 49],
      [27, 60],
      [37, 62],
      [47, 59],
      [57, 62],
      [67, 60],
      [74, 61],
      [22, 72],
      [33, 74],
      [44, 71],
      [55, 74],
      [66, 71],
      [77, 73],
      [18, 86],
      [29, 88],
      [41, 85],
      [52, 88],
      [64, 85],
      [75, 87],
      [83, 86],
    ];

    const frag = document.createDocumentFragment();
    lightCoords.forEach(([x, y], i) => {
      const bulb = document.createElement('span');
      const tone = bulbPalette[i % bulbPalette.length];
      bulb.className = 'fairy-light';
      bulb.style.left = `${x}%`;
      bulb.style.top = `${y}%`;
      bulb.style.setProperty('--bulb-color', tone.c);
      bulb.style.setProperty('--bulb-glow', tone.g);
      bulb.style.setProperty('--twinkle-dur', `${1.4 + (i % 5) * 0.35}s`);
      bulb.style.setProperty('--twinkle-delay', `${-((i * 0.29) % 2.4)}s`);
      frag.appendChild(bulb);
    });
    container.appendChild(frag);
  }

  /**
   * Places clickable red, gold, silver, and white ornaments across the tree tiers.
   */
  function populateTreeOrnaments(container) {
    const ornamentSpecs = [
      { x: 51, y: 18, tone: 'gold' },
      { x: 45, y: 26, tone: 'red' },
      { x: 56, y: 28, tone: 'silver' },
      { x: 38, y: 36, tone: 'white' },
      { x: 50, y: 37, tone: 'red' },
      { x: 61, y: 37, tone: 'gold' },
      { x: 34, y: 47, tone: 'gold' },
      { x: 46, y: 48, tone: 'silver' },
      { x: 58, y: 47, tone: 'red' },
      { x: 66, y: 52, tone: 'white' },
      { x: 29, y: 63, tone: 'red' },
      { x: 41, y: 65, tone: 'gold' },
      { x: 53, y: 64, tone: 'white' },
      { x: 64, y: 65, tone: 'silver' },
      { x: 24, y: 78, tone: 'silver' },
      { x: 37, y: 80, tone: 'red' },
      { x: 49, y: 79, tone: 'gold' },
      { x: 61, y: 80, tone: 'red' },
      { x: 74, y: 78, tone: 'gold' },
      { x: 29, y: 92, tone: 'gold' },
      { x: 45, y: 93, tone: 'white' },
      { x: 58, y: 92, tone: 'silver' },
      { x: 71, y: 92, tone: 'red' },
    ];

    const frag = document.createDocumentFragment();
    ornamentSpecs.forEach((o, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ornament ornament--${o.tone}`;
      btn.style.left = `${o.x}%`;
      btn.style.top = `${o.y}%`;
      btn.dataset.index = String(idx);
      btn.dataset.tone = o.tone;
      btn.setAttribute('aria-label', `${o.tone} Christmas ornament — click to glow`);
      frag.appendChild(btn);
    });
    container.appendChild(frag);
  }
})();
