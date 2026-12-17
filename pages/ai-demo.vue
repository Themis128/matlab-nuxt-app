<template>
  <div class="bg-background min-h-screen">
    <!-- Hero Section -->
    <section class="py-8 sm:py-10">
      <div class="container mx-auto px-4 sm:px-6 lg:px-8">
        <div class="mb-8">
          <h1 class="mb-2 text-2xl font-bold text-base-content sm:text-3xl">
            Price prediction
          </h1>
          <p class="max-w-2xl text-base-content/60">
            Enter phone specifications and get a price estimate from the machine learning
            models, with performance and market context.
          </p>
        </div>

        <!-- Demo Interface -->
        <div class="mx-auto max-w-6xl">
          <div class="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <!-- Input Panel -->
            <DCard class="border border-base-300 bg-base-100 p-6 shadow-sm">
              <template #header>
                <h2 class="card-title">
                  Input Specifications
                </h2>
                <p class="text-sm opacity-70">
                  Enter phone details for AI analysis
                </p>
              </template>

              <div class="space-y-6">
                <!-- Basic Info -->
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <label class="fieldset-label">Brand</label>
                    <DSelect
                      v-model="demoData.brand"
                      placeholder="Select brand"
                      :options="brands"
                    />
                  </div>
                  <div>
                    <label class="fieldset-label">Model Name</label>
                    <DInput
                      v-model="demoData.modelName"
                      placeholder="e.g., Galaxy S24"
                    />
                  </div>
                </div>

                <!-- Technical Specs -->
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <label class="fieldset-label">Display Size (inches)</label>
                    <DInput
                      v-model="demoData.displaySize"
                      type="number"
                      placeholder="6.1"
                    />
                  </div>
                  <div>
                    <label class="fieldset-label">RAM (GB)</label>
                    <DSelect
                      v-model="demoData.ram"
                      :options="ramOptions"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <label class="fieldset-label">Storage (GB)</label>
                    <DSelect
                      v-model="demoData.storage"
                      :options="storageOptions"
                    />
                  </div>
                  <div>
                    <label class="fieldset-label">Main Camera (MP)</label>
                    <DInput
                      v-model="demoData.mainCamera"
                      type="number"
                      placeholder="50"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <label class="fieldset-label">Battery (mAh)</label>
                    <DInput
                      v-model="demoData.battery"
                      type="number"
                      placeholder="4000"
                    />
                  </div>
                  <div>
                    <label class="fieldset-label">Processor</label>
                    <DSelect
                      v-model="demoData.processor"
                      placeholder="Select processor"
                      :options="processors"
                    />
                  </div>
                </div>

                <!-- Model Selection -->
                <div>
                  <label class="fieldset-label">ML Model</label>
                  <DSelect
                    v-model="selectedModel"
                    :options="availableModels.map((m) => ({ label: m.name, value: m.type }))"
                    placeholder="Select model"
                  />
                  <p class="label">
                    {{ availableModels.find((m) => m.type === selectedModel)?.description }}
                  </p>
                </div>

                <!-- Action Buttons -->
                <div class="flex gap-3">
                  <DButton
                    variant="primary"
                    class="flex-1"
                    :loading="isPredicting"
                    @click="runPrediction"
                  >
                    <Icon
                      name="i-heroicons-sparkles"
                      class="mr-2 h-5 w-5"
                    />
                    {{ isPredicting ? 'Analyzing...' : 'Run AI Prediction' }}
                  </DButton>
                  <DButton
                    variant="outline"
                    @click="resetForm"
                  >
                    <Icon
                      name="i-heroicons-arrow-path"
                      class="mr-2 h-5 w-5"
                    />
                    Reset
                  </DButton>
                </div>
              </div>
            </DCard>

            <!-- Results Panel -->
            <DCard class="border border-base-300 bg-base-100 p-6 shadow-sm">
              <template #header>
                <h2 class="card-title">
                  AI Predictions
                </h2>
                <p class="text-sm opacity-70">
                  Real-time analysis results
                </p>
              </template>

              <div
                v-if="!predictionResults"
                class="py-12 text-center"
              >
                <UIcon
                  name="i-heroicons-cpu-chip"
                  class="mx-auto mb-4 h-16 w-16 text-base-content/20"
                />
                <h3 class="mb-2 text-lg font-medium text-base-content">
                  Ready for analysis
                </h3>
                <p class="text-base-content/60">
                  Fill in the specifications and click "Run AI Prediction" to see the ML models in
                  action.
                </p>
              </div>

              <div
                v-else
                class="space-y-6"
              >
                <!-- Honesty banners: never present heuristics/mocks as real model output -->
                <div
                  v-if="predictionResults.isEstimate"
                  class="alert alert-warning text-sm"
                  role="alert"
                >
                  <UIcon
                    name="i-heroicons-exclamation-triangle"
                    class="h-5 w-5"
                  />
                  <span>
                    The prediction service is unavailable, so this is a rough heuristic estimate
                    computed in your browser — <strong>not</strong> an ML model prediction.
                  </span>
                </div>
                <div
                  v-else-if="predictionResults.isMock"
                  class="alert alert-warning text-sm"
                  role="alert"
                >
                  <UIcon
                    name="i-heroicons-exclamation-triangle"
                    class="h-5 w-5"
                  />
                  <span>
                    The server could not load its trained models, so this is a mock prediction —
                    treat it as a demo, not a real estimate.
                  </span>
                </div>
                <div
                  v-if="predictionResults.scaleWarning"
                  class="alert alert-error text-sm"
                  role="alert"
                >
                  <UIcon
                    name="i-heroicons-exclamation-circle"
                    class="h-5 w-5"
                  />
                  <span>{{ predictionResults.scaleWarning }}</span>
                </div>

                <!-- Price Prediction -->
                <div class="rounded-lg border border-base-300 bg-base-100 p-4">
                  <div class="mb-2 flex items-center gap-3">
                    <UIcon
                      name="i-heroicons-currency-dollar"
                      class="h-5 w-5 text-success"
                    />
                    <h3 class="font-semibold text-base-content">
                      Predicted price
                    </h3>
                  </div>
                  <div class="mb-1 font-mono text-3xl font-bold text-base-content">
                    ${{ predictionResults.price }}
                  </div>
                  <div
                    v-if="predictionResults.priceConfidence != null"
                    class="text-sm text-base-content/60"
                  >
                    Confidence: {{ predictionResults.priceConfidence }}%
                  </div>
                  <div
                    v-else-if="predictionResults.isEstimate"
                    class="text-sm font-medium text-warning"
                  >
                    Heuristic estimate — no model confidence available
                  </div>
                </div>

                <!-- Performance Score -->
                <div class="rounded-lg border border-base-300 bg-base-100 p-4">
                  <div class="mb-2 flex items-center gap-3">
                    <UIcon
                      name="i-heroicons-chart-bar"
                      class="h-5 w-5 text-info"
                    />
                    <h3 class="font-semibold text-base-content">
                      Performance score
                    </h3>
                  </div>
                  <div class="flex items-center gap-4">
                    <div class="h-2 flex-1 rounded-full bg-base-300">
                      <div
                        class="h-2 rounded-full bg-primary transition-all duration-700"
                        :style="{ width: predictionResults.performanceScore + '%' }"
                      />
                    </div>
                    <span class="font-mono font-semibold text-base-content">{{ predictionResults.performanceScore }}/100</span>
                  </div>
                </div>

                <!-- Market Position -->
                <div class="rounded-lg border border-base-300 bg-base-100 p-4">
                  <div class="mb-2 flex items-center gap-3">
                    <UIcon
                      name="i-heroicons-trophy"
                      class="h-5 w-5 text-secondary"
                    />
                    <h3 class="font-semibold text-base-content">
                      Market position
                    </h3>
                  </div>
                  <div class="mb-1 text-lg font-semibold text-base-content">
                    {{ predictionResults.marketPosition }}
                  </div>
                  <div class="text-sm text-base-content/60">
                    {{ predictionResults.marketDescription }}
                  </div>
                </div>

                <!-- Key Insights -->
                <div class="rounded-lg border border-base-300 bg-base-100 p-4">
                  <div class="mb-3 flex items-center gap-3">
                    <UIcon
                      name="i-heroicons-light-bulb"
                      class="h-5 w-5 text-warning"
                    />
                    <h3 class="font-semibold text-base-content">
                      Insights
                    </h3>
                  </div>
                  <ul class="space-y-2 text-sm text-base-content/80">
                    <li
                      v-for="insight in predictionResults.insights"
                      :key="insight"
                      class="flex items-start gap-2"
                    >
                      <UIcon
                        name="i-heroicons-check-circle"
                        class="mt-0.5 h-4 w-4 flex-shrink-0 text-success"
                      />
                      {{ insight }}
                    </li>
                  </ul>
                </div>

                <!-- Model Confidence -->
                <div class="rounded-lg bg-base-200 p-4 text-center">
                  <div class="mb-2 text-sm text-base-content/60">
                    Model confidence
                  </div>
                  <div class="font-mono text-2xl font-bold text-base-content">
                    {{
                      predictionResults.overallConfidence != null
                        ? predictionResults.overallConfidence + '%'
                        : '—'
                    }}
                  </div>
                  <div
                    v-if="predictionResults.modelUsed"
                    class="mt-1 text-xs font-medium text-base-content/70"
                  >
                    Model: {{ predictionResults.modelUsed }}
                  </div>
                  <div
                    v-if="predictionResults.trainingSamples"
                    class="mt-1 text-xs text-base-content/50"
                  >
                    Based on {{ predictionResults.trainingSamples }} training samples
                  </div>
                </div>
              </div>
            </DCard>
          </div>
        </div>
      </div>
    </section>

    <!-- How It Works -->
    <section class="bg-base-200 py-16">
      <div class="container mx-auto px-4 sm:px-6 lg:px-8">
        <div class="mb-16 text-center">
          <h2 class="mb-4 text-3xl font-bold text-base-content">
            How the prediction works
          </h2>
          <p class="mx-auto max-w-2xl text-lg text-base-content/60">
            Our Python-based machine learning models (scikit-learn, XGBoost, distilled trees) analyze thousands of phone specifications to
            provide accurate predictions and market insights.
          </p>
        </div>

        <div class="grid grid-cols-1 gap-8 md:grid-cols-3">
          <DCard
            class="border border-base-300 bg-base-100 text-center shadow-sm"
          >
            <div
              class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 p-3"
            >
              <Icon
                name="i-heroicons-server-stack"
                class="h-6 w-6 text-primary"
              />
            </div>
            <h3 class="mb-3 text-xl font-semibold text-base-content">
              Data processing
            </h3>
            <p class="text-base-content/60">
              Advanced feature engineering and preprocessing of phone specifications with a
              Python data pipeline.
            </p>
          </DCard>

          <DCard
            class="border border-base-300 bg-base-100 text-center shadow-sm"
          >
            <div
              class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 p-3"
            >
              <Icon
                name="i-heroicons-cpu-chip"
                class="h-6 w-6 text-primary"
              />
            </div>
            <h3 class="mb-3 text-xl font-semibold text-base-content">
              Machine learning
            </h3>
            <p class="text-base-content/60">
              Tree-based ensemble models (scikit-learn, XGBoost) trained on mobile phone
              datasets for price estimation.
            </p>
          </DCard>

          <DCard
            class="border border-base-300 bg-base-100 text-center shadow-sm"
          >
            <div
              class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 p-3"
            >
              <Icon
                name="i-heroicons-chart-bar"
                class="h-6 w-6 text-primary"
              />
            </div>
            <h3 class="mb-3 text-xl font-semibold text-base-content">
              Market analysis
            </h3>
            <p class="text-base-content/60">
              Real-time market trend analysis and competitive positioning based on current market
              data.
            </p>
          </DCard>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
