import { useGSAP } from '@gsap/react';
import { LinearGradient } from 'expo-linear-gradient';
import gsap from 'gsap';
import { useRef, useState } from 'react';
import { AccessibilityInfo, Image, Platform, type ImageSourcePropType, View } from 'react-native';

import { GeneratingWait } from '@/components/GeneratingWait';

gsap.registerPlugin(useGSAP);

type Props = {
  source: ImageSourcePropType;
  width: number;
  height: number;
  radius?: number;
  stream?: boolean;
};

export function StreamingImage({ source, width, height, radius = 16, stream = false }: Props) {
  const [reduce, setReduce] = useState(false);
  const [phase, setPhase] = useState<'wait' | 'stream' | 'done'>(stream ? 'wait' : 'done');
  const [progress, setProgress] = useState(stream ? 0.08 : 1);
  const [blur, setBlur] = useState(stream ? 18 : 0);
  const [scan, setScan] = useState(stream);
  const started = useRef(false);

  useGSAP(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (value) {
        setReduce(true);
        setPhase('done');
        setProgress(1);
        setBlur(0);
        setScan(false);
      }
    });
  }, []);

  useGSAP(
    () => {
      if (!stream || reduce) return;
      const wait = gsap.delayedCall(1.4, () => setPhase('stream'));
      return () => wait.kill();
    },
    { dependencies: [stream, reduce] },
  );

  useGSAP(
    () => {
      if (phase !== 'stream' || started.current) return;
      started.current = true;
      const proxy = { p: 0.08, b: 18 };
      const tl = gsap.timeline();
      tl.to(proxy, {
        p: 1,
        b: 0,
        duration: 2.6,
        ease: 'power2.out',
        onUpdate: () => {
          setProgress(proxy.p);
          setBlur(proxy.b);
        },
        onComplete: () => {
          setScan(false);
          setPhase('done');
        },
      });
      return () => tl.kill();
    },
    { dependencies: [phase] },
  );

  if (stream && phase === 'wait' && !reduce) {
    return <GeneratingWait variant="stage" width={width} height={height} />;
  }

  const clipH = Math.max(10, height * progress);
  const webBlur =
    Platform.OS === 'web' && blur > 0.4
      ? ({ filter: `blur(${Math.round(blur * 10) / 10}px)` } as Record<string, string>)
      : undefined;

  return (
    <View
      style={{
        width,
        height,
        marginTop: 10,
        borderRadius: radius,
        overflow: 'hidden',
        backgroundColor: '#E8DCD0',
      }}>
      <View style={{ height: clipH, overflow: 'hidden' }}>
        <View style={webBlur}>
          <Image
            source={source}
            resizeMode="cover"
            blurRadius={Platform.OS === 'web' ? 0 : blur}
            style={{ width, height }}
          />
        </View>
      </View>

      {scan && progress < 0.98 ? (
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.7)', 'rgba(255,255,255,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: clipH - 14,
            height: 28,
          }}
        />
      ) : null}
    </View>
  );
}
