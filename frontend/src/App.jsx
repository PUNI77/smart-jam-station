import { useState, useEffect } from 'react';
import TrackPlayer from './TrackPlayer';
import './App.css';

function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tracks, setTracks] = useState(null);
  const [history, setHistory] = useState([]);
  const [isMasterPlaying, setIsMasterPlaying] = useState(false);
  const [soloTrack, setSoloTrack] = useState(null);
  const [masterTime, setMasterTime] = useState(0);

  const fetchHistory = async () => {
    try {
      const response = await fetch('http://127.0.0.1:3001/api/history');
      const data = await response.json();
      setHistory(data);
    } catch (err) {
      console.error('Error fetching history:', err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleUpload = async () => {
    if (!file) return alert('Please choose an MP3 first!');
    setLoading(true);
    setIsMasterPlaying(false);
    setSoloTrack(null);
    setMasterTime(0);

    const formData = new FormData();
    formData.append('audio', file);

    try {
      const response = await fetch('http://127.0.0.1:3001/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      setTracks(data.tracks);
      fetchHistory();
    } catch (err) {
      console.error(err);
      alert('Separation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* LANDMARK STUDIO AMBIENT HARDWARE GEAR */}
      <div className="studio-room-gear-layer">
        <img src="/acoustic-guitar.png" className="studio-gear-guitar" alt="" />
        <img src="/grand-piano.png" className="studio-gear-piano" alt="" />
      </div>

      <aside className="sidebar">
        <h2>📚 My Past Jams</h2>
        <div className="sidebar-rack-mount">
          <img src="/vocal-mic-retro.png" alt="" />
          <span>STUDIO OUTBOARD RACK</span>
        </div>
        <div className="history-list">
          {history.length === 0 ? (
            <p className="empty-text">No tracks saved yet.</p>
          ) : (
            history.map((song) => (
              <div key={song._id} className="history-item-wrapper">
                <button className="history-item" onClick={() => { setIsMasterPlaying(false); setSoloTrack(null); setMasterTime(0); setTracks(song.tracks); }}>
                  <span className="music-icon">🎵</span>
                  <span className="song-title">{song.songName || 'Untitled Jam'}</span>
                </button>
                <button className="delete-item-btn" onClick={async (e) => { e.stopPropagation(); if (!window.confirm('Delete track?')) return; await fetch(`http://127.0.0.1:3001/api/history/${song._id}`, { method: 'DELETE' }); setTracks(null); fetchHistory(); }}>✕</button>
              </div>
            ))
          )}
        </div>
      </aside>

      <main className="main-content">
        <div className="desk-header-deck">
          <h1>Smart Jam Station 🎚️</h1>
          <div className="desk-upload-bay">
            <input type="file" accept="audio/mp3" onChange={(e) => setFile(e.target.files[0])} />
            <button onClick={handleUpload} disabled={loading}>{loading ? 'Un-Baking Stems...' : 'Un-Bake Song'}</button>
          </div>
        </div>

        {tracks && (
          <div className="desk-master-bay">
            <button className={`desk-master-switch ${isMasterPlaying ? 'engaged' : ''}`} onClick={() => setIsMasterPlaying(!isMasterPlaying)}>
              <div className="switch-status-lamp"></div>
              <span>{isMasterPlaying ? 'PAUSE MASTER STRIPS' : 'PLAY ALL TRACKS SYNCHRONIZED'}</span>
            </button>
          </div>
        )}

        {tracks && (
          <div className="mixing-board-chassis">
            {/* Split Top Row Grid Section for Vocals and Drums */}
            <div className="chassis-split-row">
              <TrackPlayer title="Vocals 🎤" url={tracks.vocals} color="#ff3b30" isMasterPlaying={isMasterPlaying} soloTrack={soloTrack} setSoloTrack={setSoloTrack} masterTime={masterTime} setMasterTime={setMasterTime} />
              <TrackPlayer title="Drums 🥁" url={tracks.drums} color="#007aff" isMasterPlaying={isMasterPlaying} soloTrack={soloTrack} setSoloTrack={setSoloTrack} masterTime={masterTime} setMasterTime={setMasterTime} />
            </div>

            {/* Extended Bottom Rows for Bass and Synths */}
            <TrackPlayer title="Bass 🎸" url={tracks.bass} color="#34c759" isMasterPlaying={isMasterPlaying} soloTrack={soloTrack} setSoloTrack={setSoloTrack} masterTime={masterTime} setMasterTime={setMasterTime} />
            <TrackPlayer title="Other Instruments 🎹" url={tracks.other} color="#af52de" isMasterPlaying={isMasterPlaying} soloTrack={soloTrack} setSoloTrack={setSoloTrack} masterTime={masterTime} setMasterTime={setMasterTime} />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;