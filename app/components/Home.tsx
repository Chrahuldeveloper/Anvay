import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';

import { cssInterop } from 'nativewind';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeIn,
  FadeOut,
  FadeInDown,
  LinearTransition,
  Easing,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  interpolate,
} from 'react-native-reanimated';

import { Skia, AlphaType, ColorType } from '@shopify/react-native-skia';
import FaceDetection from '@react-native-ml-kit/face-detection';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import ForceGraph3D from './ForceGraph3D';
import * as ort from 'onnxruntime-react-native';
import { Asset } from 'expo-asset';

cssInterop(LinearGradient, { className: 'style' });

const SERIF = 'ios:font-[Georgia] android:font-[serif]';
const EASE = Easing.out(Easing.cubic);

const reveal = (delay = 0, duration = 700) =>
  FadeInDown.delay(delay).duration(duration).easing(EASE);

const fade = (delay = 0, duration = 600) =>
  FadeIn.delay(delay).duration(duration).easing(EASE);

const settle = LinearTransition.duration(380).easing(EASE);

const Background = () => (
  <View pointerEvents="none" className="absolute inset-0">
    <LinearGradient
      colors={['#0F0E17', '#0A0A0F', '#07070B']}
      locations={[0, 0.5, 1]}
      className="absolute inset-0"
    />
    <View className="absolute -top-44 left-[-20%] h-[460px] w-[140%] rounded-full">
      <LinearGradient
        colors={['rgba(185,170,255,0.14)', 'rgba(185,170,255,0.03)', 'transparent']}
        className="h-full w-full rounded-full"
      />
    </View>
  </View>
);

const Header = () => (
  <Animated.View
    entering={fade(0, 700)}
    className="flex-row items-center justify-between px-7 pt-3"
  >
    <Text className={`text-[26px] tracking-[-0.8px] text-[#F3EFE8] ${SERIF}`}>
      Anvay
    </Text>

    <View className="flex-row items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-2 pl-2.5 pr-3.5">
      <Ionicons name="lock-closed" size={11} color="#B9AAFF" />
      <Text className="text-[11px] font-medium text-[#CFCBD8]">On-device</Text>
    </View>
  </Animated.View>
);

const Frame = ({
  rotate,
  x,
  y,
  colors,
  delay,
}: {
  rotate: string;
  x: number;
  y: number;
  colors: [string, string];
  delay: number;
}) => (
  <Animated.View
    entering={fade(delay, 900)}
    className="absolute h-[210px] w-[158px] overflow-hidden rounded-[22px] border border-white/10"
    style={{
      transform: [{ translateX: x }, { translateY: y }, { rotate }],
      shadowColor: '#000',
      shadowOpacity: 0.5,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 14 },
      elevation: 12,
    }}
  >
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      className="h-full w-full"
    />
    <LinearGradient
      colors={['rgba(255,255,255,0.08)', 'transparent']}
      className="absolute inset-x-0 top-0 h-24"
    />
  </Animated.View>
);

const Stack = ({ onPress }: { onPress: () => void }) => (
  <View className="h-[290px] w-full items-center justify-center">
    <Frame rotate="-10deg" x={-60} y={8} colors={['#1B1A28', '#12111B']} delay={300} />
    <Frame rotate="8deg" x={58} y={14} colors={['#232035', '#14131F']} delay={450} />
    <Frame rotate="-1deg" x={0} y={0} colors={['#3A3358', '#171523']} delay={600} />

    <Animated.View entering={fade(950, 800)}>
      <Pressable
        onPress={onPress}
        className="h-[64px] w-[64px] items-center justify-center rounded-full bg-[#F3EFE8] active:opacity-80"
        style={{
          shadowColor: '#B9AAFF',
          shadowOpacity: 0.35,
          shadowRadius: 28,
          elevation: 14,
        }}
      >
        <Ionicons name="add" size={30} color="#0A0A0F" />
      </Pressable>
    </Animated.View>
  </View>
);

