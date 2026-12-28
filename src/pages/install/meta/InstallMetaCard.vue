<template>
  <MetaCard :label :footer :footer-right="kind === 'overview' ? '' : undefined">
    <template v-if="background" #background>
      <AuroraMistBackground />
      <img class="backdrop" :class="tags[0]" :src="background.backdrop" alt="">
      <img v-for="(image, layer) in background.overlays"
        :key="layer"
        class="foreground"
        :class="layer"
        :src="image"
        alt="">
    </template>

    <template #content>
      <div class="installer" :class="{ overview: kind === 'overview' }">
        <div class="info">
          <h1 :class="{ long: title.length > 18 }">{{ title }}</h1>
          <p>{{ subtitle }}</p>
        </div>

        <div v-if="!background" class="mods" :class="{ single: tags.length === 1 }">
          <div v-for="tag in tags" :key="tag" class="mod" :class="tag">
            <div class="preview">
              <img v-for="(image, index) in previewImages(tag)"
                :key="image"
                :src="image"
                :style="{ zIndex: -index }"
                alt="">
            </div>
            <span v-if="tags.length > 1">{{ modName(tag) }}</span>
            <div v-if="kind === 'preset'" class="selection">
              <Checkmark class="check" />
              <span v-if="tags.length === 1">Выбрано</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </MetaCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/shared/i18n/useI18n'
import MetaCard from '@/shared/ui/meta/components/MetaCard.vue'
import AuroraMistBackground from '@/shared/ui/meta/components/backgrounds/AuroraMistBackground.vue'
import Checkmark from '../assets/checkmark-bold.svg'
import i18n from '../mods/i18n.json'
import { compactModPreviews, modBackgrounds, modPreviews } from '../mods/previews'

const props = defineProps<{
  title: string
  subtitle: string
  label: string
  footer: string
  tags: string[]
  kind: 'overview' | 'mod' | 'preset'
}>()

const { t } = useI18n(i18n)
const background = computed(() => props.kind === 'mod' ? modBackgrounds[props.tags[0]] : undefined)

const overviewNames: Record<string, string> = {
  'wotstat.vegetation': 'Коллизии кустов',
  'wotstat.map-viewer': 'Офлайн-карты',
  'wotstat.spotting-points': 'Габаритные точки',
}

function modName(tag: string) {
  if (props.kind === 'overview' && overviewNames[tag]) return overviewNames[tag]
  return t(`name:${tag}`)
}

function previewImages(tag: string) {
  const preview = props.kind === 'overview' ? compactModPreviews[tag] : undefined
  return preview ? [preview.src] : modPreviews[tag]
}
</script>

<style scoped lang="scss">
.backdrop,
.foreground {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.backdrop {
  mask-image:
    linear-gradient(106deg, transparent 10%, #0001 38%, #0003 46%, #000 66%),
    linear-gradient(to top, #0001, #0009 15%, #000 30%);
  mask-composite: intersect;

  &.net\.openwg\.gameface {
    left: auto;
    width: 66%;
    mask-image: radial-gradient(ellipse 44% 42% at 61% 50%, black 38%, transparent);
  }
}

.backdrop.wotstat\.analytics,
.foreground {
  object-position: top;
}

.foreground {
  &.barrel {
    mask-image: linear-gradient(to right, black 63%, transparent 70%);
  }

  &.projectile {
    mask-image:
      linear-gradient(to top, transparent 71px, black 95px),
      linear-gradient(to right, transparent 26%, black 34%);
  }
}

.installer {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: center;
  gap: 48px;

  &:has(.mod.wotstat\.lootbox-open-multiplier:first-child) {
    grid-template-columns: minmax(0, 1fr);
    gap: 30px;
  }

  &.overview {
    height: 100%;
    min-height: 0;
    grid-template-rows: minmax(0, 1fr);

    .mods {
      $row-gap: 6px;

      // Продлеваем список до края карточки на высоту отступа, футера и нижнего поля (32 + 28 + 44).
      align-self: stretch;
      margin: -16px 0 -104px;
      gap: $row-gap;
      grid-auto-rows: calc((100% - 6 * $row-gap) / 6.5);
      mask-image: linear-gradient(#000 55%, #000b 82%, #0004);

      .mod {
        gap: 24px;
        font-size: 28px;
      }

      .preview {
        width: 120px;
        height: 100%;
      }
    }
  }
}

.info {
  h1 {
    margin: 0;
    font-size: 80px;
    line-height: 1.03;
    text-wrap: balance;

    &.long {
      font-size: 58px;
    }
  }

  p {
    margin: 24px 0 0;
    color: var(--meta-card-muted);
    font-size: 28px;
    line-height: 1.35;
    text-wrap: pretty;
  }
}

.mods {
  display: grid;
  gap: 16px;

  .mod {
    display: flex;
    align-items: center;
    gap: 20px;
    border-radius: 18px;
    background: rgb(255 255 255 / 7%);
    font-size: 30px;
    font-weight: 700;
  }

  .selection {
    flex: none;
    display: flex;
    align-items: center;
    margin: 0 14px 0 auto;
    color: #43ef83;

    .check {
      width: 32px;
    }
  }

  .preview {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    width: 154px;
    height: 96px;
    border-radius: inherit;

    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &.single {
    .mod {
      flex-direction: column;
      gap: 0;

      &.wotstat\.vegetation,
      &.wotstat\.spotting-points {
        min-width: 0;
        background: transparent;
      }

      &.wotstat\.vegetation .preview {
        width: 575px;
      }

      &.wotstat\.spotting-points .preview {
        width: 624px;
        translate: -12px 24px;
      }
    }

    .preview {
      width: 100%;
      height: auto;

      img:first-child {
        position: relative;
        display: block;
        height: auto;
      }
    }

    .selection {
      margin: 0;
      padding: 14px 0;
      gap: 8px;
      font-size: 24px;
    }
  }
}
</style>
