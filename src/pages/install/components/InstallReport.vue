<template>
  <div class="report">
    <div class="files">
      <div v-for="file in downloads" :key="file.tag" class="file">
        <div>
          <strong>{{ t(`name:${file.tag}`) }}</strong>
          <p>
            {{ reasons[file.reason] }}
            <template v-if="file.reason === 'browser' && !browserOnly">Попробуйте другой браузер.</template>
          </p>
        </div>
        <a :href="file.url" :download="file.filename">
          <Download /> Скачать
        </a>
        <p v-if="file.checkFile" class="check">
          Перед запуском игры проверьте <code>{{ file.filename }}</code>.
          Если размер файла 0 КБ, удалите его.
        </p>
      </div>
      <div v-if="missing.length" class="file">
        <div>
          <strong>{{ missing.join(', ') }}</strong>
          <p>{{ missing.length === 1 ? 'Этот мод пока недоступен' : 'Эти моды пока недоступны' }} для вашей игры.</p>
        </div>
      </div>
    </div>

    <ul v-if="downloads.length">
      <li v-if="browserOnly">Повторите установку <strong>в другом браузере</strong>.</li>
      <li v-else>Повторите установку <strong>чуть позже</strong>.</li>
      <li>
        Или <strong>скачайте {{ downloads.length === 1 ? 'файл' : 'файлы' }}</strong>
        в папку <code>{{ modsPath }}</code> в каталоге игры.
      </li>
    </ul>
    <p v-else>Попробуйте <strong>обновить страницу</strong> позже.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/shared/i18n/useI18n'
import Download from '../assets/download.svg?component'
import i18n from '../mods/i18n.json'

export type InstallFailure = { tag: string, reason: 'missing' } | {
  tag: string
  filename: string
  url: string
  reason: 'browser' | 'download' | 'verification' | 'install'
  checkFile?: boolean
}

const { failures, modsPath = 'mods' } = defineProps<{
  failures: InstallFailure[]
  modsPath?: string
}>()

const { t } = useI18n(i18n)
const downloads = computed(() => failures.filter(file => file.reason !== 'missing'))
const missing = computed(() => failures.filter(file => file.reason === 'missing').map(file => t(`name:${file.tag}`)))
const browserOnly = computed(() => failures.every(file => file.reason === 'browser'))

const reasons = {
  browser: 'Браузер не смог сохранить файл.',
  download: 'Не удалось скачать файл.',
  verification: 'Файл мода не прошёл проверку.',
  install: 'Не удалось установить мод в папку игры.',
}
</script>

<style lang="scss" scoped>
.report {
  display: grid;
  gap: 14px;
  overflow-wrap: anywhere;
  font-size: 15px;

  ul {
    margin: 0;
    padding-left: 20px;

    li + li {
      margin-top: 5px;
    }

    li::marker {
      color: #999;
    }
  }

  ul,
  > p {
    text-wrap: pretty;

    strong {
      font-weight: 600;
      color: white;
    }

    code {
      background: #393939;
      border-radius: 4px;
      padding: 1px 5px;
    }
  }

  .files {
    background: #1d1d1d;
    border-radius: 10px;
  }

  .file {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 8px 14px;
    padding: 12px 14px;

    & + .file {
      border-top: 1px solid #333;
    }

    strong {
      font-size: 16px;
    }

    p {
      font-size: 14px;
      color: #bdbdbd;
    }
  }

  .check {
    grid-column: 1 / -1;
  }

  a {
    display: flex;
    align-items: center;
    cursor: pointer;
    gap: 7px;
    padding: 6px 12px;
    border-radius: 7px;
    background: #343434;
    color: inherit;
    font-weight: 500;
    font-size: 14px;

    &:hover {
      background: #414141;
      color: white;
    }

    svg {
      width: 15px;
      fill: currentColor;
    }
  }

  code {
    font-size: 14px;
    text-wrap: wrap;
  }
}
</style>
