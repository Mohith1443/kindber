import { useState } from 'react';
import { TrackingTimeline } from '../../src/components/TrackingTimeline';
import './App.css';

function App() {
  const [entityId, setEntityId] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [activeId, setActiveId] = useState('');

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '800px', margin: '0 auto' }}>
      <h1>External App Integration Demo</h1>
      <p>This proves TrackingTimeline can be embedded as a React component in an external Vite App.</p>

      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
        <input
          value={apiKey}
          onChange={e => setApiKey(e.target.value)}
          placeholder="Enter FlowTrack API Key"
          style={{ padding: '8px', flex: 1, border: '1px solid #ccc', borderRadius: '4px' }}
        />
        <input
          value={entityId}
          onChange={e => setEntityId(e.target.value)}
          placeholder="Enter Entity ID"
          style={{ padding: '8px', flex: 1, border: '1px solid #ccc', borderRadius: '4px' }}
        />
        <button
          onClick={() => setActiveId(entityId)}
          style={{ padding: '8px 16px', background: '#4f46e5', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          Load Component
        </button>
      </div>

      {activeId && apiKey && (
        <div style={{ border: '1px solid #e5e7eb', padding: '20px', borderRadius: '8px', background: '#f9fafb' }}>
          {/* Embedding the component and telling it to fetch from our local dev server */}
          <TrackingTimeline entityId={activeId} apiKey={apiKey} baseUrl="http://localhost:3000" />
        </div>
      )}
    </div>
  );
}

export default App;
