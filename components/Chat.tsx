import { useState, useEffect, useRef } from 'react';
import { ChatMessage } from '@/types';

interface ChatProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  currentUserId: string;
}

export default function Chat({ messages, onSendMessage, currentUserId }: ChatProps) {
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      onSendMessage(newMessage);
      setNewMessage('');
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="flex flex-col h-96 ios-card overflow-hidden">
      {/* Chat Header */}
      <div className="px-5 py-3 border-b border-ios-separator">
        <h3 className="font-semibold text-ios-label text-lg" style={{ letterSpacing: '-0.3px' }}>Messages</h3>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 smooth-scroll">
        {messages.length === 0 ? (
          <div className="text-center text-ios-tertiaryLabel text-sm py-8">
            No messages yet. Start the conversation!
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.userId === currentUserId ? 'justify-end' : 'justify-start'
              } animate-ios-fade-in`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-ios-lg ${
                  message.userId === currentUserId
                    ? 'bg-ios-blue text-white shadow-ios'
                    : 'bg-ios-background text-ios-label'
                }`}
              >
                <div className={`text-xs mb-1 ${
                  message.userId === currentUserId ? 'text-white opacity-70' : 'text-ios-tertiaryLabel'
                }`}>
                  {message.username} · {formatTime(message.timestamp)}
                </div>
                <div className="text-sm leading-relaxed" style={{ letterSpacing: '-0.2px' }}>
                  {message.message}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-ios-separator bg-ios-background">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Message"
            className="flex-1 px-4 py-2.5 bg-ios-secondaryBackground rounded-ios-xl text-base focus:outline-none focus:ring-2 focus:ring-ios-blue transition-all"
            maxLength={500}
            style={{ letterSpacing: '-0.3px' }}
          />
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="px-5 py-2.5 bg-ios-blue text-white rounded-ios-xl font-semibold disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all shadow-ios"
            style={{ letterSpacing: '-0.3px' }}
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}