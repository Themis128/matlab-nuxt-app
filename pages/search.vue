<template>
  <!-- Loading state -->
  <div
    v-if="pending"
    class="col-span-full flex justify-center py-16"
  >
    <span class="loading loading-spinner loading-lg text-primary" />
  </div>

  <!-- Empty state -->
  <div
    v-if="!pending && paginatedPhones.length === 0"
    class="col-span-full flex flex-col items-center justify-center py-16 text-center"
  >
    <Icon
      name="heroicons:magnifying-glass"
      class="mb-3 h-10 w-10 text-base-content/30"
    />
    <p class="font-medium text-base-content">
      No phones match your criteria
    </p>
    <p class="text-sm text-base-content/60">
      Try adjusting your search or filters.
    </p>
  </div>

  <!-- Result cards (the catalog layout supplies the grid wrapper) -->
  <div
    v-for="phone in paginatedPhones"
    :key="phone.id"
    class="card border border-base-300 bg-base-100 shadow-sm transition-colors duration-200 hover:border-primary/50"
  >
    <div class="p-4">
      <!-- Image -->
      <div class="mb-3 flex justify-center">
        <div class="relative h-36 w-full overflow-hidden rounded-lg bg-base-200">
          <OptimizedImage
            :src="normalizeImageUrl(phone, '/mobile_images/default-phone.svg')"
            :alt="phone.name || phone.model_name || 'Phone'"
            class="h-full w-full object-contain p-3"
          />
        </div>
      </div>

      <!-- Identity + price -->
      <div class="mb-3">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 flex-1">
            <h3 class="truncate text-base font-semibold text-base-content">
              {{ phone.name }}
            </h3>
            <p class="text-sm text-base-content/60">
              {{ phone.brand }}
            </p>
          </div>
          <span class="font-mono text-base font-semibold text-base-content">
            ${{ phone.price }}
          </span>
        </div>
      </div>

      <!-- Key specs -->
      <div class="mb-3 grid grid-cols-2 gap-2 rounded-lg bg-base-200 p-2.5 text-sm">
        <div class="flex items-center gap-1.5">
          <Icon
            name="heroicons:cpu-chip"
            class="h-4 w-4 text-base-content/50"
          />
          <span class="font-mono text-base-content">{{ phone.ram }}GB</span>
        </div>
        <div class="flex items-center gap-1.5">
          <Icon
            name="heroicons:battery-100"
            class="h-4 w-4 text-base-content/50"
          />
          <span class="font-mono text-base-content">{{ phone.battery }}mAh</span>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex gap-2">
        <DButton
          variant="primary"
          size="sm"
          class="flex-1"
          @click="navigateTo(`/search?q=${encodeURIComponent(phone.name)}`)"
        >
          Details
        </DButton>
        <DButton
          variant="ghost"
          size="sm"
          @click="addToComparison(phone)"
        >
          Compare
        </DButton>
      </div>
    </div>
  </div>

  <!-- Pagination (spans the results grid) -->
  <div
    v-if="totalPages > 1"
    class="col-span-full mt-4 flex justify-center"
  >
    <div class="join">
      <DButton
        class="join-item"
        size="sm"
        variant="outline"
        :disabled="currentPage === 1"
        @click="currentPage = Math.max(1, currentPage - 1)"
      >
        «
      </DButton>
      <DButton
        v-for="page in visiblePages"
        :key="page"
        class="join-item"
        size="sm"
        :variant="currentPage === page ? 'primary' : 'outline'"
        @click="currentPage = page"
      >
        {{ page }}
      </DButton>
      <DButton
        class="join-item"
        size="sm"
        variant="outline"
        :disabled="currentPage === totalPages"
        @click="currentPage = Math.min(totalPages, currentPage + 1)"
      >
        »
      </DButton>
    </div>
  </div>
</template>

<script setup lang="ts">
// Page metadata
definePageMeta({
  layout: 'catalog',
});

import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useState } from '#app';
import type { AlgoliaRecord } from '~/types/algolia';
// Explicit imports needed since auto-import doesn't work from app/pages/
// Using relative paths for reliable SSR and client-side resolution
import { usePageSeoWithStructuredData } from '../composables/usePageSeoWithStructuredData';
import { useDatasetFilters } from '../composables/useDatasetFilters';
import { useModelComparison } from '../composables/useModelComparison';
import { useAnalytics } from '../composables/useAnalytics';
import { usePerformance } from '../composables/usePerformance';
import { useImagePreloader } from '../composables/useImagePreloader';
import { useAlgoliaSearch } from '../composables/useAlgoliaSearch';
import { useAlgoliaImage } from '../composables/useAlgoliaImage';

