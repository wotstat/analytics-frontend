<template>
  <MetaCard class="achievements" :class="kind">
    <template #background>
      <AuroraMistBackground pattern="none" />
      <div class="glow"></div>
      <div v-if="kind === 'marks'" class="stripes">
        <i v-for="i in stripeCounts[metric]" :key="i"></i>
      </div>
      <AchievementIcon v-else class="wreath" :metric />
      <div class="shade"></div>
      <MetaCardPattern pattern="noise" />
    </template>
    <template #header>
      <div class="brand">
        <b>WotStat</b> Analytics
        <span>{{ region }}</span>
      </div>
      <h2 v-if="lineup" class="lineup-title">{{ lineup.title }}</h2>
    </template>
    <template #content-full>
      <slot />
      <div v-if="message" class="message">{{ message }}</div>
    </template>
    <template #footer />
  </MetaCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import MetaCard from '@/shared/ui/meta/components/MetaCard.vue'
import MetaCardPattern from '@/shared/ui/meta/components/MetaCardPattern.vue'
import AuroraMistBackground from '@/shared/ui/meta/components/backgrounds/AuroraMistBackground.vue'
import type { Slot } from '../../../vehicles/metrics/catalog/vehicleMetrics'
import { achievements, type AchievementKind } from '../../utils/achievements'
import AchievementIcon from './AchievementIcon.vue'

const props = defineProps<{
  kind: AchievementKind
  region: string
  lineup?: { metric: Slot, title: string }
  message?: string
}>()
const metric = computed(() => props.lineup?.metric ?? achievements[props.kind].defaultSortSlot)
const stripeCounts: Partial<Record<Slot, number>> = { marks_p65: 1, marks_p85: 2, marks_p95: 3, marks_p100: 4 }
</script>

<style scoped lang="scss">
.achievements {
  --meta-card-padding: 0;
  --meta-card-noise-opacity: .13;
  --accent: #c6a1ff;
  --glow: 142 72 232;

  color: #f8f8fb;
  font: 600 24px/1.1 Arial, sans-serif;
  letter-spacing: normal;
  font-kerning: none;

  &.mastery {
    --accent: #ffd184;
    --glow: 255 169 70;
  }

  .glow, .shade {
    position: absolute;
    inset: 0;
  }

  .glow {
    background:
      radial-gradient(ellipse 52% 66% at 79% 28%, rgb(var(--glow) / 46%), rgb(var(--glow) / 18%) 48%, transparent 90%),
      linear-gradient(100deg, #0a132555, #0d101800);
  }

  .shade {
    background: linear-gradient(0deg, #070d174a, transparent 58%);
  }

  .stripes, .wreath {
    position: absolute;
    color: var(--accent);
    opacity: .28;
  }

  .stripes {
    top: 0;
    right: 85px;
    width: 541px;
    height: 695px;
    display: flex;
    justify-content: center;
    gap: 43px;
    transform: skewX(-21deg) translateX(-61px);
    mask-image: linear-gradient(#000 3%, #000b 28%, transparent 55%);

    i {
      width: 103px;
      background: linear-gradient(var(--accent), rgb(var(--glow) / 15%));
    }
  }

  .wreath {
    width: 447px;
    right: 57px;
    top: 21px;
    mask-image: linear-gradient(#000 5%, #000c 50%, transparent 92%);
  }

  &.overview, &.pair {
    .wreath {
      right: 22px;
      mask-image: linear-gradient(#000 6%, #000c 42%, #0002 74%, transparent 86%);
    }

    .stripes {
      mask-image: linear-gradient(#000 2%, #0009 27%, transparent 47%);
    }
  }

  .brand {
    margin: 43px 0 43px 58px;
    display: flex;
    align-items: center;
    gap: 7px;
    color: #a8a9b5;
    font-size: 30px;

    b { color: white; }

    span {
      margin-left: 12px;
      padding-left: 19px;
      border-left: 2px solid #fff3;
      color: #c3c4cf;
      font-size: 25px;
      line-height: 24px;
      letter-spacing: .5px;
    }
  }

  .lineup-title {
    margin: 0 58px 0 0;
    color: white;
    font-size: 48px;
    font-weight: 700;
    line-height: 1.1;
  }

  .message {
    position: absolute;
    inset: 55% 58px 0;
    display: grid;
    place-items: center;
    color: #c3cada;
    font-size: 36px;
  }
}
</style>
