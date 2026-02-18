import React, { useRef, useState, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { 
  OrbitControls, 
  PerspectiveCamera, 
  DeviceOrientationControls, 
  Environment, 
  Stars, 
  Grid 
} from '@react-three/drei';
import * as THREE from 'three';
import { VideoState, VRSettings, EnvironmentType } from '../types';
import PlayerOverlay from './PlayerOverlay';

// Fix for React Three Fiber intrinsic elements
declare global {
  namespace JSX {
    interface IntrinsicElements {
      mesh: any;
      cylinderGeometry: any;
      planeGeometry: any;
      meshStandardMaterial: any;
      ambientLight: any;
      pointLight: any;
      group: any;
      fog: any;
      color: any;
    }
  }
}

// --- Sub-components for the 3D Scene ---

// The Screen Mesh that plays the video
function CinemaScreen({ 
  videoElement, 
  curvature, 
  size 
}: { 
  videoElement: HTMLVideoElement | null, 
  curvature: number, 
  size: number 
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    if (!videoElement || !meshRef.current) return;
    
    const texture = new THREE.VideoTexture(videoElement);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    
    // Assign texture to material
    const material = meshRef.current.material as THREE.MeshStandardMaterial;
    material.map = texture;
    material.emissive = new THREE.Color(0xffffff);
    material.emissiveMap = texture;
    material.emissiveIntensity = 0.1; // Slight glow
    material.needsUpdate = true;

  }, [videoElement]);

  // Dynamic geometry based on curvature (Cylinder vs Plane)
  // We'll use a curved plane geometry or just a simple Plane for compatibility
  // A simple Sphere segment can act as a curved screen
  
  const width = 16 * size;
  const height = 9 * size;
  const radius = 10 / curvature; // Inverse curvature to radius
  
  return (
    <mesh ref={meshRef} position={[0, 0, -10]}>
      {/* 
        args: [width, height, widthSegments, heightSegments] 
        We use a cylinder segment for curvature 
      */}
      {curvature > 0.05 ? (
        <cylinderGeometry args={[radius, radius, height, 64, 1, true, -Math.PI / 6, Math.PI / 3]} />
      ) : (
        <planeGeometry args={[width, height]} />
      )}
      <meshStandardMaterial side={THREE.DoubleSide} color="black" roughness={0.4} metalness={0.1} />
    </mesh>
  );
}

// Custom Stereo Renderer for Cardboard Mode
// This component takes control of the render loop to render side-by-side
const StereoRenderer = ({ 
  enabled, 
  ipd 
}: { 
  enabled: boolean, 
  ipd: number 
}) => {
  const { gl, scene, camera, size } = useThree();
  const leftCam = useRef(new THREE.PerspectiveCamera());
  const rightCam = useRef(new THREE.PerspectiveCamera());
  const mainCam = camera as THREE.PerspectiveCamera;

  // Sync internal cameras with main camera settings
  useEffect(() => {
    const l = leftCam.current;
    const r = rightCam.current;
    l.fov = r.fov = mainCam.fov;
    l.near = r.near = mainCam.near;
    l.far = r.far = mainCam.far;
  }, [mainCam]);

  useFrame(() => {
    if (!enabled) {
        gl.setScissorTest(false);
        gl.setViewport(0, 0, size.width, size.height);
        gl.setScissor(0, 0, size.width, size.height);
        return; // Normal render handled by R3F default loop if we don't return? 
        // Actually R3F will try to render after this hook if we don't interrupt, 
        // but if we are in manual mode we need to be careful.
        // For simplicity, we just let R3F handle non-VR.
        // The ScissorTest(false) is enough.
    }

    // VR MODE: Manual Rendering
    gl.setScissorTest(true);

    const width = size.width;
    const height = size.height;
    const halfWidth = width / 2;

    // Update sub-camera positions relative to main camera (Head)
    // We assume mainCamera is being moved by DeviceOrientationControls or OrbitControls
    
    // World Matrix of head
    mainCam.updateMatrixWorld();

    const left = leftCam.current;
    const right = rightCam.current;

    // Copy head transforms
    left.matrix.copy(mainCam.matrix);
    left.matrixWorld.copy(mainCam.matrixWorld);
    left.projectionMatrix.copy(mainCam.projectionMatrix);
    
    right.matrix.copy(mainCam.matrix);
    right.matrixWorld.copy(mainCam.matrixWorld);
    right.projectionMatrix.copy(mainCam.projectionMatrix);

    // Apply IPD offset locally
    // Since we copied the matrix, we need to decompose or just translate
    // Easier way: Put cameras in a Group in the scene?
    // Let's do calculation manually for better control.
    
    const eyeOffsetL = new THREE.Vector3(-ipd/2, 0, 0);
    const eyeOffsetR = new THREE.Vector3(ipd/2, 0, 0);
    
    eyeOffsetL.applyQuaternion(mainCam.quaternion);
    eyeOffsetR.applyQuaternion(mainCam.quaternion);
    
    left.position.copy(mainCam.position).add(eyeOffsetL);
    right.position.copy(mainCam.position).add(eyeOffsetR);
    
    left.quaternion.copy(mainCam.quaternion);
    right.quaternion.copy(mainCam.quaternion);
    
    left.updateMatrixWorld();
    right.updateMatrixWorld();

    // Render Left Eye
    gl.setScissor(0, 0, halfWidth, height);
    gl.setViewport(0, 0, halfWidth, height);
    gl.render(scene, left);

    // Render Right Eye
    gl.setScissor(halfWidth, 0, halfWidth, height);
    gl.setViewport(halfWidth, 0, halfWidth, height);
    gl.render(scene, right);

  }, 1); // Priority 1 to override default render? R3F render priority is usually 0.

  return null;
};