// Page SEO meta tags with structured data (set at top level for better SEO)
usePageSeoWithStructuredData({
  title: 'Advanced Search - Mobile Phones',
  description:
    'Search and filter through comprehensive mobile phone database with detailed specifications. Find the perfect phone by brand, RAM, battery, price, and more.',
  keywords: [
    'mobile phone search',
    'phone database',
    'phone specifications',
    'phone comparison',
    'smartphone search',
    'mobile device finder',
  ],
  type: 'website',
  image: '/og-search.jpg',
  structuredData: {
    organization: true,
    breadcrumbs: [
      { name: 'Home', url: 'https://matlab-analytics.com' },
      { name: 'Search', url: 'https://matlab-analytics.com/search' },
    ],
  },
});

// Use Nuxt 4 composables
const { filters, getQueryParams } = useDatasetFilters();
const { addModel } = useModelComparison();
const analytics = useAnalytics();
const performance = usePerformance();
const config = useRuntimeConfig();

// Check if Algolia is available
const useAlgolia = computed(() => {
  return !!(config.public.algoliaAppId && config.public.algoliaIndex);
});

// Algolia search composable
const algoliaSearch = useAlgoliaSearch();
const algoliaResults = ref<AlgoliaRecord[]>([]);
const algoliaTotal = ref(0);
const algoliaPending = ref(false);

// Image preloader for better performance
const { preloadSearchResults } = useImagePreloader();
const { normalizeImageUrl } = useAlgoliaImage();

// Pagination
const currentPage = ref(1);
const itemsPerPage = 12;

// Fetch data from API (fallback when Algolia not available)
const route = useRoute();
// Support /search?q=<model> deep links (e.g. "View Details" buttons)
if (route.query.q) {
  filters.value.searchQuery = String(route.query.q);
}

// Sidebar filters (catalog layout) share state so they actually filter results
const sidebarFilters = useState<{
  brand: string | null;
  ram: number | null;
  minPrice: number | null;
  maxPrice: number | null;
}>('catalogSidebarFilters', () => ({ brand: null, ram: null, minPrice: null, maxPrice: null }));

watch(
  sidebarFilters,
  (s) => {
    filters.value.brand = s.brand || '';
    filters.value.ram = s.ram ?? undefined;
    filters.value.priceRange = [s.minPrice || 0, s.maxPrice || 5000];
  },
  { deep: true }
);

// Layout header search input + sort dropdown share state the same way
const catalogSearchQuery = useState<string>('catalogSearchQuery', () => '');
watch(catalogSearchQuery, (q) => {
  filters.value.searchQuery = q || '';
  currentPage.value = 1;
});
const catalogSortBy = useState<string>('catalogSortBy', () => 'relevance');

const { data: apiData, pending: apiPending } = await useFetch('/api/products', {
  query: computed(() => ({
    ...getQueryParams(),
    page: currentPage.value,
    limit: itemsPerPage,
  })),
  transform: (data: any) => {
    const parseMah = (v: any): number => {
      if (typeof v === 'number') return v;
      const digits = String(v ?? '').replace(/[^\d]/g, '');
      return digits ? parseInt(digits, 10) : 0;
    };
    return {
      data: (data.products || []).map((product: any) => ({
        id: product.id,
        name: product.model,
        brand: product.company,
        price: product.price_usa || product.price_dubai || product.price_india || 0,
        ram: parseInt(product.ram) || 0,
        battery: product.battery_mah ?? parseMah(product.battery),
        image: product.image_url,
        year: product.launched_year,
      })),
      total: data.total || 0,
    };
  },
  // Only fetch if not using Algolia
  immediate: !useAlgolia.value,
});

// Perform Algolia search
const performAlgoliaSearch = async () => {
  if (!useAlgolia.value) return;

  algoliaPending.value = true;
  try {
    algoliaSearch.searchQuery.value = filters.value.searchQuery || '';
    algoliaSearch.currentPage.value = currentPage.value - 1; // Algolia uses 0-based pages
    algoliaSearch.hitsPerPage.value = itemsPerPage;

    // Build filters
    const searchFilters: any = {};
    if (filters.value.brand) {
      searchFilters.brand = filters.value.brand;
    }
    if (filters.value.ram) {
      searchFilters.minRam = filters.value.ram;
      searchFilters.maxRam = filters.value.ram;
    }
    if (filters.value.battery) {
      searchFilters.minBattery = filters.value.battery;
      searchFilters.maxBattery = filters.value.battery;
    }
    if (filters.value.priceRange) {
      const [min, max] = filters.value.priceRange;
      searchFilters.minPrice = min;
      searchFilters.maxPrice = max;
    }

    const result = await algoliaSearch.search({
      query: filters.value.searchQuery || '',
      page: currentPage.value - 1,
      hitsPerPage: itemsPerPage,
      filters: searchFilters,
    });

    if (result) {
      algoliaResults.value = result.hits;
      algoliaTotal.value = result.nbHits;

      // Preload images in background for better performance
      preloadSearchResults(result.hits);
    }
  } catch (error) {
    const logger = useSentryLogger();
    logger.logError(
      'Algolia search error',
      error instanceof Error ? error : new Error(String(error)),
      {
        page: 'search',
        action: 'performSearch',
      }
    );
  } finally {
    algoliaPending.value = false;
  }
};

