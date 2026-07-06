import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius, textStyles } from '../theme';

// ─────────────────────────────────────────────────────────────────────────────
// 2-Step Pipeline:
//   Step 1 → Google Cloud Vision API  : Pure OCR — reads exact text from image
//   Step 2 → Gemini API               : Parses raw OCR text into JSON tasks
//
// Both use the SAME Google API key. Enable both APIs in Google Cloud Console:
//   • Cloud Vision API: https://console.cloud.google.com/apis/library/vision.googleapis.com
//   • Generative Language API (Gemini): already enabled via AI Studio
//
// Add to your .env: EXPO_PUBLIC_GOOGLE_API_KEY=AIza...
// ─────────────────────────────────────────────────────────────────────────────
const GOOGLE_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_API_KEY || '';

// ── Step 1: Google Cloud Vision OCR ──────────────────────────────────────────
// Sends base64 image to Cloud Vision TEXT_DETECTION feature.
// Returns the raw transcribed text exactly as written — zero AI interpretation.
const extractTextWithOCR = async (imageBase64) => {
  const VISION_URL = `https://vision.googleapis.com/v1/images:annotate?key=${GOOGLE_API_KEY}`;

  const response = await fetch(VISION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requests: [
        {
          image: { content: imageBase64 },
          features: [{ type: 'DOCUMENT_TEXT_DETECTION', maxResults: 1 }],
        },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err?.error?.message || `Cloud Vision error: ${response.status}`);
  }

  const data = await response.json();
  const rawText = data.responses?.[0]?.fullTextAnnotation?.text || '';

  if (!rawText.trim()) {
    throw new Error('No text found in the image. Make sure the photo is clear and well-lit.');
  }

  return rawText;
};

// ── Step 2: Gemini parses raw OCR text into structured JSON ──────────────────
// Gemini receives ONLY the plain text string — it never sees the image.
// This makes hallucination impossible since it can only work with what OCR gave it.
const parseTextToTasks = async (rawText) => {
  const today = new Date().toISOString().split('T')[0];
  const prompt = `You are a task parser. Below is raw text that was transcribed from a handwritten diary using OCR. Parse it into a structured JSON array.

RAW OCR TEXT:
"""
${rawText}
"""

RULES:
1. Only include lines that are clearly tasks, to-dos, reminders, or appointments.
2. Use the task text EXACTLY as written — do not rephrase or improve it.
3. For "date": only use a date if one is explicitly written. Otherwise use "${today}".
4. For "time": only use a time if one is explicitly written. Otherwise use null.
5. For "priority": "high" if urgent/ASAP/important is written, "low" if maybe/optional, else "medium".
6. For "notes": any extra detail written alongside the task. Otherwise use "".
7. Ignore lines that are clearly not tasks (e.g. page headers, doodle captions, random words).

Return ONLY a valid JSON array, no extra text, no markdown fences:
[
  {
    "title": "exact task text from OCR",
    "date": "${today}",
    "time": null,
    "priority": "medium",
    "notes": ""
  }
]

If no tasks are found, return: []`;

  const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GOOGLE_API_KEY}`;

  const response = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 2000, temperature: 0 },
    }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err?.error?.message || `Gemini error: ${response.status}`);
  }

  const data = await response.json();
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

  if (!content) throw new Error('Gemini returned an empty response.');

  try {
    return JSON.parse(content);
  } catch {
    const match = content.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Could not parse task list. Please try again.');
  }
};

// ── Main function: runs both steps in sequence ────────────────────────────────
const analyzeImageWithOCR = async (imageBase64) => {
  const rawText = await extractTextWithOCR(imageBase64);
  const tasks = await parseTextToTasks(rawText);
  return tasks;
};

const analyzeImageWithAI = async (imageBase64) => {
  const today = new Date().toISOString().split('T')[0];
  const prompt = `You are a strict handwriting transcription assistant. Your ONLY job is to READ and COPY the exact text written in this diary/planner image.

CRITICAL RULES — you MUST follow these exactly:
1. COPY the text EXACTLY as it is written. Do NOT paraphrase, rewrite, summarize, or improve any text.
2. Do NOT generate, infer, or invent anything. If you cannot clearly read a word, copy what you can see and add [unclear] next to it.
3. Do NOT add tasks that are not explicitly written in the image.
4. Only include lines that look like tasks, to-dos, or reminders (e.g. lines starting with -, *, a checkbox, a number, or clearly written action items).
5. For "date": only use a date if one is clearly WRITTEN in the image for that task. If no date is written, use "${today}".
6. For "time": only use a time if one is clearly WRITTEN in the image. If no time is written, use null.
7. For "priority": only use "high" if the word urgent/important/ASAP is written, "low" if optional/maybe is written, otherwise use "medium".
8. For "notes": copy any extra written details for that task exactly. Leave as empty string "" if none.

