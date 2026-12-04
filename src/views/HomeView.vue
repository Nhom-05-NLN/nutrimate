<script setup lang="ts">
import type { ObjectDirective } from 'vue';
import HeroSection from '../components/home/HeroSection.vue';
import DietCategories from '../components/home/DietCategories.vue';
import FeaturedProducts from '../components/home/FeaturedProducts.vue';
import WhyChooseUs from '../components/home/WhyChooseUs.vue';
import AiAssistantFeature from '../components/home/AiAssistantFeature.vue';
import TestimonialsSection from '../components/home/TestimonialsSection.vue';

let revealObserver: IntersectionObserver | null = null;
const observedSections = new Set<HTMLElement>();

function getRevealObserver(): IntersectionObserver | null {
  if (revealObserver) return revealObserver;
  if (!('IntersectionObserver' in window)) return null;

  revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!(entry.target instanceof HTMLElement)) continue;
        if (!entry.isIntersecting) continue;

        entry.target.classList.add('is-visible');
        revealObserver?.unobserve(entry.target);
        observedSections.delete(entry.target);
      }

      if (observedSections.size === 0) {
        revealObserver?.disconnect();
        revealObserver = null;
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -5% 0px' },
  );

  return revealObserver;
}

const vReveal: ObjectDirective<HTMLElement> = {
  mounted(element) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      element.classList.add('home-section-reveal', 'is-visible');
      return;
    }

    element.classList.add('home-section-reveal');
    const observer = getRevealObserver();
    if (!observer) {
      element.classList.add('is-visible');
      return;
    }

    observedSections.add(element);
    observer.observe(element);
  },
  unmounted(element) {
    revealObserver?.unobserve(element);
    observedSections.delete(element);
    if (observedSections.size === 0) {
      revealObserver?.disconnect();
      revealObserver = null;
    }
  },
};
</script>

<template>
  <main class="home-page w-full flex flex-col">
    <!-- Section 1: Hero Section (bg-linear from #EDEDE1 to #DFE3CE) -->
    <HeroSection v-reveal />

    <!-- Section 2: Danh Mục Chuyên Biệt (bg #F7F3E8) -->
    <DietCategories v-reveal />

    <!-- Section 3: Thực Phẩm Bán Chạy Nhất (bg #C0C59F) -->
    <FeaturedProducts v-reveal />

    <!-- Section 4: Tiêu Chuẩn NutriMate (bg #F7F3E8) -->
    <WhyChooseUs v-reveal />

    <!-- Section 5: Chuyên Gia Dinh Dưỡng AI (bg #C0C59F with container #F7FBF4) -->
    <AiAssistantFeature v-reveal />

    <!-- Section 6: Cộng Đồng NutriMate (bg #F7F3E8) -->
    <TestimonialsSection v-reveal />
  </main>
</template>

<style scoped>
.home-page :deep(button:not(:disabled)),
.home-page :deep(a) {
  transition:
    transform 180ms ease,
    filter 180ms ease,
    box-shadow 180ms ease;
}

.home-page :deep(button:not(:disabled):hover),
.home-page :deep(a:hover) {
  transform: translateY(-4px) scale(1.04);
  filter: brightness(1.08);
  box-shadow: 0 10px 22px rgb(45 59 30 / 24%);
}

.home-page :deep(.home-section-reveal) {
  opacity: 0;
  transform: translateY(24px);
  transition: opacity 650ms ease, transform 650ms cubic-bezier(0.2, 0.7, 0.2, 1);
}

.home-page :deep(.home-section-reveal.is-visible) {
  opacity: 1;
  transform: translateY(0);
}

@media (prefers-reduced-motion: reduce) {
  .home-page :deep(button),
  .home-page :deep(a),
  .home-page :deep(.home-section-reveal) {
    transition: none;
  }

  .home-page :deep(.home-section-reveal) {
    opacity: 1;
    transform: none;
  }
}
</style>
