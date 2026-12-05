import http from 'k6/http'
import { check, sleep } from 'k6'
import { Counter } from 'k6/metrics'

const rateLimited = new Counter('rate_limited_responses')
const BASE_URL = (__ENV.BASE_URL || '').trim().replace(/\/+$/, '')
const VUS = Number(__ENV.VUS || 150)

let tokens
try {
  tokens = JSON.parse(__ENV.JWT_POOL || '[]')
} catch (_) {
  throw new Error('JWT_POOL phải là JSON array, ví dụ ["token1","token2",...]')
}

if (!BASE_URL || !/^https?:\/\//i.test(BASE_URL)) {
  throw new Error('Đặt BASE_URL thành URL backend, ví dụ http://localhost:8080')
}
if (!Number.isInteger(VUS) || VUS < 1) {
  throw new Error('VUS phải là số nguyên dương, ví dụ 1 hoặc 150')
}
if (!Array.isArray(tokens) || tokens.length < VUS || tokens.some((token) => typeof token !== 'string' || !token.trim())) {
  throw new Error(`Cần ít nhất ${VUS} JWT hợp lệ trong JWT_POOL. Bài 150 VU cần token từ 150 tài khoản MEMBER riêng biệt; mỗi tài khoản bị giới hạn 50 request/phút.`)
}

const stages = VUS === 1
  ? [
      { duration: '5s', target: 1 },
      { duration: '20s', target: 1 },
      { duration: '5s', target: 0 },
    ]
  : [
      { duration: '30s', target: VUS },
      { duration: '2m', target: VUS },
      { duration: '30s', target: 0 },
    ]

export const options = {
  scenarios: {
    pts_load: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages,
      gracefulRampDown: '5s',
    },
  },
  thresholds: {
    'http_req_duration{endpoint:pts}': ['p(95)<500'],
    'http_req_failed{endpoint:pts}': ['rate<0.01'],
    rate_limited_responses: ['count==0'],
  },
}

export default function () {
  // Each VU gets its own member JWT. A 1.5s pause keeps each account below
  // the backend's 50 requests/minute fixed-window limit.
  const token = tokens[__VU - 1]
  const response = http.get(`${BASE_URL}/api/pts?specialty=Yoga`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    tags: { endpoint: 'pts' },
  })

  if (response.status === 429) rateLimited.add(1)
  check(response, {
    'GET /api/pts returns 200': (r) => r.status === 200,
  })
  sleep(1.5)
}
