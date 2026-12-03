# Fast Camera Card

Быстрая карточка камеры для Home Assistant: **мгновенный снимок → sub-поток → HD**, видео напрямую из go2rtc во Frigate (MSE), без прокси HA.

## Возможности
- Свежий снимок Frigate (`latest.jpg`, ~30 КБ) сразу при каждом открытии
- Живой sub-поток (`<camera>_sub`) через MSE, ~1–2 с до первого кадра
- **Expand** (большое окно) и **Fullscreen** — HD-поток (`<camera>`), sub играет, пока HD не даст первый кадр
- Двойной тап / двойной клик — expand; тап по фону или Esc — закрыть
- Цифровой зум: кнопки 1× / 2× / 4×, щипок, колесо мыши, перетаскивание
- PTZ (ONVIF) через `frigate.ptz`: поворот и оптический зум, удерживать кнопку
- **События (медиа)**: галерея событий Frigate камеры (превью, метка, время), тап — клип; во время просмотра live не качается
- Звук вкл/выкл
- Переподключение при возврате на вкладку и при зависании потока

## Установка (HACS)
HACS → ⋮ → **Custom repositories** → `https://github.com/daimonkor/fast-camera-card`, тип **Dashboard** → установить.

## Конфигурация
```yaml
type: custom:fast-camera-card
camera: front            # имя камеры во Frigate (sub-поток go2rtc: front_sub)
title: Front             # необязательно
frigate: 192.168.1.7:5000  # адрес Frigate (порт 5000, без авторизации)
entity: camera.front     # камера для frigate.ptz (по умолчанию camera.<camera>)
instance: frigate        # instance_id интеграции Frigate (для событий)
media_limit: 60          # сколько событий показывать
```

## Требования
- Frigate с go2rtc, потоки `<camera>` (основной) и `<camera>_sub` (sub)
- Рекомендуется `go2rtc.preload` для `<camera>_sub` и I-frame интервал камеры 1×
- Браузер должен иметь прямой доступ к Frigate (локальная сеть / Tailscale)

## Разработка и релизы
- `main` — разработка, тестирование на тестовом дашборде
- `release` — после тестов: `main` → `release`, GitHub Action создаёт релиз `v<FCC_VERSION>` и HACS предлагает обновление
- Версия — константа `FCC_VERSION` в начале `fast-camera-card.js`; без поднятия версии релиз не создаётся
