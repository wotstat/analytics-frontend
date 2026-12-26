<template>
  <label
    class="checkbox"
    :class="{ 'is-checked': model, 'custom-accent': accentColor }"
    :style="{
      '--checkbox-accent': accentColor,
      '--checkbox-checkmark-color': checkmarkColor
    }">
    <input type="checkbox" :checked="model" @change="updateChecked">
    <span class="box" aria-hidden="true"></span>
    <span v-if="$slots.default" class="label"><slot /></span>
  </label>
</template>

<script setup lang="ts">
import { nextTick } from 'vue'

defineProps<{
  accentColor?: string
  checkmarkColor?: string
}>()

const model = defineModel<boolean>({ required: true })

async function updateChecked(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  model.value = input.checked
  await nextTick()
  input.checked = model.value
}
</script>

<style lang="scss" scoped>
.checkbox {
  position: relative;
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 28px;
  padding: 4px 0;
  color: rgba(255, 255, 255, 0.72);
  font-size: 13px;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  transition: color 0.15s ease;

  &.custom-accent {
    --checkbox-highlight: color-mix(in srgb, var(--checkbox-accent) 78%, white);
    --checkbox-ring: color-mix(in srgb, var(--checkbox-accent) 12%, transparent);
    --checkbox-shadow: color-mix(in srgb, var(--checkbox-accent) 28%, transparent);
  }

  input {
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;

    &:focus-visible + .box {
      outline: 2px solid rgba(48, 172, 255, 0.45);
      outline-offset: 2px;
    }
  }

  &:hover {
    color: rgba(255, 255, 255, 0.9);
  }

  &.is-checked {
    color: rgba(255, 255, 255, 0.92);
  }
}

.box {
  --checkbox-border-width: 1px;
  --checkbox-ring-size: 0px;
  --checkbox-box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.2);

  position: relative;
  width: 17px;
  height: 17px;
  flex: 0 0 17px;
  border: var(--checkbox-border-width) solid rgba(255, 255, 255, 0.34);
  border-radius: 5px;
  background: rgba(0, 0, 0, 0.16);
  box-shadow:
    0 0 0 var(--checkbox-ring-size) var(--checkbox-ring, rgba(10, 132, 255, 0.12)),
    var(--checkbox-box-shadow);
  transition:
    border-color var(--checkbox-border-transition-duration, 0.15s) ease,
    box-shadow 0.15s ease;

  &::before {
    content: '';
    position: absolute;
    inset: calc(-1 * var(--checkbox-border-width));
    border: inherit;
    border-radius: inherit;
    background: linear-gradient(
      145deg,
      var(--checkbox-highlight, var(--blue-thin-color-hover, #30acff)),
      var(--checkbox-accent, var(--blue-color, #0a84ff))
    );
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  &::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 5px;
    translate: 0.5px;
    width: 4px;
    height: 8px;
    border: solid var(--checkbox-checkmark-color, #fff);
    border-width: 0 2px 2px 0;
    filter: blur(1.5px);
    opacity: 0;
    transform: rotate(45deg) scale(0.65);
    transition: filter 0.12s ease, opacity 0.12s ease, transform 0.12s ease;
  }

  .is-checked & {
    --checkbox-ring-size: 1px;
    --checkbox-box-shadow: 0 2px 6px var(--checkbox-shadow, rgba(10, 132, 255, 0.28));

    border-color: var(--checkbox-accent, var(--blue-thin-color, #09f));

    &::before {
      opacity: 1;
    }

    &::after {
      filter: blur(0);
      opacity: 1;
      transform: rotate(45deg) scale(1);
    }
  }

  @media (hover: hover) {
    .checkbox:hover & {
      --checkbox-ring-size: 3px;

      border-color: var(--checkbox-accent, var(--blue-thin-color, #09f));
    }
  }
}

.label {
  line-height: 1;
}
</style>
