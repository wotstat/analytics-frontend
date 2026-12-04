<template>
  <div class="text-tooltip">
    Первооткрыватель —
    <a v-if="profileUrl" :href="profileUrl" target="_blank" rel="noopener noreferrer">{{ nickname }}</a>
    <strong v-else>{{ nickname }}</strong>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  nickname: string
  profileUrl?: string
}>()
</script>

<style scoped lang="scss">
.text-tooltip {
  padding: 6px 8px;
  font-size: 14px;

  a {
    color: inherit;
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
}
</style>
