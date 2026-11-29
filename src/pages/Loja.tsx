import { useEffect, useState } from 'react';
import { useAuth, useUsuario } from '../context/AuthContext';
import { api } from '../services/api';
import type { Recompensa } from '../types';
import { formatarPontos, mensagemErro } from '../utils';
import { IconCoin } from '../components/Icons';
import { dispararConfete } from '../components/Confetti';
import Confirmacao from '../components/Confirmacao';
import { sons } from '../utils/som';

function iconeRecompensa(nome: string): string {
  const n = nome.toLowerCase();
  if (n.includes('muda') || n.includes('árvore') || n.includes('arvore') || n.includes('planta') || n.includes('semente')) return '🌱';
  if (n.includes('copo') || n.includes('garrafa') || n.includes('caneca') || n.includes('squeeze')) return '🥤';
  if (n.includes('ecobag') || n.includes('bolsa') || n.includes('sacola')) return '🛍️';
  if (n.includes('cupom') || n.includes('desconto')) return '🏷️';
  if (n.includes('adesivo') || n.includes('pin') || n.includes('broche')) return '🎨';
  if (n.includes('camisa') || n.includes('camiseta')) return '👕';
  if (n.includes('livro') || n.includes('guia') || n.includes('manual')) return '📚';
  return '🎁';
}

export default function Loja() {
  const usuario = useUsuario();
  const { atualizarUsuario } = useAuth();
  const [recompensas, setRecompensas] = useState<Recompensa[] | null>(null);
  const [pendente, setPendente] = useState<number | null>(null);
  const [mensagem, setMensagem] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  // Recompensa esperando o usuário confirmar o resgate
  const [confirmando, setConfirmando] = useState<Recompensa | null>(null);

  useEffect(() => {
    api
      .listarRecompensas()
      .then(setRecompensas)
      .catch((e) => setMensagem({ tipo: 'erro', texto: mensagemErro(e) }));
  }, []);

  async function resgatar(r: Recompensa) {
    setPendente(r.idRecompensa);
    setMensagem(null);
    try {
      atualizarUsuario(await api.resgatar(r.idRecompensa));
      setRecompensas(await api.listarRecompensas());
      setMensagem({ tipo: 'ok', texto: `"${r.nome}" resgatado com sucesso!` });
      dispararConfete();
      sons.resgatarLoja();
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: mensagemErro(e) });
    } finally {
      setPendente(null);
    }
  }

  return (
    <>
      <header>
        <h1 className="title">Loja Sustentável</h1>
        <p className="subtitle">Troque seus pontos acumulados por recompensas reais e ecológicas</p>
      </header>

      <section className="balance-card">
        <span className="stat-label">Saldo sustentável disponível</span>
        <strong className="balance-value">
          <IconCoin width="30" height="30" aria-hidden="true" />
          <span>{formatarPontos(usuario.saldo)} pts</span>
        </strong>
      </section>

      {!recompensas && !mensagem && <p className="hint">Carregando recompensas ecológicas...</p>}

      {recompensas?.map((r) => {
        const esgotado = r.estoque <= 0;
        const semSaldo = usuario.saldo < r.custo;
        const estoqueBaixo = r.estoque > 0 && r.estoque <= 3;

        return (
          <article key={r.idRecompensa} className="card reward">
            <div className="reward-icon-box" aria-hidden="true">
              {iconeRecompensa(r.nome)}
            </div>
            <div className="reward-content">
              <h2 className="reward-name">{r.nome}</h2>
              <span className="stat-label">
                <strong style={{ color: 'var(--primary)' }}>{formatarPontos(r.custo)} pts</strong>
                {' · '}
                <span className={`reward-badge-stock ${estoqueBaixo ? 'low' : ''}`}>
                  {esgotado ? 'esgotado' : estoqueBaixo ? `restam ${r.estoque}` : `estoque: ${r.estoque}`}
                </span>
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setConfirmando(r)}
              disabled={esgotado || semSaldo || pendente !== null}
            >
              {esgotado ? 'Esgotado' : semSaldo ? 'Sem saldo' : pendente === r.idRecompensa ? '...' : 'Resgatar'}
            </button>
          </article>
        );
      })}

      {mensagem && (
        <p className={mensagem.tipo === 'ok' ? 'feedback ok' : 'error'} role="status">
          {mensagem.texto}
        </p>
      )}

      <p className="hint">O resgate desconta automaticamente os pontos e emite o comprovante para retirada.</p>

      <Confirmacao
        aberto={confirmando !== null}
        titulo={`Resgatar ${confirmando?.nome ?? ''}?`}
        icone={confirmando ? iconeRecompensa(confirmando.nome) : null}
        textoConfirmar="Resgatar"
        onCancelar={() => setConfirmando(null)}
        onConfirmar={() => {
          const r = confirmando;
          setConfirmando(null);
          if (r) resgatar(r);
        }}
      >
        {confirmando && (
          <p>
            Custa <strong>{formatarPontos(confirmando.custo)} pts</strong>. Seu saldo vai ficar em{' '}
            <strong>{formatarPontos(usuario.saldo - confirmando.custo)} pts</strong>.
          </p>
        )}
      </Confirmacao>
    </>
  );
}
