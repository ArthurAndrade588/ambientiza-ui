import { useEffect, useState, type FormEvent } from 'react';
import { adminApi } from '../../services/api';
import Confirmacao from '../../components/Confirmacao';
import type { FormatoMissao, Tarefa, TarefaRequest, Tipo, TipoConteudo } from '../../types';
import { mensagemErro } from '../../utils';
import PainelIa from './PainelIa';

const VAZIO: TarefaRequest = {
  titulo: '',
  descricao: '',
  pontosRecompensa: 10,
  tipo: 'DIARIO',
  link: null,
  tipoConteudo: null,
  tempoMinimoSegundos: null,
};

const ROTULO_CONTEUDO: Record<TipoConteudo, string> = { ARTIGO: 'artigo', VIDEO: 'vídeo' };

export default function AdminTarefas() {
  const [itens, setItens] = useState<Tarefa[] | null>(null);
  const [form, setForm] = useState<TarefaRequest>(VAZIO);
  const [editando, setEditando] = useState<number | null>(null);
  const [erro, setErro] = useState('');
  // Item esperando o admin confirmar a remoção
  const [removendo, setRemovendo] = useState<Tarefa | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [tipoIa, setTipoIa] = useState<Tipo | ''>('');
  const [quantidadeIa, setQuantidadeIa] = useState(3);
  const [formatoIa, setFormatoIa] = useState<FormatoMissao>('ACOES');
  const [rascunhos, setRascunhos] = useState<TarefaRequest[]>([]);

  const carregar = () => adminApi.listarTarefas().then(setItens).catch((e) => setErro(mensagemErro(e)));
  useEffect(() => {
    carregar();
  }, []);

  function editar(t: Tarefa) {
    setEditando(t.idTarefa);
    setForm({
      titulo: t.titulo,
      descricao: t.descricao,
      pontosRecompensa: t.pontosRecompensa,
      tipo: t.tipo,
      link: t.link,
      tipoConteudo: t.tipoConteudo,
      tempoMinimoSegundos: t.tempoMinimoSegundos,
    });
  }

  function cancelar() {
    setEditando(null);
    setForm(VAZIO);
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      // Sem tipo de conteúdo, a missão é comum: não manda link nem tempo
      const dados = form.tipoConteudo ? form : { ...form, link: null, tempoMinimoSegundos: null };
      await adminApi.salvarTarefa(editando, dados);
      cancelar();
      await carregar();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setEnviando(false);
    }
  }

  async function gerarComIa(pedido: string, usarNoticias: boolean) {
    const r = await adminApi.gerarTarefasIa({
      pedido,
      tipo: tipoIa || null,
      quantidade: quantidadeIa,
      usarNoticias,
      formato: formatoIa,
    });
    setRascunhos(r.tarefas);
    return r;
  }

  const descartarRascunho = (i: number) => setRascunhos((lista) => lista.filter((_, j) => j !== i));

  function editarRascunho(i: number) {
    setEditando(null);
    setForm({ ...VAZIO, ...rascunhos[i] });
    descartarRascunho(i);
  }

  async function adicionarRascunho(i: number) {
    setErro('');
    try {
      await adminApi.salvarTarefa(null, rascunhos[i]);
      descartarRascunho(i);
      await carregar();
    } catch (err) {
      setErro(mensagemErro(err));
    }
  }

  async function remover(t: Tarefa) {
    setErro('');
    try {
      await adminApi.removerTarefa(t.idTarefa);
      await carregar();
    } catch (err) {
      setErro(mensagemErro(err));
    }
  }

  return (
    <>
      <PainelIa
        titulo="Gerar missões com IA"
        placeholder={
          formatoIa === 'ACOES'
            ? 'Ex.: missões para reduzir o consumo durante a Black Friday'
            : 'Ex.: notícias sobre fauna e flora brasileira'
        }
        onGerar={gerarComIa}
      >
        <label className="field">
          <span>Formato</span>
          <select className="input" value={formatoIa} onChange={(e) => setFormatoIa(e.target.value as FormatoMissao)}>
            <option value="ACOES">Ações do dia a dia</option>
            <option value="LEITURA">Ler notícias recentes</option>
            <option value="MISTO">Misturar ações e leituras</option>
          </select>
        </label>
        {formatoIa !== 'ACOES' && (
          <p className="hint">
            As leituras usam notícias reais dos feeds (link verdadeiro) e o tempo mínimo é estimado pelo tamanho do artigo.
          </p>
        )}
        <div className="grid-2">
          <label className="field">
            <span>Tipo</span>
            <select className="input" value={tipoIa} onChange={(e) => setTipoIa(e.target.value as Tipo | '')}>
              <option value="">A IA escolhe</option>
              <option value="DIARIO">Diária</option>
              <option value="SEMANAL">Semanal</option>
            </select>
          </label>
          <label className="field">
            <span>Quantidade</span>
            <input
              className="input"
              type="number"
              min={1}
              max={10}
              value={quantidadeIa}
              onChange={(e) => setQuantidadeIa(Number(e.target.value))}
              required
            />
          </label>
        </div>
      </PainelIa>

      {rascunhos.length > 0 && (
        <section className="card">
          <h2 className="card-title">Sugestões da IA</h2>
          <div className="rascunhos-ia">
            {rascunhos.map((t, i) => (
              <div key={i} className="rascunho-ia">
                <strong>{t.titulo}</strong>
                <span>{t.descricao}</span>
                <span className="hint">
                  +{t.pontosRecompensa} pts · {t.tipo === 'DIARIO' ? 'diária' : 'semanal'}
                  {t.tipoConteudo && t.tempoMinimoSegundos
                    ? ` · ${ROTULO_CONTEUDO[t.tipoConteudo]} de ${Math.round((t.tempoMinimoSegundos / 60) * 10) / 10} min`
                    : ''}
                </span>
                {t.link && (
                  <a className="hint link-rascunho" href={t.link} target="_blank" rel="noopener noreferrer">
                    {t.link}
                  </a>
                )}
                <div className="row-actions">
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => descartarRascunho(i)}>Descartar</button>
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => editarRascunho(i)}>Editar antes</button>
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => adicionarRascunho(i)}>Adicionar</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <form className="card form" onSubmit={salvar}>
        <h2 className="card-title">{editando ? 'Editar missão' : 'Nova missão'}</h2>
        <label className="field">
          <span>Título</span>
          <input className="input" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} required maxLength={120} />
        </label>
        <label className="field">
          <span>Descrição</span>
          <input className="input" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} required maxLength={255} />
        </label>
        <div className="grid-2">
          <label className="field">
            <span>Pontos</span>
            <input className="input" type="number" min={0} value={form.pontosRecompensa} onChange={(e) => setForm({ ...form, pontosRecompensa: Number(e.target.value) })} required />
          </label>
          <label className="field">
            <span>Tipo</span>
            <select className="input" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as Tipo })}>
              <option value="DIARIO">Diária</option>
              <option value="SEMANAL">Semanal</option>
            </select>
          </label>
        </div>
        <label className="field">
          <span>Conteúdo</span>
          <select
            className="input"
            value={form.tipoConteudo ?? ''}
            onChange={(e) => {
              const tipoConteudo = (e.target.value || null) as TipoConteudo | null;
              setForm({ ...form, tipoConteudo, tempoMinimoSegundos: form.tempoMinimoSegundos ?? (tipoConteudo ? 180 : null) });
            }}
          >
            <option value="">Nenhum (ação do dia a dia)</option>
            <option value="ARTIGO">Ler um artigo</option>
            <option value="VIDEO">Assistir a um vídeo do YouTube</option>
          </select>
        </label>
        {form.tipoConteudo && (
          <div className="grid-2">
            <label className="field">
              <span>{form.tipoConteudo === 'VIDEO' ? 'Link do YouTube' : 'Link do artigo'}</span>
              <input
                className="input"
                type="url"
                placeholder="https://..."
                value={form.link ?? ''}
                onChange={(e) => setForm({ ...form, link: e.target.value })}
                required
                maxLength={500}
              />
            </label>
            <label className="field">
              <span>Tempo mínimo (min)</span>
              <input
                className="input"
                type="number"
                min={0.5}
                max={60}
                step={0.5}
                value={form.tempoMinimoSegundos ? form.tempoMinimoSegundos / 60 : ''}
                onChange={(e) => setForm({ ...form, tempoMinimoSegundos: Math.round(Number(e.target.value) * 60) || null })}
                required
              />
            </label>
          </div>
        )}
        {form.tipoConteudo && (
          <p className="hint">
            {form.tipoConteudo === 'VIDEO'
              ? 'O vídeo toca dentro do app e só conta o tempo em que está realmente tocando. Use a duração do vídeo ou um pouco menos.'
              : 'O artigo abre dentro do app e só conta o tempo com ele aberto na tela. Se o site não permitir, abre em outra aba e conta o tempo fora do Ambientiza. Use o tempo de leitura do artigo.'}
          </p>
        )}
        {erro && <p className="error" role="alert">{erro}</p>}
        <div className="row-actions">
          {editando && <button type="button" className="btn btn-outline" onClick={cancelar}>Cancelar</button>}
          <button type="submit" className="btn btn-primary" disabled={enviando}>{editando ? 'Salvar' : 'Adicionar'}</button>
        </div>
      </form>

      <section className="card">
        <h2 className="card-title">Missões</h2>
        <ul className="lista">
          {itens?.map((t) => (
            <li key={t.idTarefa} className="list-row admin-row">
              <div className="admin-info">
                <strong>{t.titulo}</strong>
                <span className="hint">
                  +{t.pontosRecompensa} pts · {t.tipo === 'DIARIO' ? 'diária' : 'semanal'}
                  {t.tipoConteudo && t.tempoMinimoSegundos
                    ? ` · ${ROTULO_CONTEUDO[t.tipoConteudo]} de ${Math.round((t.tempoMinimoSegundos / 60) * 10) / 10} min`
                    : ''}
                  {t.tipoConteudo === 'ARTIGO' && (t.permiteIncorporar ? ' · abre no app' : ' · abre em outra aba (site bloqueia)')}
                </span>
              </div>
              <div className="row-actions">
                <button type="button" className="btn btn-outline btn-xs" onClick={() => editar(t)}>Editar</button>
                <button type="button" className="btn btn-danger btn-xs" onClick={() => setRemovendo(t)}>Remover</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <Confirmacao
        aberto={removendo !== null}
        titulo="Remover missão?"
        icone="🌿"
        textoConfirmar="Remover"
        perigo
        onCancelar={() => setRemovendo(null)}
        onConfirmar={() => {
          const item = removendo;
          setRemovendo(null);
          if (item) remover(item);
        }}
      >
        {removendo && <p><strong>{removendo.titulo}</strong> será apagada. Isso não pode ser desfeito.</p>}
      </Confirmacao>
    </>
  );
}
