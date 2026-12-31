import { mount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../src_assets/common/assets/web/Navbar.vue', () => ({
  default: { template: '<div />' },
}))

const mockApiFetch = vi.fn()
vi.mock('../../src_assets/common/assets/web/fetch_utils', () => ({
  apiFetch: (...args) => mockApiFetch(...args),
}))

import Pin from '../../src_assets/common/assets/web/Pin.vue'

afterEach(() => {
  mockApiFetch.mockReset()
  vi.useRealTimers()
})

describe('Pin.vue — Pair & Live Access Control', () => {
  it('pairs a guest in View-Only mode with a 15-minute TTL and switches permissions live', async () => {
    let clients = [
      {
        uuid: 'client-1',
        name: 'Laptop',
        enabled: true,
        input_allowed: true,
        expires_at: 0,
        expired: false,
        remaining_seconds: 0,
      },
    ]

    mockApiFetch.mockImplementation(async (url, opts = {}) => {
      const method = (opts.method || 'GET').toUpperCase()
      if (url === './api/pin' && method === 'GET') {
        return {
          ok: true,
          json: async () => ({
            pairings: [{ id: '0123456789abcdef0123456789abcdef', name: 'Guest Phone', address: '100.64.0.7' }],
          }),
        }
      }
      if (url === './api/pin' && method === 'POST') {
        const body = JSON.parse(opts.body)
        expect(body.input_allowed).toBe(false)
        expect(body.ttl_seconds).toBe(900)
        clients.push({
          uuid: 'guest-1',
          name: body.name,
          enabled: true,
          input_allowed: false,
          expires_at: Math.floor(Date.now() / 1000) + 900,
          expired: false,
          remaining_seconds: 900,
        })
        return { ok: true, json: async () => ({ status: true, input_allowed: false }) }
      }
      if (url === './api/clients/list' && method === 'GET') {
        return { ok: true, json: async () => ({ status: true, named_certs: clients }) }
      }
      if (url === './api/clients/permissions' && method === 'POST') {
        const body = JSON.parse(opts.body)
        const target = clients.find((c) => c.uuid === body.uuid)
        if (target) {
          target.input_allowed = body.input_allowed
          if (typeof body.expires_at === 'number') {
            target.expires_at = body.expires_at
            target.remaining_seconds = body.expires_at > 0 ? 900 : 0
          } else if (typeof body.ttl_seconds === 'number') {
            target.expires_at = body.ttl_seconds > 0 ? Math.floor(Date.now() / 1000) + body.ttl_seconds : 0
            target.remaining_seconds = body.ttl_seconds
          }
        }
        return { ok: true, json: async () => ({ status: true, ...body }) }
      }
      if (url === './api/clients/unpair' && method === 'POST') {
        const body = JSON.parse(opts.body)
        clients = clients.filter((c) => c.uuid !== body.uuid)
        return { ok: true, json: async () => ({ status: true }) }
      }
      throw new Error(`Unexpected apiFetch: ${method} ${url}`)
    })

    const wrapper = mount(Pin, {
      global: {
        provide: { i18n: { t: (k) => k } },
        mocks: { $t: (k) => k },
      },
    })
    await flushPromises()

    // Select View-Only + 15m TTL and submit PIN
    await wrapper.get('#role-view-btn').trigger('click')
    await wrapper.get('#ttl-select').setValue('900')
    await wrapper.get('#pin-input').setValue('4321')
    await wrapper.get('#name-input').setValue('Support Guest')
    await wrapper.get('form').trigger('submit.prevent')
    await flushPromises()

    expect(wrapper.text()).toContain('Support Guest')
    expect(wrapper.text()).toContain('View-Only')

    // Demote Laptop live to View-Only without disconnecting
    const laptopCard = wrapper.get('[data-client-uuid="client-1"]')
    await laptopCard.get('[data-action="demote-view"]').trigger('click')
    await flushPromises()

    expect(mockApiFetch).toHaveBeenCalledWith(
      './api/clients/permissions',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ uuid: 'client-1', input_allowed: false }),
      }),
    )
    expect(wrapper.text()).toContain('switched live to View-Only')

    // Extend Laptop timer via server-side ttl_seconds (immune to browser clock skew)
    const ttl15Btn = laptopCard.findAll('button').find((b) => b.text().trim() === '15m')
    await ttl15Btn.trigger('click')
    await flushPromises()

    expect(mockApiFetch).toHaveBeenCalledWith(
      './api/clients/permissions',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ uuid: 'client-1', input_allowed: false, ttl_seconds: 900 }),
      }),
    )
    expect(wrapper.text()).toContain('guest pass set to 15m')

    // Revoke Support Guest
    const guestCard = wrapper.get('[data-client-uuid="guest-1"]')
    await guestCard.get('[data-action="unpair"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-client-uuid="guest-1"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('surfaces a danger notice instead of false revocation when unpair fails', async () => {
    const clients = [
      {
        uuid: 'client-err',
        name: 'Locked Host',
        enabled: true,
        input_allowed: true,
        expires_at: 0,
        expired: false,
        remaining_seconds: 0,
      },
    ]

    mockApiFetch.mockImplementation(async (url, opts = {}) => {
      const method = (opts.method || 'GET').toUpperCase()
      if (url === './api/pin' && method === 'GET') {
        return { ok: true, json: async () => ({ pairings: [] }) }
      }
      if (url === './api/clients/list' && method === 'GET') {
        return { ok: true, json: async () => ({ status: true, named_certs: clients }) }
      }
      if (url === './api/clients/unpair' && method === 'POST') {
        return { ok: false, status: 500, json: async () => ({ status: false }) }
      }
      throw new Error(`Unexpected apiFetch: ${method} ${url}`)
    })

    const wrapper = mount(Pin, {
      global: {
        provide: { i18n: { t: (k) => k } },
        mocks: { $t: (k) => k },
      },
    })
    await flushPromises()

    await wrapper.get('[data-client-uuid="client-err"] [data-action="unpair"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Failed to revoke Locked Host')
    expect(wrapper.text()).not.toContain('certificate removed immediately')
    wrapper.unmount()
  })
})
