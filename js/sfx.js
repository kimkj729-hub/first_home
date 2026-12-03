/* =========================================
   효과음 (SFX)
   소리 파일 없이 브라우저가 직접 소리를 만듭니다. (Web Audio API)
   사용법:
   <article ... data-sfx="warp">...</article>

   - data-sfx 가 붙은 요소를 클릭(또는 Enter·Space)하면 그 이름의 소리가 납니다.
   - 소리 종류: warp (우주로 빨려 들어가는 듯한 소리 + 반짝임)
   - 새 소리는 아래 SOUNDS 에 함수를 추가하면 됩니다.
   ========================================= */

(function () {
  let ctx = null;

  // 오디오는 사용자가 처음 클릭한 뒤에만 켤 수 있습니다 (브라우저 규칙)
  function getContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // 지정한 시간 동안 소리가 커졌다가 작아지는 볼륨
  function envelope(ac, start, peak, attack, release) {
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
    return gain;
  }

  const SOUNDS = {
    // 슈우웅~ 하고 올라가는 소리 + 반짝이는 세 음
    warp: function (ac) {
      const t = ac.currentTime;
      const master = ac.createGain();
      master.gain.value = 0.6;
      master.connect(ac.destination);

      // 1) 위로 올라가는 음
      const sweep = ac.createOscillator();
      sweep.type = "sine";
      sweep.frequency.setValueAtTime(180, t);
      sweep.frequency.exponentialRampToValueAtTime(1200, t + 0.35);
      const sweepGain = envelope(ac, t, 0.25, 0.05, 0.45);
      sweep.connect(sweepGain).connect(master);
      sweep.start(t);
      sweep.stop(t + 0.55);

      // 2) 바람 소리 (잡음을 걸러서 쓰윽 지나가게)
      const length = Math.floor(ac.sampleRate * 0.6);
      const buffer = ac.createBuffer(1, length, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ac.createBufferSource();
      noise.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 1.2;
      filter.frequency.setValueAtTime(400, t);
      filter.frequency.exponentialRampToValueAtTime(3500, t + 0.4);
      const noiseGain = envelope(ac, t, 0.12, 0.08, 0.45);
      noise.connect(filter).connect(noiseGain).connect(master);
      noise.start(t);
      noise.stop(t + 0.6);

      // 3) 반짝이는 세 음 (미-솔#-시)
      [1318.5, 1661.2, 1975.5].forEach(function (freq, i) {
        const start = t + 0.18 + i * 0.08;
        const osc = ac.createOscillator();
        osc.type = "triangle";
        osc.frequency.value = freq;
        const g = envelope(ac, start, 0.09, 0.01, 0.3);
        osc.connect(g).connect(master);
        osc.start(start);
        osc.stop(start + 0.35);
      });
    }
  };

  function play(name) {
    const sound = SOUNDS[name];
    const ac = getContext();
    if (!sound || !ac) return;
    try {
      sound(ac);
    } catch (e) {
      // 소리가 안 나도 페이지 동작에는 영향 없게
    }
  }

  document.addEventListener("click", function (e) {
    const target = e.target.closest("[data-sfx]");
    if (target) play(target.dataset.sfx);
  });

  // 버튼·링크가 아닌 요소는 키보드(Enter·Space)로 눌러도 소리가 나게
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    const target = e.target.closest("[data-sfx]");
    if (target && target === e.target && !target.matches("button, a")) {
      play(target.dataset.sfx);
    }
  });

  // 다른 파일에서도 쓸 수 있게
  window.playSfx = play;
})();
