# 메인 페이지 이미지 priority 정리 — LCP 측정 (2026-12-01)

- 변경 전 코드: `1d86e3f` / 변경 후 코드: `7e70a43` (브랜치 `perf/priority-lcp`)
- 변경 범위: next/image `priority`/`preload`만. 이미지 포맷·폰트·캐싱·데이터 페칭은 건드리지 않음.

## 측정 조건 (전후 동일)

- `next build && next start` 프로덕션 서버, Next.js 16.1.6, `.env.local`의 실제 Supabase 사용
- Lighthouse **13.6.0** (`npx -y lighthouse@13.6.0`으로 버전 고정), Chrome headless, 로컬 Windows 11
- 모바일: 기본 preset (simulated throttling, RTT 150ms, 1.47Mbps 다운로드, CPU 4x)
- 데스크톱: `--preset=desktop`
- 모바일/데스크톱을 번갈아 5회씩 실행. 실행 전 `curl`로 HTML 워밍업 3회
- **URL은 `http://localhost:3100`**: 3000번 포트의 `[::1]`을 다른 로컬 서버(Docusaurus)가 쓰고 있어서
  `localhost:3000`으로 측정하면 그 서버가 측정됨. 전후 모두 3100으로 측정함
- 이미지 최적화 캐시(`.next/cache/images`)는 전후 모두 비운 상태에서 시작함(첫 빌드와 같은 조건)
- 스크립트: [`scripts/measure.sh`](scripts/measure.sh), [`scripts/parse.js`](scripts/parse.js)
- 원본 리포트: `before/`, `after/`의 `{mobile,desktop}-{1..5}.report.{json,html}`, 추출값은 `*/summary.json`

## 결과

LCP = `audits["largest-contentful-paint"].numericValue` (ms, 반올림 없음)

| | 변경 전 중앙값 | 변경 후 중앙값 | 변경 전 5회 원본 값 | 변경 후 5회 원본 값 |
|---|---|---|---|---|
| 모바일 LCP | 7599.5201 | 7593.3638 | 8016.815999999999, 7599.5201, 7741.4755000000005, 6688.395, 7451.137999999999 | 8340.556199999999, 6065.242, 7596.2235, 7593.3638, 7461.1877 |
| 데스크톱 LCP | 1461.1496000000002 | 1444.2042000000001 | 1461.1496000000002, 1454.9089, 1462.5296, 1423.5164999999997, 1478.4582 | 1508.9856999999997, 1470.8755, 1443.286, 1404.8454000000002, 1444.2042000000001 |

**차이는 모바일 −6.2ms, 데스크톱 −16.9ms로 실행 간 편차(모바일 6065~8341ms) 안에 있다. priority 정리로 LCP가 개선됐다고 말할 수 없다.**

## LCP 요소

| | 변경 전 | 변경 후 |
|---|---|---|
| 모바일 | 첫 섹션(인기) **1번째** 카드 썸네일 `[노션 총 데이터베이스] 파일 정리 Page DB` (4/5회). 4회차만 `banner` — 이 회차는 서버 응답이 16,130ms인 이상치 | 첫 섹션 1번째 카드 (5/5회) |
| 데스크톱 | 첫 섹션 **2번째** 카드 썸네일 `[데일리 플래너] DAILY DIARY DB` (5/5회, left=487px) | 첫 섹션 2번째 카드 (5/5회) |

모바일(1열)과 데스크톱(3열)의 LCP 요소가 다르다. 데스크톱은 첫 줄 카드 3장의 크기가 같아서, 먼저 그려진 카드가 LCP로 잡힌다.
그래서 첫 섹션의 1·2번째 카드에만 preload를 남겼다.

## LCP 구간별 시간 (모바일)

`lcp-breakdown-insight` 기준. **이 값은 throttling이 적용되지 않은 실제 trace에서 측정한 값이다**(4구간 합 = observed LCP).
위의 LCP(7.6s)는 Lighthouse가 throttling을 시뮬레이션한 값이라, 이 구간들을 더해도 7.6s가 되지 않는다.

