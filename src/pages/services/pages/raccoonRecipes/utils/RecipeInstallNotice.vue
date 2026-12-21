<template>
  <a class="install" href="/install?preset=analytics" target="_blank" rel="noopener">
    <DownloadIcon class="icon" />
    <span>Чтобы <b>ваш</b> рецепт попал в базу, <b class="underline">установите мод WotStat</b></span>
  </a>
</template>

<script setup lang="ts">
import DownloadIcon from '@/assets/icons/download.svg'
</script>

<style scoped lang="scss">
.install {
  display: flex;
  align-items: center;
  gap: 9px;
  width: fit-content;
  margin-top: 12px;
  padding: 8px 12px;
  border-radius: 8px;
  background: #e9b38d1a;
  color: var(--raccoon-text);
  font-size: 14px;
  text-wrap: wrap;

  .icon {
    flex: none;
    width: 18px;
    color: var(--raccoon-accent-text);
  }

  b {
    color: var(--raccoon-accent-text);
    white-space: nowrap;

    &.underline {
      text-decoration: underline;
      text-underline-offset: 0.14em;
    }
  }

  &:hover {
    background: #e9b38d2b;
  }
}
</style>