// Scene Environment Manager
const SceneContent = ({ 
  videoElement, 
  settings 
}: { 
  videoElement: HTMLVideoElement | null, 
  settings: VRSettings 
}) => {
  return (
    <>
      <ambientLight intensity={0.2} />
      <pointLight position={[0, 10, 0]} intensity={0.5} />
      
      {/* Screen */}
      <group rotation={[0, -Math.PI / 2, 0] /* Cylinder is rotated by default */}>
          {/* We need to rotate the screen container to face camera at 0,0,0 looking down -Z */}
      </group>
      
      {/* 
         Video Screen Logic:
         Standard Plane is facing Z. Camera is at 0.
         We place screen at -10 Z.
      */}
      <CinemaScreen videoElement={videoElement} curvature={settings.screenCurvature} size={settings.screenSize} />

      {/* Surroundings */}
      {settings.environment === 'stars' && <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />}
      {settings.environment === 'grid' && (
        <Grid 
            position={[0, -10, 0]} 
            args={[100, 100]} 
            cellSize={2} 
            cellThickness={1} 
            cellColor="#6d28d9" 
            sectionSize={10} 
            sectionThickness={1.5} 
            sectionColor="#22d3ee" 
            fadeDistance={50} 
            infiniteGrid 
        />
      )}
      {settings.environment === 'nebula' && (
          // Simple fog effect for nebula feel
          <fog attach="fog" args={['#2e0249', 5, 60]} />
      )}
      {settings.environment === 'void' && <color attach="background" args={['#000']} />}
    </>
  );
};


// --- Main Component ---

export default function VRPlayer({ 
  videoState, 
  settings,
  onClose,
  onUpdateSettings
}: { 
  videoState: VideoState, 
  settings: VRSettings,
  onClose: () => void,
  onUpdateSettings: (s: VRSettings) => void
}) {
  const videoRef = useRef<HTMLVideoElement>(document.createElement('video'));
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    video.crossOrigin = "anonymous";
    video.src = videoState.src;
    video.loop = true;
    video.playsInline = true; // Critical for iOS
    
    video.onloadedmetadata = () => {
      setIsVideoReady(true);
      if (videoState.playing) {
          video.play().catch(e => console.error("Autoplay prevented:", e));
      }
    };
    
    // Cleanup
    return () => {
      video.pause();
      video.src = "";
    };
  }, [videoState]);

  // Handle Play/Pause from Parent
  useEffect(() => {
    if(!isVideoReady) return;
    if (videoState.playing) videoRef.current.play().catch(() => {});
    else videoRef.current.pause();
  }, [videoState.playing, isVideoReady]);

  // IOS Permission Handler
  const requestAccess = async () => {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const response = await (DeviceOrientationEvent as any).requestPermission();
        if (response === 'granted') {
          setPermissionGranted(true);
        }
      } catch (e) {
        console.error(e);
      }
    } else {
      setPermissionGranted(true);
    }
  };

  return (
    <div className="relative w-full h-full bg-black">
      
      {/* 3D Canvas */}
      <Canvas 
        className="w-full h-full block"
        camera={{ fov: 60, position: [0, 0, 0] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <Suspense fallback={null}>
            <SceneContent videoElement={videoRef.current} settings={settings} />
            
            {/* Controls */}
            {settings.isVR ? (
                // VR Mode: Uses DeviceOrientation for head tracking + Stereo Rendering
                <>
                 {permissionGranted && <DeviceOrientationControls />}
                 <StereoRenderer enabled={true} ipd={settings.ipd} />
                </>
            ) : (
                // Normal Mode: Orbit controls to look around (simulating head on desktop/touch)
                <OrbitControls enableZoom={false} enablePan={false} reverseOrbit={true} />
            )}
        </Suspense>
      </Canvas>

      {/* Overlay UI (HTML) */}
      <PlayerOverlay 
        videoRef={videoRef}
        settings={settings}
        onUpdateSettings={onUpdateSettings}
        onClose={onClose}
        onRequestAccess={requestAccess}
        hasAccess={permissionGranted}
      />
    </div>
  );
}