| 회차 | 전: TTFB / 로드 지연 / 로드 시간 / 렌더 지연 (observed LCP) | 후: TTFB / 로드 지연 / 로드 시간 / 렌더 지연 (observed LCP) |
|---|---|---|
| 1 | 623.5 / 164.8 / 3596.2 / 76.3 (4461) | 139.6 / 83.2 / 1481.5 / 90.5 (1795) |
| 2 | 164.9 / 63.9 / 32.7 / 459.5 (721) | 330.4 / 45.3 / 214.2 / 1457.8 (2048) |
| 3 | 146.4 / 30.4 / 32.0 / 336.2 (545) | 160.9 / 22.5 / 30.5 / 329.8 (544) |
| 4 | 16157.6 / 710.3 / 215.9 / 1071.9 (18156) | 112.5 / 15.5 / 18.9 / 261.5 (408) |
| 5 | 591.4 / 63.9 / 310.0 / 932.5 (1898) | 143.3 / 43.2 / 58.3 / 552.6 (797) |
| 중앙값 | 591.4 / 63.9 / 215.9 / 459.5 (1898) | 143.3 / 43.2 / 58.3 / 329.8 (797) |

(표의 구간 값은 소수 첫째 자리까지 표시. 원본 정밀도 값은 `before/summary.json`, `after/summary.json`에 있다.)

- 1회차 로드 시간(전 3596ms, 후 1482ms)이 큰 것은 `/_next/image`의 첫 최적화(캐시 미스) 때문으로 보인다. 두 경우 모두 캐시를 비운 상태에서 시작했다.
- TTFB: 대부분의 회차는 100~600ms. 변경 전 4회차는 서버 응답 16,130ms인 이상치(Supabase 응답 지연으로 추정).
  측정 환경이 로컬이라 TTFB가 작게 나왔고, **이 측정에서 모바일 LCP 7.6s의 주된 원인은 TTFB가 아니다.**

## 변경 내용

| 파일 | 변경 |
|---|---|
| `components/(main)/HomeVisual.tsx` | 배너의 `priority` 제거 (LCP 요소 아님) |
| `components/(main)/TemplatePreview.tsx` | `isFirstSection` prop 추가, `preload={isFirstSection && index < 2}` 전달 |
| `app/(main)/page.tsx` | 인기 섹션에 `isFirstSection` 전달 |
| `components/common/TemplateCard.tsx` | `priority={index < 3}` → `preload={preload ?? index < 3}`. `preload` prop을 넘기지 않으면 기존 동작이 그대로라 `/templates`, `/like`, 검색, 업로드 페이지에는 영향 없음 |

HTML에서 확인한 차이:
- preload `<link as="image">`: 4개(배너 + 고유 썸네일 3장) → 2개(첫 섹션 1·2번째 썸네일)
- eager `<img>`: 7개 전부 → 2개, 나머지 5개는 `loading="lazy"`
- 원래 "썸네일 9장이 전부 priority"였어야 하지만, 현재 데이터에는 템플릿이 3개뿐이라 섹션마다 같은 3장이 반복된다(인기 3 + 개인 3 + 학업 1 = 썸네일 `<img>` 7개).
  같은 이미지의 preload는 React가 중복 제거하므로 실제 preload 썸네일은 3장이었다.

### `priority` → `preload`

- 설치된 `next@16.1.6`의 `dist/shared/lib/get-img-props.d.ts`에 `priority`가 `@deprecated Use \`preload\` prop instead.`로 표시되어 있다.
- `get-img-props.js`에서 두 prop은 런타임 동작이 같다(`isLazy = !priority && !preload && ...`, `meta.preload = preload || priority`). 그래서 이 교체 자체는 측정 결과에 영향을 주지 않는다.
- `priority`를 써도 `next build` 경고는 나지 않았다(JSDoc의 deprecation 표시만 있음). 변경 후 빌드도 경고 없음.
- 참고: 두 prop 모두 `fetchpriority="high"`를 붙이지 **않는다**. 그래서 preload한 이미지도 요청 우선순위가 Low다.
  Lighthouse `lcp-discovery-insight`가 "fetchpriority=high should be applied"를 지적한다.

## 모바일 LCP가 4s 아래로 내려가지 않은 이유 (추정, 수정하지 않음)

