import { useEffect, useRef, useState } from 'react';
import { useWebRTC } from '@/hooks/useWebRTC';
import { User } from '@/types';

interface VideoCallProps {
  roomId: string;
  userId: string;
  users: User[];
}

export default function VideoCall({ roomId, userId, users }: VideoCallProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [manualConnectMode, setManualConnectMode] = useState(false);
  
  const {
    localStream,
    remoteStreams,
    isVideoEnabled,
    isAudioEnabled,
    connectionStates,
    initializeMedia,
    startCall,
    toggleVideo,
    toggleAudio
  } = useWebRTC(roomId, userId);

  useEffect(() => {
    const initMedia = async () => {
      try {
        setPermissionError(null);
        await initializeMedia();
      } catch (error) {
        console.error('Failed to initialize media:', error);
        setPermissionError('Failed to access camera/microphone. Please check browser permissions.');
      }
    };
    
    initMedia();
  }, [initializeMedia]);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (!localStream) return;
    
    const timer = setTimeout(() => {
      console.log('Current userId:', userId);
      console.log('All users in room:', users.map(u => ({ id: u.id, username: u.username })));
      
      users.forEach(user => {
        if (user.id !== userId) {
          // Only initiate from the user with the smaller ID to prevent duplicate connections
          if (userId < user.id) {
            console.log(`✅ Initiating call with ${user.id} (${user.username}) - I have smaller ID`);
            startCall(user.id);
          } else {
            console.log(`⏳ Waiting for ${user.id} (${user.username}) to initiate - They have smaller ID`);
          }
        }
      });
    }, 2000);

    return () => clearTimeout(timer);
  }, [users, userId, localStream, startCall]);

  const handleManualConnect = (peerId: string) => {
    console.log(`Manual connect to ${peerId}`);
    startCall(peerId);
  };

  const otherUsers = users.filter(u => u.id !== userId);
  const connectedUsers = Object.keys(remoteStreams);
  const disconnectedUsers = otherUsers.filter(u => !remoteStreams[u.id]);

  return (
    <div className="ios-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-ios-label text-lg" style={{ letterSpacing: '-0.3px' }}>Video Call</h3>
        {disconnectedUsers.length > 0 && (
          <button
            onClick={() => setManualConnectMode(!manualConnectMode)}
            className="text-xs text-ios-blue font-medium"
          >
            {manualConnectMode ? 'Hide' : 'Troubleshoot'}
          </button>
        )}
      </div>
      
      {/* Permission Error */}
      {permissionError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-ios-lg">
          <p className="text-red-700 text-sm mb-3">{permissionError}</p>
          <button
            onClick={() => initializeMedia()}
            className="px-4 py-2 bg-red-500 text-white rounded-ios text-sm font-medium active:scale-95 transition-all"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Manual Connect Mode */}
      {manualConnectMode && disconnectedUsers.length > 0 && (
        <div className="mb-4 p-4 bg-ios-background rounded-ios-lg">
          <p className="text-xs text-ios-secondaryLabel mb-3">Not connected to some users. Try manual connection:</p>
          <div className="space-y-2">
            {disconnectedUsers.map(user => (
              <button
                key={user.id}
                onClick={() => handleManualConnect(user.id)}
                className="w-full px-3 py-2 bg-ios-blue text-white rounded-ios text-sm font-medium active:scale-95 transition-all"
              >
                Connect to {user.username}
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* Video Grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {/* Local Video */}
        <div className="relative bg-black rounded-ios-lg overflow-hidden aspect-video shadow-ios">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-2 left-2 px-3 py-1.5 ios-blur rounded-ios text-xs font-medium text-ios-label">
            You {!isVideoEnabled && '(Video Off)'}
          </div>
        </div>

        {/* Remote Videos */}
        {Object.entries(remoteStreams).map(([peerId, stream]) => (
          <RemoteVideo
            key={peerId}
            stream={stream}
            peerId={peerId}
            users={users}
            connectionState={connectionStates[peerId]}
          />
        ))}

        {/* Empty slots */}
        {users.filter(u => u.id !== userId && !remoteStreams[u.id]).map(user => (
          <div
            key={user.id}
            className="bg-ios-background rounded-ios-lg aspect-video flex items-center justify-center"
          >
            <div className="text-center">
              <div className="w-14 h-14 bg-gradient-to-br from-ios-blue to-ios-lightBlue rounded-full mx-auto mb-2 flex items-center justify-center shadow-ios">
                <span className="text-white font-semibold text-xl">
                  {user.username.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="text-sm text-ios-secondaryLabel font-medium">{user.username}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex justify-center gap-3 mb-4">
        <button
          onClick={toggleVideo}
          className={`px-5 py-3 rounded-ios-xl font-semibold flex items-center gap-2 active:scale-95 transition-all shadow-ios ${
            isVideoEnabled
              ? 'bg-ios-background text-ios-label'
              : 'bg-red-500 text-white'
          }`}
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            {isVideoEnabled ? (
              <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
            ) : (
              <path d="M21 6.5l-4 4V7c0-.55-.45-1-1-1H9.82L21 17.18V6.5zM3.27 2L2 3.27 4.73 6H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.21 0 .39-.08.54-.18L19.73 21 21 19.73 3.27 2z"/>
            )}
          </svg>
          {isVideoEnabled ? 'Video' : 'Video Off'}
        </button>
        
        <button
          onClick={toggleAudio}
          className={`px-5 py-3 rounded-ios-xl font-semibold flex items-center gap-2 active:scale-95 transition-all shadow-ios ${
            isAudioEnabled
              ? 'bg-ios-background text-ios-label'
              : 'bg-red-500 text-white'
          }`}
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            {isAudioEnabled ? (
              <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z M17.3 11c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
            ) : (
              <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/>
            )}
          </svg>
          {isAudioEnabled ? 'Mic' : 'Mic Off'}
        </button>
      </div>

      {/* Participants */}
      <div className="pt-4 border-t border-ios-separator">
        <h4 className="text-sm font-semibold text-ios-secondaryLabel mb-3" style={{ letterSpacing: '-0.2px' }}>
          Participants ({users.length})
        </h4>
        <div className="flex flex-wrap gap-2">
          {users.map(user => (
            <span
              key={user.id}
              className="px-3 py-1.5 bg-ios-background text-ios-label text-xs font-medium rounded-ios-xl"
            >
              {user.username} {user.id === userId && '(You)'}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

interface RemoteVideoProps {
  stream: MediaStream;
  peerId: string;
  users: User[];
  connectionState?: string;
}

function RemoteVideo({ stream, peerId, users, connectionState }: RemoteVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const user = users.find(u => u.id === peerId);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const getConnectionColor = (state?: string) => {
    switch (state) {
      case 'connected': return 'bg-green-500';
      case 'connecting': return 'bg-yellow-500';
      case 'disconnected': return 'bg-red-500';
      case 'failed': return 'bg-red-600';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="relative bg-black rounded-ios-lg overflow-hidden aspect-video shadow-ios">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-cover"
      />
      <div className="absolute bottom-2 left-2 px-3 py-1.5 ios-blur rounded-ios text-xs font-medium text-ios-label flex items-center gap-2">
        <span>{user?.username || peerId}</span>
        {connectionState && (
          <div className={`w-2 h-2 rounded-full ${getConnectionColor(connectionState)}`} 
               title={`Connection: ${connectionState}`} />
        )}
      </div>
    </div>
  );
}