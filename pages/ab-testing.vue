<template>
  <DPageLayout
    :show-hero="true"
    title="A/B Testing Dashboard"
    description="Design, monitor, and analyze A/B tests for model performance and user experience optimization"
    bg="base-200"
  >
    <template #hero-actions>
      <span class="badge badge-success badge-lg mb-4">
        <Icon
          name="heroicons:chart-bar-square"
          class="h-3 w-3"
        />
        Testing Dashboard
      </span>
    </template>

    <!-- A/B Testing Overview -->
    <section class="py-20">
      <div class="container mx-auto px-4 sm:px-6 lg:px-8">
        <!-- Active Tests Overview -->
        <div class="animate-stagger mb-16 grid grid-cols-1 gap-8 md:grid-cols-3">
          <div
            class="card-modern group p-6 transition-all duration-300"
          >
            <div class="mb-6 flex items-center gap-4">
              <div class="rounded-lg bg-green-500 p-3 text-white">
                <Icon
                  name="heroicons:play"
                  class="h-6 w-6"
                />
              </div>
              <div>
                <h3 class="text-xl font-semibold text-base-content">
                  Active Tests
                </h3>
                <p class="text-sm text-base-content/50">
                  Currently Running
                </p>
              </div>
            </div>
            <div class="text-center">
              <div class="mb-2 text-3xl font-bold text-base-content">
                8
              </div>
              <div class="text-sm text-green-600 dark:text-green-400">
                +2 this week
              </div>
            </div>
          </div>

          <div
            class="card-modern group p-6 transition-all duration-300"
          >
            <div class="mb-6 flex items-center gap-4">
              <div class="rounded-lg bg-blue-500 p-3 text-white">
                <Icon
                  name="heroicons:chart-bar-square"
                  class="h-6 w-6"
                />
              </div>
              <div>
                <h3 class="text-xl font-semibold text-base-content">
                  Total Tests
                </h3>
                <p class="text-sm text-base-content/50">
                  All Time
                </p>
              </div>
            </div>
            <div class="text-center">
              <div class="mb-2 text-3xl font-bold text-base-content">
                47
              </div>
              <div class="text-sm text-blue-600 dark:text-blue-400">
                23 completed
              </div>
            </div>
          </div>

          <div
            class="card-modern group p-6 transition-all duration-300"
          >
            <div class="mb-6 flex items-center gap-4">
              <div class="rounded-lg bg-primary p-3 text-white">
                <Icon
                  name="heroicons:trophy"
                  class="h-6 w-6"
                />
              </div>
              <div>
                <h3 class="text-xl font-semibold text-base-content">
                  Success Rate
                </h3>
                <p class="text-sm text-base-content/50">
                  Win Rate
                </p>
              </div>
            </div>
            <div class="text-center">
              <div class="mb-2 text-3xl font-bold text-base-content">
                73%
              </div>
              <div class="text-sm text-primary dark:text-purple-400">
                Above target
              </div>
            </div>
          </div>
        </div>

        <!-- Current A/B Tests -->
        <div class="mb-16 rounded-2xl bg-white p-8 shadow-lg dark:bg-base-200">
          <div class="mb-8 flex items-center justify-between">
            <h2 class="text-2xl font-bold text-base-content">
              Current Experiments
            </h2>
            <DButton variant="success">
              <Icon
                name="i-heroicons-plus"
                class="mr-2 h-4 w-4"
              />
              New Test
            </DButton>
          </div>

          <div class="space-y-6">
            <template
              v-for="test in activeTests"
              :key="test.id"
            >
              <div class="rounded-lg border bg-white p-6 shadow-sm dark:bg-base-200">
                <div class="mb-4 flex items-center justify-between">
                  <div>
                    <h3 class="text-lg font-semibold text-base-content">
                      {{ test.name }}
                    </h3>
                    <p class="text-sm text-base-content/60">
                      {{ test.description }}
                    </p>
                  </div>
                  <div class="text-right">
                    <div
                      class="text-sm font-semibold"
                      :class="getStatusColor(test.status)"
                    >
                      {{ test.status }}
                    </div>
                    <div class="text-xs text-base-content/50">
                      {{ test.duration }}
                    </div>
                  </div>
                </div>

                <div class="mb-4 grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <h4 class="mb-2 text-sm font-medium text-base-content/80">
                      Variant A (Control)
                    </h4>
                    <div class="rounded-lg bg-base-200 p-4 dark:bg-base-300">
                      <div class="mb-2 flex items-center justify-between">
                        <span class="text-sm text-base-content/60">Current Model</span>
                        <span class="font-semibold">{{ test.variantA.conversion }}%</span>
                      </div>
                      <progress
                        :value="test.variantA.conversion"
                        max="100"
                        class="progress progress-primary w-full"
                      />
                      <div class="mt-1 text-xs text-base-content/50">
                        {{ test.variantA.samples }} samples
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 class="mb-2 text-sm font-medium text-base-content/80">
                      Variant B (Treatment)
                    </h4>
                    <div class="rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
                      <div class="mb-2 flex items-center justify-between">
                        <span class="text-sm text-base-content/60">New Model</span>
                        <span
                          class="font-semibold"
                          :class="
                            getConversionColor(test.variantB.conversion, test.variantA.conversion)
                          "
                        >
                          {{ test.variantB.conversion }}%
                        </span>
                      </div>
                      <progress
                        :value="test.variantB.conversion"
                        max="100"
                        class="progress progress-success w-full"
                      />
                      <div class="mt-1 text-xs text-base-content/50">
                        {{ test.variantB.samples }} samples
                      </div>
                    </div>
                  </div>
                </div>

                <div class="flex items-center justify-between">
                  <div class="flex gap-4">
                    <div class="text-sm">
                      <span class="text-base-content/50">Statistical Significance:</span>
                      <span
                        class="ml-1 font-semibold"
                        :class="getSignificanceColor(test.significance)"
                      >
                        {{ test.significance }}%
                      </span>
                    </div>
                    <div class="text-sm">
                      <span class="text-base-content/50">Confidence Level:</span>
                      <span class="ml-1 font-semibold text-base-content">{{ test.confidence }}%</span>
                    </div>
                  </div>
                  <DButton
                    size="sm"
                    variant="outline"
                    @click="viewTestDetails(test)"
                  >
                    View Details
                  </DButton>
                </div>
              </div>
            </template>
          </div>
        </div>

        <!-- Historical Results -->
        <div class="rounded-2xl bg-white p-8 shadow-lg dark:bg-base-200">
          <h2 class="mb-8 text-center text-2xl font-bold text-base-content">
            Test Results Summary
          </h2>

          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b border-base-300 dark:border-gray-700">
                  <th class="px-4 py-3 text-left font-semibold text-base-content">
                    Test Name
                  </th>
                  <th class="px-4 py-3 text-center font-semibold text-base-content">
                    Status
                  </th>
                  <th class="px-4 py-3 text-center font-semibold text-base-content">
                    Duration
                  </th>
                  <th class="px-4 py-3 text-center font-semibold text-base-content">
                    Lift
                  </th>
                  <th class="px-4 py-3 text-center font-semibold text-base-content">
                    Confidence
                  </th>
                  <th class="px-4 py-3 text-center font-semibold text-base-content">
                    Result
                  </th>
                </tr>
              </thead>
              <tbody>
                <template
                  v-for="result in testResults"
                  :key="result.id"
                >
                  <tr class="border-b border-base-300 dark:border-gray-700">
                    <td class="px-4 py-3">
                      <div class="font-medium text-base-content">
                        {{ result.name }}
                      </div>
                      <div class="text-xs text-base-content/50">
                        {{ result.type }}
                      </div>
                    </td>
                    <td class="px-4 py-3 text-center">
                      <span
                        :class="getStatusColor(result.status)"
                        class="text-sm font-medium"
                      >
                        {{ result.status }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-center text-base-content/60">
                      {{ result.duration }}
                    </td>
                    <td class="px-4 py-3 text-center">
                      <span
                        :class="getLiftColor(result.lift)"
                        class="font-semibold"
                      >
                        {{ result.lift > 0 ? '+' : '' }}{{ result.lift }}%
                      </span>
                    </td>
                    <td class="px-4 py-3 text-center text-base-content/60">
                      {{ result.confidence }}%
                    </td>
                    <td class="px-4 py-3 text-center">
                      <span
                        :class="getResultColor(result.result)"
                        class="text-sm font-semibold"
                      >
                        {{ result.result }}
                      </span>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  </DPageLayout>
</template>

<script setup lang="ts">
// Page metadata
definePageMeta({
  layout: 'dashboard',
});
import { ref, onMounted } from 'vue';

// Page meta
onMounted(() => {
  document.title = 'A/B Testing Dashboard - Mobile Price Intelligence';
  const existing = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
  const content = 'Design, monitor, and analyze A/B tests for model performance and optimization';
  if (existing) existing.content = content;
  else {
    const m = document.createElement('meta');
    m.name = 'description';
    m.content = content;
    document.head.appendChild(m);
  }
});

// New test form
// const newTest = reactive({
//   name: '',
//   description: '',
//   type: 'model-comparison',
//   primaryMetric: 'accuracy',
//   mde: 2.0,
//   confidence: 95,
//   duration: 7,
// });

// Options for selects
// const testTypeOptions = [
//   { label: 'Model Comparison', value: 'model-comparison' },
//   { label: 'Feature Testing', value: 'feature-testing' },
//   { label: 'Algorithm Optimization', value: 'algorithm-optimization' },
//   { label: 'Data Processing', value: 'data-processing' },
// ];

// const metricOptions = [
//   { label: 'Accuracy', value: 'accuracy' },
//   { label: 'Precision', value: 'precision' },
//   { label: 'Recall', value: 'recall' },
//   { label: 'F1 Score', value: 'f1-score' },
//   { label: 'User Engagement', value: 'user-engagement' },
// ];

// const confidenceOptions = [
//   { label: '90%', value: 90 },
//   { label: '95%', value: 95 },
//   { label: '99%', value: 99 },
// ];

// Active tests data
const activeTests = ref([
  {
    id: 1,
    name: 'CNN vs Transformer Model',
    description: 'Comparing CNN and Transformer architectures for mobile dataset classification',
    status: 'Running',
    duration: '5 days',
    variantA: { conversion: 94.7, samples: 12500 },
    variantB: { conversion: 96.8, samples: 12300 },
    significance: 87,
    confidence: 95,
  },
  {
    id: 2,
    name: 'Learning Rate Optimization',
    description: 'Testing different learning rates for model convergence',
    status: 'Running',
    duration: '3 days',
    variantA: { conversion: 91.2, samples: 8200 },
    variantB: { conversion: 93.1, samples: 8100 },
    significance: 76,
    confidence: 90,
  },
  {
    id: 3,
    name: 'Data Augmentation Impact',
    description: 'Evaluating the effect of data augmentation on model performance',
    status: 'Completed',
    duration: '7 days',
    variantA: { conversion: 89.5, samples: 15000 },
    variantB: { conversion: 92.3, samples: 14800 },
    significance: 95,
    confidence: 95,
  },
]);

// Test results history
const testResults = ref([
  {
    id: 101,
    name: 'Batch Size Comparison',
    type: 'Hyperparameter',
    status: 'Completed',
    duration: '5 days',
    lift: 3.2,
    confidence: 94,
    result: 'Winner',
  },
  {
    id: 102,
    name: 'Feature Engineering',
    type: 'Preprocessing',
    status: 'Completed',
    duration: '10 days',
    lift: -1.1,
    confidence: 87,
    result: 'No Effect',
  },
]);

// Simple helper functions used by template
function getStatusColor(status: string) {
  if (status === 'Running') return 'text-green-600';
  if (status === 'Completed') return 'text-base-content/60';
  return 'text-base-content/50';
}

function getConversionColor(b: number, a: number) {
  return b > a ? 'text-green-600' : 'text-red-600';
}

function getLiftColor(lift: number) {
  return lift > 0 ? 'text-green-600' : 'text-red-600';
}

function getResultColor(result: string) {
  return result === 'Winner' ? 'text-green-600' : 'text-base-content/60';
}

const viewTestDetails = (test: any) => {
  // Navigate to test details or show modal
  console.log('Viewing test details:', test.name);
  // In a real app, this would navigate to a test details page or open a modal
};

// const launchTest = () => {
//   if (!newTest.name || !newTest.description) {
//     // Show validation error
//     return;
//   }

//   // Track test launch if analytics is available
//   try {
//     const { trackView } = useUserActivity?.() || { trackView: () => {} };
//     await trackView('ab_test_launched', {
//       testName: newTest.name,
//       testType: newTest.type,
//       primaryMetric: newTest.primaryMetric,
//     });
//   } catch (error) {
//     console.debug('Analytics tracking not available');
//   }

//   // In a real app, this would send the test configuration to the API
//   console.log('Launching A/B test:', newTest);

//   // Reset form
//   newTest.name = '';
//   newTest.description = '';
//   newTest.type = 'model-comparison';
//   newTest.primaryMetric = 'accuracy';
//   newTest.mde = 2.0;
//   newTest.confidence = 95;
//   newTest.duration = 7;
// };

function getSignificanceColor(sig: number) {
  if (sig >= 95) return 'text-green-600';
  if (sig >= 80) return 'text-yellow-600';
  return 'text-red-600';
}

// SEO meta tags
usePageSeo({
  title: 'A/B Testing - Mobile Price Intelligence',
  description: 'A/B testing dashboard for evaluating ML model variants and UI experiments.',
});
</script>
lift: -1.1, confidence: 87, result: 'No Effect' },
