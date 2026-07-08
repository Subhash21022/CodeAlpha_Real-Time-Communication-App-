import { useEffect, useRef, useState } from 'react';
import Peer from 'simple-peer';
import io from 'socket.io-client';

export function useWebRTC(roomId) {
  const [peers, setPeers] = useState([]);
  const [incomingFiles, setIncomingFiles] = useState([]);
  const socketRef = useRef();
  const userVideo = useRef();
  const peersRef = useRef([]);

  useEffect(() => {
    socketRef.current = io.connect('http://localhost:5000');
    
    navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then((stream) => {
      if (userVideo.current) {
        userVideo.current.srcObject = stream;
      }
      
      socketRef.current.emit('join-room', roomId);

      socketRef.current.on('all-users', (users) => {
        const peersList = [];
        users.forEach((userID) => {
          const peer = createPeer(userID, socketRef.current.id, stream);
          peersRef.current.push({
            peerID: userID,
            peer,
          });
          peersList.push({
            peerID: userID,
            peer,
          });
        });
        setPeers(peersList);
      });

      socketRef.current.on('user-disconnected', (userID) => {
        const peerObj = peersRef.current.find(p => p.peerID === userID);
        if (peerObj) {
          peerObj.peer.destroy();
        }
        const updatedPeers = peersRef.current.filter(p => p.peerID !== userID);
        peersRef.current = updatedPeers;
        setPeers(updatedPeers);
      });

      socketRef.current.on('offer', (payload) => {
        const peer = addPeer(payload.signal, payload.callerID, stream);
        peersRef.current.push({
          peerID: payload.callerID,
          peer,
        });
        setPeers((users) => [...users, { peerID: payload.callerID, peer }]);
      });

      socketRef.current.on('answer', (payload) => {
        const item = peersRef.current.find((p) => p.peerID === payload.id);
        if (item) {
          item.peer.signal(payload.signal);
        }
      });
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [roomId]);

  function handleReceiveData(data) {
    try {
      const parsed = JSON.parse(data);
      if (parsed.type === 'file') {
        setIncomingFiles((prev) => [...prev, parsed]);
      }
    } catch (e) {
      console.error('Failed to parse data channel message', e);
    }
  }

  function createPeer(userToSignal, callerID, stream) {
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream,
    });

    peer.on('signal', (signal) => {
      socketRef.current.emit('offer', {
        userToSignal,
        callerID,
        signal,
      });
    });

    peer.on('data', handleReceiveData);

    return peer;
  }

  function addPeer(incomingSignal, callerID, stream) {
    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream,
    });

    peer.on('signal', (signal) => {
      socketRef.current.emit('answer', { signal, callerID });
    });

    peer.on('data', handleReceiveData);

    peer.signal(incomingSignal);

    return peer;
  }

  const broadcastFile = (fileData) => {
    const message = JSON.stringify({ type: 'file', ...fileData });
    peersRef.current.forEach(p => {
      p.peer.send(message);
    });
  };

  return { peers, userVideo, socketRef, incomingFiles, broadcastFile };
}