// Page metadata
definePageMeta({
  layout: 'dashboard',
});
import { ref, reactive, onMounted } from 'vue';
import type { ModelType } from '~/composables/useModelPredictions';

interface PredictionResult {
  price: number;
  priceConfidence: number | null;
  performanceScore: number;
  marketPosition: string;
  marketDescription: string;
  insights: string[];
  overallConfidence: number | null;
  trainingSamples: string | null;
  modelUsed?: string;
  /** True when the number is a client-side heuristic estimate, NOT a model prediction */
  isEstimate?: boolean;
  /** True when the backend itself returned a mock (models unavailable server-side) */
  isMock?: boolean;
  /** Backend flagged the value as implausible for USD (currency-units issue) */
  scaleWarning?: string;
}

// Page meta (fallback for environments without Nuxt auto-imports)
onMounted(async () => {
  document.title = 'AI Predictions Demo - Mobile Price Intelligence';
  const existing = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
  const content =
    'Experience AI-powered phone price predictions using machine learning models';
  if (existing) existing.content = content;
  else {
    const m = document.createElement('meta');
    m.name = 'description';
    m.content = content;
    document.head.appendChild(m);
  }

  // Track page view
  await trackView('AI Predictions', 'Using ML models for price prediction');
});

// Use unified model predictions composable
const { predictPrice, getAvailableModels } = useModelPredictions();
const { trackPrediction, trackView } = useUserActivity();

