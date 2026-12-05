# Fast Camera Card — кратко по-русски

Карточка камеры для Home Assistant, которая показывает картинку **сразу**, а потом улучшает её:

1. **Снимок** — маленький свежий JPEG при каждом открытии.
2. **Sub-поток** — живое видео низкого разрешения, 1–2 с до первого кадра.
3. **HD** — только в развёрнутом/полноэкранном режиме; sub играет, пока HD не дал первый кадр.

## Самодостаточная, Frigate — по желанию
Нужна только сущность камеры — всё идёт через сам Home Assistant (дома, удалённо, по HTTPS).

```yaml
type: custom:fast-camera-card
entity: camera.driveway
```

## Варианты использования

| | Настройка | Что даёт | Что нужно |
|---|---|---|---|
| **1. Любая камера HA** | `entity:` (Reolink, ONVIF, RTSP…) | снимок → live → HD (WebRTC через go2rtc в HA), фото, картинка в картинке, качество (если есть пара `*_clear`/`*_main`) | только HA 2024.11+ |
| **2. Камера Frigate** (рекомендуется) | `entity:` камеры интеграции Frigate | всё из 1 **плюс** таймлайн и архив, события с клипами, зум/PTZ | интеграция Frigate |
| **2b. Камера Reolink** (без Frigate) | `entity:` камеры интеграции Reolink, `backend: reolink` | всё из 1 **плюс** таймлайн и архив с SD-карты / NVR, события (человек, машина…) с клипами, оптический зум | интеграция Reolink, запись на камере / NVR |
| **3. Любые потоки** | `sd:` / `hd:` (RTSP, имя потока go2rtc или сущность камеры), без сущности | live + HD, фото, качество; без таймлайна | интеграция Frigate (поток тянет go2rtc Frigate) |
| **4. Напрямую во Frigate** | `url: http://<frigate>:5000` | как 2, минуя HA | только доверенная локальная сеть — порт без авторизации, не рекомендуется |

### Как карточка ходит во Frigate
Сама карточка во Frigate не ходит и **логин/пароль Frigate не знает**: запросы идут в HA от имени того, кто открыл
дашборд, а интеграция Frigate пересылает их со своей учёткой. Используется: поток go2rtc (`/api/frigate/<inst>/mse/api/ws`,
подписанная ссылка), архив (`…/vod/…/index.m3u8`), `frigate/recordings/get` (таймлайн), `frigate/events/get` (события),
`…/notifications/<id>/…` (превью, снимки, клипы), `frigate/ptz/info` и сервис `frigate.ptz` (зум/PTZ). HD камеры Frigate
идёт по WebRTC через go2rtc самого HA, первый кадр — снимок `camera_proxy` сущности.

### Безопасное подключение интеграции Frigate
У Frigate два порта: **8971** — с авторизацией и ролями, **5000** — без авторизации, любой запрос = **admin**.
1. Во Frigate (Settings → Users) создать отдельного пользователя для HA с ролью **`viewer`**.
2. Интеграцию Frigate направить на `http://<frigate>:8971` с этим пользователем (режим *login*: интеграция сама
   логинится и обновляет JWT; постоянных API-токенов во Frigate нет).
3. Порт 5000 наружу (в локальную сеть) не публиковать.

Роли `viewer` хватает на всё, что использует карточка. Теряются только админские функции интеграции: ручные события
(`frigate.create_event` / `end_event`) и список лиц (в логе безвредная ошибка 403 на `/api/faces`).

### Источники SD / HD
`sd` — плитка, `hd` — развёрнуто / весь экран / принудительный HD. Каждый — одно из:
- `camera.xxx` — сущность камеры HA (WebRTC через go2rtc HA);
- имя потока из go2rtc Frigate, например `front_sub`;
- URL, например `rtsp://user:pass@IP:554/sub` (тянет go2rtc Frigate).

Если не указаны — подбираются сами (Frigate: `<камера>_sub` и сама камера; иначе сущность и её `*_clear` / `*_main`).
Старые `sub_stream`/`rtsp` = `sd`, `hd_entity`/`rtsp_hd` = `hd`.

