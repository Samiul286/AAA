import { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function Home() {
  const [roomId, setRoomId] = useState('');
  const [username, setUsername] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const generateRoomId = () => {
    // Generate a short 6-character room ID
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const createRoom = () => {
    if (!username.trim()) {
      alert('Please enter your username');
      return;
    }

    setIsLoading(true);
    const newRoomId = generateRoomId();
    const url = `/room/${newRoomId}?username=${encodeURIComponent(username.trim())}`;
    
    window.location.href = url;
  };

  const joinRoom = () => {
    if (!username.trim()) {
      alert('Please enter your username');
      return;
    }
    
    if (!roomId.trim()) {
      alert('Please enter a room ID');
      return;
    }

    setIsLoading(true);
    const url = `/room/${roomId.trim()}?username=${encodeURIComponent(username.trim())}`;
    
    window.location.href = url;
  };

  return (
    <>
      <Head>
        <title>Watch Party</title>
        <meta name="description" content="Watch videos together with friends in real-time" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className="min-h-screen bg-ios-background flex items-center justify-center p-6 animate-ios-fade-in">
        <div className="ios-card p-8 w-full max-w-md animate-ios-slide-up">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-ios-blue to-ios-lightBlue rounded-ios-xl mx-auto mb-4 flex items-center justify-center shadow-ios-lg">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-ios-label mb-1" style={{ letterSpacing: '-0.5px' }}>Watch Party</h1>
            <p className="text-ios-blue text-sm font-medium">by Sami</p>
            <p className="text-ios-secondaryLabel text-base mt-2">Watch together in real-time</p>
          </div>

          {isLoading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-3 border-ios-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-ios-secondaryLabel">Loading...</p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Username Input */}
              <div>
                <label htmlFor="username" className="ios-label">
                  Your Name
                </label>
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your name"
                  className="ios-input"
                  maxLength={20}
                />
              </div>

              {/* Create Room */}
              <button
                onClick={createRoom}
                disabled={!username.trim()}
                className="ios-button-primary w-full disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Create New Room
              </button>

              {/* Divider */}
              <div className="relative py-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-ios-separator" />
                </div>
                <div className="relative flex justify-center">
                  <span className="px-4 bg-ios-secondaryBackground text-ios-tertiaryLabel text-sm">or join existing</span>
                </div>
              </div>

              {/* Join Room */}
              <div>
                <label htmlFor="roomId" className="ios-label">
                  Room ID
                </label>
                <input
                  type="text"
                  id="roomId"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  placeholder="Enter room ID"
                  className="ios-input mb-3"
                />
                <button
                  onClick={joinRoom}
                  disabled={!username.trim() || !roomId.trim()}
                  className="ios-button-secondary w-full disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Join Room
                </button>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="mt-8 text-center">
            <p className="text-ios-tertiaryLabel text-sm">
              Share the room ID with friends to watch together
            </p>
            <p className="text-ios-tertiaryLabel text-xs mt-4">
              Copyright © 2026 It'z Sami
            </p>
          </div>
        </div>
      </main>
    </>
  );
}