// Reactive data
const isPredicting = ref(false);
const predictionResults = ref<PredictionResult | null>(null);
const selectedModel = ref<ModelType>('distilled');
const availableModels = ref(getAvailableModels());

const demoData = reactive({
  brand: '',
  modelName: '',
  displaySize: '',
  ram: '',
  storage: '',
  mainCamera: '',
  battery: '',
  processor: '',
});

// Options
const brands = [
  { label: 'Samsung', value: 'samsung' },
  { label: 'Apple', value: 'apple' },
  { label: 'Google', value: 'google' },
  { label: 'OnePlus', value: 'oneplus' },
  { label: 'Xiaomi', value: 'xiaomi' },
  { label: 'Sony', value: 'sony' },
  { label: 'Motorola', value: 'motorola' },
  { label: 'Other', value: 'other' },
];

const ramOptions = [
  { label: '4GB', value: '4' },
  { label: '6GB', value: '6' },
  { label: '8GB', value: '8' },
  { label: '12GB', value: '12' },
  { label: '16GB', value: '16' },
  { label: '18GB+', value: '18' },
];

const storageOptions = [
  { label: '64GB', value: '64' },
  { label: '128GB', value: '128' },
  { label: '256GB', value: '256' },
  { label: '512GB', value: '512' },
  { label: '1TB+', value: '1024' },
];