### Движок записей (`backend`)
Откуда берутся записи, события и PTZ — всегда явно видно в `backend`:
- `frigate` — интеграция Frigate (таймлайн, события, PTZ, потоки go2rtc);
- `reolink` — интеграция Reolink (записи с SD-карты / NVR, события, оптический зум);
- `ha` — только живое видео (в `sd`/`hd` — только камеры);
- `auto` — `frigate` для камеры интеграции Frigate, `reolink` для камеры интеграции Reolink, иначе `ha`. Редактор всегда пишет `backend`.

### Блок `nvr:` — записи и события выбранного движка
Всё, что идёт из движка записей, лежит в одном блоке (при `backend: ha` он не используется; старый `frigate:` — то же самое):
```yaml
type: custom:fast-camera-card
entity: camera.front
backend: frigate
nvr:
  ptz: false            # без стрелок, оптический зум остаётся
  timeline: true        # таймлайн записей
  timeline_window: 3600
  archive_days: 0       # 0 = весь архив
  events: true          # галерея событий
  media_limit: 60
```
```yaml
type: custom:fast-camera-card
entity: camera.attic_fluent   # интеграция Reolink, без Frigate
backend: reolink
```
**Reolink** — что ожидать: архив проигрывается по файлам с SD-карты / NVR (Reolink пишет ролики по движению — в таймлайне
пропуски, тап в пропуск прыгает к следующему ролику); события — AI-метки роликов (человек, машина, животное…) без превью;
оптический зум — через сущность `number.*_zoom` камеры, стрелки PTZ пока нет. Всё идёт через media source HA
(`media_source/resolve_media`) — паролей камеры карточка не знает.

Без записей: `backend: ha` и камеры HA (RTSP можно добавить камерой через Generic Camera). Если карточке нужен Frigate,
а интеграции нет — на карточке так и написано. Имена потоков go2rtc и `rtsp://` в `sd`/`hd` работают только с Frigate.

### Все параметры
Все параметры (видео, записи и события, управление, дополнительно) есть в **визуальном редакторе**; в YAML остаётся только то,
что отличается от значений по умолчанию. Полный список с умолчаниями — в английском README. Под шумок ничего не решается:
автоматически выбираются только `backend: auto` и пустые `sd`/`hd`, и редактор показывает, во что они превратились.

Остальные параметры: [configuration.md](configuration.md).

## Что нужно установить

