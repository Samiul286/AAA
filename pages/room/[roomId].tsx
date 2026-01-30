import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { useRoom } from '@/hooks/useRoom';
import VideoPlayer from '@/components/VideoPlayer';
import Chat from '@/components/Chat';
import VideoCall from '@/components/VideoCall';

export default function Room() {
  const router = useRouter();
  const { roomId } = router.query;
  const [userId] = useState(() => {
    // Persist userId in sessionStorage to prevent duplicates on refresh
    if (typeof window !== 'undefined') {
      let storedUserId = sessionStorage.getItem('watchPartyUserId');
      if (!storedUserId) {
        storedUserId = Math.random().toString(36).substring(2, 15);
        sessionStorage.setItem('watchPartyUserId', storedUserId);
      }
      return storedUserId;
    }
    return Math.random().toString(36).substring(2, 15);
  });
  const [username, setUsername] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (router.query.username) {
      setUsername(router.query.username as string);
    }
  }, [router.query.username]);

  const {
    videoState,
    messages,
    users,
    joinRoom,
    leaveRoom,
    updateVideoState,
    sendMessage
  } = useRoom(roomId as string, userId, username);

  useEffect(() => {
    if (roomId && username && !isJoined) {
      try {
        joinRoom();
        setIsJoined(true);
        setError(null);
      } catch (err) {
        setError('Failed to join room. Please try again.');
        console.error('Error joining room:', err);
      }
    }
  }, [roomId, username, joinRoom, isJoined]);

  useEffect(() => {
    if (router.isReady && !router.query.username) {
      router.push('/');
    }
  }, [router]);

  if (!roomId || !username) {
    return (
      <div className="min-h-screen bg-ios-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-3 border-ios-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-ios-secondaryLabel">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-ios-background flex items-center justify-center p-6">
        <div className="ios-card p-8 text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-red-600 mb-6 text-base">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="ios-button-primary"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const copyRoomId = () => {
    navigator.clipboard.writeText(roomId as string);
    // iOS-style haptic feedback simulation
    const notification = document.createElement('div');
    notification.className = 'fixed top-20 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-ios-label text-white rounded-ios-xl shadow-ios-lg z-50 animate-ios-slide-up';
    notification.textContent = 'Room ID copied!';
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 2000);
  };

  return (
    <>
      <Head>
        <title>Watch Party - Room</title>
        <meta name="description" content="Watch videos together with friends" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
      </Head>

      <main className="min-h-screen bg-ios-background">
        {/* Header */}
        <header className="ios-blur border-b border-ios-separator sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-ios-label" style={{ letterSpacing: '-0.4px' }}>
                  Watch Party <span className="text-ios-blue text-sm font-semibold">by Sami</span>
                </h1>
                <p className="text-sm text-ios-secondaryLabel font-mono">{roomId}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={copyRoomId}
                  className="px-4 py-2 bg-ios-blue text-white rounded-ios font-medium text-sm active:scale-95 transition-all shadow-ios"
                >
                  <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Copy
                </button>
                <button
                  onClick={() => {
                    leaveRoom();
                    router.push('/');
                  }}
                  className="px-4 py-2 bg-ios-background text-ios-label rounded-ios font-medium text-sm active:scale-95 transition-all shadow-ios"
                >
                  Leave
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Video Player - 2 columns */}
            <div className="lg:col-span-2 space-y-4">
              <div className="ios-card p-5">
                <VideoPlayer
                  videoState={videoState}
                  onStateChange={updateVideoState}
                  userId={userId}
                />
              </div>

              {/* Video Call */}
              <VideoCall
                roomId={roomId as string}
                userId={userId}
                users={users}
              />
            </div>

            {/* Chat & Info - 1 column */}
            <div className="space-y-4">
              <Chat
                messages={messages}
                onSendMessage={sendMessage}
                currentUserId={userId}
              />

              {/* Room Info */}
              <div className="ios-card p-5">
                <h3 className="font-semibold text-ios-label text-base mb-4" style={{ letterSpacing: '-0.3px' }}>Room Info</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-center py-2 border-b border-ios-separator">
                    <span className="text-ios-secondaryLabel">Room ID</span>
                    <span className="font-mono text-ios-label bg-ios-background px-2 py-1 rounded text-xs">
                      {roomId}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-ios-separator">
                    <span className="text-ios-secondaryLabel">Your Name</span>
                    <span className="font-medium text-ios-label">{username}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-ios-secondaryLabel">Participants</span>
                    <span className="font-semibold text-ios-blue">{users.length}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center">
          <p className="text-ios-tertiaryLabel text-xs">
            Copyright © 2026 It'z Sami
          </p>
        </footer>
      </main>
    </>
  );
}