export function dispararConfete() {
  if (typeof window === 'undefined') return;

  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  // Cores temáticas da gamificação ecológica
  const cores = ['#1f7a53', '#2ecc71', '#f2b84b', '#ff9f43', '#5cd895', '#a3e635', '#ffffff'];

  interface Particula {
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vRot: number;
    tamanho: number;
    cor: string;
    opacidade: number;
    forma: 'retangulo' | 'circulo' | 'folha';
  }

  const particulas: Particula[] = [];
  const total = 55;

  for (let i = 0; i < total; i++) {
    particulas.push({
      x: width * 0.5 + (Math.random() - 0.5) * 120,
      y: height * 0.45 + (Math.random() - 0.5) * 80,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 12 - 4,
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 10,
      tamanho: Math.random() * 7 + 6,
      cor: cores[Math.floor(Math.random() * cores.length)],
      opacidade: 1,
      forma: Math.random() > 0.4 ? 'folha' : Math.random() > 0.5 ? 'retangulo' : 'circulo',
    });
  }

  let animId: number;
  const inicio = performance.now();

  function animar(agora: number) {
    const decorrido = agora - inicio;
    ctx?.clearRect(0, 0, width, height);

    let vivas = 0;
    for (const p of particulas) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.35; // gravidade
      p.vx *= 0.98; // atrito
      p.rot += p.vRot;
      if (decorrido > 1200) {
        p.opacidade = Math.max(0, p.opacidade - 0.03);
      }

      if (p.opacidade > 0 && p.y < height + 50) {
        vivas++;
        ctx?.save();
        if (ctx) ctx.globalAlpha = p.opacidade;
        ctx?.translate(p.x, p.y);
        ctx?.rotate((p.rot * Math.PI) / 180);
        if (ctx) ctx.fillStyle = p.cor;

        if (p.forma === 'folha') {
          ctx?.beginPath();
          ctx?.ellipse(0, 0, p.tamanho, p.tamanho * 0.5, 0, 0, Math.PI * 2);
          ctx?.fill();
        } else if (p.forma === 'circulo') {
          ctx?.beginPath();
          ctx?.arc(0, 0, p.tamanho * 0.4, 0, Math.PI * 2);
          ctx?.fill();
        } else {
          ctx?.fillRect(-p.tamanho * 0.5, -p.tamanho * 0.3, p.tamanho, p.tamanho * 0.6);
        }
        ctx?.restore();
      }
    }

    if (vivas > 0 && decorrido < 2800) {
      animId = requestAnimationFrame(animar);
    } else {
      cancelAnimationFrame(animId);
      canvas.remove();
    }
  }

  animId = requestAnimationFrame(animar);
}
