export interface InfoNivel {
  nivel: number;
  titulo: string;
  icone: string;
  pontosAtuais: number;
  pontosProximo: number;
  progressoPct: number;
}

const NIVEIS = [
  { nivel: 1, min: 0, max: 200, titulo: 'Sementeira', icone: '🌱' },
  { nivel: 2, min: 200, max: 600, titulo: 'Broto Verde', icone: '🌿' },
  { nivel: 3, min: 600, max: 1500, titulo: 'Guardião da Mata', icone: '🌲' },
  { nivel: 4, min: 1500, max: 3000, titulo: 'Protetor da Terra', icone: '🌍' },
  { nivel: 5, min: 3000, max: 10000, titulo: 'Mestre Sustentável', icone: '✨' },
];

export function calcularNivel(saldo: number): InfoNivel {
  const pontuacao = Math.max(0, saldo);
  for (let i = 0; i < NIVEIS.length; i++) {
    const n = NIVEIS[i];
    if (pontuacao < n.max || i === NIVEIS.length - 1) {
      const faixa = n.max - n.min;
      const prog = Math.min(100, Math.max(0, ((pontuacao - n.min) / faixa) * 100));
      return {
        nivel: n.nivel,
        titulo: n.titulo,
        icone: n.icone,
        pontosAtuais: pontuacao,
        pontosProximo: n.max,
        progressoPct: Math.round(prog),
      };
    }
  }
  return {
    nivel: 5,
    titulo: 'Mestre Sustentável',
    icone: '✨',
    pontosAtuais: pontuacao,
    pontosProximo: 10000,
    progressoPct: 100,
  };
}
