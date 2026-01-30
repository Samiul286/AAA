import { useState, useEffect, useRef, useCallback } from 'react';
import { ref, push, onValue, off, remove, set } from 'firebase/database';
import { database } from '@/lib/firebase';

interface PeerConnection {
  id: string;
  connection: RTCPeerConnection;
  stream?: MediaStream;
}

export const useWebRTC = (roomId: string, userId: string) => {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<{ [peerId: string]: MediaStream }>({});
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [connectionStates, setConnectionStates] = useState<{ [peerId: string]: string }>({});
  
  const peerConnections = useRef<{ [peerId: string]: RTCPeerConnection }>({});
  const signalingRef = useRef<any>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const configuration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun.stunprotocol.org:3478' }
    ],
    iceCandidatePoolSize: 10
  };

  // Clean up peer connection
  const cleanupPeerConnection = useCallback((peerId: string) => {
    const pc = peerConnections.current[peerId];
    if (pc) {
      pc.close();
      delete peerConnections.current[peerId];
      setRemoteStreams(prev => {
        const newStreams = { ...prev };
        delete newStreams[peerId];
        return newStreams;
      });
      setConnectionStates(prev => {
        const newStates = { ...prev };
        delete newStates[peerId];
        return newStates;
      });
    }
  }, []);

  // Initialize local media stream
  const initializeMedia = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.error('getUserMedia is not supported in this browser');
      alert('Your browser does not support camera/microphone access. Please use a modern browser like Chrome, Firefox, or Safari.');
      return null;
    }

    try {
      console.log('Requesting media permissions...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true }
      });
      
      console.log('Media stream obtained:', {
        videoTracks: stream.getVideoTracks().length,
        audioTracks: stream.getAudioTracks().length
      });
      
      const videoTrack = stream.getVideoTracks()[0];
      const audioTrack = stream.getAudioTracks()[0];
      
      if (videoTrack) {
        setIsVideoEnabled(videoTrack.enabled);
      }
      
      if (audioTrack) {
        setIsAudioEnabled(audioTrack.enabled);
      }
      
      localStreamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      
      try {
        console.log('Trying audio-only fallback...');
        const audioStream = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: { echoCancellation: true, noiseSuppression: true }
        });
        
        const audioTrack = audioStream.getAudioTracks()[0];
        if (audioTrack) {
          setIsAudioEnabled(audioTrack.enabled);
        }
        
        localStreamRef.current = audioStream;
        setLocalStream(audioStream);
        setIsVideoEnabled(false);
        return audioStream;
      } catch (audioError) {
        console.error('Error accessing audio:', audioError);
        alert('Could not access microphone or camera. Please check your browser permissions.');
        return null;
      }
    }
  }, []);

  // Create peer connection
  const createPeerConnection = useCallback((peerId: string) => {
    console.log(`Creating peer connection for ${peerId}`);
    
    // Clean up existing connection first
    if (peerConnections.current[peerId]) {
      console.log(`Cleaning up existing connection for ${peerId}`);
      cleanupPeerConnection(peerId);
    }
    
    const peerConnection = new RTCPeerConnection(configuration);
    
    // Add local stream tracks
    const stream = localStreamRef.current;
    if (stream) {
      stream.getTracks().forEach(track => {
        console.log(`Adding ${track.kind} track to peer connection for ${peerId}`);
        peerConnection.addTrack(track, stream);
      });
    }

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      console.log(`Received ${event.track.kind} track from ${peerId}`);
      const [remoteStream] = event.streams;
      if (remoteStream) {
        console.log(`Setting remote stream for ${peerId}`, {
          videoTracks: remoteStream.getVideoTracks().length,
          audioTracks: remoteStream.getAudioTracks().length
        });
        setRemoteStreams(prev => ({
          ...prev,
          [peerId]: remoteStream
        }));
      }
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        console.log(`Sending ICE candidate to ${peerId}`);
        const candidateRef = ref(database, `rooms/${roomId}/signaling/${peerId}_${userId}_${Date.now()}`);
        set(candidateRef, {
          type: 'ice-candidate',
          candidate: {
            candidate: event.candidate.candidate,
            sdpMLineIndex: event.candidate.sdpMLineIndex,
            sdpMid: event.candidate.sdpMid
          },
          from: userId,
          to: peerId,
          timestamp: Date.now()
        });
      }
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      const state = peerConnection.connectionState;
      console.log(`Connection state for ${peerId}:`, state);
      
      setConnectionStates(prev => ({
        ...prev,
        [peerId]: state
      }));
      
      if (state === 'failed' || state === 'closed') {
        console.log(`Connection ${state} for ${peerId}, cleaning up`);
        setTimeout(() => cleanupPeerConnection(peerId), 1000);
      }
    };

    // Handle ICE connection state
    peerConnection.oniceconnectionstatechange = () => {
      console.log(`ICE connection state for ${peerId}:`, peerConnection.iceConnectionState);
    };

    peerConnections.current[peerId] = peerConnection;
    return peerConnection;
  }, [roomId, userId, cleanupPeerConnection]);

  // Handle signaling
  useEffect(() => {
    if (!roomId || !userId) return;

    signalingRef.current = ref(database, `rooms/${roomId}/signaling`);
    
    const handleSignaling = onValue(signalingRef.current, async (snapshot) => {
      const signals = snapshot.val();
      if (!signals) return;

      for (const [signalId, signal] of Object.entries(signals) as [string, any][]) {
        // Only process signals meant for this user
        if (signal.to !== userId || signal.from === userId) {
          continue;
        }

        const peerId = signal.from;
        console.log(`Processing ${signal.type} from ${peerId}`);
        
        try {
          let peerConnection = peerConnections.current[peerId];

          // Create peer connection if needed
          if (!peerConnection && (signal.type === 'offer' || signal.type === 'answer')) {
            peerConnection = createPeerConnection(peerId);
          }

          if (!peerConnection) {
            console.warn(`No peer connection for ${peerId}`);
            continue;
          }

          switch (signal.type) {
            case 'offer':
              console.log(`Received offer from ${peerId}`);
              if (peerConnection.signalingState !== 'stable') {
                console.log(`Signaling state is ${peerConnection.signalingState}, skipping offer`);
                break;
              }
              
              await peerConnection.setRemoteDescription(new RTCSessionDescription(signal.offer));
              const answer = await peerConnection.createAnswer();
              await peerConnection.setLocalDescription(answer);
              
              console.log(`Sending answer to ${peerId}`);
              const answerRef = ref(database, `rooms/${roomId}/signaling/${userId}_${peerId}_${Date.now()}`);
              await set(answerRef, {
                type: 'answer',
                answer: {
                  type: answer.type,
                  sdp: answer.sdp
                },
                from: userId,
                to: peerId,
                timestamp: Date.now()
              });
              break;

            case 'answer':
              console.log(`Received answer from ${peerId}`);
              if (peerConnection.signalingState === 'have-local-offer') {
                await peerConnection.setRemoteDescription(new RTCSessionDescription(signal.answer));
              } else {
                console.log(`Signaling state is ${peerConnection.signalingState}, cannot set answer`);
              }
              break;

            case 'ice-candidate':
              console.log(`Received ICE candidate from ${peerId}`);
              if (peerConnection.remoteDescription) {
                await peerConnection.addIceCandidate(new RTCIceCandidate(signal.candidate));
              } else {
                console.log(`No remote description yet, queuing ICE candidate`);
              }
              break;
          }
          
          // Clean up old signal
          const signalRef = ref(database, `rooms/${roomId}/signaling/${signalId}`);
          remove(signalRef);
        } catch (error) {
          console.error(`Error handling ${signal.type} from ${peerId}:`, error);
        }
      }
    });

    return () => {
      if (signalingRef.current) {
        off(signalingRef.current);
      }
    };
  }, [roomId, userId, createPeerConnection]);

  // Start call with a peer
  const startCall = useCallback(async (peerId: string) => {
    console.log(`🔵 startCall called for ${peerId}`);
    
    if (!localStreamRef.current) {
      console.warn('❌ No local stream available to start call');
      return;
    }

    if (peerConnections.current[peerId]) {
      console.log(`⚠️ Already have connection with ${peerId}`);
      return;
    }

    try {
      console.log(`📞 Starting call with ${peerId}`);
      const peerConnection = createPeerConnection(peerId);
      
      console.log(`🎯 Creating offer for ${peerId}`);
      const offer = await peerConnection.createOffer();
      
      console.log(`📝 Setting local description for ${peerId}`);
      await peerConnection.setLocalDescription(offer);

      console.log(`📤 Sending offer to ${peerId} via Firebase`);
      const offerRef = ref(database, `rooms/${roomId}/signaling/${userId}_${peerId}_${Date.now()}`);
      await set(offerRef, {
        type: 'offer',
        offer: {
          type: offer.type,
          sdp: offer.sdp
        },
        from: userId,
        to: peerId,
        timestamp: Date.now()
      });
      console.log(`✅ Offer sent successfully to ${peerId}`);
    } catch (error) {
      console.error(`❌ Error starting call with ${peerId}:`, error);
      cleanupPeerConnection(peerId);
    }
  }, [roomId, userId, createPeerConnection, cleanupPeerConnection]);

  // Toggle video
  const toggleVideo = useCallback(() => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
        console.log('Video toggled:', videoTrack.enabled ? 'ON' : 'OFF');
      }
    }
  }, []);

  // Toggle audio
  const toggleAudio = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
        console.log('Audio toggled:', audioTrack.enabled ? 'ON' : 'OFF');
      }
    }
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      console.log('Cleaning up WebRTC');
      
      // Clean up all peer connections
      Object.keys(peerConnections.current).forEach(peerId => {
        cleanupPeerConnection(peerId);
      });
      
      // Stop local stream
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => {
          track.stop();
          console.log(`Stopped ${track.kind} track`);
        });
      }
    };
  }, [cleanupPeerConnection]);

  return {
    localStream,
    remoteStreams,
    isVideoEnabled,
    isAudioEnabled,
    connectionStates,
    initializeMedia,
    startCall,
    toggleVideo,
    toggleAudio
  };
};