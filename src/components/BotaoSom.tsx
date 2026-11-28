import { useEffect, useState } from 'react';
import { EVENTO_MUTE, sons } from '../utils/som';
import { IconVolumeOff, IconVolumeOn } from './Icons';

export default function BotaoSom({ className }: { className?: string }) {
  const [ativo, setAtivo] = useState(sons.isAtivo);

  useEffect(() => {
    function aoMudar(e: Event) {
      const custom = e as CustomEvent<{ ativo: boolean }>;
      if (custom.detail) {
        setAtivo(custom.detail.ativo);
      }
    }
    window.addEventListener(EVENTO_MUTE, aoMudar);
    return () => window.removeEventListener(EVENTO_MUTE, aoMudar);
  }, []);

  return (
    <button
      type="button"
      className={`btn-som ${className ?? ''}`}
      onClick={() => sons.alternar()}
      title={ativo ? 'Efeitos sonoros ativados (clique para silenciar)' : 'Efeitos sonoros silenciados (clique para ativar)'}
      aria-label={ativo ? 'Silenciar efeitos sonoros' : 'Ativar efeitos sonoros'}
    >
      {ativo ? <IconVolumeOn width="16" height="16" /> : <IconVolumeOff width="16" height="16" />}
      <span className="btn-som-label">{ativo ? 'Som' : 'Mudo'}</span>
    </button>
  );
}
