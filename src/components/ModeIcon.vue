<script setup lang="ts">
import type { Mode } from '../types';
defineProps<{ mode: Mode }>();
</script>

<template>
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <template v-if="mode === 'walking'">
      <circle cx="13.5" cy="4.5" r="1.9" />
      <path d="M13 8.5l-2.2 5 3 2.6V21M10.8 13.5L9.4 21M13 8.5l2.6 3.4 2.6.6M13 8.5l-3.6 1.6-1.4 3.2" />
    </template>
    <template v-else-if="mode === 'bicycling'">
      <circle cx="6" cy="16" r="3.6" />
      <circle cx="18" cy="16" r="3.6" />
      <path d="M6 16l3.6-7h5.6L18 16M9.6 9l3.4 7H6M14.6 9l-1-3H11.6" />
    </template>
    <template v-else-if="mode === 'transit'">
      <rect x="5.5" y="3" width="13" height="14" rx="3" />
      <path d="M5.5 10h13M9 20.5l1.5-3.5M15 20.5l-1.5-3.5" />
      <circle cx="9" cy="13.6" r=".6" fill="currentColor" />
      <circle cx="15" cy="13.6" r=".6" fill="currentColor" />
    </template>
    <template v-else>
      <path d="M4 16.5v-3.8L6.2 7.5h11.6L20 12.7v3.8z" />
      <path d="M4 12.7h16" />
      <circle cx="7.6" cy="16.6" r="1.7" />
      <circle cx="16.4" cy="16.6" r="1.7" />
    </template>
  </svg>
</template>
