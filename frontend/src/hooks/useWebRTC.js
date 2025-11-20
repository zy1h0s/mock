import { useEffect, useRef, useState } from 'react';
import { WebRTCService } from '../services/webrtc';

export function useWebRTC(sessionId, role, sendMessage, messages) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const webrtcServiceRef = useRef(null);

  useEffect(() => {
    const service = new WebRTCService();
    webrtcServiceRef.current = service;

    service.onRemoteStream = (stream) => {
      setRemoteStream(stream);
    };

    service.onIceCandidate = (candidate) => {
      sendMessage({
        type: 'webrtc_signal',
        signalType: 'ice_candidate',
        candidate,
      });
    };

    const initStream = async () => {
      try {
        const stream = await service.initLocalStream();
        setLocalStream(stream);

        if (role === 'admin') {
          const offer = await service.createOffer();
          sendMessage({
            type: 'webrtc_signal',
            signalType: 'offer',
            offer,
          });
        }
      } catch (error) {
        console.error('Error initializing local stream:', error);
      }
    };

    initStream();

    return () => {
      service.close();
    };
  }, [sessionId, role]);

  useEffect(() => {
    const handleWebRTCSignal = async (message) => {
      if (message.type !== 'webrtc_signal') return;

      const service = webrtcServiceRef.current;
      if (!service) return;

      try {
        if (message.signalType === 'offer') {
          const answer = await service.handleOffer(message.offer);
          sendMessage({
            type: 'webrtc_signal',
            signalType: 'answer',
            answer,
          });
        } else if (message.signalType === 'answer') {
          await service.handleAnswer(message.answer);
        } else if (message.signalType === 'ice_candidate') {
          await service.handleIceCandidate(message.candidate);
        }
      } catch (error) {
        console.error('Error handling WebRTC signal:', error);
      }
    };

    messages.forEach(handleWebRTCSignal);
  }, [messages]);

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
      }
    }
  };

  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
      }
    }
  };

  return { localStream, remoteStream, toggleVideo, toggleAudio };
}
