<template>
  <div class="raccoon-recipes-background"></div>
</template>

<style scoped lang="scss">
.raccoon-recipes-background {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #211613;

  &::before {
    content: '';
    position: absolute;
    inset: 0 0 auto;
    height: clamp(550px, 62vw, 860px);
    background:
      linear-gradient(180deg, #21161399, #21161355 45%, #211613),
      url('./raid.webp') 30% center / cover no-repeat;
  }
}
</style>
