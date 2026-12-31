<template>
  <Navbar></Navbar>
  <div id="content" class="container pb-5">
    <div class="my-4 text-center">
      <h1 class="mb-2">{{ $t('pin.pin_pairing') }} &amp; Access Control</h1>
      <p class="text-muted mb-0">
        Pair any Moonlight or awbeam device as Full Control or View-Only, with optional auto-expiring guest passes enforced at the host packet layer.
      </p>
    </div>

    <div class="row g-4 justify-content-center">
      <!-- Left: Pair New Device -->
      <div class="col-12 col-lg-5">
        <form class="form" id="form" @submit.prevent="registerDevice">
          <div class="card p-4 mb-3">
            <h2 class="h5 mb-3 d-flex align-items-center gap-2">
              <shield-check :size="18" class="icon"></shield-check>
              Approve Pairing Request
            </h2>

            <div class="input-group mt-2">
              <label for="pairing-input" class="visually-hidden">{{ $t('pin.select_pairing') }}</label>
              <span class="input-group-text">
                <user-round-search :size="18" class="icon"></user-round-search>
              </span>
              <select v-model="selectedPairingId" class="form-select" id="pairing-input" required>
                <option disabled value="">
                  {{ pendingPairings.length ? $t('pin.select_pairing') : $t('pin.no_pending_pairings') }}
                </option>
                <option v-for="pairing in pendingPairings" :key="pairing.id" :value="pairing.id">
                  {{ pairing.name || $t('pin.unknown_device') }} — {{ pairing.address || $t('pin.unknown_address') }}
                </option>
              </select>
              <button
                type="button"
                class="btn btn-outline-danger"
                :disabled="!selectedPairingId"
                :title="$t('pin.cancel_pairing')"
                @click="cancelSelectedPairing"
              >
                <x :size="18" class="icon"></x>
              </button>
            </div>

            <div class="input-group mt-3">
              <label for="pin-input" class="visually-hidden">{{ $t('navbar.pin') }}</label>
              <span class="input-group-text">
                <hash :size="18" class="icon"></hash>
              </span>
              <input v-model="pin" type="text" pattern="\d{4}" maxlength="4" inputmode="numeric" :placeholder="`${$t('navbar.pin')}`" id="pin-input" class="form-control" required />
            </div>

            <div class="input-group mt-3">
              <label for="name-input" class="visually-hidden">{{ $t('pin.device_name') }}</label>
              <span class="input-group-text">
                <monitor :size="18" class="icon"></monitor>
              </span>
              <input v-model="name" type="text" :placeholder="`${$t('pin.device_name')}`" id="name-input" class="form-control" required />
            </div>

            <!-- Access Role (Full Control vs View-Only) -->
            <div class="mt-3">
              <label class="form-label small text-uppercase text-muted mb-1">Access Mode</label>
              <div class="btn-group w-100" role="group" aria-label="Access Mode">
                <button
                  type="button"
                  id="role-control-btn"
                  class="btn btn-sm"
                  :class="pairInputAllowed ? 'btn-primary' : 'btn-outline-secondary'"
                  @click="pairInputAllowed = true"
                >
                  <keyboard :size="15" class="icon"></keyboard>
                  Full Control
                </button>
                <button
                  type="button"
                  id="role-view-btn"
                  class="btn btn-sm"
                  :class="!pairInputAllowed ? 'btn-warning' : 'btn-outline-secondary'"
                  @click="pairInputAllowed = false"
                >
                  <eye :size="15" class="icon"></eye>
                  View-Only
                </button>
              </div>
              <div class="form-text">
                {{ pairInputAllowed ? 'Allows keyboard, mouse, gamepad & touch input.' : 'Screen share only — all remote input packets are dropped by the host.' }}
              </div>
            </div>

            <!-- Guest Pass TTL -->
            <div class="mt-3 mb-4">
              <label for="ttl-select" class="form-label small text-uppercase text-muted mb-1">
                <clock :size="14" class="icon"></clock>
                Guest Pass Duration
              </label>
              <select id="ttl-select" v-model.number="pairTtlSeconds" class="form-select form-select-sm">
                <option :value="0">Permanent (My Device)</option>
                <option :value="900">15 minutes (Quick Support)</option>
                <option :value="3600">1 hour (Guest Session)</option>
                <option :value="14400">4 hours (Pairing / Co-op)</option>
                <option :value="86400">24 hours (Day Pass)</option>
              </select>
            </div>

            <button type="submit" class="btn btn-primary w-100">
              <forward :size="18" class="icon"></forward>
              {{ $t('pin.send') }}
            </button>
          </div>

          <div class="alert alert-warning small">
            <b>{{ $t('_common.warning') }}</b> {{ $t('pin.warning_msg') }}
          </div>
          <div v-if="status" :class="`alert alert-${status.type}`" role="alert">{{ status.message }}</div>
        </form>
      </div>

      <!-- Right: Paired Devices & Live Access Control -->
      <div class="col-12 col-lg-7">
        <div class="card p-4">
          <div class="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
            <div>
              <h2 class="h5 mb-0 d-flex align-items-center gap-2">
                <users :size="18" class="icon"></users>
                Paired Devices &amp; Live Permissions ({{ clients.length }})
              </h2>
              <small class="text-muted">Toggle View-Only &harr; Full Control live without disconnecting or re-pairing.</small>
            </div>
            <button type="button" class="btn btn-outline-secondary btn-sm" @click="loadClients">
              <refresh-cw :size="14" class="icon"></refresh-cw>
              Refresh
            </button>
          </div>

          <div v-if="clientNotice" :class="`alert alert-${clientNotice.type} py-2 small`" role="alert">
            {{ clientNotice.message }}
          </div>

          <div v-if="!clients.length" class="text-muted small py-3 text-center">
            No paired devices yet. Start a pairing request from awbeam or Moonlight on your laptop, phone, or friend's PC.
          </div>

          <div v-else class="d-flex flex-column gap-3">
            <div
              v-for="client in clients"
              :key="client.uuid"
              class="p-3 rounded border"
              :class="client.expired || !client.enabled ? 'border-secondary opacity-75' : (client.input_allowed ? 'border-info' : 'border-warning')"
              :data-client-uuid="client.uuid"
            >
              <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
                <div>
                  <div class="fw-semibold d-flex align-items-center gap-2 flex-wrap">
                    <span>{{ client.name || 'Unnamed Device' }}</span>
                    <span v-if="!client.enabled" class="badge text-bg-secondary">Paused</span>
                    <span v-else-if="client.expired" class="badge text-bg-danger">Expired</span>
                    <span v-else-if="client.input_allowed" class="badge text-bg-info">Full Control</span>
                    <span v-else class="badge text-bg-warning">View-Only</span>
                    <span class="badge text-bg-dark border border-secondary">{{ formatExpiry(client) }}</span>
                  </div>
                  <div class="small text-muted font-monospace mt-1">{{ client.uuid }}</div>
                </div>

                <div class="d-flex flex-wrap gap-1">
                  <button
                    type="button"
                    class="btn btn-sm"
                    :class="client.input_allowed ? 'btn-outline-warning' : 'btn-outline-info'"
                    :disabled="busyUuid === client.uuid"
                    :data-action="client.input_allowed ? 'demote-view' : 'grant-control'"
                    @click="toggleClientInput(client)"
                  >
                    <eye v-if="client.input_allowed" :size="14" class="icon"></eye>
                    <keyboard v-else :size="14" class="icon"></keyboard>
                    {{ client.input_allowed ? 'View-Only' : 'Allow Control' }}
                  </button>

                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    :disabled="busyUuid === client.uuid"
                    title="Grant 15-minute guest timer from now"
                    @click="setClientTtl(client, 900)"
                  >
                    15m
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    :disabled="busyUuid === client.uuid"
                    title="Grant 1-hour guest timer from now"
                    @click="setClientTtl(client, 3600)"
                  >
                    1h
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    :disabled="busyUuid === client.uuid"
                    title="Remove guest expiry timer (permanent)"
                    @click="setClientTtl(client, 0)"
                  >
                    ∞
                  </button>

                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    :disabled="busyUuid === client.uuid"
                    @click="toggleClientEnabled(client)"
                  >
                    {{ client.enabled ? 'Pause' : 'Resume' }}
                  </button>

                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger"
                    :disabled="busyUuid === client.uuid"
                    data-action="unpair"
                    @click="unpairClient(client)"
                  >
                    <trash-2 :size="14" class="icon"></trash-2>
                    Revoke
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
  import Navbar from './Navbar.vue'
  import { apiFetch } from './fetch_utils'
  import {
    Clock,
    Eye,
    Forward,
    Hash,
    Keyboard,
    Monitor,
    RefreshCw,
    ShieldCheck,
    Trash2,
    UserRoundSearch,
    Users,
    X,
  } from '@lucide/vue'

  export default {
    components: {
      Navbar,
      Clock,
      Eye,
      Forward,
      Hash,
      Keyboard,
      Monitor,
      RefreshCw,
      ShieldCheck,
      Trash2,
      UserRoundSearch,
      Users,
      X,
    },
    inject: ['i18n'],
    data() {
      return {
        busyUuid: '',
        clientNotice: null,
        clients: [],
        clientsTimer: null,
        name: '',
        pairInputAllowed: true,
        pairTtlSeconds: 0,
        pendingPairings: [],
        pin: '',
        refreshTimer: null,
        selectedPairingId: '',
        status: null,
      };
    },
    mounted() {
      this.loadPendingPairings();
      this.loadClients();
      this.refreshTimer = window.setInterval(() => this.loadPendingPairings(), 2000);
      this.clientsTimer = window.setInterval(() => this.loadClients(), 5000);
    },
    beforeUnmount() {
      window.clearInterval(this.refreshTimer);
      window.clearInterval(this.clientsTimer);
    },
    methods: {
      formatExpiry(client) {
        if (!client || !client.expires_at) {
          return 'Permanent';
        }
        const nowSec = Math.floor(Date.now() / 1000);
        const rem = typeof client.remaining_seconds === 'number'
          ? client.remaining_seconds
          : Math.max(0, client.expires_at - nowSec);
        if (client.expired || rem <= 0) {
          return 'Expired';
        }
        if (rem >= 3600) {
          const hrs = Math.floor(rem / 3600);
          const mins = Math.floor((rem % 3600) / 60);
          return `${hrs}h ${mins}m left`;
        }
        const mins = Math.max(1, Math.ceil(rem / 60));
        return `${mins}m left`;
      },

      async loadPendingPairings() {
        try {
          const response = await apiFetch('./api/pin', {method: 'GET'});
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }

          const body = await response.json();
          this.pendingPairings = body.pairings || [];
          if (!this.pendingPairings.some((pairing) => pairing.id === this.selectedPairingId)) {
            this.selectedPairingId = this.pendingPairings.length === 1 ? this.pendingPairings[0].id : '';
          }
        } catch (error) {
          console.error('Failed to load pending pairing requests', error);
          this.status = {type: 'danger', message: this.i18n.t('pin.load_failure')};
        }
      },

      async loadClients() {
        try {
          const response = await apiFetch('./api/clients/list', {method: 'GET'});
          if (!response.ok) {
            return;
          }
          const body = await response.json();
          const list = Array.isArray(body.named_certs) ? body.named_certs : [];
          this.clients = list
            .map((c) => ({
              ...c,
              enabled: c.enabled !== false,
              input_allowed: c.input_allowed !== false,
              expires_at: Number(c.expires_at || 0),
              expired: Boolean(c.expired),
            }))
            .sort((a, b) => (a.name || '').toLowerCase().localeCompare((b.name || '').toLowerCase()));
        } catch (error) {
          console.error('Failed to load paired clients', error);
        }
      },

      async registerDevice() {
        this.status = null;
        if (!this.selectedPairingId) {
          this.status = {type: 'danger', message: this.i18n.t('pin.select_pairing_required')};
          return;
        }

        const payload = {
          pairing_id: this.selectedPairingId,
          pin: this.pin,
          name: this.name,
          input_allowed: this.pairInputAllowed,
        };
        if (this.pairTtlSeconds > 0) {
          payload.ttl_seconds = this.pairTtlSeconds;
        }

        try {
          const response = await apiFetch('./api/pin', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          });
          const result = response.ok ? await response.json() : {status: false};
          if (result.status === true) {
            const roleLabel = this.pairInputAllowed ? 'Full Control' : 'View-Only';
            this.status = {type: 'success', message: `${this.i18n.t('pin.pair_success')} (${roleLabel})`};
            this.pin = '';
            this.name = '';
          } else {
            this.status = {type: 'danger', message: this.i18n.t('pin.pair_failure')};
          }
        } catch (error) {
          console.error('Failed to submit PIN pairing', error);
          this.status = {type: 'danger', message: this.i18n.t('pin.pair_failure')};
        }
        await Promise.all([this.loadPendingPairings(), this.loadClients()]);
      },

      async cancelSelectedPairing() {
        if (!this.selectedPairingId) {
          return;
        }

        try {
          const response = await apiFetch('./api/pin', {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({pairing_id: this.selectedPairingId}),
          });
          const result = response.ok ? await response.json() : {status: false};
          this.status = result.status === true
            ? {type: 'success', message: this.i18n.t('pin.cancel_success')}
            : {type: 'danger', message: this.i18n.t('pin.cancel_failure')};
        } catch (error) {
          console.error('Failed to cancel pairing', error);
          this.status = {type: 'danger', message: this.i18n.t('pin.cancel_failure')};
        }
        await this.loadPendingPairings();
      },

      async toggleClientInput(client) {
        const nextAllowed = !client.input_allowed;
        this.busyUuid = client.uuid;
        this.clientNotice = null;
        try {
          const response = await apiFetch('./api/clients/permissions', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              uuid: client.uuid,
              input_allowed: nextAllowed,
            }),
          });
          const result = response.ok ? await response.json() : {status: false};
          if (result.status === true) {
            this.clientNotice = {
              type: 'success',
              message: `${client.name || 'Device'} switched live to ${nextAllowed ? 'Full Control' : 'View-Only (input blocked)'}.`,
            };
          } else {
            this.clientNotice = {type: 'danger', message: 'Failed to update client permissions.'};
          }
          await this.loadClients();
        } catch (error) {
          console.error('Failed to update client permissions', error);
          this.clientNotice = {type: 'danger', message: 'Failed to update client permissions.'};
        } finally {
          this.busyUuid = '';
        }
      },

      async setClientTtl(client, ttlSeconds) {
        this.busyUuid = client.uuid;
        this.clientNotice = null;
        try {
          const response = await apiFetch('./api/clients/permissions', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              uuid: client.uuid,
              input_allowed: client.input_allowed,
              ttl_seconds: ttlSeconds,
            }),
          });
          const result = response.ok ? await response.json() : {status: false};
          if (result.status === true) {
            this.clientNotice = {
              type: 'success',
              message: ttlSeconds > 0
                ? `${client.name || 'Device'} guest pass set to ${Math.round(ttlSeconds / 60)}m.`
                : `${client.name || 'Device'} set to permanent access.`,
            };
          } else {
            this.clientNotice = {type: 'danger', message: 'Failed to update guest pass timer.'};
          }
          await this.loadClients();
        } catch (error) {
          console.error('Failed to update guest pass timer', error);
          this.clientNotice = {type: 'danger', message: 'Failed to update guest pass timer.'};
        } finally {
          this.busyUuid = '';
        }
      },

      async toggleClientEnabled(client) {
        this.busyUuid = client.uuid;
        this.clientNotice = null;
        try {
          const response = await apiFetch('./api/clients/update', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({uuid: client.uuid, enabled: !client.enabled}),
          });
          const result = response.ok ? await response.json() : {status: false};
          if (result.status !== true) {
            this.clientNotice = {type: 'danger', message: 'Failed to update client state.'};
          }
          await this.loadClients();
        } catch (error) {
          console.error('Failed to update client state', error);
          this.clientNotice = {type: 'danger', message: 'Failed to update client state.'};
        } finally {
          this.busyUuid = '';
        }
      },

      async unpairClient(client) {
        this.busyUuid = client.uuid;
        this.clientNotice = null;
        try {
          const response = await apiFetch('./api/clients/unpair', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({uuid: client.uuid}),
          });
          const result = response.ok ? await response.json() : {status: false};
          if (result.status === true) {
            this.clientNotice = {
              type: 'warning',
              message: `Revoked ${client.name || 'Device'} — certificate removed immediately.`,
            };
          } else {
            this.clientNotice = {type: 'danger', message: `Failed to revoke ${client.name || 'Device'}.`};
          }
          await this.loadClients();
        } catch (error) {
          console.error('Failed to revoke client', error);
          this.clientNotice = {type: 'danger', message: `Failed to revoke ${client.name || 'Device'}.`};
        } finally {
          this.busyUuid = '';
        }
      },
    }
  }
</script>
