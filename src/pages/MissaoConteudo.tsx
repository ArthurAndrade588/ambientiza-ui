import { useEffect, useRef, useState } from 'react';
import type { TarefaDoDia } from '../types';
import { formatarDuracao, hoje, mensagemErro } from '../utils';
import { carregarYoutube, idYoutube, YT_ERROS_SEM_EMBED, YT_TOCANDO, type YTPlayer } from '../youtube';

interface Props {
  tarefa: TarefaDoDia;
  idUsuario: number;
  /** Avisa o backend que o conteúdo foi aberto (ele confere o tempo mínimo na conclusão). */
  onIniciar: () => Promise<void>;
  /** Conclui a missão; devolve se deu certo. */
  onCompleto: () => Promise<boolean>;
}

interface Progresso {
  /** Tempo já contado: fora da aba (artigo) ou com o vídeo tocando. */
  ms: number;
  /** Quando a pessoa saiu da aba (artigo), enquanto ainda não voltou. */
  saiuEm: number | null;
  iniciado: boolean;
}

const VAZIO: Progresso = { ms: 0, saiuEm: null, iniciado: false };

// O progresso fica no navegador: se o celular fechar a aba enquanto a pessoa lê, o tempo não se perde.
function lerProgresso(chave: string): Progresso {
  try {
    const v = JSON.parse(localStorage.getItem(chave) ?? 'null');
    if (v && typeof v.ms === 'number') return { ms: v.ms, saiuEm: v.saiuEm ?? null, iniciado: !!v.iniciado };
  } catch {
    // armazenamento indisponível ou corrompido: começa do zero
  }
  return VAZIO;
}

function salvarProgresso(chave: string, p: Progresso | null) {
  try {
    if (p) localStorage.setItem(chave, JSON.stringify(p));
    else localStorage.removeItem(chave);
  } catch {
    // sem armazenamento: o progresso vale só enquanto a página estiver aberta
  }
}

