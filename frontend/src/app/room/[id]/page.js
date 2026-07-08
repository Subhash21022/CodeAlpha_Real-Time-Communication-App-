'use client';
import { useEffect, useState, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import { useWebRTC } from '../../../hooks/useWebRTC';
import Video from '../../../components/Video';
import Whiteboard from '../../../components/Whiteboard';
import FileShare from '../../../components/FileShare';

export default function Room({ params }) {
  const roomId = use(params).id;
  const { peers, userVideo, socketRef, incomingFiles, broadcastFile } = useWebRTC(roomId);
  const [username, setUsername] = useState('');
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState('video'); // 'video', 'whiteboard', 'files'
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('username');
    if (!token) {
      router.push('/');
    } else {
      setUsername(user);
    }
  }, [router]);

  const shareScreen = async () => {
    if (!isScreenSharing) {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ cursor: true });
        const screenTrack = stream.getTracks()[0];
        
        peers.forEach(peerObj => {
          const senders = peerObj.peer._pc.getSenders();
          const sender = senders.find(s => s.track && s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(screenTrack);
          }
        });

        if (userVideo.current) {
          userVideo.current.srcObject = stream;
        }

        screenTrack.onended = () => {
          stopScreenShare();
        };

        setIsScreenSharing(true);
      } catch (error) {
        console.error('Error sharing screen:', error);
      }
    } else {
      stopScreenShare();
    }
  };

  const stopScreenShare = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const videoTrack = stream.getVideoTracks()[0];
      
      peers.forEach(peerObj => {
        const senders = peerObj.peer._pc.getSenders();
        const sender = senders.find(s => s.track && s.track.kind === 'video' || s.track === null);
        if (sender) {
          sender.replaceTrack(videoTrack);
        }
      });

      if (userVideo.current) {
        userVideo.current.srcObject = stream;
      }
      setIsScreenSharing(false);
    } catch (error) {
      console.error('Error stopping screen share:', error);
    }
  };

  const leaveRoom = () => {
    router.push('/dashboard');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header className="glass-panel" style={{ margin: '16px', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Room: {roomId}</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Logged in as {username}</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            onClick={() => setActiveTab('video')} 
            className="btn-primary" 
            style={{ background: activeTab === 'video' ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)' : 'transparent', border: '1px solid var(--glass-border)' }}
          >
            Video
          </button>
          <button 
            onClick={() => setActiveTab('whiteboard')} 
            className="btn-primary" 
            style={{ background: activeTab === 'whiteboard' ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)' : 'transparent', border: '1px solid var(--glass-border)' }}
          >
            Whiteboard
          </button>
          <button 
            onClick={() => setActiveTab('files')} 
            className="btn-primary" 
            style={{ background: activeTab === 'files' ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)' : 'transparent', border: '1px solid var(--glass-border)' }}
          >
            Files
          </button>
          <button onClick={shareScreen} className="btn-primary" style={{ background: isScreenSharing ? '#ef4444' : 'transparent', border: '1px solid var(--glass-border)' }}>
            {isScreenSharing ? 'Stop Screen' : 'Share Screen'}
          </button>
          <button onClick={leaveRoom} className="btn-primary" style={{ background: 'transparent', border: '1px solid #ef4444', color: '#ef4444' }}>
            Leave
          </button>
        </div>
      </header>

      <main style={{ flex: 1, padding: '0 16px 16px 16px', overflow: 'hidden' }}>
        {activeTab === 'video' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px', height: '100%' }}>
            <div className="glass-panel" style={{ padding: '8px', overflow: 'hidden', position: 'relative' }}>
              <video playsInline muted autoPlay ref={userVideo} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px', backgroundColor: '#000' }} />
              <div style={{ position: 'absolute', bottom: '24px', left: '24px', background: 'rgba(0,0,0,0.5)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem' }}>You</div>
            </div>
            {peers.map((peerObj) => (
              <div key={peerObj.peerID} className="glass-panel" style={{ padding: '8px', position: 'relative', overflow: 'hidden' }}>
                <Video peer={peerObj.peer} />
                <div style={{ position: 'absolute', bottom: '24px', left: '24px', background: 'rgba(0,0,0,0.5)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem' }}>Remote User</div>
              </div>
            ))}
          </div>
        )}
        {activeTab === 'whiteboard' && <Whiteboard socketRef={socketRef} />}
        {activeTab === 'files' && <FileShare broadcastFile={broadcastFile} incomingFiles={incomingFiles} />}
      </main>
    </div>
  );
}
