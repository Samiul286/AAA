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
  const lastSyncTime = useRef<number>(0);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync video state from other users
  useEffect(() => {
    if (!videoState || !playerRef.current || isLocalUpdate) {
      setIsLocalUpdate(false);
      return;
    }

    // Only sync if update came from another user
    if (videoState.updatedBy !== userId) {
      const player = playerRef.current;
      const currentTime = player.getCurrentTime();
      const timeDiff = Math.abs(currentTime - videoState.playedSeconds);

      // Sync if time difference is more than 0.5 seconds (reduced from 2)
      if (timeDiff > 0.5) {
        console.log(`Syncing video: ${currentTime.toFixed(2)}s -> ${videoState.playedSeconds.toFixed(2)}s (diff: ${timeDiff.toFixed(2)}s)`);
        player.seekTo(videoState.playedSeconds, 'seconds');
        lastSyncTime.current = Date.now();
      }

      // Sync play/pause state immediately
      const internalPlayer = player.getInternalPlayer();
      if (internalPlayer) {
        // Clear any pending sync
        if (syncTimeoutRef.current) {
          clearTimeout(syncTimeoutRef.current);
        }
        
        syncTimeoutRef.current = setTimeout(() => {
          try {
            if (videoState.isPlaying) {
              if (typeof internalPlayer.play === 'function') {
                internalPlayer.play().catch((e: any) => console.warn('Play error:', e));
              }
            } else {
              if (typeof internalPlayer.pause === 'function') {
                internalPlayer.pause();
              }
            }
          } catch (error) {
            console.warn('Error syncing video state:', error);
          }
        }, 50); // Reduced delay from 100ms to 50ms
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

  const handleProgress = (state: { playedSeconds: number }) => {
    // Don't sync too frequently - only if we're the one playing and it's been a while
    if (videoState?.isPlaying && !isLocalUpdate && videoState.updatedBy === userId) {
      const now = Date.now();
      const timeSinceLastSync = now - lastSyncTime.current;
      
      // Sync every 2 seconds during playback (reduced from 5)
      if (timeSinceLastSync > 2000) {
        const timeDiff = Math.abs(state.playedSeconds - (videoState?.playedSeconds || 0));
        if (timeDiff > 0.5) {
          onStateChange({
            playedSeconds: state.playedSeconds
          });
          lastSyncTime.current = now;
        }
      }
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onStateChange({
        url: url.trim(),
        isPlaying: false,
        playedSeconds: 0
      });
      setUrl('');
    }
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, []);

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
            onProgress={handleProgress}
            progressInterval={500}
            config={{
              youtube: {
                playerVars: { 
                  modestbranding: 1,
                  rel: 0
                }
              }
            }}
          />
        </div>
      )}

      {/* Video State Info */}
      {videoState && (
        <div className="mt-3 px-4 py-2 bg-ios-background rounded-ios text-sm text-ios-secondaryLabel flex items-center justify-between">
          <div className="flex items-center">
            <span className={`inline-block w-2 h-2 rounded-full mr-2 ${videoState.isPlaying ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></span>
            {videoState.isPlaying ? 'Playing' : 'Paused'} · {Math.floor(videoState.playedSeconds)}s
          </div>
          {videoState.updatedBy !== userId && (
            <span className="text-xs text-ios-tertiaryLabel">Synced</span>
          )}
        </div>
      )}
    </div>
  );
}