const Empty = ({ onPick }: { onPick: () => void }) => (
  <View className="flex-1 px-7 pb-8 pt-10">
    <Animated.View entering={reveal(120, 800)}>
      <Text
        className={`text-[46px] leading-[52px] tracking-[-1.6px] text-[#F3EFE8] ${SERIF}`}
      >
        See how your{'\n'}photos relate.
      </Text>

      <Text className="mt-4 max-w-[300px] text-[15px] leading-[24px] text-[#8B8795]">
        Add photos and Parallax reads each one on your phone, so you can explore the patterns between them.
      </Text>
    </Animated.View>

    <View className="flex-1 items-center justify-center">
      <Stack onPress={onPick} />
    </View>

    <Animated.View entering={reveal(1000, 700)}>
      <Pressable
        onPress={onPick}
        className="h-[58px] flex-row items-center justify-center gap-2.5 rounded-full bg-[#F3EFE8] active:opacity-85"
      >
        <Ionicons name="images-outline" size={19} color="#0A0A0F" />
        <Text className="text-[15px] font-semibold tracking-[-0.1px] text-[#0A0A0F]">
          Choose photos
        </Text>
      </Pressable>

      <View className="mt-4 flex-row items-center justify-center gap-1.5">
        <Ionicons name="shield-checkmark-outline" size={12} color="#8B8795" />
        <Text className="text-[12px] text-[#8B8795]">
          Photos never leave this device.
        </Text>
      </View>
    </Animated.View>
  </View>
);

const Tile = ({
  uri,
  onRemove,
}: {
  uri: string;
  onRemove: () => void;
}) => (
  <View className="flex-1 overflow-hidden rounded-[22px] border border-white/10 bg-[#15151C]">
    <Image source={{ uri }} className="h-full w-full" resizeMode="cover" />

    <LinearGradient
      pointerEvents="none"
      colors={['rgba(0,0,0,0.28)', 'transparent', 'transparent']}
      className="absolute inset-0"
    />

    <Pressable
      onPress={onRemove}
      hitSlop={10}
      className="absolute right-2 top-2 h-7 w-7 items-center justify-center rounded-full bg-black/55 active:opacity-70"
    >
      <Ionicons name="close" size={14} color="#F3EFE8" />
    </Pressable>
  </View>
);

const AddTile = ({ onPress }: { onPress: () => void }) => (
  <Pressable
    onPress={onPress}
    className="flex-1 items-center justify-center rounded-[22px] border border-dashed border-white/20 bg-white/[0.03] active:bg-white/[0.08]"
  >
    <View className="h-11 w-11 items-center justify-center rounded-full bg-white/[0.07]">
      <Ionicons name="add" size={24} color="#F3EFE8" />
    </View>
    <Text className="mt-2.5 text-[12px] font-medium text-[#8B8795]">Add photos</Text>
  </Pressable>
);

type Item = string | 'add';

const Cell = ({
  children,
  index,
}: {
  children: React.ReactNode;
  index: number;
}) => (
  <Animated.View
    entering={fade(Math.min(index, 8) * 45, 550)}
    exiting={FadeOut.duration(200).easing(EASE)}
    layout={settle}
    className="flex-1 p-1"
  >
    {children}
  </Animated.View>
);

