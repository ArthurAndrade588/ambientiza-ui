import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth, useUsuario } from '../context/AuthContext';
import { api } from '../services/api';
import type { QuizDisponivel, QuizDoDia, QuizTentativaDiaria, ResultadoResposta } from '../types';
import { diasParaExpirar, mensagemErro, PONTOS_POR_DIFICULDADE, ROTULO_DIFICULDADE } from '../utils';
import { IconSparkles, IconTrophy } from '../components/Icons';
import { dispararConfete } from '../components/Confetti';
import { sons } from '../utils/som';

export function QuizLista() {
  const usuario = useUsuario();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState<QuizDisponivel[] | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    api
      .listarQuizzes()
      .then(setQuizzes)
      .catch((e) => setErro(mensagemErro(e)));
  }, [usuario.idUsuario]);

  if (!quizzes) {
    return erro ? <p className="error" role="alert">{erro}</p> : <p className="hint">Carregando quizzes...</p>;
  }

  return (
    <>
      <header>
        <h1 className="title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <IconSparkles width="24" height="24" style={{ color: 'var(--accent)' }} />
          <span>Quizzes Ecológicos</span>
        </h1>
        <p className="subtitle">Teste seus conhecimentos e ganhe pontos diários</p>
      </header>

      {quizzes.length === 0 ? (
        <section className="card centro">
          <p className="hint">Nenhum quiz disponível hoje. Volte amanhã para novos desafios!</p>
        </section>
      ) : (
        <p className="hint">
          Perguntas fáceis (10 pts), médias (30 pts) e difíceis (50 pts). Quizzes do dia rendem pontuação integral;
          quizzes de até 7 dias atrás valem 50%.
        </p>
      )}

      <section className="card">
        <ul className="lista">
          {quizzes.map(({ quiz, respondidas, tentativa, valeMetade }) => (
            <li key={quiz.idQuiz} className="list-row">
              <span className="mission-info">
                <span className="mission-title">{quiz.titulo}</span>
                <small className="hint">
                  {tentativa
                    ? `Concluído: ${tentativa.acerto} de ${quiz.totalPerguntas} acertos (+${tentativa.pontosGanhos} pts)`
                    : `${quiz.totalPerguntas} perguntas`}
                </small>
                {!tentativa && (
                  <div>
                    {valeMetade ? (
                      <span className="selo selo-metade">
                        Atrasado · 50% dos pontos · {rotuloExpiracao(diasParaExpirar(quiz.dataDisponivel))}
                      </span>
                    ) : (
                      <span className="selo selo-integral">Quiz de hoje · pontos integrais</span>
                    )}
                  </div>
                )}
              </span>
              <button
                type="button"
                className={tentativa ? 'btn btn-outline btn-sm' : 'btn btn-primary btn-sm'}
                onClick={() => navigate(`/quiz/${quiz.idQuiz}`)}
              >
                {tentativa ? 'Resultado' : respondidas > 0 ? 'Continuar' : 'Jogar'}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function rotuloExpiracao(dias: number): string {
  if (dias <= 0) return 'último dia';
  return dias === 1 ? 'expira amanhã' : `expira em ${dias} dias`;
}

export default function QuizPage() {
  const usuario = useUsuario();
  const { atualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const idQuiz = Number(useParams().idQuiz);
  const [dados, setDados] = useState<QuizDoDia | null>(null);
  const [tentativa, setTentativa] = useState<QuizTentativaDiaria | null>(null);
  const [indice, setIndice] = useState(0);
  const [selecionada, setSelecionada] = useState<number | null>(null);
  const [resultado, setResultado] = useState<ResultadoResposta | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    setDados(null);
    setSelecionada(null);
    setResultado(null);
    api
      .buscarQuiz(idQuiz)
      .then((q) => {
        setDados(q);
        setTentativa(q.tentativa);
        setIndice(q.respondidas.length);
      })
      .catch((e) => setErro(mensagemErro(e)));
  }, [usuario.idUsuario, idQuiz]);

  async function executar(acao: () => Promise<void>) {
    setEnviando(true);
    setErro('');
    try {
      await acao();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  }

  const confirmar = (idPergunta: number) =>
    executar(async () => {
      if (selecionada === null) return;
      const res = await api.responderPergunta(idPergunta, selecionada);
      setResultado(res);
      if (res.correta) {
        dispararConfete();
        sons.acertoQuiz();
      } else {
        sons.erroQuiz();
      }
    });

  const finalizar = () =>
    executar(async () => {
      const r = await api.finalizarQuiz(idQuiz);
      atualizarUsuario(r.usuario);
      setTentativa(r.tentativa);
      dispararConfete();
      sons.finalizarQuiz();
    });

  function proxima() {
    if (!dados) return;
    if (indice + 1 >= dados.perguntas.length) {
      setIndice(dados.perguntas.length);
      finalizar();
      return;
    }
    setIndice(indice + 1);
    setSelecionada(null);
    setResultado(null);
  }

  if (!dados) {
    return erro ? <p className="error" role="alert">{erro}</p> : <p className="hint">Carregando quiz...</p>;
  }

  const total = dados.perguntas.length;

  if (tentativa) {
    return (
      <>
        <header>
          <h1 className="title">{dados.quiz.titulo} concluído</h1>
          <p className="subtitle">Excelente dedicação à causa ambiental!</p>
        </header>

        <section className="card resultado">
          <div className="resultado-trophy" aria-hidden="true">
            <IconTrophy width="36" height="36" />
          </div>
          <span className="stat-label">Você acertou</span>
          <strong className="stat-value">{tentativa.acerto} de {total}</strong>
          <span className="points-lg">+{tentativa.pontosGanhos} pts</span>
          {tentativa.dataJogada !== dados.quiz.dataDisponivel && (
            <span className="hint">Feito após a data oficial: pontuação com 50% de valor.</span>
          )}
        </section>

        <p className="hint centro">Você já concluiu este quiz. Continue praticando nos outros desafios!</p>
        <div className="quiz-footer">
          <button type="button" className="btn btn-primary btn-block" onClick={() => navigate('/quiz')}>
            Ver outros quizzes
          </button>
        </div>
      </>
    );
  }

  if (indice >= total) {
    return (
      <>
        <header>
          <h1 className="title">Quase lá!</h1>
          <p className="subtitle">Você respondeu todas as perguntas deste quiz.</p>
        </header>
        {erro && <p className="error" role="alert">{erro}</p>}
        <div className="quiz-footer">
          <button type="button" className="btn btn-primary btn-block" onClick={finalizar} disabled={enviando}>
            {enviando ? 'Calculando pontuação...' : 'Ver resultado final'}
          </button>
        </div>
      </>
    );
  }

  const pergunta = dados.perguntas[indice];
  const ultima = indice + 1 === total;
  const valorIntegral = pergunta.pontos ?? PONTOS_POR_DIFICULDADE[pergunta.nivelDificuldade];
  const valorPergunta = dados.valeMetade ? Math.floor(valorIntegral / 2) : valorIntegral;

  function classeOpcao(id: number) {
    if (resultado) {
      if (id === resultado.idAlternativaCorreta) return 'option correct';
      if (id === selecionada) return 'option wrong';
      return 'option';
    }
    return id === selecionada ? 'option selected' : 'option';
  }

  return (
    <>
      <div className="quiz-header">
        <div className="quiz-header-top">
          <span>Pergunta {indice + 1} de {total}</span>
          <span>{Math.round(((indice + 1) / total) * 100)}%</span>
        </div>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={indice + 1}>
          <span style={{ width: `${((indice + 1) / total) * 100}%` }} />
        </div>
      </div>

      <span className={`dificuldade dificuldade-${pergunta.nivelDificuldade.toLowerCase()}`}>
        {pergunta.nivelDificuldade === 'FACIL' ? '🌱' : pergunta.nivelDificuldade === 'MEDIO' ? '⚡' : '⭐'}{' '}
        {ROTULO_DIFICULDADE[pergunta.nivelDificuldade]} · {valorPergunta} pts
        {dados.valeMetade && <s className="valor-original">{valorIntegral}</s>}
      </span>

      {dados.valeMetade && indice === 0 && !resultado && (
        <p className="hint">Este quiz é de um dia anterior, por isso cada acerto vale metade dos pontos.</p>
      )}

      <h1 className="question">{pergunta.enunciado}</h1>

      <div className="options" role="radiogroup" aria-label="Alternativas">
        {pergunta.alternativas.map((a, i) => (
          <button
            key={a.idQuizAlternativas}
            type="button"
            role="radio"
            aria-checked={selecionada === a.idQuizAlternativas}
            className={classeOpcao(a.idQuizAlternativas)}
            onClick={() => {
              if (!resultado) {
                sons.click();
                setSelecionada(a.idQuizAlternativas);
              }
            }}
            disabled={enviando || (resultado !== null && a.idQuizAlternativas !== selecionada && a.idQuizAlternativas !== resultado.idAlternativaCorreta)}
          >
            <span className="opt-badge">{['A', 'B', 'C', 'D', 'E'][i] ?? (i + 1)}</span>
            <span>{a.texto}</span>
          </button>
        ))}
      </div>

      {resultado && (
        <p className={resultado.correta ? 'feedback ok' : 'feedback fail'} role="status">
          {resultado.correta ? `✓ Resposta correta! +${valorPergunta} pts` : '✗ Resposta incorreta.'}
        </p>
      )}

      <div className="quiz-footer">
        {erro && <p className="error" role="alert">{erro}</p>}
        <p className="hint">
          {indice > 0 || resultado ? 'Sua tentativa neste quiz já está em andamento.' : 'Você tem 1 tentativa neste quiz.'}
        </p>
        {resultado ? (
          <button type="button" className="btn btn-primary btn-block" onClick={proxima} disabled={enviando}>
            {ultima ? 'Ver resultado' : 'Próxima pergunta'}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => confirmar(pergunta.idPergunta)}
            disabled={selecionada === null || enviando}
          >
            {enviando ? 'Enviando...' : 'Confirmar resposta'}
          </button>
        )}
      </div>
    </>
  );
}
