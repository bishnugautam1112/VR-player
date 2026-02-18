import React, { useState, useEffect, RefObject } from 'react';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, 
  Settings, ArrowLeft, Eye, Grid, Moon, Sun, Monitor
} from 'lucide-react';
import { VRSettings, EnvironmentType } from '../types';

interface PlayerOverlayProps {
  videoRef: RefObject<HTMLVideoElement>;
  settings: VRSettings;
  onUpdateSettings: (s: VRSettings) => void;
  onClose: () => void;
  onRequestAccess: () => void;
  hasAccess: boolean;
}

export default function PlayerOverlay({ 
  videoRef, 
  settings, 
  onUpdateSettings, 
  onClose,
  onRequestAccess,
  hasAccess
}: PlayerOverlayProps) {
  const [showControls, setShowControls] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);

  // Auto-hide controls
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      setShowControls(true);
      clearTimeout(timeout);
      if (isPlaying && !showSettingsMenu) {
        timeout = setTimeout(() => setShowControls(false), 3000);
      }
    };

    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('touchstart', resetTimer);
    window.addEventListener('click', resetTimer);
    
    return () => {
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('touchstart', resetTimer);
      window.removeEventListener('click', resetTimer);
      clearTimeout(timeout);
    };
  }, [isPlaying, showSettingsMenu]);

  // Video Event Listeners
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateState = () => {
      setIsPlaying(!video.paused);
      setProgress((video.currentTime / video.duration) * 100 || 0);
    };

    video.addEventListener('timeupdate', updateState);
    video.addEventListener('play', updateState);
    video.addEventListener('pause', updateState);
    
    return () => {
      video.removeEventListener('timeupdate', updateState);
      video.removeEventListener('play', updateState);
      video.removeEventListener('pause', updateState);
    };
  }, [videoRef]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) videoRef.current.play();
      else videoRef.current.pause();
    }
  };

  const toggleVR = () => {
    if (!hasAccess && !settings.isVR) {
        onRequestAccess();
    }
    onUpdateSettings({ ...settings, isVR: !settings.isVR });
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = (val / 100) * videoRef.current.duration;
    }
  };

  const changeEnv = (env: EnvironmentType) => {
    onUpdateSettings({ ...settings, environment: env });
  };

  // Render "Enter VR" setup screen if needed permissions are missing for iOS
  if (settings.isVR && !hasAccess) {
      // This is a quick fallback, though toggleVR tries to request it.
  }

  return (
    <div className={`absolute inset-0 pointer-events-none ${showControls ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500`}>
      
      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent flex justify-between items-start pointer-events-auto">
        <button onClick={onClose} className="p-2 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/20 transition">
          <ArrowLeft size={24} />
        </button>
        
        <div className="flex gap-2">
            <button 
                onClick={() => setShowSettingsMenu(!showSettingsMenu)}
                className={`p-2 rounded-full text-white transition ${showSettingsMenu ? 'bg-cyan-500' : 'bg-white/10 hover:bg-white/20'}`}
            >
                <Settings size={24} />
            </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettingsMenu && (
          <div className="absolute top-16 right-4 w-64 bg-slate-900/90 backdrop-blur-xl border border-white/10 rounded-2xl p-4 pointer-events-auto text-white shadow-2xl space-y-4">
              <div>
                  <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">Environment</label>
                  <div className="grid grid-cols-4 gap-2">
                      {[
                          { id: 'void', icon: Moon },
                          { id: 'stars', icon: Eye }, // Using Eye as abstract for stars
                          { id: 'grid', icon: Grid },
                          { id: 'nebula', icon: Sun },
                      ].map((env) => (
                          <button 
                            key={env.id}
                            onClick={() => changeEnv(env.id as any)}
                            className={`p-2 rounded-lg flex items-center justify-center ${settings.environment === env.id ? 'bg-cyan-500 text-black' : 'bg-white/5 hover:bg-white/10'}`}
                          >
                              <env.icon size={18} />
                          </button>
                      ))}
                  </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">Screen Size</label>
                <input 
                    type="range" 
                    min="0.5" 
                    max="3" 
                    step="0.1" 
                    value={settings.screenSize}
                    onChange={(e) => onUpdateSettings({...settings, screenSize: Number(e.target.value)})}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">Screen Curve</label>
                <input 
                    type="range" 
                    min="0" 
                    max="0.5" 
                    step="0.01" 
                    value={settings.screenCurvature}
                    onChange={(e) => onUpdateSettings({...settings, screenCurvature: Number(e.target.value)})}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />
              </div>
              
              {settings.isVR && (
                  <div>
                    <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">IPD (Eye Distance)</label>
                    <input 
                        type="range" 
                        min="0.04" 
                        max="0.08" 
                        step="0.001" 
                        value={settings.ipd}
                        onChange={(e) => onUpdateSettings({...settings, ipd: Number(e.target.value)})}
                        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    />
                  </div>
              )}
          </div>
      )}

      {/* Center Message (if needed, e.g. loading) */}
      
      {/* Bottom Controls */}
      <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-auto space-y-4">
        
        {/* Progress Bar */}
        <div className="relative group h-2 w-full bg-white/20 rounded-full overflow-hidden cursor-pointer">
           <div 
             className="absolute top-0 left-0 h-full bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.8)]" 
             style={{ width: `${progress}%` }} 
           />
           <input 
            type="range" 
            min="0" 
            max="100" 
            value={progress} 
            onChange={handleSeek}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
           />
        </div>

        <div className="flex items-center justify-center gap-8">
            
            {/* Play/Pause */}
            <button 
                onClick={togglePlay} 
                className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-black hover:scale-105 active:scale-95 transition shadow-lg shadow-white/20"
            >
                {isPlaying ? <Pause size={32} fill="black" /> : <Play size={32} fill="black" className="ml-1" />}
            </button>

            {/* VR Toggle */}
            <button 
                onClick={toggleVR} 
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition ${settings.isVR ? 'bg-purple-600 text-white shadow-[0_0_20px_rgba(147,51,234,0.5)]' : 'bg-white/10 hover:bg-white/20 text-white'}`}
            >
                <Monitor size={20} />
                <span>{settings.isVR ? 'EXIT VR' : 'ENTER VR'}</span>
            </button>
        </div>
        
        {/* iOS Notice */}
        {!hasAccess && !settings.isVR && (
             <div className="text-center text-xs text-slate-500 mt-2">
                 Tap "Enter VR" to request motion sensor access
             </div>
        )}
      </div>
      
      {/* VR Split Line Overlay (Only visual aid for centering phone) */}
      {settings.isVR && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-[1px] h-full bg-white/20" />
              <div className="absolute w-4 h-4 rounded-full border border-white/20" />
          </div>
      )}

    </div>
  );
}