const Selection = ({
  images,
  onAdd,
  onRemove,
  onClear,
}: {
  images: string[];
  onAdd: () => void;
  onRemove: (uri: string) => void;
  onClear: () => void;
}) => {
  const items: Item[] = [...images, 'add'];

  const show = (item: Item) =>
    item === 'add' ? (
      <AddTile onPress={onAdd} />
    ) : (
      <Tile uri={item} onRemove={() => onRemove(item)} />
    );

  return (
    <Animated.View entering={fade(0, 450)} className="flex-1">
      <View className="flex-row items-end justify-between px-7 pb-5 pt-8">
        <View>
          <Text className="text-[13px] text-[#8B8795]">Your selection</Text>

          <View className="mt-1 flex-row items-baseline gap-2.5">
            <Animated.Text
              key={images.length}
              entering={FadeIn.duration(280).easing(EASE)}
              className={`text-[58px] leading-[64px] tracking-[-2px] text-[#F3EFE8] ${SERIF}`}
            >
              {images.length}
            </Animated.Text>

            <Text className="text-[15px] text-[#8B8795]">
              {images.length === 1 ? 'photo' : 'photos'}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onClear}
          hitSlop={12}
          className="mb-3 flex-row items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-2 active:bg-white/[0.06]"
        >
          <Ionicons name="trash-outline" size={13} color="#CFCBD8" />
          <Text className="text-[12px] font-medium text-[#CFCBD8]">Clear all</Text>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-6 pb-48"
      >
        <View className="flex-row">
          <View className="w-2/3">
            <Cell index={0}>
              <View className="aspect-square">{show(items[0])}</View>
            </Cell>
          </View>

          <View className="w-1/3">
            {[1, 2].map((n) =>
              items[n] ? (
                <Cell key={items[n]} index={n}>
                  <View className="aspect-square">{show(items[n])}</View>
                </Cell>
              ) : null
            )}
          </View>
        </View>

        <View className="flex-row flex-wrap">
          {items.slice(3).map((item, index) => (
            <View key={item} className="aspect-square w-1/3">
              <Cell index={index + 3}>{show(item)}</Cell>
            </View>
          ))}
        </View>
      </ScrollView>

      <LinearGradient
        pointerEvents="none"
        colors={['transparent', 'rgba(10,10,15,0.92)', '#0A0A0F']}
        className="absolute inset-x-0 bottom-0 h-44"
      />
    </Animated.View>
  );
};

const BottomBar = ({
  images,
  onContinue,
  ready,
}: {
  images: string[];
  onContinue: () => void;
  ready: boolean;
}) => (
  <Animated.View
    entering={reveal(150, 600)}
    exiting={FadeOut.duration(220).easing(EASE)}
    className="absolute inset-x-5 bottom-8"
  >
    <View
      className="flex-row items-center rounded-full border border-white/10 bg-[#16161E]/95 py-2.5 pl-3 pr-2.5"
      style={{
        shadowColor: '#000',
        shadowOpacity: 0.6,
        shadowRadius: 28,
        shadowOffset: { width: 0, height: 12 },
        elevation: 20,
      }}
    >
      <View className="flex-row items-center">
        {images.slice(0, 3).map((uri, i) => (
          <Image
            key={uri}
            source={{ uri }}
            className="h-11 w-11 rounded-full border-2 border-[#16161E]"
            style={{ marginLeft: i === 0 ? 0 : -14, zIndex: 3 - i }}
          />
        ))}

        {images.length > 3 && (
          <View className="ml-[-14px] h-11 w-11 items-center justify-center rounded-full border-2 border-[#16161E] bg-[#2A2838]">
            <Text className="text-[11px] font-semibold text-[#F3EFE8]">
              +{images.length - 3}
            </Text>
          </View>
        )}
      </View>

      <View className="ml-3.5 flex-1">
        <Text className="text-[15px] font-semibold text-[#F3EFE8]">
          {images.length} {images.length === 1 ? 'photo' : 'photos'}
        </Text>

        <View className="mt-0.5 flex-row items-center gap-1.5">
          <View
            className={`h-1.5 w-1.5 rounded-full ${
              ready ? 'bg-[#8FE3B0]' : 'bg-[#B9AAFF]'
            }`}
          />
          <Text className="text-[11px] text-[#8B8795]">
            {ready ? 'Ready' : 'Preparing model'}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onContinue}
        className="h-[50px] flex-row items-center gap-2 rounded-full bg-[#F3EFE8] px-6 active:opacity-85"
      >
        <Text className="text-[14px] font-semibold text-[#0A0A0F]">Continue</Text>
        <Ionicons name="arrow-forward" size={16} color="#0A0A0F" />
      </Pressable>
    </View>
  </Animated.View>
);

