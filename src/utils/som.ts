const CHAVE_MUTE = 'ambientiza:som-ativo';
const EVENTO_MUTE = 'ambientiza:som-mudou';

class GerenciadorSons {
  private ctx: AudioContext | null = null;
  private ativo: boolean = true;

  constructor() {
    if (typeof window !== 'undefined') {
      const salvo = localStorage.getItem(CHAVE_MUTE);
      // Padrão: ativado caso não tenha sido explicitamente desativado
      this.ativo = salvo === null ? true : salvo === 'true';
    }
  }

  private obterContexto(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  get isAtivo(): boolean {
    return this.ativo;
  }

  alternar(): boolean {
    this.ativo = !this.ativo;
    if (typeof window !== 'undefined') {
      localStorage.setItem(CHAVE_MUTE, String(this.ativo));
      window.dispatchEvent(new CustomEvent(EVENTO_MUTE, { detail: { ativo: this.ativo } }));
    }
    if (this.ativo) {
      this.click();
    }
    return this.ativo;
  }

  /** Clique tátil sutil para navegação/seleção */
  click() {
    if (!this.ativo) return;
    const ctx = this.obterContexto();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.04);

    gain.gain.setValueAtTime(0.50, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  /** Som de conclusão de missão diária (brilho ascendente) */
  concluirMissao() {
    if (!this.ativo) return;
    const ctx = this.obterContexto();
    if (!ctx) return;

    const t = ctx.currentTime;
    // Notas D5 e A5 (acorde alegre e suave)
    const notas = [
      { freq: 587.33, inicio: 0, dur: 0.15 },
      { freq: 880.0, inicio: 0.08, dur: 0.28 },
    ];

    notas.forEach(({ freq, inicio, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + inicio);

      gain.gain.setValueAtTime(0.90, t + inicio);
      gain.gain.exponentialRampToValueAtTime(0.001, t + inicio + dur);

      osc.connect(gain).connect(ctx.destination);
      osc.start(t + inicio);
      osc.stop(t + inicio + dur);
    });
  }

  /** Acerto no Quiz: acorde ascendente de vitória (Dó Maior estendido) */
  acertoQuiz() {
    if (!this.ativo) return;
    const ctx = this.obterContexto();
    if (!ctx) return;

    const t = ctx.currentTime;
    const notas = [
      { freq: 523.25, inicio: 0, dur: 0.18 }, // C5
      { freq: 659.25, inicio: 0.07, dur: 0.2 }, // E5
      { freq: 783.99, inicio: 0.14, dur: 0.22 }, // G5
      { freq: 1046.5, inicio: 0.21, dur: 0.35 }, // C6
    ];

    notas.forEach(({ freq, inicio, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + inicio);

      gain.gain.setValueAtTime(0.70, t + inicio);
      gain.gain.exponentialRampToValueAtTime(0.001, t + inicio + dur);

      osc.connect(gain).connect(ctx.destination);
      osc.start(t + inicio);
      osc.stop(t + inicio + dur);
    });
  }

  /** Erro no Quiz: tom sutil, não punitivo */
  erroQuiz() {
    if (!this.ativo) return;
    const ctx = this.obterContexto();
    if (!ctx) return;

    const t = ctx.currentTime;
    const notas = [
      { freq: 320, inicio: 0, dur: 0.12 },
      { freq: 240, inicio: 0.1, dur: 0.2 },
    ];

    notas.forEach(({ freq, inicio, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + inicio);

      gain.gain.setValueAtTime(0.70, t + inicio);
      gain.gain.exponentialRampToValueAtTime(0.001, t + inicio + dur);

      osc.connect(gain).connect(ctx.destination);
      osc.start(t + inicio);
      osc.stop(t + inicio + dur);
    });
  }

  /** Finalização do Quiz: fanfarra de triunfo */
  finalizarQuiz() {
    if (!this.ativo) return;
    const ctx = this.obterContexto();
    if (!ctx) return;

    const t = ctx.currentTime;
    const notas = [
      { freq: 440.0, inicio: 0, dur: 0.15 }, // A4
      { freq: 554.37, inicio: 0.1, dur: 0.15 }, // C#5
      { freq: 659.25, inicio: 0.2, dur: 0.18 }, // E5
      { freq: 880.0, inicio: 0.3, dur: 0.45 }, // A5
    ];

    notas.forEach(({ freq, inicio, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + inicio);

      gain.gain.setValueAtTime(0.100, t + inicio);
      gain.gain.exponentialRampToValueAtTime(0.001, t + inicio + dur);

      osc.connect(gain).connect(ctx.destination);
      osc.start(t + inicio);
      osc.stop(t + inicio + dur);
    });
  }

  /** Resgate na Loja: som cintilante de moedas/recompensa */
  resgatarLoja() {
    if (!this.ativo) return;
    const ctx = this.obterContexto();
    if (!ctx) return;

    const t = ctx.currentTime;
    const notas = [
      { freq: 987.77, inicio: 0, dur: 0.1 }, // B5
      { freq: 1318.51, inicio: 0.06, dur: 0.12 }, // E6
      { freq: 1760.0, inicio: 0.12, dur: 0.35 }, // A6
    ];

    notas.forEach(({ freq, inicio, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + inicio);

      gain.gain.setValueAtTime(0.600, t + inicio);
      gain.gain.exponentialRampToValueAtTime(0.001, t + inicio + dur);

      osc.connect(gain).connect(ctx.destination);
      osc.start(t + inicio);
      osc.stop(t + inicio + dur);
    });
  }
}

export const sons = new GerenciadorSons();
export { EVENTO_MUTE };