// Watch for filter changes and perform Algolia search
watch(
  [
    () => filters.value.searchQuery,
    () => filters.value.brand,
    () => filters.value.ram,
    () => filters.value.battery,
    () => filters.value.priceRange,
    currentPage,
  ],
  () => {
    if (useAlgolia.value) {
      performAlgoliaSearch();
    }
  },
  { immediate: true }
);

// Transform Algolia results to match expected format with normalized image URLs
const algoliaData = computed(() => {
  if (!useAlgolia.value || algoliaResults.value.length === 0) return null;

  const { normalizeImageUrl } = useAlgoliaImage();

  return {
    data: algoliaResults.value.map((hit: AlgoliaRecord) => ({
      id: hit.objectID,
      name: hit.model_name || hit.title || 'Unknown',
      brand: hit.brand || hit.company || 'Unknown',
      ram: hit.ram || 0,
      battery: hit.battery || 0,
      // Use normalized image URL with proper fallback
      image: normalizeImageUrl(hit),
      image_url: normalizeImageUrl(hit),
      year: hit.year || new Date().getFullYear(),
      storage: hit.storage,
      processor: hit.processor,
      screen: hit.screen,
      // Preserve original record for image display
      ...hit,
    })),
    total: algoliaTotal.value,
  };
});

// Use Algolia data if available, otherwise use API data
const filteredData = computed(() => {
  if (useAlgolia.value && algoliaData.value) {
    return algoliaData.value.data;
  }
  if (!apiData.value?.data) return [];
  const filtered = apiData.value.data.filter((phone: any) => {
    if (filters.value.ram && phone.ram !== filters.value.ram) return false;
    if (filters.value.battery && phone.battery !== filters.value.battery) return false;
    if (filters.value.priceRange) {
      const [min, max] = filters.value.priceRange;
      if (phone.price < min || phone.price > max) return false;
    }
    return true;
  });

  // Sort dropdown from the catalog layout header
  const sorted = [...filtered];
  switch (catalogSortBy.value) {
    case 'price-asc':
      sorted.sort((a: any, b: any) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a: any, b: any) => b.price - a.price);
      break;
    case 'newest':
      sorted.sort((a: any, b: any) => (b.year || 0) - (a.year || 0));
      break;
    case 'name-asc':
      sorted.sort((a: any, b: any) => String(a.name).localeCompare(String(b.name)));
      break;
  }
  return sorted;
});

const total = computed(() => {
  if (useAlgolia.value && algoliaData.value) {
    return algoliaData.value.total;
  }
  return apiData.value?.total || 0;
});

const pending = computed(() => (useAlgolia.value ? algoliaPending.value : apiPending.value));

// Feed the catalog layout's "N devices found" counter
const catalogTotalResults = useState<number>('catalogTotalResults', () => 0);
watch(
  total,
  (v) => {
    catalogTotalResults.value = v;
  },
  { immediate: true }
);


// Paginated phones (only needed for API fallback, Algolia handles pagination)
const paginatedPhones = computed(() => {
  if (useAlgolia.value) {
    return filteredData.value; // Algolia already returns paginated results
  }
  const start = (currentPage.value - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  return filteredData.value.slice(start, end);
});

// Visible pages for pagination (max 7 pages shown)
const visiblePages = computed(() => {
  const maxVisible = 7;
  const pages: number[] = [];

  if (totalPages.value <= maxVisible) {
    for (let i = 1; i <= totalPages.value; i++) {
      pages.push(i);
    }
  } else {
    const start = Math.max(1, currentPage.value - 3);
    const end = Math.min(totalPages.value, start + maxVisible - 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
  }

  return pages;
});

const totalPages = computed(() => {
  if (useAlgolia.value) {
    return Math.ceil(total.value / itemsPerPage);
  }
  return Math.ceil(filteredData.value.length / itemsPerPage);
});

// User activity tracking
const { trackSearch, trackView } = useUserActivity();

// Analytics tracking for search input changes (the catalog layout owns the input)
watch(
  () => filters.value.searchQuery,
  async (q) => {
    analytics.trackDatasetAction('search', { query: q });
    if (q) {
      await trackSearch(q, filteredData.value.length);
    }
  }
);


const addToComparison = (phone: any) => {
  addModel({
    id: phone.id,
    name: phone.name,
    brand: phone.brand,
    price: phone.price,
    ram: phone.ram,
    battery: phone.battery,
    year: phone.year || new Date().getFullYear(),
    screen: 0,
  });
  analytics.trackDatasetAction('compare', { action: 'add', model: phone.name });
  navigateTo('/compare');
};

// Track page view
onMounted(async () => {
  // Track page view
  await trackView('Device Browser', 'Browsing mobile phone database');

  analytics.trackPageView('/search', 'Advanced Search');

  // Measure page load performance
  nextTick(() => {
    const loadMetrics = performance.measurePageLoad();
    if (loadMetrics) {
      analytics.trackEvent('page_load', { page: 'search', duration: loadMetrics.total });
    }
  });
});
</script>