const processors = [
  { label: 'Snapdragon 8 Gen 3', value: 'sd8g3' },
  { label: 'Snapdragon 8 Gen 2', value: 'sd8g2' },
  { label: 'A17 Pro', value: 'a17pro' },
  { label: 'Google Tensor G3', value: 'tensor-g3' },
  { label: 'Dimensity 9200', value: 'dimensity9200' },
  { label: 'Snapdragon 7 Gen 1', value: 'sd7g1' },
  { label: 'Other', value: 'other' },
];

// Methods
const runPrediction = async () => {
  if (!demoData.brand || !demoData.displaySize) {
    // Show validation error
    return;
  }

  isPredicting.value = true;

  try {
    // Use unified model predictions composable
    const response = await predictPrice(
      {
        ram: parseFloat(demoData.ram) || 8,
        battery: parseFloat(demoData.battery) || 4000,
        screen: parseFloat(demoData.displaySize) || 6.1,
        weight: 180, // Default weight if not provided
        year: new Date().getFullYear(),
        company: demoData.brand || 'Samsung',
        front_camera: demoData.mainCamera ? parseFloat(demoData.mainCamera) : undefined,
        back_camera: demoData.mainCamera ? parseFloat(demoData.mainCamera) : undefined,
        processor: demoData.processor || undefined,
        storage: demoData.storage ? parseFloat(demoData.storage) : undefined,
      },
      selectedModel.value
    );

    if (typeof response.price !== 'number' || !Number.isFinite(response.price)) {
      throw new Error('Prediction response did not include a price');
    }

    const performanceScore = calculatePerformanceScore();
    const isMock = response.mock === true || response.accuracy_info?.mock === true;
    // Never fabricate confidence: only show it when the backend reports a real score
    const accuracy =
      !isMock && typeof response.accuracy_info?.r2_score === 'number'
        ? Math.round(response.accuracy_info.r2_score * 100)
        : null;

    predictionResults.value = {
      price: Math.round(response.price),
      priceConfidence: accuracy,
      performanceScore: Math.round(performanceScore),
      marketPosition: getMarketPosition(performanceScore),
      marketDescription: getMarketDescription(performanceScore),
      insights: generateInsights(demoData),
      overallConfidence: accuracy,
      trainingSamples: null,
      modelUsed: response.model_used || selectedModel.value,
      isMock,
      scaleWarning: response.scale_warning,
    };

    // Track prediction activity
    await trackPrediction('price', {
      model: selectedModel.value,
      price: predictionResults.value.price,
      confidence: accuracy,
      brand: demoData.brand,
    });
  } catch (error) {
    const logger = useSentryLogger();
    logger.logError(
      'Prediction API error',
      error instanceof Error ? error : new Error(String(error)),
      {
        page: 'ai-demo',
        action: 'predict',
      }
    );
    // Fallback to a client-side heuristic if the API fails. This is NOT a
    // model prediction: flag it as an estimate and strip all fabricated
    // confidence/training metadata so the UI can label it honestly.
    const basePrice = calculateBasePrice();
    const performanceScore = calculatePerformanceScore();

    predictionResults.value = {
      price: Math.round(basePrice),
      priceConfidence: null,
      performanceScore: Math.round(performanceScore),
      marketPosition: getMarketPosition(performanceScore),
      marketDescription: getMarketDescription(performanceScore),
      insights: generateInsights(demoData),
      overallConfidence: null,
      trainingSamples: null,
      modelUsed: undefined,
      isEstimate: true,
    };
  } finally {
    isPredicting.value = false;
  }
};

