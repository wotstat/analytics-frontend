<template>
  <DarkPageBackground />
  <div class="edges"></div>
</template>

<script setup lang="ts">
import DarkPageBackground from '@/shared/ui/components/DarkPageBackground.vue'
</script>

<style scoped lang="scss">
.edges {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse min(620px, 72vw) 540px at 0 310px, rgb(85 141 104 / 9.75%), transparent),
    radial-gradient(ellipse min(710px, 78vw) 600px at 100% calc(100% - 200px), rgb(83 137 99 / 8.25%), transparent);
}
</style>
