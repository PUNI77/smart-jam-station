import { useEffect, useRef, useState } from 'react';

const TrackPlayer = ({ title, url, color, isMasterPlaying, soloTrack, setSoloTrack, masterTime, setMasterTime }) => {
  const audioRef = useRef(null);
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [glowIntensity, setGlowIntensity] = useState(0);

  useEffect(() => {
    if (!url) return;
    const audio = new Audio(url);
    audio.crossOrigin = "anonymous";
    audioRef.current = audio;

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    audioCtxRef.current = audioCtx;
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64; 
    analyserRef.current = analyser;

    const source = audioCtx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
        const barWidth = (canvas.width / bufferLength) * 1.5;
        const barHeight = (dataArray[i] / 255) * canvas.height;
        ctx.fillStyle = i % 2 === 0 ? color : 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(i * barWidth, canvas.height - barHeight, barWidth - 2, barHeight);
      }
      
      const average = sum / bufferLength;
      setGlowIntensity(audio.paused ? 0 : average / 120); 
    };
    draw();

    return () => {
      cancelAnimationFrame(animationRef.current);
      audio.pause();
      audioCtx.close();
    };
  }, [url, color]);

  useEffect(() => {
    if (!audioRef.current) return;
    if (isMasterPlaying) {
      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      audioRef.current.play().catch(() => {});
    } else {
      audioRef.current.pause();
    }
  }, [isMasterPlaying]);

  useEffect(() => {
    if (!audioRef.current) return;
    if (Math.abs(audioRef.current.currentTime - masterTime) > 0.15) {
      audioRef.current.currentTime = masterTime;
    }
  }, [masterTime]);

  const handleTimeUpdate = () => {
    if (title.includes("Vocals") && audioRef.current) {
      setMasterTime(audioRef.current.currentTime);
    }
  };

  const isSoloedMode = soloTrack !== null;
  const amISoloed = soloTrack === title;
  
  useEffect(() => {
    if (!audioRef.current) return;
    if (isMuted) {
      audioRef.current.volume = 0;
    } else if (isSoloedMode) {
      audioRef.current.volume = amISoloed ? volume : 0;
    } else {
      audioRef.current.volume = volume;
    }
  }, [volume, isMuted, soloTrack, isSoloedMode, amISoloed]);

  const getInstrumentImg = () => {
    if (title.includes("Vocals")) return "/vocal-mic.png";
    if (title.includes("Drums")) return "/drum-kit.png";
    if (title.includes("Bass")) return "/bass-guitar.png";
    return "/keyboard.png";
  };

  const cleanClassName = title.toLowerCase().replace(/[^a-z]/g, '');

  return (
    <div className={`studio-console-strip ${cleanClassName}`}>
      <div className="strip-label-zone">
        <span className="strip-title" style={{ color: color }}>{title.split(' ')[0]}</span>
        <div className="strip-hardware-toggles">
          <button className={`strip-btn mute ${isMuted ? 'on' : ''}`} onClick={() => setIsMuted(!isMuted)}>MUTE</button>
          <button className={`strip-btn solo ${amISoloed ? 'on' : ''}`} onClick={() => setSoloTrack(amISoloed ? null : title)}>SOLO</button>
        </div>
      </div>

      <div className="strip-waveform-housing" style={{ '--accent-glow': color, '--glow-power': 0.1 + glowIntensity }}>
        <canvas ref={canvasRef} className="strip-canvas" height="60" width="380" />
        <img 
          src={getInstrumentImg()} 
          alt="" 
          className="strip-floating-instrument" 
          onError={(e) => { e.target.style.display = 'none'; }}
        />
      </div>

      <div className="strip-fader-well">
        <input 
          type="range" 
          min="0" 
          max="1" 
          step="0.05" 
          value={volume} 
          onChange={(e) => setVolume(parseFloat(e.target.value))} 
          className="strip-slider-fader" 
        />
      </div>
      {audioRef.current && <input type="hidden" onTimeUpdate={handleTimeUpdate} ref={(el) => { if (el && audioRef.current) audioRef.current.ontimeupdate = handleTimeUpdate; }} />}
    </div>
  );
};

export default TrackPlayer;