const calculateBasePrice = () => {
  let basePrice = 300;

  // Brand multiplier
  const brandMultipliers: Record<string, number> = {
    samsung: 1.2,
    apple: 2.5,
    google: 1.8,
    oneplus: 1.3,
    xiaomi: 0.9,
    sony: 1.1,
    motorola: 0.8,
    other: 1.0,
  };
  basePrice *= (brandMultipliers as Record<string, number>)[demoData.brand] || 1;

  // RAM multiplier
  const ramValue = parseInt(demoData.ram) || 8;
  basePrice += (ramValue - 4) * 50;

  // Storage multiplier
  const storageValue = parseInt(demoData.storage) || 128;
  basePrice += (storageValue - 64) * 0.5;

  // Camera multiplier
  const cameraValue = parseInt(demoData.mainCamera) || 50;
  basePrice += (cameraValue - 12) * 2;

  return Math.max(200, Math.min(2000, basePrice));
};

const calculatePerformanceScore = () => {
  let score = 50;

  // Processor score
  const processorScores: Record<string, number> = {
    sd8g3: 95,
    a17pro: 98,
    'tensor-g3': 88,
    dimensity9200: 92,
    sd8g2: 90,
    sd7g1: 75,
    other: 60,
  };
  score = (processorScores as Record<string, number>)[demoData.processor] || 60;

  // RAM adjustment
  const ramValue = parseInt(demoData.ram) || 8;
  score += Math.min(10, (ramValue - 4) * 2);

  // Storage adjustment (minor)
  const storageValue = parseInt(demoData.storage) || 128;
  score += Math.min(5, (storageValue - 64) / 32);

  return Math.min(100, Math.max(30, score));
};

const getMarketPosition = (score: number) => {
  if (score >= 95) return 'Flagship';
  if (score >= 85) return 'Premium';
  if (score >= 75) return 'Mid-Range';
  if (score >= 65) return 'Budget';
  return 'Entry-Level';
};

const getMarketDescription = (score: number) => {
  if (score >= 95) return 'Top-tier performance and features';
  if (score >= 85) return 'High-end specifications with premium features';
  if (score >= 75) return 'Balanced performance and value';
  if (score >= 65) return 'Good value for everyday use';
  return 'Basic functionality at affordable price';
};

const generateInsights = (data: typeof demoData) => {
  const insights: string[] = [];

  // Generate insights based on actual input data
  if (data.battery && parseFloat(data.battery) >= 5000) {
    insights.push('Exceptional battery capacity for extended usage');
  }
  if (data.ram && parseFloat(data.ram) >= 12) {
    insights.push('High RAM ensures smooth multitasking and future-proofing');
  }
  if (data.mainCamera && parseFloat(data.mainCamera) >= 50) {
    insights.push('Advanced camera system for professional photography');
  }
  if (data.processor && ['sd8g3', 'a17pro', 'tensor-g3'].includes(data.processor)) {
    insights.push('Flagship processor delivers top-tier performance');
  }
  if (data.displaySize && parseFloat(data.displaySize) >= 6.5) {
    insights.push('Large display provides immersive viewing experience');
  }

  // Add default insights if not enough specific ones
  const defaultInsights = [
    'Balanced specifications for everyday use',
    'Good value proposition in its category',
    'Reliable performance for most tasks',
  ];

  while (insights.length < 3) {
    const defaultInsight = defaultInsights[insights.length] || defaultInsights[0] || '';
    if (defaultInsight && !insights.includes(defaultInsight)) {
      insights.push(defaultInsight);
    } else {
      break;
    }
  }

  return insights.slice(0, 3);
};

const resetForm = () => {
  Object.keys(demoData).forEach((key) => {
    (demoData as any)[key] = '';
  });
  predictionResults.value = null;
};

// SEO meta tags
usePageSeo({
  title: 'AI Demo - Mobile Price Prediction',
  description:
    'Interactive AI demo: predict mobile phone prices and explore machine learning models trained on real device data.',
});
</script>
