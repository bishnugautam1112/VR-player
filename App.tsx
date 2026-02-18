import React, { useState, useRef } from 'react';
import { Play, Link as LinkIcon, Upload, Info, Settings, Monitor, Maximize2, Github } from 'lucide-react';
import VRPlayer from './components/VRPlayer';
import { VideoState, VRSettings, EnvironmentType } from './types';

const DEMO_VIDEO = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

export default function App() {
  const [videoState, setVideoState] = useState<VideoState | null>(null);
  const [urlInput, setUrlInput] = useState('');
  
  // App-wide VR Settings
  const [vrSettings, setVrSettings] = useState<VRSettings>({
    isVR: false,
    stereoMode: false,
    screenCurvature: 0.2,
    screenSize: 1.5,
    environment: 'stars',
    ipd: 0.064,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setVideoState({ src: url, type: 'file', playing: true });
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (urlInput) {
      setVideoState({ src: urlInput, type: 'url', playing: true });
    }
  };

  const loadDemo = () => {
    setVideoState({ src: DEMO_VIDEO, type: 'demo', playing: true });
  };

  const closePlayer = () => {
    setVideoState(null);
  };

  if (videoState) {
    return (
      <VRPlayer 
        videoState={videoState} 
        settings={vrSettings}
        onClose={closePlayer}
        onUpdateSettings={setVrSettings}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-purple-500 selection:text-white">
      {/* Background Ambience */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-purple-600/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-cyan-600/20 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-2xl flex flex-col min-h-screen">
        
        {/* Header */}
        <header className="mb-12 text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-white/5 rounded-2xl ring-1 ring-white/10 backdrop-blur-md mb-4 shadow-2xl shadow-purple-500/10">
            <Monitor className="w-8 h-8 text-cyan-400 mr-2" />
            <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent tracking-tight">
              CineVR
            </h1>
          </div>
          <p className="text-slate-400 text-lg leading-relaxed">
            The ultimate immersive web player. Experience your media in a virtual theater directly from your mobile browser.
          </p>
        </header>

        {/* Action Cards */}
        <main className="flex-1 space-y-6">
          
          {/* Local File */}
          <div className="group relative bg-slate-900/50 hover:bg-slate-900/80 transition-all border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-6 backdrop-blur-sm overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-500/5 to-cyan-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
            <div className="flex items-center gap-4 relative z-10">
              <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-400">
                <Upload size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white">Local Video</h3>
                <p className="text-sm text-slate-400">Play a video file from your device</p>
              </div>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg transition-colors"
              >
                Select
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept="video/*" 
                className="hidden" 
              />
            </div>
          </div>

          {/* URL Stream */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-purple-500/10 rounded-xl text-purple-400">
                <LinkIcon size={24} />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white">Stream URL</h3>
                <p className="text-sm text-slate-400">Play directly from a direct link</p>
              </div>
            </div>
            <form onSubmit={handleUrlSubmit} className="flex gap-2">
              <input 
                type="url" 
                placeholder="https://example.com/video.mp4" 
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="flex-1 bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-3 focus:outline-none focus:border-purple-500 transition-colors text-slate-200 placeholder-slate-600"
              />
              <button 
                type="submit"
                className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-lg transition-colors"
              >
                Play
              </button>
            </form>
          </div>

          {/* Demo */}
          <button 
            onClick={loadDemo}
            className="w-full group bg-slate-900/30 hover:bg-slate-800 border border-slate-800 hover:border-white/20 rounded-2xl p-4 flex items-center justify-between transition-all"
          >
            <div className="flex items-center gap-3">
              <Play className="text-emerald-400 fill-current" size={20} />
              <span className="font-medium text-slate-300 group-hover:text-white">Start Demo Experience</span>
            </div>
            <span className="text-xs font-mono text-slate-500 bg-slate-950 px-2 py-1 rounded">MP4</span>
          </button>

        </main>

        {/* Footer */}
        <footer className="mt-12 py-6 border-t border-white/5 flex items-center justify-between text-slate-500 text-sm">
          <div className="flex items-center gap-2">
            <Settings size={14} />
            <span>v1.0.0 Beta</span>
          </div>
          <p>Designed for Cardboard & WebXR</p>
        </footer>

      </div>
    </div>
  );
}