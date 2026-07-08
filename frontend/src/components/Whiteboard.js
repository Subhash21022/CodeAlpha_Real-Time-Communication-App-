import { useEffect, useRef, useState } from 'react';

export default function Whiteboard({ socketRef }) {
  const canvasRef = useRef(null);
  const contextRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;

    const context = canvas.getContext('2d');
    context.lineCap = 'round';
    context.strokeStyle = 'white';
    context.lineWidth = 5;
    contextRef.current = context;

    if (socketRef.current) {
      socketRef.current.on('draw', ({ x, y, type }) => {
        if (type === 'start') {
          contextRef.current.beginPath();
          contextRef.current.moveTo(x, y);
        } else if (type === 'draw') {
          contextRef.current.lineTo(x, y);
          contextRef.current.stroke();
        } else if (type === 'end') {
          contextRef.current.closePath();
        }
      });
    }
  }, [socketRef]);

  const startDrawing = ({ nativeEvent }) => {
    const { offsetX, offsetY } = nativeEvent;
    contextRef.current.beginPath();
    contextRef.current.moveTo(offsetX, offsetY);
    setIsDrawing(true);
    if (socketRef.current) {
      socketRef.current.emit('draw', { x: offsetX, y: offsetY, type: 'start' });
    }
  };

  const finishDrawing = () => {
    contextRef.current.closePath();
    setIsDrawing(false);
    if (socketRef.current) {
      socketRef.current.emit('draw', { type: 'end' });
    }
  };

  const draw = ({ nativeEvent }) => {
    if (!isDrawing) return;
    const { offsetX, offsetY } = nativeEvent;
    contextRef.current.lineTo(offsetX, offsetY);
    contextRef.current.stroke();
    if (socketRef.current) {
      socketRef.current.emit('draw', { x: offsetX, y: offsetY, type: 'draw' });
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: 'rgba(30, 41, 59, 0.5)', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
      <canvas
        onMouseDown={startDrawing}
        onMouseUp={finishDrawing}
        onMouseMove={draw}
        ref={canvasRef}
        style={{ cursor: 'crosshair', display: 'block' }}
      />
      <div style={{ position: 'absolute', top: 16, left: 16, background: 'rgba(0,0,0,0.5)', padding: '8px 16px', borderRadius: '8px', color: 'white', pointerEvents: 'none' }}>
        Whiteboard
      </div>
    </div>
  );
}