1. **폰트 preload가 대역폭을 차지한다 (가장 큰 원인으로 추정).** `app/layout.tsx`의 `next/font/local` 폰트 3개
   (NanumHumanRegular 340KB, NanumHumanBold 342KB, Montserrat 202KB, 합계 약 884KB)가 기본값 `preload: true`로 **High** 우선순위 요청이 된다.
   페이지 전체 전송량 약 1.2MB 중 72%다. 시뮬레이션 대역폭 1.47Mbps(약 184KB/s)에서는 폰트만으로 약 4.8s가 걸린다.
   LCP 썸네일은 약 18KB에 **Low** 우선순위라 폰트 뒤로 밀린다. FCP는 1.2s인데 LCP가 7.6s인 이유가 이것과 맞아떨어진다.
   이미지 preload를 4개에서 2개로 줄여도 **받는 이미지 바이트는 그대로다**. 3회차 리포트 기준으로 전후 모두 같은 이미지 4장을 받는다
   (모바일 56.4KB, 데스크톱 46.6KB). lazy로 바뀐 이미지도 뷰포트 안이나 근처에 있어서 결국 로드되기 때문이다.
   달라진 것은 요청 순서뿐이다(변경 후에는 배너가 첫 썸네일 2장 뒤로 감). 이미지 전체가 전송량의 5% 미만이라 LCP에 영향이 거의 없다.
2. **LCP 이미지에 `fetchpriority=high`가 없다.** 위 1번과 겹쳐 이미지가 폰트 뒤로 밀린다.
3. **TTFB**: `cookies()` 때문에 매번 동적으로 렌더링되고, Supabase 조회 3개가 끝나야 HTML이 나간다. 로컬 측정에서는 대부분 100~600ms라 주된 병목이 아니었다.
   다만 16s짜리 이상치가 한 번 나왔다. 실제 배포 환경(서버 리전 ↔ Supabase 리전 거리, 콜드 스타트)에서는 TTFB가 더 클 수 있다.
   이번 로컬 측정으로는 판단할 수 없다.
4. JS 약 250KB, TBT 280ms, 메인 스레드 작업 2.3s(CPU 4x)도 렌더 지연에 일부 영향을 준다.

## 이력서 수치와의 관계

이번 측정(로컬, Lighthouse 13.6.0)은 이력서의 "모바일 18.2s → 6.6s, 데스크톱 3.0s → 1.1s"와 측정 환경이 다르다(측정 대상 URL·Lighthouse 버전·네트워크·기기가 기록되어 있지 않음).
그래서 수치를 직접 비교할 수 없다. 이번 측정에서 확인된 것은 다음과 같다.
**priority를 LCP 요소로 한정해도 LCP 수치는 노이즈 범위 안에서만 움직였고, 현재 모바일 LCP는 약 7.6s다.**

---

# 2단계 이후 기록

## 커스텀 폰트 제거 (`24cfdb6`) — 2026-12-02 측정

- 변경: NanumHuman(Regular/Bold)과 Montserrat 제거, 본문은 시스템 폰트, 로고는 `public/logo.svg`
- 측정 조건: 위와 같음. 단, `scripts/measure.sh`에 **리포트가 생성되지 않은 실행만 최대 2회 재시도**하는 로직을 추가했다.
  첫 시도에서 Lighthouse `PROTOCOL_TIMEOUT`으로 리포트가 하나도 남지 않았기 때문이다. 다시 측정할 때는 재시도가 한 번도 일어나지 않았다.
- 결과: `font-removed/`

| | 이전(`7e70a43`) 중앙값 | 폰트 제거 후 중앙값 | 5회 원본 값 |
|---|---|---|---|
| 모바일 LCP | 7593.3638 | 3165.2015 | 3825.374599999999, 3075.011875, 3234.374500000001, 3146.37155, 3165.2015 |
| 데스크톱 LCP | 1444.2042000000001 | 699.6301250000001 | 629.242, 668.07475, 949.3704, 699.6301250000001, 736.6175000000001 |

- LCP 요소는 변하지 않았다(모바일: 첫 섹션 1번째 카드, 데스크톱: 2번째 카드).
- 모바일 LCP 구간별 시간 중앙값(throttling 없는 실측): TTFB 153.0 / 로드 지연 28.0 / 로드 시간 31.7 / 렌더 지연 193.0ms
- 전송량(mobile-3 기준): 약 1.2MB → 337.5KB. 이 중 Script가 231.2KB, Image가 56.4KB다.
