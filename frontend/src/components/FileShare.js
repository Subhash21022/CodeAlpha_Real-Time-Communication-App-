import { useState } from 'react';

export default function FileShare({ broadcastFile, incomingFiles }) {
  const [file, setFile] = useState(null);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSend = () => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64Data = e.target.result;
      broadcastFile({
        name: file.name,
        size: file.size,
        data: base64Data
      });
      setFile(null); // Reset after sending
    };
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '16px' }}>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h2 style={{ marginBottom: '16px', fontSize: '1.2rem' }}>Share a File</h2>
        <input type="file" onChange={handleFileChange} style={{ marginBottom: '16px', display: 'block', color: 'var(--text-light)' }} />
        <button onClick={handleSend} className="btn-primary" disabled={!file}>
          Send File
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
        <h2 style={{ marginBottom: '16px', fontSize: '1.2rem' }}>Received Files</h2>
        {incomingFiles.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No files received yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {incomingFiles.map((f, i) => (
              <li key={i} style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{f.name}</strong> <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>({Math.round(f.size / 1024)} KB)</span>
                </div>
                <a href={f.data} download={f.name} style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>
                  Download
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
