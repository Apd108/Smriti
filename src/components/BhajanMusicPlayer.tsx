import React, { useEffect, useRef, useState } from 'react';
import { Bhajan } from '../data/demoData';
import { LanguageCode } from '../types';
import { getMusicCardUiLabels } from '../lib/musicIntent';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: () => void;
            onError?: (event: { data: number }) => void;
          };
        }
      ) => {
        destroy?: () => void;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const UNPLAYABLE_YT_ERROR_CODES = new Set([2, 5, 100, 101, 150, 153]);

let ytApiLoadPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiLoadPromise) return ytApiLoadPromise;

  ytApiLoadPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevCallback) prevCallback();
      resolve();
    };
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => reject(new Error('Failed to load YouTube IFrame API'));
      document.head.appendChild(script);
    }
    setTimeout(() => {
      if (window.YT?.Player) resolve();
    }, 4000);
  });

  return ytApiLoadPromise;
}

interface BhajanMusicPlayerProps {
  track: Bhajan;
  uiLanguage: LanguageCode;
  onClose: () => void;
}

export const BhajanMusicPlayer: React.FC<BhajanMusicPlayerProps> = ({
  track,
  uiLanguage,
  onClose
}) => {
  const labels = getMusicCardUiLabels(uiLanguage, track.language);
  const ytApiKey = (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined)?.trim();

  const [candidateIds, setCandidateIds] = useState<string[]>([]);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [embedReady, setEmbedReady] = useState<boolean>(false);
  const [useFallbackCard, setUseFallbackCard] = useState<boolean>(!ytApiKey);

  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerInstanceRef = useRef<{ destroy?: () => void } | null>(null);

  const activeVideoId = candidateIds[activeIdx] || null;

  // 1. Resolve real embeddable YouTube video IDs via YouTube Data API v3 when VITE_YOUTUBE_API_KEY is set
  useEffect(() => {
    let cancelled = false;
    setCandidateIds([]);
    setActiveIdx(0);
    setEmbedReady(false);

    if (!ytApiKey) {
      setUseFallbackCard(true);
      return;
    }

    setUseFallbackCard(false);

    const resolveVideos = async () => {
      try {
        const url =
          `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video` +
          `&videoEmbeddable=true&videoSyndicated=true&maxResults=5` +
          `&q=${encodeURIComponent(track.searchQuery)}` +
          `&key=${encodeURIComponent(ytApiKey)}`;
        const resp = await fetch(url);
        if (!resp.ok) {
          if (!cancelled) setUseFallbackCard(true);
          return;
        }
        const data = await resp.json();
        const ids: string[] = Array.isArray(data?.items)
          ? data.items
              .map((item: any) => item?.id?.videoId)
              .filter((id: unknown): id is string => typeof id === 'string' && id.length > 0)
          : [];
        if (cancelled) return;
        if (ids.length === 0) {
          setUseFallbackCard(true);
          return;
        }
        setCandidateIds(ids);
      } catch {
        if (!cancelled) setUseFallbackCard(true);
      }
    };

    void resolveVideos();
    return () => {
      cancelled = true;
    };
  }, [track.searchQuery, ytApiKey]);

  // 2. Mount YouTube IFrame Player API with automatic onError candidate advancement
  useEffect(() => {
    if (useFallbackCard || !activeVideoId || !playerMountRef.current) return;
    let cancelled = false;

    const mountPlayer = async () => {
      try {
        await loadYouTubeIframeApi();
        if (cancelled || !window.YT?.Player || !playerMountRef.current) return;

        if (playerInstanceRef.current?.destroy) {
          playerInstanceRef.current.destroy();
          playerInstanceRef.current = null;
        }

        const hostEl = document.createElement('div');
        playerMountRef.current.innerHTML = '';
        playerMountRef.current.appendChild(hostEl);

        playerInstanceRef.current = new window.YT.Player(hostEl, {
          videoId: activeVideoId,
          playerVars: {
            enablejsapi: 1,
            autoplay: 1,
            rel: 0,
            origin: window.location.origin
          },
          events: {
            onReady: () => {
              if (!cancelled) setEmbedReady(true);
            },
            onError: (evt) => {
              if (cancelled) return;
              if (UNPLAYABLE_YT_ERROR_CODES.has(evt.data)) {
                setEmbedReady(false);
                setActiveIdx((prev) => {
                  const next = prev + 1;
                  if (next >= candidateIds.length) {
                    setUseFallbackCard(true);
                    return prev;
                  }
                  return next;
                });
              }
            }
          }
        });
      } catch {
        if (!cancelled) setUseFallbackCard(true);
      }
    };

    void mountPlayer();
    return () => {
      cancelled = true;
      if (playerInstanceRef.current?.destroy) {
        try {
          playerInstanceRef.current.destroy();
        } catch {
          // Ignore cleanup error
        }
        playerInstanceRef.current = null;
      }
    };
  }, [activeVideoId, useFallbackCard, candidateIds.length]);

  const youtubeHref =
    activeVideoId && !useFallbackCard
      ? `https://www.youtube.com/watch?v=${encodeURIComponent(activeVideoId)}`
      : `https://www.youtube.com/results?search_query=${encodeURIComponent(track.searchQuery)}`;

  return (
    <div className="action-card music-player-card">
      <div className="eyebrow-pill eyebrow-accent">
        <span className="mini-wave-bars is-animating" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span>{labels.statusPill}</span>
      </div>

      <div className="music-title">{track.title}</div>
      <div className="music-artist">{track.artist}</div>

      {!useFallbackCard && activeVideoId ? (
        <div className="video-container">
          <div ref={playerMountRef} className="yt-player-mount" />
          {!embedReady && (
            <div className="music-fallback-stage" aria-hidden="true">
              <div className="music-eq-wave">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="music-fallback-stage">
          <div className="music-eq-wave" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="music-fallback-caption">{track.searchQuery}</div>
        </div>
      )}

      <div className="confirm-buttons-stack">
        <a
          href={youtubeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="giant-button btn-yes"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
          <span>{labels.openYouTubeBtn}</span>
        </a>
        <button type="button" className="giant-button btn-secondary" onClick={onClose}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
          <span>{labels.closeBtn}</span>
        </button>
      </div>
    </div>
  );
};