Return ONLY a valid JSON array. No extra text, no markdown code blocks:
[
  {
    "title": "EXACT text copied from image",
    "date": "${today}",
    "time": null,
    "priority": "medium",
    "notes": ""
  }
]

If you see NO tasks or the image is unclear, return an empty array: []`;

  const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

  const response = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: 'image/jpeg',
                data: imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        maxOutputTokens: 2000,
        temperature: 0,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(
      err?.error?.message || `Gemini API error: ${response.status}`
    );
  }

  const data = await response.json();
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

  if (!content) throw new Error('Gemini returned an empty response.');

  try {
    return JSON.parse(content);
  } catch {
    // Try to extract JSON from response if wrapped in text
    const match = content.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Could not parse Gemini response as JSON.');
  }
};

// Mock function for testing without an API key
const mockAnalyzeImage = async () => {
  await new Promise((res) => setTimeout(res, 2500)); // Simulate network delay
  return [
    { title: 'Buy groceries from market', date: new Date().toISOString().split('T')[0], time: '10:00', priority: 'medium', notes: 'Milk, eggs, bread' },
    { title: 'Call dentist for appointment', date: new Date().toISOString().split('T')[0], time: '11:00', priority: 'high', notes: '' },
    { title: 'Finish project report', date: new Date().toISOString().split('T')[0], time: '17:00', priority: 'high', notes: 'Send to manager before EOD' },
    { title: 'Evening walk', date: new Date().toISOString().split('T')[0], time: '18:30', priority: 'low', notes: '' },
  ];
};

// ─────────────────────────────────────────────────────────────────────────────

const STEPS = [
  { icon: '🔍', text: 'OCR scanning the image...' },
  { icon: '📝', text: 'Reading exact handwritten text...' },
  { icon: '🧠', text: 'Parsing tasks from text...' },
  { icon: '✨', text: 'Finalizing your task list...' },
];

export default function ProcessingScreen({ navigation, route }) {
  const { imageUri, imageBase64 } = route.params;
  const pulseAnim = useRef(new Animated.Value(0.95)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const stepAnim = useRef(new Animated.Value(0)).current;
  const [currentStep, setCurrentStep] = React.useState(0);

  useEffect(() => {
    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.95, duration: 900, useNativeDriver: true }),
      ])
    ).start();

    // Rotate animation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 2000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Step cycling
    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => (prev + 1) % STEPS.length);
    }, 1500);

    // Start AI analysis
    processImage();

    return () => clearInterval(stepInterval);
  }, []);

  const processImage = async () => {
    try {
      // Use mock if no API key is set, real OCR pipeline if key is present
      const useMock = !GOOGLE_API_KEY || GOOGLE_API_KEY === 'YOUR_GOOGLE_API_KEY_HERE';
      const tasks = useMock
        ? await mockAnalyzeImage()
        : await analyzeImageWithOCR(imageBase64);

      navigation.replace('Review', { tasks, imageUri });
    } catch (error) {
      Alert.alert('Analysis Failed', error.message || 'Something went wrong. Please try again.', [
        { text: 'Try Again', onPress: () => navigation.goBack() },
        { text: 'Go Home', onPress: () => navigation.navigate('Home') },
      ]);
    }
  };

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Animated AI Icon */}
        <View style={styles.animationWrapper}>
          <Animated.View style={[styles.outerRing, { transform: [{ rotate: spin }] }]} />
          <Animated.View style={[styles.innerCircle, { transform: [{ scale: pulseAnim }] }]}>
            <Text style={styles.brainEmoji}>🧠</Text>
          </Animated.View>
        </View>

        <Text style={styles.title}>Analyzing Your Diary</Text>
        <Text style={styles.subtitle}>
          Our AI is reading your handwritten notes and extracting your tasks.
        </Text>

        {/* Step Indicator */}
        <View style={styles.stepContainer}>
          <Text style={styles.stepIcon}>{STEPS[currentStep].icon}</Text>
          <Text style={styles.stepText}>{STEPS[currentStep].text}</Text>
        </View>

        {/* Progress Dots */}
        <View style={styles.dots}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === currentStep && styles.dotActive]}
            />
          ))}
        </View>

        <Text style={styles.footnote}>This usually takes about 5–10 seconds</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    gap: spacing.lg,
  },
  animationWrapper: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  outerRing: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    opacity: 0.4,
  },
  innerCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primaryLight,
  },
  brainEmoji: {
    fontSize: 44,
  },
  title: {
    ...textStyles.h3,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    ...textStyles.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.md,
  },
  stepIcon: {
    fontSize: 18,
  },
  stepText: {
    ...textStyles.smallMedium,
    color: colors.textSecondary,
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: 20,
  },
  footnote: {
    ...textStyles.caption,
    color: colors.textMuted,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
});
