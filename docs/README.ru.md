# Fast Camera Card

Карточка камеры для Home Assistant, которая показывает картинку **сразу**, а потом улучшает её:

1. **Снимок** — маленький свежий JPEG в момент открытия.
2. **Живое видео** — sub-поток низкого разрешения, первый кадр за 1–2 с.
3. **HD** — основной поток, только когда карточку развернули или открыли на весь экран. Живое видео играет, пока HD не дал кадр, поэтому чёрного экрана не бывает.

Всё идёт через сам Home Assistant: работает дома, удалённо и по HTTPS. Нужна только сущность камеры.
Frigate и интеграция Reolink — по желанию: с ними появляются записи, таймлайн и события.

English: [README.md](../README.md)

## Содержание

- [Быстрый старт](#быстрый-старт)
- [Что умеет](#что-умеет)
- [Какой вариант выбрать](#какой-вариант-выбрать)
- [Кнопки на картинке (`controls:`)](#кнопки-на-картинке-controls)
- [Все параметры](#все-параметры)
- [Frigate: как карточка к нему ходит и как подключить безопасно](#frigate-как-карточка-к-нему-ходит-и-как-подключить-безопасно)

## Быстрый старт

1. Установить через HACS: [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=daimonkor&repository=fast-camera-card&category=plugin)
   (или HACS → ⋮ → **Custom repositories** → `https://github.com/daimonkor/fast-camera-card`, тип **Dashboard**), потом обновить страницу.
   Без HACS: положить `fast-camera-card.js` в `config/www/` и добавить ресурс дашборда `/local/fast-camera-card.js` (*JavaScript module*).
2. Добавить карточку:

   ```yaml
   type: custom:fast-camera-card
   entity: camera.driveway
   ```

3. Открыть карточку в **визуальном редакторе**. Там все параметры по разделам, и видно, что выбралось автоматически.
   В YAML остаётся только то, что вы поменяли.

Нужен Home Assistant **2024.11** или новее.

## Что умеет

**Видео**
- Снимок → живое видео → HD; само переподключается, когда вкладка вернулась или поток завис; экран «Нет сигнала» с кнопкой «Повторить».
- HD по WebRTC через Home Assistant (около 1 с), если не вышло — сам переходит на MSE / HLS.
- **Качество** в меню ⋮: Авто (на плитке живое видео, развёрнуто — HD, на медленной сети — SD), HD или SD. Запоминается для каждой камеры на устройстве.
- Цифровой зум 1× / 2× / 4×, щипок, колесо мыши, перетаскивание. Щипок как в приложениях камер (Reolink): картинка держится под пальцами, двумя пальцами можно двигать во время зума, на краях пружинит, после свайпа докатывается, двойной тап по увеличенной картинке возвращает 1×. Щипок по плитке открывает попап-плеер поверх страницы (весь кадр), следующий щипок зумит; картинка в нём с чёрными полями, и зум сначала заполняет поля, как в приложении Reolink.
- **Сохранить фото** текущего кадра в полном разрешении, файл `Camera_ГГГГ-ММ-ДД_ЧЧ-ММ-СС.jpg`.
- **Картинка в картинке**. На дашборде по HTTPS в Chrome / Edge / Firefox на компьютере — своё окно: Авто / HD / SD, звук, микрофон, кнопки из `controls:` (прожектор, сирена… — с подтверждением нажимаются дважды) и фото. При открытии звук не выключается. По обычному http браузеры дают только своё голое окно с видео. В Chrome на Android в окне есть пауза (останавливает поток, трафик не идёт) и микрофон. В приложении Home Assistant мини-окно показывает состояние звука и качество; добавить туда кнопки со страницы приложение не даёт.
- **Полный экран на телефоне** — кнопки не заходят под вырез камеры (портрет и альбом).
- **Приложение Home Assistant на macOS / iOS**: в его встроенном браузере нет MediaSource / WebRTC, поэтому живое видео там идёт через HLS от HA (для камер HA; карточка только с именем потока go2rtc там не покажет видео).
- Звук вкл / выкл.

**Открытые виды**
- Тап — показать / скрыть кнопки. Двойной тап — развернуть. Тап снаружи или `Esc` — закрыть.
- Развёрнутый и полноэкранный вид как плеер в телефоне: картинка сверху, кнопки и таймлайн под ней, страница за окном затемнена.
  На телефоне вертикально развёрнутый вид — шторка снизу; повернул телефон — весь экран. Системное «Назад» закрывает вид.

**Записи** (с Frigate или интеграцией Reolink)
- **Таймлайн** в открытых видах: тянуть назад во времени, ⟲10 / ⟳10 с, скорость 1–8×, щипком масштаб от 10 минут до 4 дней, выбор любого дня архива, LIVE — назад к живому.
- Цветные **метки событий** (человек, транспорт, животное, звук, движение). Тап — запись с 2 с до события и карточка события: снимок, время, зона, длительность, имя или номер, описание от GenAI Frigate.
  Легенда под таймлайном — фильтр.
- **Галерея событий** в меню ⋮, тап — клип.
- **PTZ** стрелки и оптический зум (Frigate); оптический зум у камер Reolink.

**Кнопки** для прожектора, сирены, двустороннего звука (говорить через динамик камеры) или любой другой сущности HA, например ворот или замка.
См. [Кнопки на картинке](#кнопки-на-картинке-controls).

Язык интерфейса — как в Home Assistant (русский, английский).

## Какой вариант выбрать

| Вариант | Что даёт | Что нужно |
|---|---|---|
| **Любая камера HA** (Reolink, ONVIF, generic…) | живое видео, HD, фото, картинка в картинке, переключение качества, если у камеры есть пара main / sub (`*_clear` / `*_main`) | больше ничего |
| **Камера Frigate** — рекомендуется, если есть Frigate | всё из первой строки **плюс** таймлайн, записи, события с клипами, PTZ | [интеграция Frigate](https://github.com/blakeblackshear/frigate-hass-integration) |
| **Камера Reolink** без Frigate | всё из первой строки **плюс** таймлайн и записи с SD-карты / NVR, события с клипами, оптический зум | интеграция Reolink (встроена в HA) |
| **Просто потоки**, без сущности | живое видео и HD по RTSP-ссылкам или именам потоков go2rtc, фото, качество | интеграция Frigate (поток тянет её go2rtc) |

Откуда берутся записи, задаёт `backend`: `frigate`, `reolink`, `ha` (только живое видео) или `auto`
(Frigate для камеры Frigate, Reolink для камеры Reolink, иначе `ha`). Редактор всегда пишет его явно.
Настройки записей лежат в одном блоке `nvr:`.

```yaml
# камера Frigate
type: custom:fast-camera-card
entity: camera.front
backend: frigate
nvr:
  ptz: false              # без стрелок, оптический зум остаётся
  timeline_window: 21600  # таймлайн открывается на последних 6 часах
```

```yaml
# камера Reolink без Frigate
type: custom:fast-camera-card
entity: camera.attic_fluent
backend: reolink
```

```yaml
# два потока без сущности (нужна интеграция Frigate)
type: custom:fast-camera-card
title: Гараж
sd: rtsp://user:pass@192.168.1.30:554/h264Preview_01_sub
hd: rtsp://user:pass@192.168.1.30:554/h264Preview_01_main
```

**Про записи Reolink.** Камера пишет ролики по движению, поэтому в таймлайне есть пропуски; тап в пропуск прыгает к следующему ролику,
короткие ролики идут подряд без пауз. События — AI-метки роликов (человек, машина, животное…) без превью. Оптический зум — через
сущность `number.*_zoom` камеры; стрелок PTZ пока нет. Карточка ходит через media source HA и пароля камеры не знает.

**Без записей** — `backend: ha` и камеры HA. RTSP-камеру можно добавить в HA через интеграцию Generic Camera.
Если карточке нужен Frigate, а интеграции нет, карточка так и напишет.

**Что установить**

| Что | Для чего | Установка |
|---|---|---|
| Home Assistant 2024.11+ | всё | — |
| [HACS](https://hacs.xyz/docs/use/download/download/) | установка и обновления карточки (или вручную) | см. hacs.xyz |
| Fast Camera Card | сама карточка | [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=daimonkor&repository=fast-camera-card&category=plugin) |
| Интеграция Frigate | `backend: frigate`, имена потоков go2rtc и `rtsp://` в `sd` / `hd` | [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=blakeblackshear&repository=frigate-hass-integration&category=integration), затем [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=frigate) |
| Аддон Frigate NVR (или Frigate на другом хосте) | сам регистратор, к которому ходит интеграция | [![Add add-on repository](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fblakeblackshear%2Ffrigate-hass-addons) [![Install add-on](https://my.home-assistant.io/badges/supervisor_addon.svg)](https://my.home-assistant.io/redirect/supervisor_addon/?addon=ccab4aaf_frigate&repository_url=https%3A%2F%2Fgithub.com%2Fblakeblackshear%2Ffrigate-hass-addons) |
| Интеграция Reolink | `backend: reolink` | [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=reolink) |

С Frigate назовите потоки в его конфиге go2rtc `<камера>` (HD) и `<камера>_sub` (плитка) — см. [setup.md](setup.md).

## Кнопки на картинке (`controls:`)

`controls:` — список кнопок в том порядке, в каком они стоят. Что не влезло в один ряд, уходит в меню ⋮, начиная с конца списка.
**Нет `controls:` — нет кнопок.** Сама карточка сущности не ищет.

Проще всего через визуальный редактор, раздел **Кнопки**: добавить кнопку, выбрать пресет или сущность. В выпадающих списках все
сущности нужного типа: сначала с устройства камеры, потом из её помещения, потом остальные.

```yaml
controls:
  - preset: talk                     # 🎤 двусторонний звук
    source: card                     # поток этой карточки; или имя потока go2rtc / camera.xxx
    level: number.front_volume       # ползунок громкости динамика во время разговора
  - preset: light                    # 🔦 прожектор
    entity: light.front_floodlight
    level: self                      # ползунок яркости
    level_from: number.front_floodlight_turn_on_brightness   # необязательно: яркость, которую показать до включения
  - preset: siren                    # 🚨
    entity: siren.front_siren
    level: number.front_volume       # ползунок громкости
    duration: 10                     # секунды; 0 = пока не выключишь
  - entity: lock.gate                # любая сущность
    icon: mdi:gate-open
    confirm: on                      # спрашивать только перед открытием
  - entity: script.open_gate
    name: Ворота
  - entity: cover.garage
    level: self                      # ползунок положения
    place: menu                      # всегда в ⋮
```

| Ключ | Что делает |
|---|---|
| `preset` | `light`, `siren` или `talk`: иконка, цвет и спрашивать ли перед включением. Можно строкой: `- light` — пресет, `- switch.porch` — сущность |
| `entity` | чем управлять: `light`, `switch`, `input_boolean`, `siren`, `fan`, `cover`, `valve`, `lock`, `button`, `input_button`, `script`, `scene`, `automation`, `number`, `input_number`, `media_player` |
| `source` | только для talk: `card` (поток карточки), имя потока go2rtc (Frigate) или `camera.xxx` |
| `action` | `toggle` (по умолчанию для того, что включается и выключается), `on` (только включить / открыть), `press` (по умолчанию для кнопок, скриптов, сцен, автоматизаций), `hold` (включено, пока держишь). `number` и `media_player` открывают ползунок |
| `level` | ползунок: `self` (своя яркость, громкость, скорость или положение) или другой `number` / `input_number` / `media_player` |
| `confirm` | `true` (спрашивать всегда), `false` (никогда), `on` (только перед включением). Прожектор и сирена спрашивают по умолчанию |
| `duration` | секунды; передаётся в сервис, если он умеет (сирена), иначе карточка выключит сама |
| `data` | дополнительные данные сервиса (`tone`, `code`, переменные скрипта…) |
| `name`, `icon`, `icon_off`, `color` | как выглядит кнопка |
| `place` | `bar` (по умолчанию) или `menu` |

Двусторонний звук работает только на дашборде по **HTTPS** и с камерой, у которой в go2rtc есть обратный аудиоканал. Тап — говорить, ещё тап — стоп.
Сущности без состояния (сирена Reolink, кнопки, скрипты) карточка подсвечивает сама, пока знает, что они включены.

> **Обновляетесь с 1.27 и старше:** старые ключи `light`, `siren`, `talk`, `volume`, `light_level`, `siren_volume`, `show_light`… больше не читаются.
> Добавьте кнопки заново в `controls:` (в редакторе — раздел **Кнопки**).

## Все параметры

| Параметр | По умолчанию | Что делает |
|---|---|---|
| `entity` | — | Сущность камеры. Обязательна, если не задан `sd` |
| `title` | имя сущности | Название на карточке |
| `backend` | `auto` | Откуда записи, события и PTZ: `frigate`, `reolink`, `ha` или `auto` (см. [Какой вариант выбрать](#какой-вариант-выбрать)) |
| `controls` | — | Кнопки на картинке, см. [выше](#кнопки-на-картинке-controls) |
| **Видео** | | |
| `sd` | Frigate: `<камера>_sub`; иначе `entity` | Источник для плитки |
| `hd` | Frigate: сама сущность; иначе соседняя `*_clear` / `*_main`, или `entity` | Источник для развёрнутого / весь экран / HD |
| `quality` | `auto` | `auto`, `hd` или `sd`; выбор в меню ⋮ важнее на этом устройстве |
| `slow_link` | `true` | В `auto` переходить с HD на SD, если сеть не тянет (новая попытка через 2 минуты) |
| `snapshot` / `snapshot_height` | `true` / `360` | Показывать снимок до живого видео; его высота в px (`0` = полный размер) |
| `sd_mode` / `hd_mode` | `auto` | Способ для сущностей камер: `auto`, `webrtc`, `mse`, `hls` |
| **Записи** — блок `nvr:`, при `backend: ha` не используется | | |
| `nvr.timeline` | `true` | Таймлайн в открытых видах |
| `nvr.timeline_window` | `3600` | Сколько секунд видно при открытии таймлайна |
| `nvr.archive_days` | `0` | Насколько далеко назад; `0` = до самой старой записи |
| `nvr.events` / `nvr.media_limit` | `true` / `60` | Галерея событий в ⋮ и сколько в ней событий |
| `nvr.ptz` / `nvr.ptz_zoom` | `auto` | Стрелки PTZ / оптический зум: `auto` (что сообщает регистратор), `true`, `false` |
| `nvr.instance` | из сущности | Только Frigate: `instance_id` интеграции |
| **Что показывать** | | |
| `show_mute`, `show_photo`, `show_pip`, `show_fullscreen` | `true` | Кнопки верхней панели |
| `show_menu`, `show_expand`, `show_zoom`, `show_quality`, `show_events` | `true` | Меню ⋮ и его пункты; пустое ⋮ прячется само |
| `show_name`, `show_status`, `show_timeline` | `true` | Имя камеры, значок HD / SD, таймлайн |
| **Поведение** | | |
| `double_tap` | `expand` | `expand`, `fullscreen` или `none` |
| `pinch_popup` | `true` | Щипок по плитке открывает попап с зумом |
| `rotate_fullscreen` | `true` | Повернул телефон — открытый вид на весь экран |
| `muted` | `true` | Начинать без звука (браузеры дают звук только после тапа) |
| `ui_timeout` | `6` | Через сколько секунд прятать кнопки (`0` = никогда) |
| **Дополнительно** | | |
| `hide_grace` | `2.5` | Сколько секунд потоки работают после того, как страницу скрыли |
| `offline_after` | `9` | Сколько секунд без картинки до «Нет сигнала» |
| `url` | — | Ходить во Frigate напрямую, например `http://192.168.1.10:5000`. Только доверенная локальная сеть, см. [ниже](#напрямую-url) |

**Источники** (`sd` / `hd`) — одно из:
- `camera.xxx` — камера HA (WebRTC через HA);
- имя потока из go2rtc Frigate, например `front_sub` (интеграция Frigate);
- ссылка, например `rtsp://user:pass@192.168.1.20:554/sub`, её тянет go2rtc Frigate (интеграция Frigate).

Старые имена работают: `sub_stream` / `rtsp` = `sd`, `hd_entity` / `rtsp_hd` = `hd`, `sub_mode` = `sd_mode`, блок `frigate:` = `nvr:`,
плоские `ptz:` / `timeline:` / `events:` = те же ключи в `nvr:`. `stream` — запасной HD-поток камеры Frigate.

Ещё: [configuration.md](configuration.md) · [setup.md](setup.md) · [troubleshooting.md](troubleshooting.md)

## Frigate: как карточка к нему ходит и как подключить безопасно

Сама карточка во Frigate не ходит и **пароля Frigate не знает**. Она спрашивает Home Assistant от имени вошедшего пользователя,
а интеграция Frigate пересылает запрос со своей учёткой: поток go2rtc (`/api/frigate/<inst>/mse/api/ws`, подписанная ссылка),
записи (`…/vod/…/index.m3u8`), таймлайн (`frigate/recordings/get` — только ещё не загруженная часть; для окна больше 1,5 суток — `frigate/recordings/summary`), события (`frigate/events/get`), превью, снимки и клипы
(`…/notifications/<id>/…`), PTZ (`frigate/ptz/info`, сервис `frigate.ptz`). HD камеры Frigate идёт по WebRTC через go2rtc самого HA,
первый кадр — снимок сущности; в API Frigate это не ходит.

**Безопасное подключение.** У Frigate два порта: **8971** — с логином и ролями, **5000** — без логина вообще (любой запрос = admin).

1. Во Frigate (Settings → Users) создать пользователя для HA с ролью **`viewer`**.
2. Интеграцию Frigate направить на `http://<frigate>:8971` с этим пользователем (режим *login*).
3. Порт 5000 наружу из хоста / Docker-сети Frigate не открывать.

Роли `viewer` хватает на всё, что делает карточка. Теряются только админские функции интеграции: ручные события и список лиц
(в логе безвредная ошибка 403 на `/api/faces`).

### Напрямую (`url`)

С `url` браузер ходит прямо в порт 5000 Frigate. Там нет логина, на дашборде по HTTPS браузер такое блокирует, и всё перестаёт
работать, как только порт закрыт. Только для доверенной локальной сети; обычное подключение выше лучше.