| Что | Для чего | Обязательно? | Установка |
|---|---|---|---|
| Home Assistant **2024.11+** | всё (встроенный WebRTC / go2rtc) | **обязательно** | — |
| [HACS](https://hacs.xyz/docs/use/download/download/) | установка и обновления карточки | **обязательно** (или вручную) | см. hacs.xyz |
| **Fast Camera Card** (этот репозиторий, HACS → Dashboard) | сама карточка | **обязательно** | [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=daimonkor&repository=fast-camera-card&category=plugin) |
| **Интеграция Frigate** (HACS → Integration) | `backend: frigate`: таймлайн, архив, события, PTZ, потоки go2rtc и `rtsp://` в `sd`/`hd` | обязательно **только для функций Frigate** | [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=blakeblackshear&repository=frigate-hass-integration&category=integration), затем [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=frigate) |
| **Аддон Frigate NVR** (или Frigate на другом хосте) | сам видеорегистратор, к которому ходит интеграция | обязательно **только для функций Frigate**, если Frigate не запущен где-то ещё | 1. [![Add add-on repository](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fblakeblackshear%2Ffrigate-hass-addons) 2. [![Install add-on](https://my.home-assistant.io/badges/supervisor_addon.svg)](https://my.home-assistant.io/redirect/supervisor_addon/?addon=ccab4aaf_frigate&repository_url=https%3A%2F%2Fgithub.com%2Fblakeblackshear%2Ffrigate-hass-addons) |
| **Интеграция Reolink** (встроена в HA) | `backend: reolink`: архив с SD-карты / NVR, события, зум, прожектор, сирена | обязательно **только для функций Reolink** | [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=reolink) |

Для обычных камер HA (`backend: ha`) ничего, кроме карточки, не нужно. Интеграцию Frigate подключай пользователем с ролью
*viewer* на порту 8971 (см. «Безопасное подключение интеграции Frigate» выше).

## Установка
[![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=daimonkor&repository=fast-camera-card&category=plugin) — или HACS → ⋮ → **Custom repositories** → `https://github.com/daimonkor/fast-camera-card`, тип **Dashboard** → установить, обновить страницу.

## Управление
- 🔦 — прожектор (с подтверждением поверх всего HA): у камеры интеграции Reolink находится сам; для камеры Frigate укажи `light: light.xxx_floodlight` (подойдёт любой `light` / `switch` / `input_boolean`). `light_confirm: false` — без подтверждения, `show_light: false` — спрятать кнопку. У диммируемого света в диалоге включения есть ползунок яркости, а тап по горящей 🔦 открывает его снова (`light_brightness: false` — без ползунка, `light_level: number.xxx` — с какой яркостью включать)
- 🚨 — сирена (тоже с подтверждением): у камеры интеграции Reolink находится сама (`siren.*` того же устройства); для камеры Frigate укажи `siren: siren.xxx_siren` (подойдёт любой `siren` / `switch` / `input_boolean`). `siren_duration: 10` — звучит 10 с (0 = пока не выключишь с карточки), `siren_confirm: false` — без подтверждения, `show_siren: false` — спрятать кнопку. Сирена Reolink не сообщает состояние, поэтому кнопка горит, пока карточка знает, что включила её. Громкость — ползунок в диалоге включения и сверху, пока сирена звучит (тап по горящей 🚨; ✕ на ползунке выключает): берётся `number.*volume*` того же устройства (у Reolink — громкость динамика) или громкость самой сирены; `siren_volume: number.xxx` — своя сущность, `false` — без ползунка
- 🎤 — разговор через динамик камеры (go2rtc, нужен **HTTPS**): тап — говорить, ещё тап — стоп; в красной плашке виден уровень микрофона, сверху ползунок громкости динамика. `talk: back_sub` — свой поток go2rtc или камера, `volume: number.xxx` — своя громкость, `show_talk: false` — спрятать кнопку
- ▣ — картинка в картинке: сразу, потом само переходит на HD (качество Авто / HD); меню ⋮ → Качество меняет и окно PiP. В Chrome / Edge / Firefox на компьютере при открытии дашборда по **HTTPS** — своё окно с кнопками **Авто / HD / SD** и звуком (по HTTP браузер такого окна не даёт). В приложении HA на Android — как раньше: весь экран → «Домой»
- тап — показать/скрыть кнопки (сами скрываются через 6 с); двойной тап — развернуть; тап снаружи или `Esc` — закрыть
- щипок / колесо / 1× 2× 4× — цифровой зум
- стрелки и 🔍 — PTZ (Frigate; зум — и Reolink)
- 🎞 — галерея событий (Frigate / Reolink), тап — клип
- открытые виды как плеер в телефоне: картинка сверху, кнопки и таймлайн в панели под ней, страница за окном затемнена и размыта; на телефоне вертикально развёрнутый вид — шторка снизу. Системное «Назад» (жест или кнопка) закрывает открытый вид
- щипок по плитке открывает попап в пропорциях кадра: весь кадр на максимальном размере, следующий щипок — зум
- таймлайн: цветные метки событий (человек, транспорт, животное, звук, движение); тап по метке — запись с 2 с до события и карточка события: снимок, время, тип, зона, длительность, имя / номер и описание от GenAI Frigate. Легенда под таймлайном — фильтр: тап скрывает / показывает тип (запоминается на устройстве)
- короткие ролики Reolink с SD-карты идут подряд без пауз: следующий грузится заранее, когда текущий скачан. Кнопка звука работает и для записи

Настройка потоков: [setup.md](setup.md). Проблемы: [troubleshooting.md](troubleshooting.md).
