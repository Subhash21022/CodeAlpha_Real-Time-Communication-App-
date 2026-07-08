import { useEffect, useRef } from 'react';

export default function Video({ peer }) {
  const ref = useRef();

  useEffect(() => {
    peer.on('stream', (stream) => {
      ref.current.srcObject = stream;
    });
  }, [peer]);

  return (
    <video 
      playsInline 
      autoPlay 
      ref={ref} 
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        borderRadius: '8px',
        backgroundColor: '#000'
      }} 
    />
  );
}
