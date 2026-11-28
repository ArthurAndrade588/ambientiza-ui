import { useState, type FormEvent, type ReactNode } from 'react';
import type { FonteIa } from '../../types';
import { mensagemErro } from '../../utils';

interface Props {
  titulo: string;
  placeholder: string;
  /** Campos extras do pedido (tema, quantidade...). */
  children?: ReactNode;
  /** Chama a IA; devolve as fontes e o aviso para exibir. */
  onGerar: (pedido: string, usarNoticias: boolean) => Promise<{ fontes: FonteIa[]; aviso: string | null }>;
}

// Painel "Gerar com IA" compartilhado pelas telas de quizzes e missões.
export default function PainelIa({ titulo, placeholder, children, onGerar }: Props) {
  const [pedido, setPedido] = useState('');
  const [usarNoticias, setUsarNoticias] = useState(true);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const [fontes, setFontes] = useState<FonteIa[]>([]);

  async function gerar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setAviso(null);
    setFontes([]);
    setGerando(true);
    try {
      const r = await onGerar(pedido, usarNoticias);
      setFontes(r.fontes);
      setAviso(r.aviso);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setGerando(false);
    }
  }

  return (
    <form className="card form" onSubmit={gerar}>
      <h2 className="card-title">{titulo}</h2>
      <label className="field">
        <span>O que você quer?</span>
        <textarea
          className="input"
          rows={3}
          placeholder={placeholder}
          value={pedido}
          onChange={(e) => setPedido(e.target.value)}
          required
          maxLength={500}
        />
      </label>
      {children}
      <label className="check-ia">
        <input type="checkbox" checked={usarNoticias} onChange={(e) => setUsarNoticias(e.target.checked)} />
        <span>Basear em notícias recentes de meio ambiente</span>
      </label>
      {erro && <p className="error" role="alert">{erro}</p>}
      {aviso && <p className="hint" role="status">{aviso}</p>}
      {fontes.length > 0 && (
        <div className="fontes-ia">
          <span className="hint">Notícias usadas como base:</span>
          <ul>
            {fontes.map((f) => (
              <li key={f.url}>
                <a href={f.url} target="_blank" rel="noopener noreferrer">{f.titulo}</a>
                {f.site && <span className="hint"> · {f.site}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="hint">
        {gerando
          ? 'Pesquisando e escrevendo… costuma levar de 30 segundos a 1 minuto (até 3 minutos quando o Gemini está congestionado).'
          : 'A IA pode errar: revise o rascunho antes de salvar.'}
      </p>
      <div className="row-actions">
        <button type="submit" className="btn btn-accent" disabled={gerando}>
          {gerando ? 'Gerando…' : 'Gerar com IA'}
        </button>
      </div>
    </form>
  );
}
