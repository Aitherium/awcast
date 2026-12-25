<template>
    <div class="card">
        <div class="card-body">
            <h2>{{ $t('resource_card.resources') }}</h2>
            <p class="text-muted small mb-3">
                awcast is a GPL-3.0 self-hosted remote display server (forked from Sunshine) built for AitherMesh, WireGuard, AI-GPU workstations, and zero-trust View-Only / TTL guest access.
            </p>
            <div class="d-flex flex-wrap gap-2 mt-3">
                <a class="btn btn-primary" href="https://github.com/Aitherium/awcast" target="_blank" rel="noreferrer">
                  <SimpleIcon icon="GitHub" :size="18" class="icon"></SimpleIcon>
                  awcast on GitHub
                </a>
                <a class="btn btn-info" href="https://github.com/Aitherium/awbeam" target="_blank" rel="noreferrer">
                  <Globe :size="18" class="icon"></Globe>
                  awbeam Client
                </a>
                <a class="btn btn-success" href="https://aitherium.com" target="_blank" rel="noreferrer">
                  <BookOpen :size="18" class="icon"></BookOpen>
                  AitherOS
                </a>
                <a class="btn btn-secondary" :href="documentationUrl" target="_blank" rel="noreferrer">
                  <BookOpen :size="18" class="icon"></BookOpen>
                  Upstream Sunshine Docs
                </a>
            </div>
        </div>
    </div>
    <!-- Legal -->
    <div class="card mt-4">
        <div class="card-body">
            <h2>{{ $t('resource_card.legal') }}</h2>
            <p>{{ $t('resource_card.legal_desc') }}</p>
            <div class="d-flex flex-wrap gap-2 mt-4">
                <a class="btn btn-danger" href="https://github.com/Aitherium/awcast/blob/master/LICENSE"
                    target="_blank" rel="noreferrer">
                  <FileText :size="18" class="icon"></FileText>
                  {{ $t('resource_card.license') }} (GPL-3.0)
                </a>
                <a class="btn btn-danger" href="https://github.com/Aitherium/awcast/blob/master/NOTICE"
                    target="_blank" rel="noreferrer">
                  <AlertCircle :size="18" class="icon"></AlertCircle>
                  {{ $t('resource_card.third_party_notice') }}
                </a>
            </div>
        </div>
    </div>
</template>

<script>
import {
  AlertCircle,
  BookOpen,
  FileText,
  Globe,
} from '@lucide/vue'
import SimpleIcon from './SimpleIcon.vue'

export default {
  props: {
    installedVersionNotStable: {
      type: Boolean,
      default: false
    }
  },
  components: {
    SimpleIcon,
    AlertCircle,
    BookOpen,
    FileText,
    Globe,
  },
  computed: {
    documentationUrl() {
      const docsVersion = this.installedVersionNotStable ? 'master' : 'latest'
      return `https://docs.lizardbyte.dev/projects/sunshine/${docsVersion}/`
    }
  }
}
</script>
