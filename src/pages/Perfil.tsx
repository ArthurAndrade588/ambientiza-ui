import { useEffect, useState } from 'react';
import { useAuth, useUsuario } from '../context/AuthContext';
import { api } from '../services/api';
import type { Estatisticas, ResgateRecompensa } from '../types';
import { formatarPontos, mensagemErro, mesAno, semanaOfensiva } from '../utils';
import { calcularNivel } from '../components/NivelEco';
import { IconCheckCircle, IconQuiz } from '../components/Icons';
import BotaoSom from '../components/BotaoSom';

export default function Perfil() {
  const usuario = useUsuario();
  const { sair } = useAuth();
  const [estatisticas, setEstatisticas] = useState<Estatisticas | null>(null);
  const [resgates, setResgates] = useState<ResgateRecompensa[] | null>(null);
  const [erro, setErro] = useState('');

  const nivelInfo = calcularNivel(usuario.saldo);

  useEffect(() => {
    Promise.all([api.buscarEstatisticas(), api.listarResgates()])
      .then(([e, r]) => {
        setEstatisticas(e);
        setResgates(r);
      })
      .catch((e) => setErro(mensagemErro(e)));
  }, [usuario.saldo]);

  const semana = semanaOfensiva(usuario.ultimaAtividade, usuario.ofensivaAtual);

  const conquistas = [
    {
      id: 'primeira-acao',
      nome: 'Primeira Missão',
      icone: '🌱',
      desbloqueada: (estatisticas?.tarefasFeitas ?? 0) >= 1,
      descricao: 'Concluiu 1 missão',
    },
    {
      id: 'chama-verde',
      nome: 'Fogo Verde',
      icone: '🔥',
      desbloqueada: usuario.ofensivaAtual >= 3,
      descricao: 'Ofensiva de 3 dias',
    },
    {
      id: 'eco-quiz',
      nome: 'Mente Consciente',
      icone: '🧠',
      desbloqueada: (estatisticas?.quizzesFeitos ?? 0) >= 1,
      descricao: 'Fez 1 quiz',
    },
    {
      id: 'resgate',
      nome: 'Impacto Real',
      icone: '🎁',
      desbloqueada: (resgates?.length ?? 0) >= 1,
      descricao: 'Resgatou na loja',
    },
  ];

  return (
    <>
      <header className="profile-header">
        <div className="avatar" aria-hidden="true">{usuario.nome.charAt(0).toUpperCase()}</div>
        <div>
          <h1 className="profile-name">{usuario.nome}</h1>
          <span className="subtitle">Membro desde {mesAno(usuario.criadoEm)}</span>
        </div>
      </header>

      {/* Cartão de Nível e Progresso */}
      <section className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="stat-label">Classificação Atual</span>
          <span className="level-pill">
            <span>{nivelInfo.icone}</span>
            <span>Nível {nivelInfo.nivel} · {nivelInfo.titulo}</span>
          </span>
        </div>
        <div className="level-progress-box">
          <div className="level-progress-bar">
            <span style={{ width: `${nivelInfo.progressoPct}%` }} />
          </div>
          <div className="level-progress-labels">
            <span>{nivelInfo.pontosAtuais} pts</span>
            <span>Próximo nível: {nivelInfo.pontosProximo} pts ({nivelInfo.progressoPct}%)</span>
          </div>
        </div>
      </section>

      {/* Rastreador de Ofensiva Semanal */}
      <section className="card">
        <h2 className="card-title no-border">
          Ofensiva atual: {usuario.ofensivaAtual} {usuario.ofensivaAtual === 1 ? 'dia' : 'dias'}
        </h2>
        <ul className="week">
          {semana.map((d, i) => (
            <li key={i} className="day">
              <span className={`dot ${d.ativo ? 'on' : ''} ${d.hoje ? 'today-dot' : ''}`}>
                {d.ativo ? '🔥' : ''}
              </span>
              <span className={d.hoje ? 'today' : ''}>{d.letra}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Estatísticas */}
      <section className="stat-grid">
        <div className="card stat-card saldo">
          <div className="stat-header">
            <span className="stat-label">Tarefas feitas</span>
            <div className="stat-icon">
              <IconCheckCircle width="18" height="18" />
            </div>
          </div>
          <strong className="stat-value">{estatisticas?.tarefasFeitas ?? '–'}</strong>
        </div>
        <div className="card stat-card streak">
          <div className="stat-header">
            <span className="stat-label">Quizzes feitos</span>
            <div className="stat-icon">
              <IconQuiz width="18" height="18" />
            </div>
          </div>
          <strong className="stat-value">{estatisticas?.quizzesFeitos ?? '–'}</strong>
        </div>
      </section>

      {/* Conquistas Sustentáveis */}
      <section className="card">
        <h2 className="card-title">Conquistas Sustentáveis</h2>
        <div className="achievements-grid">
          {conquistas.map((c) => (
            <div key={c.id} className={`badge-item ${c.desbloqueada ? 'unlocked' : ''}`}>
              <span className="badge-icon" aria-hidden="true">{c.icone}</span>
              <div className="badge-info">
                <span className="badge-name">{c.nome}</span>
                <span className="badge-status">{c.desbloqueada ? 'Desbloqueada' : c.descricao}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Últimos Resgates */}
      <section className="card">
        <h2 className="card-title">Últimos resgates na loja</h2>
        {resgates?.length === 0 && <p className="hint">Nenhum resgate feito até o momento.</p>}
        <ul className="lista">
          {resgates?.slice(0, 5).map((r) => (
            <li key={r.idResgate} className="list-row">
              <span style={{ fontWeight: 600 }}>{r.nomeRecompensa}</span>
              <span className="muted-right">−{formatarPontos(r.pontosGastos)} pts</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Configurações de Áudio */}
      <section className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <strong style={{ display: 'block', fontSize: 16, color: 'var(--dark)' }}>Efeitos sonoros</strong>
          <span className="hint">Áudio tátil nas missões, quizzes e loja</span>
        </div>
        <BotaoSom />
      </section>

      {erro && <p className="error" role="alert">{erro}</p>}

      <button type="button" className="btn btn-outline btn-block" onClick={sair}>
        Sair da conta
      </button>
    </>
  );
}
