import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useUsuario } from '../context/AuthContext';
import { api } from '../services/api';
import type { QuizDisponivel, TarefaDoDia } from '../types';
import { formatarPontos, mensagemErro, primeiroNome } from '../utils';
import MissaoConteudo from './MissaoConteudo';
import { IconCoin, IconFire, IconLeaf, IconSparkles } from '../components/Icons';
import { calcularNivel } from '../components/NivelEco';
import { dispararConfete } from '../components/Confetti';
import { sons } from '../utils/som';
import BotaoSom from '../components/BotaoSom';

export default function Inicio() {
  const usuario = useUsuario();
  const { atualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const [tarefas, setTarefas] = useState<TarefaDoDia[] | null>(null);
  const [quizzes, setQuizzes] = useState<QuizDisponivel[] | null>(null);
  const [pendente, setPendente] = useState<number | null>(null);
  const [erro, setErro] = useState('');

  const nivelInfo = calcularNivel(usuario.saldo);

  useEffect(() => {
    Promise.all([api.listarTarefasDoDia(), api.listarQuizzes().catch(() => null)])
      .then(([t, q]) => {
        setTarefas(t);
        setQuizzes(q);
      })
      .catch((e) => setErro(mensagemErro(e)));
  }, [usuario.idUsuario]);

  async function concluir(tarefa: TarefaDoDia): Promise<boolean> {
    if (tarefa.concluida || pendente !== null) return false;
    setPendente(tarefa.idTarefa);
    setErro('');
    try {
      atualizarUsuario(await api.concluirTarefa(tarefa.idTarefa));
      setTarefas((ts) => ts?.map((t) => (t.idTarefa === tarefa.idTarefa ? { ...t, concluida: true } : t)) ?? null);
      dispararConfete();
      sons.concluirMissao();
      return true;
    } catch (e) {
      setErro(mensagemErro(e));
      return false;
    } finally {
      setPendente(null);
    }
  }

  const pendentes = quizzes?.filter((q) => !q.tentativa).length ?? null;
  const emAndamento = quizzes?.some((q) => !q.tentativa && q.respondidas > 0) ?? false;
  const totalTarefas = tarefas?.length ?? 0;
  const concluidasTarefas = tarefas?.filter((t) => t.concluida).length ?? 0;

  return (
    <>
      <header>
        <div className="user-badge-bar">
          <span className="level-pill">
            <span>{nivelInfo.icone}</span>
            <span>Nível {nivelInfo.nivel} · {nivelInfo.titulo}</span>
          </span>
          <BotaoSom />
        </div>
        <h1 className="title">Olá, {primeiroNome(usuario.nome)} 👋</h1>
        <p className="subtitle">Continue sua jornada sustentável</p>
      </header>

      <section className="stat-grid">
        <div className="card stat-card streak">
          <div className="stat-header">
            <span className="stat-label">Ofensiva</span>
            <div className="stat-icon" aria-hidden="true">
              <IconFire width="20" height="20" />
            </div>
          </div>
          <strong className="stat-value">
            {usuario.ofensivaAtual} {usuario.ofensivaAtual === 1 ? 'dia' : 'dias'}
          </strong>
        </div>

        <div className="card stat-card saldo">
          <div className="stat-header">
            <span className="stat-label">Saldo</span>
            <div className="stat-icon" aria-hidden="true">
              <IconCoin width="18" height="18" />
            </div>
          </div>
          <strong className="stat-value">{formatarPontos(usuario.saldo)} pts</strong>
        </div>
      </section>

      <section className="card">
        <h2 className="card-title">
          <span>Missões de hoje</span>
          {totalTarefas > 0 && (
            <span className="card-badge-count">
              {concluidasTarefas}/{totalTarefas} feitas
            </span>
          )}
        </h2>
        {!tarefas && !erro && <p className="hint">Carregando missões...</p>}
        <ul className="lista">
          {tarefas?.map((t) => (
            <li key={t.idTarefa} className="list-row">
              <button
                type="button"
                className={`check ${t.concluida ? 'done' : ''}`}
                onClick={() => concluir(t)}
                // Missões de artigo/vídeo são concluídas sozinhas quando o tempo mínimo é atingido
                disabled={t.concluida || pendente !== null || !!t.link}
                title={t.link && !t.concluida ? 'Conclui sozinha ao completar o tempo' : undefined}
                aria-label={t.concluida ? `${t.titulo} concluída` : `Concluir ${t.titulo}`}
              >
                {t.concluida && (
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
              <div className="mission-info">
                <span className={`mission-title ${t.concluida ? 'done' : ''}`}>{t.titulo}</span>
                {t.link && t.tipoConteudo && t.tempoMinimoSegundos && !t.concluida && (
                  <MissaoConteudo
                    tarefa={t}
                    idUsuario={usuario.idUsuario}
                    onIniciar={() => api.iniciarTarefa(t.idTarefa)}
                    onCompleto={() => concluir(t)}
                  />
                )}
              </div>
              <span className="points">
                <IconLeaf width="13" height="13" aria-hidden="true" />
                +{t.pontosRecompensa}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="quiz-banner">
        <div className="quiz-banner-header">
          <h2>
            <IconSparkles width="20" height="20" aria-hidden="true" />
            <span>Quizzes</span>
          </h2>
          <span className="quiz-tag">
            {pendentes === 0 ? 'Concluído' : emAndamento ? 'Em andamento' : 'Disponível'}
          </span>
        </div>
        {tarefas && (!quizzes || quizzes.length === 0) ? (
          <p>Nenhum quiz disponível hoje. Volte mais tarde!</p>
        ) : pendentes === 0 ? (
          <>
            <p>Você concluiu todos os {quizzes!.length} quizzes disponíveis. Volte amanhã para novos desafios!</p>
            <button type="button" className="btn btn-accent btn-block" onClick={() => navigate('/quiz')}>
              Ver resultados
            </button>
          </>
        ) : (
          <>
            <p>
              {pendentes === 1 ? '1 quiz disponível' : `${pendentes ?? ''} quizzes disponíveis`}. Acerte para ganhar pontos e subir de nível.
            </p>
            <button type="button" className="btn btn-accent btn-block" onClick={() => navigate('/quiz')}>
              {emAndamento ? 'Continuar desafio' : 'Jogar agora'}
            </button>
          </>
        )}
      </section>

      {erro && <p className="error" role="alert">{erro}</p>}
    </>
  );
}
