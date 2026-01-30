import { useEffect, useRef, useState } from 'react';
import ReactPlayer from 'react-player';
import { VideoState } from '@/types';

interface VideoPlayerProps {
  videoState: VideoState | null;
  onStateChange: (state: Partial<VideoState>) => void;
  userId: string;
}

export default function VideoPlayer({ videoState, onStateChange, userId }: VideoPlayerProps) {
  const playerRef = useRef<ReactPlayer>(null);
  const [isLocalUpdate, setIsLocalUpdate] = useState(false);
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (!videoState || !playerRef.current || isLocalUpdate) {
      setIsLocalUpdate(false);
      return;
    }

    if (videoState.updatedBy !== userId) {
      const player = playerRef.current;
      const currentTime = player.getCurrentTime();
      const timeDiff = Math.abs(currentTime - videoState.playedSeconds);

      if (timeDiff > 2) {
        player.seekTo(videoState.playedSeconds, 'seconds');
      }

      const internalPlayer = player.getInternalPlayer();
      if (internalPlayer) {
        setTimeout(() => {
          try {
            if (videoState.isPlaying) {
              if (typeof internalPlayer.play === 'function') {
                internalPlayer.play();
              }
            } else {
              if (typeof internalPlayer.pause === 'function') {
                internalPlayer.pause();
              }
            }
          } catch (error) {
            console.warn('Error syncing video state:', error);
          }
        }, 100);
      }
    }
  }, [videoState, userId, isLocalUpdate]);

  const handlePlay = () => {
    if (!playerRef.current) return;
    
    setIsLocalUpdate(true);
    onStateChange({
      isPlaying: true,
      playedSeconds: playerRef.current.getCurrentTime(),
      url: videoState?.url || url
    });
  };

  const handlePause = () => {
    if (!playerRef.current) return;
    
    setIsLocalUpdate(true);
    onStateChange({
      isPlaying: false,
      playedSeconds: playerRef.current.getCurrentTime(),
      url: videoState?.url || url
    });
  };

  const handleSeek = (seconds: number) => {
    setIsLocalUpdate(true);
    onStateChange({
      isPlaying: videoState?.isPlaying || false,
      playedSeconds: seconds,
      url: videoState?.url || url
    });
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onStateChange({
        url: url.trim(),
        isPlaying: false,
        playedSeconds: 0
      });
    }
  };

  return (
    <div className="w-full">
      {/* URL Input */}
      <form onSubmit={handleUrlSubmit} className="mb-4">
        <div className="flex gap-2">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste video URL (YouTube, Vimeo, etc.)"
            className="ios-input flex-1"
          />
          <button
            type="submit"
            className="ios-button-primary px-6"
          >
            Load
          </button>
        </div>
      </form>

      {/* Video Player */}
      {(videoState?.url || url) && (
        <div className="relative bg-black rounded-ios-lg overflow-hidden shadow-ios-lg">
          <ReactPlayer
            ref={playerRef}
            url={videoState?.url || url}
            width="100%"
            height="400px"
            playing={videoState?.isPlaying || false}
            controls={true}
            onPlay={handlePlay}
            onPause={handlePause}
            onSeek={handleSeek}
            onProgress={(state) => {
              if (videoState?.isPlaying && !isLocalUpdate) {
                const timeDiff = Math.abs(state.playedSeconds - (videoState?.playedSeconds || 0));
                if (timeDiff > 5) {
                  onStateChange({
                    playedSeconds: state.playedSeconds
                  });
                }
              }
            }}
          />
        </div>
      )}

      {/* Video State Info */}
      {videoState && (
        <div className="mt-3 px-4 py-2 bg-ios-background rounded-ios text-sm text-ios-secondaryLabel">
          <span className={`inline-block w-2 h-2 rounded-full mr-2 ${videoState.isPlaying ? 'bg-green-500' : 'bg-gray-400'}`}></span>
          {videoState.isPlaying ? 'Playing' : 'Paused'} · {Math.floor(videoState.playedSeconds)}s
        </div>
      )}
    </div>
  );
}