// Carrega a API de iframe do YouTube uma única vez e extrai o id do vídeo de um link.

export interface YTPlayer {
  getPlayerState(): number;
  destroy(): void;
}

interface YTNamespace {
  Player: new (
    elemento: HTMLElement,
    opcoes: {
      videoId: string;
      width?: string;
      height?: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onStateChange?: (e: { data: number }) => void;
        onError?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const YT_TOCANDO = 1;
/** Erros 101/150: o dono do vídeo não permite reprodução incorporada. */
export const YT_ERROS_SEM_EMBED = [101, 150];

let carregando: Promise<YTNamespace> | null = null;

export function carregarYoutube(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!carregando) {
    carregando = new Promise((resolve, reject) => {
      const anterior = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        anterior?.();
        resolve(window.YT!);
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => {
        carregando = null;
        reject(new Error('Não foi possível carregar o player do YouTube.'));
      };
      document.head.appendChild(script);
    });
  }
  return carregando;
}

const ID_YOUTUBE =
  /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

export function idYoutube(link: string): string | null {
  return ID_YOUTUBE.exec(link.trim())?.[1] ?? null;
}