/* ------------------------------------------------------------------ */
/* Loader                                                              */
/* ------------------------------------------------------------------ */

const Ring = ({ delay }: { delay: number }) => {
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 2800, easing: Easing.out(Easing.quad) }),
        -1,
        false
      )
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 1], [0.35, 0]),
    transform: [{ scale: interpolate(p.value, [0, 1], [1, 2.1]) }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={style}
      className="absolute h-[150px] w-[150px] rounded-full border border-[#B9AAFF]"
    />
  );
};

const Orbit = () => {
  const r = useSharedValue(0);

  useEffect(() => {
    r.value = withRepeat(
      withTiming(360, { duration: 2400, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${r.value}deg` }],
  }));

  return (
    <>
      <View className="absolute h-[186px] w-[186px] rounded-full border border-white/10" />
      <Animated.View
        pointerEvents="none"
        style={style}
        className="absolute h-[186px] w-[186px] items-center"
      >
        <View
          className="-mt-[5px] h-2.5 w-2.5 rounded-full bg-[#B9AAFF]"
          style={{
            shadowColor: '#B9AAFF',
            shadowOpacity: 0.9,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 0 },
            elevation: 8,
          }}
        />
      </Animated.View>
    </>
  );
};

const ProgressBar = ({ value }: { value: number }) => {
  const w = useSharedValue(0);

  useEffect(() => {
    w.value = withTiming(value, { duration: 350, easing: EASE });
  }, [value]);

  const style = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));

  return (
    <View className="h-[3px] w-full overflow-hidden rounded-full bg-white/10">
      <Animated.View style={style} className="h-full rounded-full bg-[#F3EFE8]" />
    </View>
  );
};

type Progress = { done: number; total: number; stage: string; uri: string };

const Loader = ({ done, total, stage, uri }: Progress) => (
  <Animated.View
    entering={FadeIn.duration(450).easing(EASE)}
    exiting={FadeOut.duration(300).easing(EASE)}
    className="absolute inset-0 items-center justify-center bg-[#0A0A0F] px-10"
  >
    <Background />

    <View className="h-[330px] w-full items-center justify-center">
      <Ring delay={0} />
      <Ring delay={930} />
      <Ring delay={1860} />
      <Orbit />

      <View
        className="h-[150px] w-[150px] overflow-hidden rounded-full border border-white/15 bg-[#15151C]"
        style={{
          shadowColor: '#B9AAFF',
          shadowOpacity: 0.3,
          shadowRadius: 30,
          elevation: 12,
        }}
      >
        {!!uri && (
          <Animated.Image
            key={uri}
            source={{ uri }}
            entering={FadeIn.duration(350)}
            exiting={FadeOut.duration(250)}
            className="absolute h-full w-full"
            resizeMode="cover"
          />
        )}
        <View className="absolute inset-0 bg-black/20" />
      </View>
    </View>

    <Animated.View entering={reveal(150, 700)} className="w-full items-center">
      <Text className={`text-[34px] tracking-[-1px] text-[#F3EFE8] ${SERIF}`}>
        Reading your photos
      </Text>

      <Animated.Text
        key={stage}
        entering={FadeIn.duration(300)}
        className="mt-2 text-[14px] text-[#8B8795]"
      >
        {stage}
      </Animated.Text>

      <View className="mt-8 w-full max-w-[280px]">
        <ProgressBar value={total ? done / total : 0} />
        <View className="mt-3 flex-row justify-between">
          <Text className="text-[12px] text-[#8B8795]">
            {Math.min(done + 1, total)} of {total}
          </Text>
          <Text className="text-[12px] text-[#8B8795]">
            {total ? Math.round((done / total) * 100) : 0}%
          </Text>
        </View>
      </View>

      <View className="mt-10 flex-row items-center gap-1.5">
        <Ionicons name="lock-closed" size={11} color="#B9AAFF" />
        <Text className="text-[12px] text-[#8B8795]">Processed on this device</Text>
      </View>
    </Animated.View>
  </Animated.View>
);

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

export const Home = () => {
  const [images, setImages] = useState<string[]>([]);
  const [grp, setgrp] = useState<string[][]>([]);
  const [modelReady, setModelReady] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<Progress>({
    done: 0,
    total: 0,
    stage: '',
    uri: '',
  });

  const sessionRef = useRef<ort.InferenceSession | null>(null);

  // lets React paint between heavy steps
  const tick = () => new Promise<void>((r) => setTimeout(r, 30));

  useEffect(() => {
    async function loadArcFace() {
      try {
        console.log('Loading ArcFace...');

        const modelAsset = Asset.fromModule(require('../assets/models/arc.onnx'));

        await modelAsset.downloadAsync();

        const modelPath = modelAsset.localUri;

        if (!modelPath) {
          throw new Error('ArcFace model path not found');
        }

        const session = await ort.InferenceSession.create(modelPath);

        sessionRef.current = session;
        setModelReady(true);

        console.log('ArcFace model loaded!');
      } catch (error) {
        console.error('ArcFace loading failed:', error);
        setModelReady(false);
      }
    }

    loadArcFace();
  }, []);

  const hasImages = images.length > 0;

  const pickImages = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 0,
      quality: 1,
    });

    if (res.canceled) return;

    const selected = res.assets.map((a) => a.uri);

    setImages((prev) => [
      ...prev,
      ...selected.filter((uri) => !prev.includes(uri)),
    ]);

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const remove = (uri: string) => {
    Haptics.selectionAsync();
    setImages((prev) => prev.filter((item) => item !== uri));
  };

  const clear = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setImages([]);
  };

  const uriToBuffer = async (uri: string) => {
    const data = await Skia.Data.fromURI(uri);
    const img = Skia.Image.MakeImageFromEncoded(data);

    if (!img) {
      throw new Error(`Failed to decode image: ${uri}`);
    }

    const width = img.width();
    const height = img.height();

    const pixels = img.readPixels(0, 0, {
      width,
      height,
      colorType: ColorType.RGBA_8888,
      alphaType: AlphaType.Unpremul,
    });

    if (!pixels) {
      throw new Error('Failed to read image pixels');
    }

    return {
      data: new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength),
      width,
      height,
      format: 'rgba',
      layout: 'hwc',
    };
  };

  const cosineSimilarity = (a: Float32Array, b: Float32Array) => {
    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  };

  function groupImages(imgs: string[], embeddings: Float32Array[]) {
    const groups: string[][] = [];
    const visited: boolean[] = [];

    for (let i = 0; i < imgs.length; i++) {
      if (visited[i] === true) continue;

      const currentGroup = [imgs[i]];
      visited[i] = true;

      for (let j = i + 1; j < imgs.length; j++) {
        if (visited[j] === true) continue;

        const score = cosineSimilarity(embeddings[i], embeddings[j]);

        if (score >= 0.4) {
          currentGroup.push(imgs[j]);
          visited[j] = true;
        }
      }

      groups.push(currentGroup);
    }

    return groups;
  }

  const getFaceEmbedding = async (uri: string) => {
    try {
      const currentSession = sessionRef.current;

      if (!currentSession) {
        console.log('model not loaded');
        return undefined;
      }

      const imageBuffer = await uriToBuffer(uri);

      if (imageBuffer.width !== 112 || imageBuffer.height !== 112) {
        throw new Error(
          `Expected 112x112 image, got ${imageBuffer.width}x${imageBuffer.height}`
        );
      }

      const inputArray = new Float32Array(112 * 112 * 3);

      for (let i = 0; i < 112 * 112; i++) {
        const rgbaIndex = i * 4;
        const rgbIndex = i * 3;

        inputArray[rgbIndex] = (imageBuffer.data[rgbaIndex] - 127.5) / 128;
        inputArray[rgbIndex + 1] = (imageBuffer.data[rgbaIndex + 1] - 127.5) / 128;
        inputArray[rgbIndex + 2] = (imageBuffer.data[rgbaIndex + 2] - 127.5) / 128;
      }

      const tensor = new ort.Tensor('float32', inputArray, [1, 112, 112, 3]);

      const res = await currentSession.run({
        [currentSession.inputNames[0]]: tensor,
      });

      const rawEmbedding = res[currentSession.outputNames[0]].data as Float32Array;

      let magnitude = 0;

      for (const value of rawEmbedding) {
        magnitude += value * value;
      }

      magnitude = Math.sqrt(magnitude);

      return Float32Array.from(rawEmbedding, (value) => value / magnitude);
    } catch (error) {
      console.log(error);
      return undefined;
    }
  };

  const continueAction = async () => {
    if (processing) return;

    if (!modelReady || !sessionRef.current) {
      console.log('Please wait. ArcFace model is still loading.');
      return;
    }

    const startedAt = Date.now();
    setProcessing(true);
    setProgress({ done: 0, total: images.length, stage: 'Starting up', uri: images[0] });
    await tick();

    try {
      const embeddings: Float32Array[] = [];
      const validImages: string[] = [];

      for (let i = 0; i < images.length; i++) {
        const uri = images[i];

        setProgress({ done: i, total: images.length, stage: 'Finding faces', uri });
        await tick();

        try {
          const faces = await FaceDetection.detect(uri, {
            landmarkMode: 'all',
            contourMode: 'none',
            classificationMode: 'all',
            performanceMode: 'fast',
          });

          if (!faces.length) {
            console.log('No face found, skipping:', uri);
            continue;
          }

          const { left, top, width, height } = faces[0].frame;

          const context = ImageManipulator.manipulate(uri);

          context.crop({
            originX: Math.max(0, left),
            originY: Math.max(0, top),
            width,
            height,
          });

          context.resize({ width: 112, height: 112 });

          const rendered = await context.renderAsync();
          const cropped = await rendered.saveAsync({ format: SaveFormat.JPEG });

          setProgress({ done: i, total: images.length, stage: 'Reading features', uri });
          await tick();

          const embedding = await getFaceEmbedding(cropped.uri);
          if (!embedding) continue;

          embeddings.push(embedding);
          validImages.push(uri);
        } catch (e) {
          console.log('Skipping image after error:', uri, e);
        }
      }

      setProgress({
        done: images.length,
        total: images.length,
        stage: 'Finding connections',
        uri: images[images.length - 1],
      });
      await tick();

      const groupedImages = groupImages(validImages, embeddings);

      const elapsed = Date.now() - startedAt;
      if (elapsed < 1200) await new Promise((r) => setTimeout(r, 1200 - elapsed));

      setgrp(groupedImages);
    } catch (error) {
      console.error('Embedding failed:', error);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <>
      {grp.length > 0 ? (
        <ForceGraph3D groups={grp} />
      ) : (
        <View className="flex-1 bg-[#0A0A0F] pt-14">
          <Background />

          <Header />

          {hasImages ? (
            <Selection
              images={images}
              onAdd={pickImages}
              onRemove={remove}
              onClear={clear}
            />
          ) : (
            <Empty onPick={pickImages} />
          )}

          {hasImages && (
            <BottomBar
              images={images}
              onContinue={continueAction}
              ready={modelReady}
            />
          )}

          {processing && <Loader {...progress} />}
        </View>
      )}
    </>
  );
};