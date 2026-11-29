import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  aberto: boolean;
  titulo: string;
  /** Emoji ou ícone mostrado no topo. */
  icone?: ReactNode;
  children?: ReactNode;
  textoConfirmar: string;
  textoCancelar?: string;
  /** Ação destrutiva (ex.: remover): botão vermelho e foco começa em "Cancelar". */
  perigo?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

// Janela de confirmação no estilo do app. Usa o <dialog> nativo: fica por cima de tudo,
// prende o foco dentro dela e fecha com Esc.
export default function Confirmacao({
  aberto,
  titulo,
  icone,
  children,
  textoConfirmar,
  textoCancelar = 'Cancelar',
  perigo = false,
  onConfirmar,
  onCancelar,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelarRef = useRef<HTMLButtonElement>(null);
  const confirmarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) {
      dialogo.showModal();
      // Em ação destrutiva, o foco começa em "Cancelar": Enter logo de cara não apaga nada
      (perigo ? cancelarRef : confirmarRef).current?.focus();
    }
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto, perigo]);

  return (
    <dialog
      ref={ref}
      className="confirmacao"
      aria-labelledby="confirmacao-titulo"
      onCancel={(e) => {
        e.preventDefault();   // Esc: quem controla o "aberto" é o componente pai
        onCancelar();
      }}
      // Clique no fundo escuro (fora do cartão) cancela
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancelar();
      }}
    >
      <div className="confirmacao-cartao">
        {icone && (
          <div className={`confirmacao-icone${perigo ? ' perigo' : ''}`} aria-hidden="true">
            {icone}
          </div>
        )}
        <h2 id="confirmacao-titulo" className="confirmacao-titulo">
          {titulo}
        </h2>
        {children && <div className="confirmacao-texto">{children}</div>}
        <div className="confirmacao-acoes">
          <button ref={cancelarRef} type="button" className="btn btn-outline" onClick={onCancelar}>
            {textoCancelar}
          </button>
          <button
            ref={confirmarRef}
            type="button"
            className={`btn ${perigo ? 'btn-perigo' : 'btn-primary'}`}
            onClick={onConfirmar}
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </dialog>
  );
}