export default function MissaoConteudo({ tarefa, idUsuario, onIniciar, onCompleto }: Props) {
  const chave = `ambientiza:conteudo:${idUsuario}:${tarefa.idTarefa}:${hoje()}`;
  const minimoMs = (tarefa.tempoMinimoSegundos ?? 0) * 1000;
  const segundos = tarefa.tempoMinimoSegundos ?? 0;
  const rotuloTempo = segundos < 60 ? `${segundos} s` : `${Math.round((segundos / 60) * 10) / 10} min`;
  const videoId = tarefa.tipoConteudo === 'VIDEO' && tarefa.link ? idYoutube(tarefa.link) : null;
  // Artigo de site que permite ser exibido dentro do app (o backend verifica ao salvar a missão)
  const artigoEmbutido = tarefa.tipoConteudo === 'ARTIGO' && !!tarefa.permiteIncorporar;

  const [prog, setProg] = useState<Progresso>(() => {
    const p = lerProgresso(chave);
    // A página foi recarregada enquanto a pessoa estava fora: conta o tempo até agora
    return p.saiuEm !== null ? { ...p, ms: p.ms + (Date.now() - p.saiuEm), saiuEm: null } : p;
  });
  // Modo "aba": artigo de site que bloqueia, ou vídeo cujo dono não permite tocar fora do YouTube
  const [modoAba, setModoAba] = useState(!videoId && !artigoEmbutido);
  const [playerAberto, setPlayerAberto] = useState(false);
  const [artigoAberto, setArtigoAberto] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const enviouRef = useRef(false);
  const alvoRef = useRef<HTMLDivElement>(null);
  const completo = prog.ms >= minimoMs;

  useEffect(() => salvarProgresso(chave, prog), [chave, prog]);

  // Modo aba: conta o tempo em que a aba do Ambientiza fica oculta depois de abrir o link
  useEffect(() => {
    if (!modoAba) return;
    function mudouVisibilidade() {
      const agora = Date.now();
      setProg((p) => {
        if (!p.iniciado) return p;
        if (document.hidden) return p.saiuEm === null ? { ...p, saiuEm: agora } : p;
        return p.saiuEm !== null ? { ...p, ms: p.ms + (agora - p.saiuEm), saiuEm: null } : p;
      });
    }
    document.addEventListener('visibilitychange', mudouVisibilidade);
    return () => document.removeEventListener('visibilitychange', mudouVisibilidade);
  }, [modoAba]);

  // Vídeo embutido: só conta enquanto o vídeo está tocando e a aba está visível (pular ou pausar não conta)
  useEffect(() => {
    const alvo = alvoRef.current;
    if (!playerAberto || !videoId || !alvo) return;
    // O player substitui o elemento por um iframe: usa um filho criado aqui, fora do controle do React
    const elemento = document.createElement('div');
    alvo.appendChild(elemento);
    let player: YTPlayer | null = null;
    let cancelado = false;
    let ultimo = Date.now();

    const intervalo = window.setInterval(() => {
      const agora = Date.now();
      const delta = Math.min(agora - ultimo, 2000);
      ultimo = agora;
      const tocando = typeof player?.getPlayerState === 'function' && player.getPlayerState() === YT_TOCANDO;
      if (tocando && !document.hidden) setProg((p) => ({ ...p, ms: p.ms + delta }));
    }, 1000);

    carregarYoutube()
      .then((YT) => {
        if (cancelado) return;
        player = new YT.Player(elemento, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { rel: 0, playsinline: 1 },
          events: {
            onError: (e) => {
              if (YT_ERROS_SEM_EMBED.includes(e.data)) {
                setPlayerAberto(false);
                setModoAba(true);
                setErro('Esse vídeo só pode ser assistido no site do YouTube.');
              } else {
                setErro('Não foi possível tocar o vídeo.');
              }
            },
          },
        });
      })
      .catch((e) => setErro(mensagemErro(e)));

    return () => {
      cancelado = true;
      window.clearInterval(intervalo);
      player?.destroy();
      alvo.replaceChildren();
    };
  }, [playerAberto, videoId]);

  // Artigo embutido: só conta com o artigo aberto na tela, a aba visível e a janela em foco
  useEffect(() => {
    if (!artigoAberto || modoAba) return;
    let ultimo = Date.now();
    const intervalo = window.setInterval(() => {
      const agora = Date.now();
      const delta = Math.min(agora - ultimo, 2000);
      ultimo = agora;
      if (!document.hidden && document.hasFocus()) setProg((p) => ({ ...p, ms: p.ms + delta }));
    }, 1000);
    return () => window.clearInterval(intervalo);
  }, [artigoAberto, modoAba]);

  async function concluir() {
    setEnviando(true);
    const ok = await onCompleto();
    setEnviando(false);
    if (ok) salvarProgresso(chave, null);
  }

  // Atingiu o tempo mínimo: conclui sozinha (uma vez; se falhar, sobra o botão manual)
  useEffect(() => {
    if (completo && !enviouRef.current) {
      enviouRef.current = true;
      concluir();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completo]);

  function registrarInicio() {
    setErro('');
    setProg((p) => ({ ...p, iniciado: true }));
    // Chamado toda vez que abre: o backend mantém o primeiro horário, então reabrir não zera o tempo
    onIniciar().catch((e) => setErro(mensagemErro(e)));
  }

  function abrirVideo() {
    registrarInicio();
    setPlayerAberto(true);
  }

  function abrirArtigo() {
    registrarInicio();
    setArtigoAberto(true);
  }

  // Se o site não carregar dentro do app, volta para o modo de outra aba
  function abrirEmOutraAba() {
    setArtigoAberto(false);
    setModoAba(true);
    registrarInicio();
  }

  const porcentagem = Math.min(100, minimoMs ? (prog.ms / minimoMs) * 100 : 100);
  const fora = modoAba && prog.iniciado && !completo;

  return (
    <div className="conteudo">
      {modoAba ? (
        <a
          className="btn btn-outline btn-xs conteudo-botao"
          href={tarefa.link ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          onClick={registrarInicio}
        >
          {tarefa.tipoConteudo === 'VIDEO' ? 'Abrir no YouTube' : 'Ler artigo'} · {rotuloTempo}
        </a>
      ) : artigoEmbutido ? (
        artigoAberto ? (
          <div className="artigo-ia">
            <iframe
              src={tarefa.link ?? undefined}
              title={tarefa.titulo}
              // Sem allow-top-navigation: o site não consegue tirar o usuário do Ambientiza
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
              referrerPolicy="strict-origin-when-cross-origin"
            />
            <div className="row-actions artigo-acoes">
              <a
                className="btn btn-outline btn-xs conteudo-botao"
                href={tarefa.link ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                onClick={abrirEmOutraAba}
              >
                Não carregou? Abrir em outra aba
              </a>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => setArtigoAberto(false)}>
                Fechar
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-outline btn-xs conteudo-botao" onClick={abrirArtigo}>
            📖 Ler artigo · {rotuloTempo}
          </button>
        )
      ) : playerAberto ? (
        <div className="video-ia" ref={alvoRef} />
      ) : (
        <button type="button" className="btn btn-outline btn-xs conteudo-botao" onClick={abrirVideo}>
          ▶ Assistir vídeo · {rotuloTempo}
        </button>
      )}

      {(prog.iniciado || prog.ms > 0) && (
        <div className="progresso-conteudo">
          <div className="barra-conteudo" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(porcentagem)}>
            <span style={{ width: `${porcentagem}%` }} />
          </div>
          <span className="hint">
            {tarefa.tipoConteudo === 'ARTIGO' || modoAba ? 'Tempo de leitura' : 'Assistido'}: {formatarDuracao(Math.min(prog.ms, minimoMs))} de {formatarDuracao(minimoMs)}
          </span>
        </div>
      )}
      {fora && <p className="hint">Leia na outra aba e volte aqui: o tempo fora do Ambientiza conta para a missão.</p>}
      {artigoAberto && !modoAba && !completo && (
        <p className="hint">O tempo só conta com o artigo aberto aqui na tela.</p>
      )}
      {completo && (
        <button type="button" className="btn btn-primary btn-xs conteudo-botao" onClick={concluir} disabled={enviando}>
          {enviando ? 'Concluindo…' : 'Concluir missão'}
        </button>
      )}
      {erro && <p className="error" role="alert">{erro}</p>}
    </div>
  );
}
