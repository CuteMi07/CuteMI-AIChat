import { OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Asset } from 'expo-asset';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode, Suspense, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as THREE from 'three';
import type { GLTF } from 'three-stdlib';

import { RobotMark } from '@/components/RobotMark';

const modelModule = require('../assets/models/chillkawa.glb');
const modelUri = Asset.fromModule(modelModule).uri;

const FIT = 0.97;

function GlassBubble({ size, children }: { size: number; children: ReactNode }) {
  const radius = size / 2;
  const webBubble = Platform.OS === 'web';

  return (
    <View
      style={{
        width: size + 10,
        height: size + 10,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {/* Outer transparent ring */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size + 8,
          height: size + 8,
          borderRadius: (size + 8) / 2,
          borderWidth: 1.5,
          borderColor: 'rgba(255, 190, 220, 0.42)',
          ...(webBubble
            ? ({
                boxShadow: '0 0 18px rgba(255, 140, 190, 0.28)',
              } as Record<string, string>)
            : {}),
        }}
      />

      {/* Inner bubble shell */}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1.5,
          borderColor: 'rgba(255,255,255,0.88)',
          shadowColor: '#FF8EC4',
          shadowOpacity: 0.38,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 8 },
          ...(webBubble
            ? ({
                backgroundColor: 'rgba(255, 210, 232, 0.08)',
                backgroundImage: [
                  'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0.16) 30%, rgba(255, 175, 210, 0.1) 54%, rgba(255, 120, 180, 0.42) 78%, rgba(255, 95, 165, 0.62) 100%)',
                  'radial-gradient(ellipse 72% 54% at 28% 20%, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.55) 28%, rgba(255,255,255,0.08) 58%, transparent 72%)',
                  'radial-gradient(ellipse 38% 28% at 78% 78%, rgba(255, 150, 200, 0.22) 0%, transparent 72%)',
                ].join(', '),
                backdropFilter: 'blur(18px) saturate(1.45)',
                WebkitBackdropFilter: 'blur(18px) saturate(1.45)',
                boxShadow:
                  'inset 0 0 0 1px rgba(255,255,255,0.55), inset 0 0 0 3px rgba(255, 185, 220, 0.22), 0 14px 36px rgba(255, 130, 190, 0.34), 0 4px 14px rgba(255, 180, 215, 0.22), inset 0 2px 0 rgba(255,255,255,0.98), inset 0 -16px 28px rgba(255, 120, 175, 0.16)',
              } as Record<string, string>)
            : {}),
        }}>
        {!webBubble ? (
          <>
            <LinearGradient
              colors={[
                'rgba(255, 200, 225, 0.35)',
                'rgba(255, 160, 205, 0.55)',
                'rgba(255, 120, 180, 0.62)',
              ]}
              locations={[0.2, 0.55, 1]}
              start={{ x: 0.5, y: 0.5 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={['rgba(255,255,255,0.82)', 'rgba(255,255,255,0.2)', 'transparent']}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.75, y: 0.65 }}
              style={{
                position: 'absolute',
                top: size * 0.04,
                left: size * 0.06,
                width: size * 0.72,
                height: size * 0.44,
                borderRadius: size * 0.36,
                transform: [{ rotate: '-12deg' }],
              }}
            />
          </>
        ) : null}

        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: size * 0.11,
            left: size * 0.2,
            width: size * 0.14,
            height: size * 0.09,
            borderRadius: size * 0.07,
            backgroundColor: 'rgba(255,255,255,0.95)',
            ...(webBubble
              ? ({
                  filter: 'blur(1px)',
                  boxShadow: '0 0 10px rgba(255,255,255,0.85)',
                } as Record<string, string>)
              : {}),
          }}
        />

        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: size * 0.08,
            right: size * 0.18,
            width: size * 0.055,
            height: size * 0.055,
            borderRadius: size * 0.03,
            backgroundColor: 'rgba(255,255,255,0.9)',
          }}
        />

        {children}
      </View>
    </View>
  );
}

function fitModel(scene: THREE.Object3D) {
  const clone = scene.clone(true);

  clone.traverse((obj) => {
    if (obj instanceof THREE.Mesh && (obj.name === '平面' || !obj.visible)) {
      obj.visible = false;
    }
  });

  const box = new THREE.Box3();
  clone.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.visible) {
      box.expandByObject(obj);
    }
  });

  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  clone.scale.setScalar(FIT / maxDim);

  box.setFromObject(clone);
  const center = box.getCenter(new THREE.Vector3());
  clone.position.set(-center.x, -center.y, -center.z);
  return clone;
}

function ChillKawaMesh() {
  const { scene } = useGLTF(modelUri) as GLTF;
  const model = useMemo(() => fitModel(scene), [scene]);
  return <primitive object={model} />;
}

function ChillKawaScene() {
  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[2.5, 3.5, 4]} intensity={1.15} />
      <directionalLight position={[-2, 1.5, -2.5]} intensity={0.5} />
      <ChillKawaMesh />
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate
        autoRotateSpeed={1.2}
        rotateSpeed={0.85}
        minPolarAngle={Math.PI / 2.65}
        maxPolarAngle={Math.PI / 1.75}
      />
    </>
  );
}

function ChillKawaCanvas({ size }: { size: number }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 2.35], fov: 38, near: 0.1, far: 100 }}
      style={{ width: size, height: size, display: 'block' }}
      gl={{ alpha: true, antialias: true }}>
      <Suspense fallback={null}>
        <ChillKawaScene />
      </Suspense>
    </Canvas>
  );
}

export function ChillKawaHero({ size = 128 }: { size?: number }) {
  return (
    <GlassBubble size={size}>
      <Suspense fallback={<RobotMark size={size} />}>
        <ChillKawaCanvas size={size} />
      </Suspense>
    </GlassBubble>
  );
}

useGLTF.preload(modelUri);
