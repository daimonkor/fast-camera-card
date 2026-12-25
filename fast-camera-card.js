const FCC_VERSION = '1.39.0';
/* fast-camera-card — instant snapshot → live sub-stream → HD stream when expanded.
   Minimal config: { type: custom:fast-camera-card, entity: camera.<name> } — everything goes through Home Assistant:
   - Frigate camera entities: MSE via the Frigate integration proxy (signed WebSocket), events + PTZ;
   - any other camera entity: WebRTC via Home Assistant's built-in go2rtc.
   Optional `url` = direct connection to a Frigate/go2rtc host on the LAN. See README. */
const CODECS = () => ['avc1.640029','avc1.64002A','avc1.640033','hvc1.1.6.L153.B0','mp4a.40.2','mp4a.40.5','flac','opus']
  .filter(c => window.MediaSource && MediaSource.isTypeSupported(`video/mp4; codecs="${c}"`)).join(',');

const I18N = {
  en: { close: 'Close', mute: 'Sound', media: 'Events', exp: 'Expand (HD)', full: 'Fullscreen (HD)', live: 'Back to live', reload: 'Refresh', toEvents: 'Back to events',
        events: 'Events', zin: 'Zoom in the timeline', zout: 'Zoom out the timeline', sec: 's', evCnt: 'tap to hide / show on the timeline', pause: 'Pause', play: 'Play', recLoad: 'Loading recording', noRec: 'No recording here', noRecAfter: 'No recording after', hdSlow: 'The original is too heavy for this connection — showing SD (the quality button brings it back)', qPrep: '{q} is loading — the current quality plays meanwhile', stFindR: 'The camera is looking for the recording on its card…', stFind: 'Looking up the recording…', stSendR: 'The camera is sending the video', stSend: 'Downloading the video', stEnc: 'Compressing for a slow connection', kbs: 'KB/s', jump: 'no recording until', live: 'LIVE', now: 'now', back10: 'Back 10 s', fwd10: 'Forward 10 s', win: { 3600: '1 h', 21600: '6 h', 86400: '24 h' }, um: 'min', uh: 'h', ud: 'd', today: 'Today', day: 'Day', noSignal: 'No signal', retry: 'Retry', reconn: 'Reconnecting in {n} s…', conn: 'Connecting…', snap: 'Save photo', pip: 'Picture in picture', pipHint: 'Go to the home screen — the video stays in a mini window', tapAgain: 'tap again to confirm', pipHttp: 'Quality and buttons in this window need Home Assistant over https', more: 'More', saved: 'Photo saved', snapErr: 'Could not take the photo', rec: 'Record video', recStop: 'Stop and save the video', recNA: 'This browser cannot record video', recErr: 'Could not record the video', recSaved: 'Video saved', recMax: 'Recording stopped at {m} min — saving', recWait: 'Wait for the picture, then record', ed_show_record: 'Record button', dzoom: 'Zoom', quality: 'Quality', qauto: 'Auto', qorig: 'Original', qorigS: 'Orig.', recQ: 'Recording quality: Auto (by the connection) · Original (full quality, may wait) · SD (light stream)', collapse: 'Collapse', zin: 'Optical zoom in', zout: 'Optical zoom out', loading: 'Loading…', noHass: 'No connection to Home Assistant', none: 'No events', error: 'Error', noEntity: 'Set "entity" (a camera entity) or "sd" (a stream) in the card config', haOnly: 'backend: ha (no Frigate) — sd / hd can only be camera entities; go2rtc stream names and URLs need the Frigate integration', noFrigate: 'The Frigate integration is not installed', light: 'Floodlight', lightOn: 'Turn the floodlight on?', lightOff: 'Turn the floodlight off?', yesOn: 'Turn on', yesOff: 'Turn off', cancel: 'Cancel', lightNA: 'Floodlight unavailable', talk: 'Talk (microphone)', talkOn: 'Microphone on — the camera speaker plays your voice', talkHttps: 'The microphone works only over HTTPS — open Home Assistant via https://', talkDenied: 'No access to the microphone — allow it in the browser / app settings', talkNA: 'This camera has no two-way audio (no speaker backchannel)', talkErr: 'Two-way audio failed', talkHint: 'pick another talk source in controls (a go2rtc stream or camera that has one)', edh_talk: 'empty = this card\'s live stream; a go2rtc stream name (Frigate) or a camera entity with a speaker backchannel; false = no microphone button', talkStop: 'Stop talking', vol: 'Speaker volume', bright: 'Brightness', k_person: 'Person', k_vehicle: 'Vehicle', k_animal: 'Animal', k_audio: 'Sound', k_motion: 'Motion', k_other: 'Other', k_known: 'Known', evGo: 'Event', opened: 'Opened', siren: 'Siren', sirenOn: 'Turn the siren on?', sirenOff: 'Turn the siren off?', sirenNA: 'Siren unavailable', sirVol: 'Siren volume', noReolink: 'The Reolink integration is not installed', noReolinkCam: 'This camera has no Reolink recordings (is it a Reolink integration camera?)', noFrigateHint: 'Use backend: ha with camera entities (an RTSP URL can be added as a camera with the Generic Camera integration)',
        ed_backend: 'Recorder (engine)', o_frigate: 'Frigate', o_reolink: 'Reolink (SD card / NVR)', o_ha: 'None — live only', edh_backend_auto: 'auto now: ',
        ed_entity: 'Camera entity', ed_title: 'Title', ed_sd: 'SD source (tile)', ed_hd: 'HD source (opened)', ed_mid: 'Middle stream (go2rtc name, optional)', qmid: 'Mid', ed_quality: 'Default quality', ed_slow_link: 'Auto: drop to SD on a slow link',
        ed_snapshot: 'Still picture before video', ed_snapshot_height: 'Still picture height, px (0 = full)', ed_sd_mode: 'SD transport (camera entity)', ed_hd_mode: 'HD transport (camera entity)',
        ed_timeline: 'Recordings timeline', ed_timeline_window: 'Timeline window on open', ed_archive_days: 'Archive depth, days (0 = the whole archive)', ed_events: 'Events gallery', ed_media_limit: 'Events in the gallery', ed_known_sub_labels: 'Known objects (sub labels)', edh_known_sub_labels: 'comma-separated, e.g. my_truck — own colour and a «Known» chip on the timeline',
        ed_ptz: 'PTZ arrows', ed_ptz_zoom: 'Optical zoom ±', ed_double_tap: 'Double tap', ed_pinch_popup: 'Pinch on the tile opens a zoom popup', ed_rotate_fullscreen: 'Landscape phone → fullscreen', ed_muted: 'Start muted', ed_ui_timeout: 'Hide controls after, s (0 = never)',
        ed_show_name: 'Camera name', ed_show_status: 'Resolution and FPS badge', ed_show_mute: 'Sound button', ed_show_photo: 'Photo button', ed_show_pip: 'Picture-in-picture button', ed_show_fullscreen: 'Fullscreen button', ed_show_menu: '⋮ menu', ed_show_expand: '⋮ Expand', ed_show_events: '⋮ Events', ed_show_zoom: '⋮ Digital zoom', ed_show_quality: '⋮ Quality', ed_show_timeline: 'Recordings timeline', sec_show: 'What to show',
        ed_instance: 'Frigate instance id (Frigate only)', ed_hide_grace: 'Keep streams after the page is hidden, s', ed_offline_after: '"No signal" after, s', ed_url: 'Direct Frigate URL (unauthenticated, LAN only)',
        sec_video: 'Video (works without Frigate)', sec_frigate: 'Recordings and events — from the recorder', sec_frigate_off: 'Recordings and events — off (no recorder)', sec_controls: 'Controls', sec_advanced: 'Advanced',
        edh_sd: 'camera.xxx (any HA camera) — or, with Frigate: a go2rtc stream name / rtsp://… — empty = automatic', edh_hd: 'same choices — empty = automatic', auto_is: 'now: ',
        o_auto: 'Auto', o_on: 'Show', o_off: 'Hide', o_expand: 'Expand', o_fullscreen: 'Fullscreen', o_none: 'Nothing' ,
        ctlNA: '{n}: unavailable', ctlOn: 'Turn on “{n}”?', ctlOff: 'Turn off “{n}”?', ctlOpen: 'Open “{n}”?', ctlClose: 'Close “{n}”?', ctlPress: 'Run “{n}”?', yesRun: 'Run', yesOpen: 'Open', yesClose: 'Close', level: 'level',
        sec_buttons: 'Buttons on the picture', edh_buttons: 'Floodlight, siren, talk or any entity (light, switch, lock, cover, button, script, number…). Order = order in the top bar; what does not fit goes to ⋮.',
        add: 'Add a button…', p_talk: 'Talk (two-way audio)', p_entity: 'Any entity', g_cam: 'this camera', o_none_sel: '— none (no button) —', o_self: 'its own level (brightness / volume)', o_card: 'this card\'s live stream', o_stream: 'go2rtc stream by name…', ed_c_stream: 'go2rtc stream name',
        o_bar: 'Top bar (extra ones go to ⋮)', o_menu: '⋮ menu', o_no: 'No', o_yes: 'Always', o_cf_on: 'Only before turning on', o_act_def: 'Default for this entity type', o_toggle: 'On / off', o_aon: 'Turn on / open only', o_press: 'Press / run', o_hold: 'On while held',
        ed_c_entity: 'Entity', ed_c_source: 'Speak to (stream or camera)', ed_c_level: 'Slider', ed_c_level_from: 'Brightness before turning on, from', ed_c_confirm: 'Ask first', ed_c_duration: 'Switch off after, s (0 = never)', ed_c_place: 'Where', ed_c_name: 'Name', ed_c_icon: 'Icon', ed_c_action: 'Tap does',
        edh_c_level: 'brightness / volume / position — its own, or another entity (number, media_player)' },
  ru: { close: 'Закрыть', mute: 'Звук', media: 'События', exp: 'Развернуть (HD)', full: 'На весь экран (HD)', live: 'Назад к live', reload: 'Обновить', toEvents: 'К событиям',
        events: 'События', zin: 'Приблизить таймлайн', zout: 'Отдалить таймлайн', sec: 'с', evCnt: 'тап скрывает / показывает на таймлайне', pause: 'Пауза', play: 'Воспроизвести', recLoad: 'Загрузка записи', noRec: 'Здесь нет записи', noRecAfter: 'Нет записи после', hdSlow: 'Оригинал не тянет эту связь — показываю SD (кнопка качества вернёт оригинал)', qPrep: '{q} загружается — пока играет текущее качество', stFindR: 'Камера ищет запись на карте…', stFind: 'Ищу запись…', stSendR: 'Камера отдаёт видео', stSend: 'Загрузка видео', stEnc: 'Сжимаю для медленной связи', kbs: 'КБ/с', jump: 'нет записи до', live: 'LIVE', now: 'сейчас', back10: 'Назад 10 с', fwd10: 'Вперёд 10 с', win: { 3600: '1 ч', 21600: '6 ч', 86400: '24 ч' }, um: 'мин', uh: 'ч', ud: 'д', today: 'Сегодня', day: 'День', noSignal: 'Нет сигнала', retry: 'Повторить', reconn: 'Переподключение через {n} с…', conn: 'Подключение…', snap: 'Сохранить фото', pip: 'Картинка в картинке', pipHint: 'Сверните приложение (Домой) — видео останется в мини-окне', tapAgain: 'нажмите ещё раз для подтверждения', pipHttp: 'Качество и кнопки в окне доступны, только если HA открыт по https', more: 'Ещё', saved: 'Фото сохранено', snapErr: 'Не удалось сделать фото', rec: 'Записать видео', recStop: 'Остановить и сохранить видео', recNA: 'Этот браузер не умеет записывать видео', recErr: 'Не удалось записать видео', recSaved: 'Видео сохранено', recMax: 'Запись остановлена на {m} мин — сохраняю', recWait: 'Дождитесь картинки и включите запись', ed_show_record: 'Кнопка записи', dzoom: 'Зум', quality: 'Качество', qauto: 'Авто', qorig: 'Оригинал', qorigS: 'Ориг.', recQ: 'Качество записи: Авто (по связи) · Оригинал (полное качество, можно подождать) · SD (лёгкий поток)', collapse: 'Свернуть', zin: 'Приблизить (объектив)', zout: 'Отдалить (объектив)', loading: 'Загрузка…', noHass: 'Нет связи с Home Assistant', none: 'Событий нет', error: 'Ошибка', noEntity: 'Укажите "entity" (камеру) или "sd" (поток) в настройках карточки', haOnly: 'backend: ha (без Frigate) — в sd / hd можно указывать только камеры; имена потоков go2rtc и адреса идут через интеграцию Frigate', noFrigate: 'Интеграция Frigate не установлена', light: 'Прожектор', lightOn: 'Включить прожектор?', lightOff: 'Выключить прожектор?', yesOn: 'Включить', yesOff: 'Выключить', cancel: 'Отмена', lightNA: 'Прожектор недоступен', talk: 'Говорить (микрофон)', talkOn: 'Микрофон включён — камера воспроизводит ваш голос', talkHttps: 'Микрофон работает только по HTTPS — откройте Home Assistant через https://', talkDenied: 'Нет доступа к микрофону — разрешите его в настройках браузера / приложения', talkNA: 'У этой камеры нет двустороннего звука (нет обратного аудиоканала)', talkErr: 'Не удалось включить двусторонний звук', talkHint: 'выберите в controls другой источник звука (поток go2rtc или камеру, где он есть)', edh_talk: 'пусто = живой поток этой карточки; имя потока go2rtc (Frigate) или камера с обратным аудиоканалом; false = без кнопки микрофона', talkStop: 'Выключить микрофон', vol: 'Громкость динамика', bright: 'Яркость', k_person: 'Человек', k_vehicle: 'Транспорт', k_animal: 'Животное', k_audio: 'Звук', k_motion: 'Движение', k_other: 'Другое', k_known: 'Свои', evGo: 'Событие', opened: 'Открыто', siren: 'Сирена', sirenOn: 'Включить сирену?', sirenOff: 'Выключить сирену?', sirenNA: 'Сирена недоступна', sirVol: 'Громкость сирены', noReolink: 'Интеграция Reolink не установлена', noReolinkCam: 'У этой камеры нет записей Reolink (это камера интеграции Reolink?)', noFrigateHint: 'Используйте backend: ha и камеры HA (RTSP-адрес можно добавить камерой через интеграцию Generic Camera)',
        ed_backend: 'Запись (движок)', o_frigate: 'Frigate', o_reolink: 'Reolink (SD-карта / NVR)', o_ha: 'Нет — только живое видео', edh_backend_auto: 'авто сейчас: ',
        ed_entity: 'Камера', ed_title: 'Название', ed_sd: 'SD-источник (плитка)', ed_hd: 'HD-источник (развёрнуто)', ed_mid: 'Средний поток (имя go2rtc, необязательно)', qmid: 'Средний', ed_quality: 'Качество по умолчанию', ed_slow_link: 'Авто: переходить на SD при слабой связи',
        ed_snapshot: 'Снимок до видео', ed_snapshot_height: 'Высота снимка, px (0 = полный)', ed_sd_mode: 'Транспорт SD (для сущности камеры)', ed_hd_mode: 'Транспорт HD (для сущности камеры)',
        ed_timeline: 'Таймлайн записей', ed_timeline_window: 'Окно таймлайна при открытии', ed_archive_days: 'Глубина архива, дней (0 = весь архив)', ed_events: 'Галерея событий', ed_media_limit: 'Событий в галерее', ed_known_sub_labels: 'Известные объекты (подписи)', edh_known_sub_labels: 'через запятую, например gruzovik — свой цвет и чип «Свои» на таймлайне',
        ed_ptz: 'Стрелки PTZ', ed_ptz_zoom: 'Оптический зум ±', ed_double_tap: 'Двойной тап', ed_pinch_popup: 'Щипок по плитке открывает окно зума', ed_rotate_fullscreen: 'Телефон горизонтально → весь экран', ed_muted: 'Без звука при старте', ed_ui_timeout: 'Скрывать кнопки через, с (0 = никогда)',
        ed_show_name: 'Название камеры', ed_show_status: 'Значок разрешения и FPS', ed_show_mute: 'Кнопка звука', ed_show_photo: 'Кнопка фото', ed_show_pip: 'Кнопка «картинка в картинке»', ed_show_fullscreen: 'Кнопка «весь экран»', ed_show_menu: 'Меню ⋮', ed_show_expand: '⋮ Развернуть', ed_show_events: '⋮ События', ed_show_zoom: '⋮ Цифровой зум', ed_show_quality: '⋮ Качество', ed_show_timeline: 'Таймлайн записей', sec_show: 'Что показывать',
        ed_instance: 'Instance id интеграции Frigate (только Frigate)', ed_hide_grace: 'Держать потоки после ухода со страницы, с', ed_offline_after: '«Нет сигнала» через, с', ed_url: 'Прямой адрес Frigate (без авторизации, только локалка)',
        sec_video: 'Видео (работает и без Frigate)', sec_frigate: 'Записи и события — из выбранного движка', sec_frigate_off: 'Записи и события — выключены (движка нет)', sec_controls: 'Управление', sec_advanced: 'Дополнительно',
        edh_sd: 'camera.xxx (любая камера HA) — или, с Frigate: имя потока go2rtc / rtsp://… — пусто = автоматически', edh_hd: 'те же варианты — пусто = автоматически', auto_is: 'сейчас: ',
        o_auto: 'Авто', o_on: 'Показывать', o_off: 'Скрыть', o_expand: 'Развернуть', o_fullscreen: 'На весь экран', o_none: 'Ничего' ,
        ctlNA: '{n}: недоступно', ctlOn: 'Включить «{n}»?', ctlOff: 'Выключить «{n}»?', ctlOpen: 'Открыть «{n}»?', ctlClose: 'Закрыть «{n}»?', ctlPress: 'Выполнить «{n}»?', yesRun: 'Выполнить', yesOpen: 'Открыть', yesClose: 'Закрыть', level: 'уровень',
        sec_buttons: 'Кнопки на картинке', edh_buttons: 'Прожектор, сирена, разговор или любая сущность (свет, выключатель, замок, ворота, кнопка, скрипт, number…). Порядок = порядок в панели; что не поместилось, уходит в ⋮.',
        add: 'Добавить кнопку…', p_talk: 'Разговор (двусторонний звук)', p_entity: 'Любая сущность', g_cam: 'эта камера', o_none_sel: '— нет (кнопки нет) —', o_self: 'свой уровень (яркость / громкость)', o_card: 'живой поток этой карточки', o_stream: 'поток go2rtc по имени…', ed_c_stream: 'Имя потока go2rtc',
        o_bar: 'Верхняя панель (лишние уходят в ⋮)', o_menu: 'Меню ⋮', o_no: 'Нет', o_yes: 'Всегда', o_cf_on: 'Только перед включением', o_act_def: 'Как принято для типа сущности', o_toggle: 'Вкл / выкл', o_aon: 'Только включить / открыть', o_press: 'Нажать / выполнить', o_hold: 'Включено, пока держишь',
        ed_c_entity: 'Сущность', ed_c_source: 'Куда говорить (поток или камера)', ed_c_level: 'Ползунок', ed_c_level_from: 'Яркость до включения брать из', ed_c_confirm: 'Спрашивать', ed_c_duration: 'Выключить через, с (0 = нет)', ed_c_place: 'Где', ed_c_name: 'Название', ed_c_icon: 'Иконка', ed_c_action: 'Тап делает',
        edh_c_level: 'яркость / громкость / положение — своя или другой сущности (number, media_player)' },
  uk: { close: 'Закрити', mute: 'Звук', media: 'Події', exp: 'Розгорнути (HD)', full: 'На весь екран (HD)', live: 'Назад до live', reload: 'Оновити', toEvents: 'До подій',
        events: 'Події', zin: 'Наблизити таймлайн', zout: 'Віддалити таймлайн', sec: 'с', evCnt: 'тап ховає / показує на таймлайні', pause: 'Пауза', play: 'Відтворити', recLoad: 'Завантаження запису', noRec: 'Тут немає запису', noRecAfter: 'Немає запису після', hdSlow: 'Оригінал не тягне цю мережу — показую SD (кнопка якості поверне оригінал)', qPrep: '{q} завантажується — поки грає поточна якість', stFindR: 'Камера шукає запис на карті…', stFind: 'Шукаю запис…', stSendR: 'Камера віддає відео', stSend: 'Завантаження відео', stEnc: 'Стискаю для повільної мережі', kbs: 'КБ/с', jump: 'немає запису до', live: 'LIVE', now: 'зараз', back10: 'Назад 10 с', fwd10: 'Вперед 10 с', win: { 3600: '1 год', 21600: '6 год', 86400: '24 год' }, um: 'хв', uh: 'год', ud: 'д', today: 'Сьогодні', day: 'День', noSignal: 'Немає сигналу', retry: 'Повторити', reconn: 'Перепідключення через {n} с…', conn: 'Підключення…', snap: 'Зберегти фото', pip: 'Картинка в картинці', pipHint: 'Згорніть застосунок (Додому) — відео лишиться в міні-вікні', tapAgain: 'натисніть ще раз для підтвердження', pipHttp: 'Якість і кнопки у вікні доступні, лише якщо HA відкрито через https', more: 'Ще', saved: 'Фото збережено', snapErr: 'Не вдалося зробити фото', rec: 'Записати відео', recStop: 'Зупинити й зберегти відео', recNA: 'Цей браузер не вміє записувати відео', recErr: 'Не вдалося записати відео', recSaved: 'Відео збережено', recMax: 'Запис зупинено на {m} хв — зберігаю', recWait: 'Дочекайтеся картинки й увімкніть запис', ed_show_record: 'Кнопка запису', dzoom: 'Зум', quality: 'Якість', qauto: 'Авто', qorig: 'Оригінал', qorigS: 'Ориг.', recQ: 'Якість запису: Авто (за мережею) · Оригінал (повна якість, можна почекати) · SD (легкий потік)', collapse: 'Згорнути', zin: 'Наблизити (об’єктив)', zout: 'Віддалити (об’єктив)', loading: 'Завантаження…', noHass: 'Немає зв’язку з Home Assistant', none: 'Подій немає', error: 'Помилка', noEntity: 'Вкажіть "entity" (камеру) або "sd" (потік) у налаштуваннях картки', haOnly: 'backend: ha (без Frigate) — у sd / hd можна вказувати лише камери; імена потоків go2rtc і адреси йдуть через інтеграцію Frigate', noFrigate: 'Інтеграцію Frigate не встановлено', light: 'Прожектор', lightOn: 'Увімкнути прожектор?', lightOff: 'Вимкнути прожектор?', yesOn: 'Увімкнути', yesOff: 'Вимкнути', cancel: 'Скасувати', lightNA: 'Прожектор недоступний', talk: 'Говорити (мікрофон)', talkOn: 'Мікрофон увімкнено — камера відтворює ваш голос', talkHttps: 'Мікрофон працює лише через HTTPS — відкрийте Home Assistant через https://', talkDenied: 'Немає доступу до мікрофона — дозвольте його в налаштуваннях браузера / застосунку', talkNA: 'У цієї камери немає двостороннього звуку (немає зворотного аудіоканалу)', talkErr: 'Не вдалося увімкнути двосторонній звук', talkHint: 'оберіть у controls інше джерело звуку (потік go2rtc або камеру, де він є)', edh_talk: 'порожньо = живий потік цієї картки; ім’я потоку go2rtc (Frigate) або камера зі зворотним аудіоканалом; false = без кнопки мікрофона', talkStop: 'Вимкнути мікрофон', vol: 'Гучність динаміка', bright: 'Яскравість', k_person: 'Людина', k_vehicle: 'Транспорт', k_animal: 'Тварина', k_audio: 'Звук', k_motion: 'Рух', k_other: 'Інше', k_known: 'Свої', evGo: 'Подія', opened: 'Відкрито', siren: 'Сирена', sirenOn: 'Увімкнути сирену?', sirenOff: 'Вимкнути сирену?', sirenNA: 'Сирена недоступна', sirVol: 'Гучність сирени', noReolink: 'Інтеграцію Reolink не встановлено', noReolinkCam: 'У цієї камери немає записів Reolink (це камера інтеграції Reolink?)', noFrigateHint: 'Використовуйте backend: ha і камери HA (RTSP-адресу можна додати камерою через інтеграцію Generic Camera)',
        ed_backend: 'Запис (рушій)', o_frigate: 'Frigate', o_reolink: 'Reolink (SD-карта / NVR)', o_ha: 'Немає — лише живе відео', edh_backend_auto: 'авто зараз: ',
        ed_entity: 'Камера', ed_title: 'Назва', ed_sd: 'SD-джерело (плитка)', ed_hd: 'HD-джерело (розгорнуто)', ed_mid: 'Середній потік (ім’я go2rtc, необов’язково)', qmid: 'Середній', ed_quality: 'Якість за замовчуванням', ed_slow_link: 'Авто: переходити на SD у повільній мережі',
        ed_snapshot: 'Знімок до відео', ed_snapshot_height: 'Висота знімка, px (0 = повний)', ed_sd_mode: 'Транспорт SD (для сутності камери)', ed_hd_mode: 'Транспорт HD (для сутності камери)',
        ed_timeline: 'Таймлайн записів', ed_timeline_window: 'Вікно таймлайна під час відкриття', ed_archive_days: 'Глибина архіву, днів (0 = увесь архів)', ed_events: 'Галерея подій', ed_media_limit: 'Подій у галереї', ed_known_sub_labels: 'Відомі об’єкти (підписи)', edh_known_sub_labels: 'через кому, наприклад gruzovik — свій колір і чип «Свої» на таймлайні',
        ed_ptz: 'Стрілки PTZ', ed_ptz_zoom: 'Оптичний зум ±', ed_double_tap: 'Подвійний тап', ed_pinch_popup: 'Щипок по плитці відкриває вікно зуму', ed_rotate_fullscreen: 'Телефон горизонтально → увесь екран', ed_muted: 'Без звуку на старті', ed_ui_timeout: 'Ховати кнопки через, с (0 = ніколи)',
        ed_show_name: 'Назва камери', ed_show_status: 'Значок роздільності та FPS', ed_show_mute: 'Кнопка звуку', ed_show_photo: 'Кнопка фото', ed_show_pip: 'Кнопка «картинка в картинці»', ed_show_fullscreen: 'Кнопка «увесь екран»', ed_show_menu: 'Меню ⋮', ed_show_expand: '⋮ Розгорнути', ed_show_events: '⋮ Події', ed_show_zoom: '⋮ Цифровий зум', ed_show_quality: '⋮ Якість', ed_show_timeline: 'Таймлайн записів', sec_show: 'Що показувати',
        ed_instance: 'Instance id інтеграції Frigate (лише Frigate)', ed_hide_grace: 'Тримати потоки після виходу зі сторінки, с', ed_offline_after: '«Немає сигналу» через, с', ed_url: 'Пряма адреса Frigate (без авторизації, лише локальна мережа)',
        sec_video: 'Відео (працює й без Frigate)', sec_frigate: 'Записи та події — з обраного рушія', sec_frigate_off: 'Записи та події — вимкнені (рушія немає)', sec_controls: 'Керування', sec_advanced: 'Додатково',
        edh_sd: 'camera.xxx (будь-яка камера HA) — або, з Frigate: ім’я потоку go2rtc / rtsp://… — порожньо = автоматично', edh_hd: 'ті самі варіанти — порожньо = автоматично', auto_is: 'зараз: ',
        o_auto: 'Авто', o_on: 'Показувати', o_off: 'Сховати', o_expand: 'Розгорнути', o_fullscreen: 'На весь екран', o_none: 'Нічого' ,
        ctlNA: '{n}: недоступно', ctlOn: 'Увімкнути «{n}»?', ctlOff: 'Вимкнути «{n}»?', ctlOpen: 'Відчинити «{n}»?', ctlClose: 'Зачинити «{n}»?', ctlPress: 'Виконати «{n}»?', yesRun: 'Виконати', yesOpen: 'Відчинити', yesClose: 'Зачинити', level: 'рівень',
        sec_buttons: 'Кнопки на картинці', edh_buttons: 'Прожектор, сирена, розмова або будь-яка сутність (світло, вимикач, замок, ворота, кнопка, скрипт, number…). Порядок = порядок на панелі; що не вмістилося, іде в ⋮.',
        add: 'Додати кнопку…', p_talk: 'Розмова (двосторонній звук)', p_entity: 'Будь-яка сутність', g_cam: 'ця камера', o_none_sel: '— немає (кнопки немає) —', o_self: 'власний рівень (яскравість / гучність)', o_card: 'живий потік цієї картки', o_stream: 'потік go2rtc за іменем…', ed_c_stream: 'Ім’я потоку go2rtc',
        o_bar: 'Верхня панель (зайві йдуть у ⋮)', o_menu: 'Меню ⋮', o_no: 'Ні', o_yes: 'Завжди', o_cf_on: 'Лише перед увімкненням', o_act_def: 'Як прийнято для типу сутності', o_toggle: 'Увімк / вимк', o_aon: 'Лише увімкнути / відчинити', o_press: 'Натиснути / виконати', o_hold: 'Увімкнено, доки тримаєш',
        ed_c_entity: 'Сутність', ed_c_source: 'Куди говорити (потік або камера)', ed_c_level: 'Повзунок', ed_c_level_from: 'Яскравість до ввімкнення брати з', ed_c_confirm: 'Питати', ed_c_duration: 'Вимкнути через, с (0 = ні)', ed_c_place: 'Де', ed_c_name: 'Назва', ed_c_icon: 'Іконка', ed_c_action: 'Тап робить',
        edh_c_level: 'яскравість / гучність / положення — власна або іншої сутності (number, media_player)' },
};
const T = k => (I18N[(document.documentElement.lang || navigator.language || 'en').slice(0, 2)] || I18N.en)[k] || I18N.en[k];
// transparent poster: Android WebView otherwise paints a grey ▶ placeholder on an empty <video>
const fccPv = (v, u) => `${+(+v).toFixed(2)}${u ? (u === '%' ? '%' : ' ' + u) : ''}`;
const NOPOSTER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
// "host:5000" or "http(s)://host:5000/" → { http: 'http://host:5000', ws: 'ws://host:5000' }
const fullDate = t => new Date(t * 1000).toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' });
const baseUrl = u => { u = String(u).trim().replace(/\/+$/, ''); if (!/^https?:\/\//.test(u)) u = 'http://' + u; return { http: u, ws: u.replace(/^http/, 'ws') }; };

// a video nobody sees gets no frame callbacks: it must not count as frozen
const fccOnScreen = v => { if (document.hidden) return false; const r = v.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
// live watchdog: seconds in a row the picture stood still — the clock stopped, or no new video frame was decoded while the
// audio kept the clock running (a remote link that drops the video only: the clock in the picture froze, nothing restarted)
const fccStill = v => { let t = -1, f = -1, n = 0; return () => { const q = v.getVideoPlaybackQuality?.();
  let fr = q ? q.totalVideoFrames : -1;
  if (fr === 0 && v.srcObject && v.requestVideoFrameCallback && fccOnScreen(v)) fr = fccShown(v);   // Firefox + WebRTC: a frozen picture keeps the clock running; only the frames handed to the screen stop
  // the clock or the sound goes on while the picture stands: no doubt it is broken, each such second counts twice (restart after 2–3 s, not 4–5)
  n = v.currentTime === t ? n + 1 : fr > 0 && fr === f ? n + (v.srcObject ? 2 : 1) : 0; t = v.currentTime; f = fr; return n; }; };

// frames shown so far, −1 = the browser does not say (WebKit without getVideoPlaybackQuality has its own counters)
// Firefox counts no frames of a WebRTC picture (totalVideoFrames stays 0): there the frames handed to the screen are read from requestVideoFrameCallback
const fccShown = v => { if (!v._fccRvf) { v._fccRvf = true; const f = (_, m) => { v._fccPF = m.presentedFrames; v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); } return v._fccPF ?? -1; };
const fccFrames = v => { const q = v?.getVideoPlaybackQuality?.(); if (v?.srcObject && !q?.totalVideoFrames && v.requestVideoFrameCallback) return fccShown(v); return q ? q.totalVideoFrames - q.droppedVideoFrames : v?.webkitDecodedFrameCount >= 0 ? v.webkitDecodedFrameCount - (v.webkitDroppedFrameCount || 0) : -1; };

// Home Assistant closes the page's connection when it has been hidden for 5 min and opens it again on return — the very moment the streams
// start: a call that fails because of that waits for the connection instead of costing the stream a whole failed try.
const fccCall = async (getHass, msg) => { for (let n = 0; ; n++) { const h = getHass(); try { return await h.callWS(msg); } catch (e) { const c = h.connection; if (n > 1 || !c || c.connected !== false) throw e;
  await new Promise(r => { const f = () => { clearTimeout(t); c.removeEventListener('ready', f); r(); }, t = setTimeout(f, 10000); c.addEventListener('ready', f); }); } } };

// ───── MSE without the decoder's hidden second ─────
// Few cameras say in their H.264 header (SPS) that frames come in the order they are shown. A hardware decoder then waits for as many frames
// as could still come out of order — about 10 — before it shows the first one, and stays that far behind: at 10 fps exactly 1 s, on every start.
// WebRTC rewrites this field in the browser itself, MSE does not, so the card does it.
// fccSps(SPS NAL) → the same SPS that says "0 reordered frames"; null = nothing to do (it says so already) or an SPS we can't read
const fccSps = nal => {
  const r = [], out = []; for (let i = 0; i < nal.length; i++) if (!(i > 2 && nal[i] === 3 && !nal[i - 1] && !nal[i - 2])) r.push(nal[i]);   // without the emulation prevention bytes
  let p = 8;
  const bit = () => { if (p >> 3 >= r.length) throw new Error('sps'); const b = (r[p >> 3] >> (7 - (p & 7))) & 1; p++; return b; }, u = n => { let v = 0; while (n--) v = v * 2 + bit(); return v; };
  const ue = () => { let z = 0; while (!bit()) z++; return 2 ** z - 1 + u(z); }, se = () => { const k = ue(); return k & 1 ? (k + 1) / 2 : -k / 2; };
  const copy = n => { for (let i = 0; i < n; i++) out.push((r[i >> 3] >> (7 - (i & 7))) & 1); }, w = (v, n) => { while (n--) out.push((v >> n) & 1); }, wue = v => { const n = 32 - Math.clz32(++v); w(0, n - 1); w(v, n); };
  const hrd = () => { let n = ue() + 1; u(8); while (n--) { ue(); ue(); u(1); } u(20); };
  try {
    const profile = u(8); u(16); ue();
    if ([100, 110, 122, 244, 44, 83, 86, 118, 128, 138, 139, 134, 135].includes(profile)) { const chroma = ue(); if (chroma === 3) u(1); ue(); ue(); u(1);
      if (u(1)) for (let i = 0; i < (chroma === 3 ? 12 : 8); i++) if (u(1)) for (let j = 0, last = 8, next = 8; j < (i < 6 ? 16 : 64); j++) { if (next) next = (last + se() + 256) % 256; last = next || last; } }   // scaling lists
    ue(); const poc = ue(); if (poc === 0) ue(); else if (poc === 1) { u(1); se(); se(); for (let n = ue(); n--;) se(); }
    const refs = ue(); u(1); ue(); ue(); if (!u(1)) u(1); u(1); if (u(1)) { ue(); ue(); ue(); ue(); }
    let at = p;   // the rest is the VUI: copied up to its last part, that one (bitstream_restriction) written anew
    if (u(1)) { if (u(1) && u(8) === 255) u(32); if (u(1)) u(1); if (u(1)) { u(4); if (u(1)) u(24); } if (u(1)) { ue(); ue(); } if (u(1)) u(65);
      const a = u(1); if (a) hrd(); const b = u(1); if (b) hrd(); if (a || b) u(1); u(1); at = p;
      if (u(1)) { u(1); ue(); ue(); ue(); ue(); if (!ue()) return null; }
      copy(at); } else { copy(at); w(1, 1); w(0, 8); }
    w(3, 2); wue(0); wue(0); wue(16); wue(16); wue(0); wue(Math.max(1, refs)); w(1, 1); while (out.length & 7) out.push(0);
  } catch (_) { return null; }
  const q = []; for (let i = 0, z = 0; i < out.length; i += 8) { let v = 0; for (let j = 0; j < 8; j++) v = v * 2 + out[i + j]; if (z > 1 && v < 4) { q.push(3); z = 0; } q.push(v); z = v ? 0 : z + 1; }
  return new Uint8Array(q); };
const fcc4 = s => [...s].reduce((v, c) => v * 256 + c.charCodeAt(0), 0);
const fccBox = (d, from, to, type) => { const t = fcc4(type); for (let a = from; a >= 0 && a + 8 <= to;) { const n = d.getUint32(a); if (d.getUint32(a + 4) === t) return a; if (n < 8) break; a += n; } return -1; };   // offset of a box, -1 = none
// one stream's fMP4 (go2rtc: a header, then a fragment per frame), piece by piece: run(piece) → the piece with that SPS in it, null = the stream does
// have reordered frames (B-frames), nothing may be changed. on = it is being rewritten
class FccNoDelay {
  constructor() { this.on = false; this.head = true; }
  run(buf) { try { return this.head ? this._head(buf) : this.on ? this._frag(buf) : buf; } catch (e) { console.warn('fast-camera-card sps', e); this.on = false; return buf; } }
  // `nal` instead of the len bytes at `at`; sizes = where the 32-bit lengths around it are
  _put(u, at, len, nal, sizes) { const k = nal.length - len, o = new Uint8Array(u.length + k), d = new DataView(o.buffer); o.set(u.subarray(0, at)); o.set(nal, at); o.set(u.subarray(at + len), at + nal.length);
    for (const x of sizes) d.setUint32(x, d.getUint32(x) + k); return o; }
  _head(buf) { this.head = false; const u = new Uint8Array(buf), d = new DataView(buf), moov = fccBox(d, 0, u.length, 'moov'); if (moov < 0) return buf; const end = moov + d.getUint32(moov);
    for (let t = moov + 8; (t = fccBox(d, t, end, 'trak')) >= 0; t += d.getUint32(t)) {
      const path = [moov, t]; let a = t, skip = 8;
      for (const [type, next] of [['mdia', 8], ['minf', 8], ['stbl', 8], ['stsd', 16], ['avc1', 86], ['avcC', 0]]) { a = fccBox(d, a + skip, a + d.getUint32(a), type); if (a < 0) break; path.push(a); skip = next; }
      if (a < 0) continue;
      const at = a + 16, len = d.getUint16(a + 14), nal = fccSps(u.subarray(at, at + len)); if (!nal) return buf;
      const h = fccBox(d, t + 8, t + d.getUint32(t), 'tkhd'); this.id = d.getUint32(h + (u[h + 8] ? 28 : 20)); this.on = true;
      const o = this._put(u, at, len, nal, path); new DataView(o.buffer).setUint16(a + 14, nal.length); return o.buffer; }
    return buf; }
  _frag(buf) { const u = new Uint8Array(buf), d = new DataView(buf), moof = fccBox(d, 0, u.length, 'moof'), mdat = fccBox(d, 0, u.length, 'mdat'); if (moof < 0 || mdat < 0) return buf;
    const mEnd = moof + d.getUint32(moof), traf = fccBox(d, moof + 8, mEnd, 'traf'), tEnd = traf + d.getUint32(traf), tfhd = fccBox(d, traf + 8, tEnd, 'tfhd'), trun = fccBox(d, traf + 8, tEnd, 'trun');
    if (d.getUint32(tfhd + 12) !== this.id || d.getUint32(trun + 12) !== 1) return buf;   // sound, or not one frame per fragment
    const f = d.getUint32(tfhd + 8); if (!(f & 16)) return buf;
    const size = tfhd + 16 + (f & 1 ? 8 : 0) + (f & 2 ? 4 : 0) + (f & 8 ? 4 : 0), end = mdat + d.getUint32(mdat); let sps = 0;
    for (let a = mdat + 8; a + 6 < end; a += 4 + d.getUint32(a)) { const type = u[a + 4] & 31; if (type === 7) sps ||= a;
      if (type === 1 && this._b(u, a + 5)) return null; if (type === 1 || type === 5) break; }
    if (!sps) return buf;
    const nal = fccSps(u.subarray(sps + 4, sps + 4 + d.getUint32(sps))); return nal ? this._put(u, sps + 4, d.getUint32(sps), nal, [mdat, size, sps]).buffer : buf; }
  _b(u, at) { let p = 0; const bit = () => (u[at + (p >> 3)] >> (7 - (p++ & 7))) & 1, ue = () => { let z = 0, v = 0; while (!bit() && z < 32) z++; for (let i = 0; i < z; i++) v = v * 2 + bit(); return 2 ** z - 1 + v; }; ue(); return ue() % 5 === 1; }   // slice header: first macroblock, slice type
}
const FCC_BF = new Set();   // streams with B-frames: played as they are

// MSE over a go2rtc WebSocket. urlFor(src) → Promise<ws url> (direct host or a signed Home Assistant proxy path)
class MseStream {
  constructor(video, urlFor, onStall) { this.v = video; this.urlFor = urlFor; this.onStall = onStall; }
  start(src, onFirst) {
    this.stop(); const v = this.v; this.src = src; this.live = false; const tok = this.tok = {}; this.arr = [];
    const MS = window.MediaSource || window.ManagedMediaSource; if (!window.MediaSource) v.disableRemotePlayback = true;   // iOS: ManagedMediaSource only (needs remote playback off)
    const ms = new MS(); v.src = URL.createObjectURL(ms);
    ms.addEventListener('sourceopen', async () => {
      let url; try { url = await this.urlFor(src); } catch (e) { console.warn('fast-camera-card: stream url', e); }
      if (this.tok !== tok) return;
      if (!url) { setTimeout(() => this.tok === tok && this._stalled(), 2000); return; }
      const ws = this.ws = new WebSocket(url); ws.binaryType = 'arraybuffer';
      let sb = null, slow = false; const q = [], fix = FCC_BF.has(src) ? null : new FccNoDelay();
      // after a decode error the source buffer is dead: appendBuffer throws (InvalidStateError) — restart the stream instead of throwing on every message
      const broke = err => { if (this.tok !== tok) return; console.warn('fast-camera-card mse restart', err?.name || err); this._stalled(); };
      ws.onopen = () => ws.send(JSON.stringify({ type: 'mse', value: CODECS() }));
      ws.onmessage = e => {
        if (typeof e.data === 'string') {
          const m = JSON.parse(e.data);
          if (m.type === 'error' && !sb) { console.warn('fast-camera-card:', src, '—', m.value); return this._stalled(); }   // go2rtc can't reach the camera right now (or has no such stream) and sends nothing more: the next try soon, not after 20 s of silence
          if (m.type === 'mse') {
            try { sb = ms.addSourceBuffer(m.value); sb.mode = 'segments'; } catch (err) { console.warn('fast-camera-card mse', err); return this._stalled(); }
            sb.addEventListener('updateend', () => {
              if (this.tok !== tok) return;
              if (q.length && !sb.updating) try { sb.appendBuffer(q.shift()); } catch (err) { return broke(err); }
              if (v.buffered.length) {
                const end = v.buffered.end(v.buffered.length - 1);
                const now = performance.now(); this.arr.push([now, end]); while (this.arr.length > 2 && now - this.arr[0][0] > 8000) this.arr.shift();
                // stay near the live edge: ~0.7 s lag is normal for MSE segments. Catch up smoothly with playbackRate;
                // seek only on a big lag — every seek waits for a key-frame decode and freezes the picture.
                const lag = end - v.currentTime;
                // without the decoder's delay (fix) the picture starts right at the edge: a touch slower until ~0.6 s are in hand, so a hiccup of the link is no freeze.
                if (fix?.on) slow = lag < 0.3 || lag < 0.6 && slow;
                if (lag > 4) v.currentTime = end - 0.5;
                else v.playbackRate = lag > 1.5 ? 1.25 : lag > 1.0 ? 1.1 : slow ? 0.92 : 1;
                if (!sb.updating && v.currentTime - v.buffered.start(0) > 10) try { sb.remove(v.buffered.start(0), v.currentTime - 5); } catch (_) {}
              }
            });
          }
          return;
        }
        if (sb && this.tok === tok) { const data = fix ? fix.run(e.data) : e.data; if (!data) { FCC_BF.add(src); return this.start(src, onFirst); }
          if (sb.updating || q.length) { q.push(data); if (q.length > 1000) broke(new Error('queue overflow')); } else try { sb.appendBuffer(data); } catch (err) { broke(err); } }
      };
      ws.onclose = () => { if (this.ws === ws) this._stalled(); };
    }, { once: true });
    // go2rtc starts the stream from its cached key frame (up to a GOP old). Don't reveal the video while it is
    // replaying that backlog: jump to the live edge first and show it only once the shown frame is near the edge.
    let tries = 0;
    const wait = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(first) : v.addEventListener('playing', first, { once: true });
    const first = () => {
      if (this.tok !== tok || !this.ws) return;              // stream was restarted / stopped
      const lag = v.buffered.length ? v.buffered.end(v.buffered.length - 1) - v.currentTime : 0;
      if (lag > 1.5 && tries++ < 2) { v.currentTime = v.buffered.end(v.buffered.length - 1) - 0.3; return wait(); }   // skip the backlog once
      this.live = true; v.classList.add('live'); onFirst && onFirst(); this.onChange && this.onChange(); };
    wait();
    v.play().catch(() => {});
    clearInterval(this.wd); const still = fccStill(v);
    this.wd = setInterval(() => { if (this.live && still() >= 4) this._stalled(); }, 1000);
  }
  _stalled() { const s = this.src; this.stop(); this.onStall && this.onStall(s); }
  // how fast media arrives vs real time over the last ≥4 s (1.0 = network keeps up); null = not enough data yet
  rate() { const a = this.arr || []; if (a.length < 2) return null; const [t0, e0] = a[0], [t1, e1] = a[a.length - 1];
    return t1 - t0 < 4000 ? null : (e1 - e0) / ((t1 - t0) / 1000); }
  stop() {
    clearInterval(this.wd); this.tok = null; const was = this.live; this.live = false; if (was && this.onChange) this.onChange();
    if (this.ws) { const w = this.ws; this.ws = null; w.onclose = null; try { w.close(); } catch (_) {} }
    this.v.classList.remove('live'); this.v.removeAttribute('src'); this.v.load();
  }
}

// WebRTC through Home Assistant (built-in go2rtc) for camera entities that are not Frigate cameras
class WebRtcStream {
  constructor(video, getHass, onStall) { this.v = video; this.getHass = getHass; this.onStall = onStall; }
  async start(entity, onFirst) {
    this.stop(); const v = this.v, h = this.getHass(); this.src = entity; this.live = false; const tok = this.tok = {};
    if (!h) return;
    let cfg = {}; try { cfg = await fccCall(this.getHass, { type: 'camera/webrtc/get_client_config', entity_id: entity }); } catch (_) {}
    if (this.tok !== tok) return;
    const pc = this.pc = new RTCPeerConnection(cfg.configuration || {});
    pc.addTransceiver('video', { direction: 'recvonly' }); pc.addTransceiver('audio', { direction: 'recvonly' });
    // (re)assign srcObject on every track: Firefox does not always pick up tracks added to a stream that is already attached
    const media = new MediaStream(); pc.ontrack = e => { media.addTrack(e.track); v.srcObject = media; v.play().catch(() => {}); }; v.srcObject = media;
    let sid = null; const pending = [];
    const send = c => h.callWS({ type: 'camera/webrtc/candidate', entity_id: entity, session_id: sid,
      candidate: { candidate: c.candidate, sdp_m_line_index: c.sdpMLineIndex ?? 0 } }).catch(() => {});
    pc.onicecandidate = e => { if (e.candidate && e.candidate.candidate) sid ? send(e.candidate) : pending.push(e.candidate); };   // Firefox: empty end-of-candidates entry
    pc.oniceconnectionstatechange = () => console.debug('[fcc] webrtc', entity, 'ice', pc.iceConnectionState);
    pc.onconnectionstatechange = () => { console.debug('[fcc] webrtc', entity, pc.connectionState); if (this.pc !== pc) return; clearTimeout(this.dct);
      if (['failed', 'closed'].includes(pc.connectionState)) this._stalled();
      else if (pc.connectionState === 'disconnected') this.dct = setTimeout(() => this.pc === pc && pc.connectionState === 'disconnected' && this._stalled(), 4000); };   // a mobile link often stays 'disconnected' and never reaches 'failed'
    const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
    if (this.tok !== tok) return;
    try {
      const unsub = await h.connection.subscribeMessage(async m => {
        if (this.tok !== tok) return;
        if (m.type === 'session') { sid = m.session_id; pending.splice(0).forEach(send); }
        else if (m.type === 'answer') await pc.setRemoteDescription({ type: 'answer', sdp: m.answer }).catch(e => console.warn('webrtc answer', e));
        else if (m.type === 'candidate') { const c = m.candidate || {};
          await pc.addIceCandidate({ candidate: c.candidate, sdpMid: c.sdpMid ?? c.sdp_mid, sdpMLineIndex: c.sdpMLineIndex ?? c.sdp_m_line_index ?? 0 }).catch(() => {}); }
        else if (m.type === 'error') { console.warn('fast-camera-card webrtc', entity, m.message || m); this._stalled(); }
      }, { type: 'camera/webrtc/offer', entity_id: entity, offer: offer.sdp });
      if (this.tok !== tok) unsub(); else this.unsub = unsub;
    } catch (e) { console.warn('fast-camera-card webrtc', e); if (this.tok === tok) setTimeout(() => this.tok === tok && this._stalled(), 2000); return; }
    const first = () => { if (this.tok !== tok) return; this.live = true; v.classList.add('live'); onFirst && onFirst(); this.onChange && this.onChange(); };
    { let d = false; const f1 = () => { if (!d) { d = true; first(); } }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(f1); else v.addEventListener('playing', f1, { once: true });
      const tu = () => { if (d) return v.removeEventListener('timeupdate', tu); if (v.currentTime > 0) { v.removeEventListener('timeupdate', tu); f1(); } }; v.addEventListener('timeupdate', tu); }   // WebKit (HA macOS app) may never call requestVideoFrameCallback: first time update counts too
    v.play().catch(() => {});
    clearInterval(this.wd); const still = fccStill(v);
    this.wd = setInterval(() => { if (this.live && still() >= 5) this._stalled(); }, 1000);
  }
  _stalled() { const s = this.src; this.stop(); this.onStall && this.onStall(s); }
  stop() {
    clearInterval(this.wd); clearTimeout(this.dct); this.tok = null; const was = this.live; this.live = false; if (was && this.onChange) this.onChange();
    if (this.unsub) { try { this.unsub(); } catch (_) {} this.unsub = null; }
    if (this.pc) { try { this.pc.close(); } catch (_) {} this.pc = null; }
    this.v.classList.remove('live'); this.v.srcObject = null; this.v.removeAttribute('src'); this.v.load();
  }
}

// HLS through Home Assistant's stream integration — fallback for browsers / links where WebRTC does not work.
// Native HLS (Safari, the HA app on a Mac / iPhone) or hls.js (Chrome, Android, Firefox) loaded on demand.
let HLSJS = null;
// the light minified build (≈90 KB gzip instead of ≈240 KB for the unminified full one): no subtitles / DRM / alt audio — none used here.
// It is a UMD file: imported as a module it sets globalThis.Hls. Loaded ahead when a view with the timeline opens (_hlsWarm).
const loadHls = () => HLSJS ||= (window.Hls?.isSupported ? Promise.resolve(window.Hls) : import('https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.light.min.js').then(m => m.default || window.Hls))
  .then(H => { if (!H) throw new Error('hls.js did not load'); return H; })
  .catch(() => import('https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.mjs').then(m => m.default)).catch(e => { HLSJS = null; throw e; });
// recordings: start fast on a slow link — fetch the first piece while the video element is still being set up, keep 30 s ahead (not 60:
// the buffer competes with a seek's first piece on 4G), drop what was watched long ago
const FCC_HLS = { maxBufferLength: 20, maxMaxBufferLength: 40, backBufferLength: 30, startFragPrefetch: true, testBandwidth: false };
// recordings over a slow link (4G): the server part (custom_components/fast_camera) re-encodes Frigate's recording to a light
// stream on the fly. Levels: typical kbit/s with sound (motion peaks go higher, up to the server's cap); 'hd' = the original (~3.2 Mbit/s)
// qualities picked by hand are kept for this app / browser session only (until the app is closed); the old stored ones are dropped —
// a choice from a test long ago kept the recordings on Original for good while the user never picked it
try { localStorage.removeItem('fcc_q'); for (const k of Object.keys(localStorage)) if (k.startsWith('fcc-quality:')) localStorage.removeItem(k); } catch (_) {}
const FCC_LV = { 360: 400, 540: 700, 720: 1100, hd: 3600, sub: 500 }, FCC_LVS = ['360', '540', '720', 'hd'];
// link estimate shared by the cards of the page, from the recording pieces they download (bit/s, kept 10 min)
let FCC_BW = null; try { const b = JSON.parse(localStorage.getItem('fcc_bw') || 'null'); if (b && Date.now() - b.at < 600000) FCC_BW = b; } catch (_) {}
const fccBwSet = bps => { FCC_BW = { bps: Math.round(bps), at: Date.now() }; try { localStorage.setItem('fcc_bw', JSON.stringify(FCC_BW)); } catch (_) {} };
// fccBwSure: the median of the last samples (3 or more in 2 min) — one fast burst (a piece from a cache) is not the link
let FCC_BWS = []; const fccBwSure = () => { const n = Date.now(), a = FCC_BWS.filter(x => n - x.at < 120000).map(x => x.bps).sort((p, q) => p - q); return a.length >= 3 ? a[a.length >> 1] : null; };
const fccBwAdd = (bytes, ms) => { if (!(bytes > 60000) || !(ms > 20)) return; const x = bytes * 8000 / ms; FCC_BWS.push({ bps: x, at: Date.now() }); if (FCC_BWS.length > 7) FCC_BWS.shift(); const o = FCC_BW && Date.now() - FCC_BW.at < 600000 ? FCC_BW.bps : x; fccBwSet(o * 0.5 + x * 0.5); };
const fccFragBw = d => { const s = d.frag?.stats || d.stats, l = s?.loading; if (l) fccBwAdd(s.loaded, l.end - (l.first || l.start)); };
// the link to plan with: measured, else what the phone says (Android: cellular + its downlink estimate), else unknown (null)
const fccBw = () => { if (FCC_BW && Date.now() - FCC_BW.at < 600000) return FCC_BW.bps; const n = navigator.connection;
  return n && (n.type === 'cellular' || n.saveData || /2g|3g/.test(n.effectiveType || '')) ? (n.downlink || 1) * 1e6 * 0.7 : null; };
// recording quality: auto (starts with the light stream, goes up to HD when the measured link allows, down when it stalls) | hd (always the original, waits on a slow
// link) | sd (always the light stream); levels = what the server part offers (null = not installed → always the original)
// a mobile network, where the browser says so (Android; iOS does not, and a VPN may hide it)
const fccCellular = () => { const n = navigator.connection; return !!n && (n.type === 'cellular' || !!n.saveData || /(^|-)[23]g$/.test(n.effectiveType || '')); };
const fccLvPick = (mode, levels) => { if (!levels?.length || mode === 'hd') return 'hd';
  const c = FCC_LVS.filter(l => l === 'hd' ? mode !== 'sd' : levels.includes(l)), bw = fccBw(); if (!c.length) return 'hd';
  if (bw == null) return c.includes('540') ? '540' : c[0];   // link not measured yet: start light (Wi-Fi can be slow too), go up once it is
  let best = c[0]; for (const l of c) if (FCC_LV[l] * 1400 <= bw) best = l; return best; };
// a piece's map (wall time ↔ media time) stretched to the media's real length
// one recording at a time gets the link: while a card plays a recording, the other cards on the page stop their live video
// (a still stays) and resume when it goes back to live — on 4G eight sub-streams took ~1.8 Mbit/s from the recording
let FCC_BUSY = null;
const fccOther = c => !!FCC_BUSY && FCC_BUSY !== c && FCC_BUSY.isConnected;
const fccBusy = (c, on) => { if (on) FCC_BUSY = c; else if (FCC_BUSY === c) FCC_BUSY = null; else return;
  window.dispatchEvent(new CustomEvent('fcc-busy', { detail: { card: c, on } })); };
const fccFitMap = (m, dur) => { if (!m?.length || !(dur > 0) || !isFinite(dur)) return; const l = m[m.length - 1];
  if (m.length === 1) l[2] = dur; else if (dur > l[1] + l[2]) l[2] += dur - (l[1] + l[2]); };
// recordings: hls.js wherever there is MediaSource (Android / desktop: on Android + 4G the built-in player took ~11 s or never showed
// a frame, and went black ~3.5 s at every piece change; hls.js ~4.6 s and smooth), the built-in player only without MediaSource (iPhone).
// If the chosen player fails (fatal error / no frame in 12 s) the other one takes over for this page.
// localStorage fcc_player = native | hlsjs forces one (tests)
let FCC_PLAYER = null; try { FCC_PLAYER = localStorage.getItem('fcc_player'); } catch (_) {}
const fccNativeHls = v => { const can = !!v.canPlayType('application/vnd.apple.mpegurl'); if (!window.MediaSource && !window.ManagedMediaSource) return can;
  return FCC_PLAYER === 'native' ? can : false; };
// live HLS: Apple's player where it is (Safari, the HA app: starts at once, AirPlay), hls.js elsewhere. Chrome answers "maybe" too since 142, but its
// own HLS player gives up on live pieces that do not start with a key frame (level "copy")
const fccLiveNative = v => fccNativeHls(v) || !!v.canPlayType('application/vnd.apple.mpegurl') && 'webkitSetPresentationMode' in v;
// hls.js comes from the internet: where that does not answer in 3 s (a home network without internet) the browser's own player gets its try, later ones without the wait
let FCC_NO_CDN = 3000;
const fccLiveHls = v => v.canPlayType('application/vnd.apple.mpegurl') ? Promise.race([loadHls(), new Promise(r => setTimeout(() => { FCC_NO_CDN = 0; r(null); }, FCC_NO_CDN))]) : loadHls();
// two-way audio: browser microphone → go2rtc → camera speaker (RTSP backchannel / ONVIF / Tapo / …).
// route: a go2rtc stream (Frigate proxy or direct url) with go2rtc's WebSocket signalling, or a camera entity through HA's WebRTC (built-in go2rtc)
class TalkStream {
  constructor(getHass) { this.getHass = getHass; }
  async start({ wsUrl, entity }, onState) {
    this.stop(); const tok = this.tok = {};
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error('https');
    let mic; try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); }
    catch (e) { throw new Error(['NotAllowedError', 'SecurityError'].includes(e?.name) ? 'denied' : 'error'); }
    if (this.tok !== tok) { mic.getTracks().forEach(t => t.stop()); return; }
    this.mic = mic; this.onMic && this.onMic(mic); const h = this.getHass();
    let cfg = {}; if (entity) try { cfg = await h.callWS({ type: 'camera/webrtc/get_client_config', entity_id: entity }); } catch (_) {}
    if (this.tok !== tok) return;
    const pc = this.pc = new RTCPeerConnection(cfg.configuration || {});
    pc.addTransceiver(mic.getAudioTracks()[0], { direction: 'sendonly', streams: [mic] });
    const fail = why => { if (this.tok !== tok) return; console.warn('fast-camera-card talk:', why); this.stop(); onState && onState('error', why); };
    pc.onconnectionstatechange = () => { if (this.tok !== tok) return; const st = pc.connectionState;
      if (st === 'connected') { clearTimeout(this._to); onState && onState('live'); } else if (st === 'failed') fail('ice'); };
    const answer = sdp => { if (this.tok !== tok) return;
      if (!/^m=audio [1-9]/m.test(sdp) || /^a=inactive/m.test(sdp)) return fail('nospeaker');   // go2rtc found no backchannel for this stream
      pc.setRemoteDescription({ type: 'answer', sdp }).catch(() => fail('sdp')); };
    this._to = setTimeout(() => fail('timeout'), 15000);
    const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
    if (this.tok !== tok) return;
    if (wsUrl) {
      let url; try { url = await wsUrl(); } catch (_) { return fail('sign'); }
      if (this.tok !== tok) return;
      const ws = this.ws = new WebSocket(url), pending = []; let ready = false;
      const sendC = c => ws.send(JSON.stringify({ type: 'webrtc/candidate', value: c }));
      pc.onicecandidate = e => { const c = e.candidate?.candidate; if (!c) return; ready ? sendC(c) : pending.push(c); };
      ws.onopen = () => { ws.send(JSON.stringify({ type: 'webrtc/offer', value: pc.localDescription.sdp })); ready = true; pending.splice(0).forEach(sendC); };
      ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (_) { return; }
        if (m.type === 'webrtc/answer') answer(m.value);
        else if (m.type === 'webrtc/candidate') pc.addIceCandidate({ candidate: m.value, sdpMid: '0' }).catch(() => {});
        else if (m.type === 'error') fail(/backchannel|consumer|codec|media/i.test(String(m.value)) ? 'nospeaker' : 'error: ' + m.value); };
      ws.onerror = () => fail('ws');
    } else {
      let sid = null; const pending = [];
      const send = c => h.callWS({ type: 'camera/webrtc/candidate', entity_id: entity, session_id: sid, candidate: { candidate: c.candidate, sdp_m_line_index: c.sdpMLineIndex ?? 0 } }).catch(() => {});
      pc.onicecandidate = e => { if (e.candidate?.candidate) sid ? send(e.candidate) : pending.push(e.candidate); };
      try {
        const unsub = await h.connection.subscribeMessage(m => { if (this.tok !== tok) return;
          if (m.type === 'session') { sid = m.session_id; pending.splice(0).forEach(send); }
          else if (m.type === 'answer') answer(m.answer);
          else if (m.type === 'candidate') { const c = m.candidate || {}; pc.addIceCandidate({ candidate: c.candidate, sdpMid: c.sdpMid ?? c.sdp_mid, sdpMLineIndex: c.sdpMLineIndex ?? c.sdp_m_line_index ?? 0 }).catch(() => {}); }
          else if (m.type === 'error') fail(/codecs not matched|backchannel/i.test(m.message || '') ? 'nospeaker' : 'error: ' + (m.message || m.code || '')); }, { type: 'camera/webrtc/offer', entity_id: entity, offer: offer.sdp });
        if (this.tok !== tok) unsub(); else this.unsub = unsub;
      } catch (e) { fail('error: ' + (e?.message || e)); }
    }
  }
  stop() {
    clearTimeout(this._to); this.tok = null;
    if (this.unsub) { try { this.unsub(); } catch (_) {} this.unsub = null; }
    if (this.ws) { const w = this.ws; this.ws = null; w.onclose = w.onerror = w.onmessage = null; try { w.close(); } catch (_) {} }
    if (this.pc) { try { this.pc.close(); } catch (_) {} this.pc = null; }
    if (this.mic) { this.mic.getTracks().forEach(t => t.stop()); this.mic = null; }
  }
}

class HlsStream {
  constructor(video, getHass, onStall) { this.v = video; this.getHass = getHass; this.onStall = onStall; }
  async start(entity, onFirst) {
    this.stop(); const v = this.v, h = this.getHass(); this.src = entity; this.live = false; const tok = this.tok = {};
    if (!h) return;
    let url = this._preUrl; this._preUrl = null;
    if (!url) try { url = h.hassUrl((await fccCall(this.getHass, { type: 'camera/stream', entity_id: entity, format: 'hls' })).url); } catch (e) { console.warn('fast-camera-card hls', entity, e.message || e); }
    if (this.tok !== tok) return;
    if (!url) { setTimeout(() => this.tok === tok && this._stalled(), 3000); return; }
    const Hls = fccLiveNative(v) ? null : await fccLiveHls(v).catch(() => null);
    if (this.tok !== tok) return;
    if (Hls && Hls.isSupported()) {
      const hls = this.hls = new Hls({ lowLatencyMode: true, liveSyncDurationCount: 2, liveMaxLatencyDurationCount: 5, backBufferLength: 10, maxBufferLength: 10 });
      hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal && this.hls === hls) this._stalled(); });
      hls.on(Hls.Events.BUFFER_APPENDED, () => { const b = v.buffered; if (!this.live && this.hls === hls && b.length && v.currentTime < b.start(0)) v.currentTime = b.start(0); });   // the first piece began between key frames: on to the key frame at once
      hls.loadSource(url); hls.attachMedia(v);
    } else { v.src = url; v.addEventListener('error', this._bad = () => this.tok === tok && v.error && this._stalled()); }
    const first = () => { if (this.tok !== tok) return; this.live = true; v.classList.add('live'); onFirst && onFirst(); this.onChange && this.onChange(); };
    { let d = false; const f1 = () => { if (!d) { d = true; first(); } }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(f1); else v.addEventListener('playing', f1, { once: true });
      const tu = () => { if (d) return v.removeEventListener('timeupdate', tu); if (v.currentTime > 0) { v.removeEventListener('timeupdate', tu); f1(); } }; v.addEventListener('timeupdate', tu); }   // WebKit (HA macOS app) may never call requestVideoFrameCallback: first time update counts too
    v.play().catch(() => {});
    clearInterval(this.wd); const still = fccStill(v);
    this.wd = setInterval(() => { if (this.live && still() >= this.hang) this._stalled(); }, 1000);
  }
  _stalled() { const s = this.src; this.stop(); this.onStall && this.onStall(s); }
  stop() {
    clearInterval(this.wd); this.tok = null; const was = this.live; this.live = false; if (was && this.onChange) this.onChange();
    if (this.hls) { try { this.hls.destroy(); } catch (_) {} this.hls = null; }
    if (this._bad) { this.v.removeEventListener('error', this._bad); this._bad = null; }
    this.v.classList.remove('live'); this.v.removeAttribute('src'); this.v.load();
  }
  get hang() { return 8; }   // s the picture may stand still before the stream counts as dead
  get slow() { return true; }   // Home Assistant's own HLS shows nothing before its first whole piece is there: 10–12 s after a break, not "no signal"
}

// the camera's own stream passed on by our server part (fast_camera, level "copy": not re-encoded) as HLS in 0.5 s pieces: a picture in about 2 s,
// at once if someone watched it in the last 2 min. For players that know HLS only — the HA app on macOS — and where WebRTC finds no way.
class CopyStream extends HlsStream {
  constructor(video, getHass, stream) { super(video, getHass, null); this.stream = stream; }   // stream: a go2rtc stream next to the entity's own one (a Frigate camera's sub-stream)
  get slow() { return false; }
  get hang() { return 4; }   // half-second pieces, 2–3 s ahead: nothing for 4 s = the server's ffmpeg has lost the camera
  async start(entity, onFirst) {
    this.stop(); this.src = entity; const tok = this.ctok = {}; let r = null;
    try { r = await fccCall(this.getHass, { type: 'fast_camera/transcode', entity_id: entity, level: 'copy', ...(this.stream ? { stream: this.stream } : {}) }); } catch (e) { console.info('[fcc] quick HLS:', entity, e.message || e); }
    if (this.ctok !== tok) return;
    if (!r) return this._stalled();   // no server part, or it can't take this camera: the next way at once
    this._preUrl = this.getHass().hassUrl(r.url); return super.start(entity, onFirst); }
  stop() { this.ctok = null; super.stop(); }
}

// WebRTC first, fallback stream if WebRTC gives no picture: no first frame within FIRST_MS or it fails before the first frame.
// Once WebRTC has failed in this browser the page goes straight to the fallback (retried after 10 min).
const FIRST_MS = 6000;
// a camera with one stream only (plain RTSP: no sub-stream to show in the tile): the tile plays a light 540p copy that HA
// encodes on the fly (custom_components/fast_camera), HD stays the camera's own stream. Without the server part, or when it is
// busy (2 at most), the camera's own stream (fb) plays as before.
// when the last gesture and the last back entry happened (see _histPush)
// A gesture counts only if it came after the last entry push and the last Back (popstate): the touchend / click that follow
// the pointerup which pushed belong to the same lift and are ignored (150 ms), and a Back spends the gesture too.
const FCC_HIST = { act: 0, push: 0, pop: 0, down: new Set() };   // down: touch / pen pointers on the screen
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') FCC_HIST.down.add(e.pointerId); }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, x => FCC_HIST.down.delete(x.pointerId), true);
for (const e of ['pointerup', 'touchend', 'mousedown', 'keydown', 'click']) addEventListener(e, () => { const t = performance.now(); if (t - Math.max(FCC_HIST.push, FCC_HIST.pop) > 150) FCC_HIST.act = t; }, true);
addEventListener('popstate', () => { FCC_HIST.pop = performance.now(); }, true);
let FCC_TCINFO = null; const fccTcInfo = h => FCC_TCINFO ||= h.callWS({ type: 'fast_camera/info' }).catch(() => null);
class LightStream extends HlsStream {
  constructor(video, getHass, fb, fbSrc, lv = '540') { super(video, getHass, null); this.fb = fb; this.fbSrc = fbSrc; this.lv = lv;
    fb.onStall = s => { if (this.cur === fb) this.onStall?.(s); }; fb.onChange = () => this.onChange?.(); }
  get live() { return this.cur === this.fb ? !!this.fb.live : !!this._live; } set live(x) { this._live = x; }
  get pc() { return this.cur === this.fb ? this.fb.pc : null; }
  get kind() { return this.cur === this.fb ? this.fb.kind || 'fallback' : 'light'; }
  get slow() { return this.cur === this.fb && !!this.fb.slow; }
  rate() { return this.cur === this.fb ? this.fb.rate?.() ?? null : null; }
  async start(entity, onFirst) {
    this.stop(); const tok = this.ltok = {}, h = this.getHass(); const i = h && await fccTcInfo(h); if (this.ltok !== tok) return;
    let r = null; if (i?.live && !(this.lv === '540' && LightStream.badUntil > Date.now())) try { r = await h.callWS({ type: 'fast_camera/transcode', entity_id: entity, level: this.lv }); } catch (e) { console.warn('fast-camera-card: light live stream', entity, e.message || e); }
    if (this.ltok !== tok) { if (r) h.callWS({ type: 'fast_camera/transcode/stop', sid: r.sid }).catch(() => {}); return; }
    if (!r) { this.cur = this.fb; return this.fb.start(this.fbSrc, onFirst); }
    this.cur = this; this._preUrl = h.hassUrl(r.url); const p = super.start(entity, onFirst); this.sid = r.sid; return p; }
  stop() { if (this.sid) { const h = this.getHass(); h?.callWS({ type: 'fast_camera/transcode/stop', sid: this.sid }).catch(() => {}); this.sid = null; }
    super.stop(); this.fb?.stop(); }
}
class AutoStream {
  constructor(prim, primSrc, fb, fbSrc, onStall) {
    Object.assign(this, { prim, primSrc, fb, fbSrc, onStall });
    prim.onStall = () => { if (this.cur !== prim) return; if (this.got) this.onStall(); else this._fallback('failed'); };
    fb.onStall = () => { if (this.cur !== fb) return; if (!this.got) AutoStream.badUntil = 0; this.onStall(); };   // the fallback gave no picture either: WebRTC gets another go on the next try
    prim.onChange = fb.onChange = () => this.onChange && this.onChange();
  }
  get live() { return !!this.cur?.live; }
  get pc() { return this.cur?.pc; }
  get kind() { return this.cur === this.prim ? 'webrtc' : this.cur ? 'fallback' : ''; }
  get slow() { return !!this.cur?.slow; }
  rate() { return this.cur?.rate?.() ?? null; }
  start(_, onFirst) {
    this.stop(); const tok = this.tok = {}; this.onFirst = onFirst; this.got = false;
    if (AutoStream.badUntil > Date.now()) { this.cur = this.fb; this.fb.start(this.fbSrc, () => { this.got = true; onFirst && onFirst(); }); return; }
    this.cur = this.prim;
    this.prim.start(this.primSrc, () => { clearTimeout(this.to); this.got = true; AutoStream.badUntil = 0; onFirst && onFirst(); });
    this.to = setTimeout(() => { if (this.tok === tok && !this.got) this._fallback('no picture in ' + FIRST_MS / 1000 + ' s'); }, FIRST_MS);
  }
  _fallback(why) {
    clearTimeout(this.to); if (this.cur !== this.prim) return;
    console.warn(`fast-camera-card: WebRTC ${this.primSrc} — ${why}, switching to ${this.fb.constructor.name} (${this.fbSrc})`);
    AutoStream.badUntil = Date.now() + 600000;
    this.prim.stop(); this.cur = this.fb; this.fb.start(this.fbSrc, () => { this.got = true; this.onFirst && this.onFirst(); });
  }
  stop() { clearTimeout(this.to); this.tok = null; this.prim.stop(); this.fb.stop(); this.cur = null; }
}

// a camera entity that is not a Frigate camera, transport auto: WebRTC through HA → HA's own HLS → the light copy HA encodes
// (fast_camera, plain HTTP like HLS but from a 540p copy, works where the other two do not: a phone on mobile data whose
// WebRTC finds no route and whose HA stream of the camera does not start). Each step has its time for the first frame; a step
// that gives no picture passes to the next. The step that worked is remembered per camera for 10 min and tried first.
class ChainStream {
  constructor(steps, onStall) { this.steps = steps; this.onStall = onStall;   // steps: [{ s: stream, src, ms: first-frame timeout }]
    for (const st of steps) { st.s.onStall = () => { if (this.cur !== st) return; if (this.got) this.onStall?.(); else this._next('failed'); }; st.s.onChange = () => this.onChange?.(); } }
  get live() { return !!this.cur?.s.live; }
  get pc() { return this.cur?.s.pc; }
  get kind() { return this.cur ? this.cur.kind : ''; }
  get slow() { return !!this.cur?.s.slow; }
  rate() { return this.cur?.s.rate?.() ?? null; }
  // mode: 'full' = the original quality only (HD chosen) — no step that re-encodes it; 'copy' = only the copy our server encodes (720p chosen)
  start(_, onFirst, mode) { this.stop(); this.tok = {}; this.onFirst = onFirst; this.got = false; this.tried = 0;
    this.act = mode === 'full' ? this.steps.filter(x => !x.copy) : mode === 'copy' ? this.steps.filter(x => x.copy) : this.steps;
    if (!this.act.length) this.act = this.steps;
    const k = this.steps[0].src + (mode ? '|' + mode : ''), b = ChainStream.ok[k]; this.key = k; this.i = b && b.until > Date.now() && b.i < this.act.length ? b.i : 0; this._go(); }
  _go() { const tok = this.tok, i = this.i, st = this.cur = this.act[i]; this.tried++;
    st.s.start(st.src, () => { if (this.tok !== tok || this.cur !== st) return; clearTimeout(this.to); this.got = true;
      // a re-encoded copy is remembered for 2 min only: the next open tries the original again (full quality when the link allows)
      ChainStream.ok[this.key] = { i, until: Date.now() + (st.copy ? 120000 : 600000) }; console.info(`[fcc] ${st.src}: picture via ${st.kind}${this.tried > 1 ? ` (try ${this.tried})` : ''}`); this.onFirst?.(); });
    clearTimeout(this.to); this.to = setTimeout(() => this.tok === tok && this.cur === st && !this.got && this._next(`no picture in ${st.ms / 1000} s`), st.ms); }
  _next(why) { clearTimeout(this.to); const from = this.cur; from?.s.stop();
    if (this.tried >= this.act.length) { delete ChainStream.ok[this.key]; this.cur = null; return this.onStall?.(); }   // every way failed: the card retries with back-off
    this.i = (this.i + 1) % this.act.length; console.warn(`fast-camera-card: ${from?.kind} ${from?.src} — ${why}, trying ${this.act[this.i].kind}`); this._go(); }
  stop() { clearTimeout(this.to); this.tok = null; for (const st of this.steps) st.s.stop(); this.cur = null; }
}
ChainStream.ok = {};

// every option with its default — nothing else is decided silently
const FCC_DEFAULTS = {
  backend: 'auto',          // recorder engine: auto (by the camera's integration) | frigate | reolink | ha (live only)
  quality: 'auto',          // auto | hd | 720 | sd — auto: SD on the tile, HD when opened (best way the link carries); hd = the original; 720 = our server's 720p copy (cameras not in Frigate)
  slow_link: true,          // quality auto: drop HD to SD when the link delivers < 0.85× real time (retry after 2 min)
  sd_mode: 'auto',          // transport when sd / hd is a camera entity: auto (WebRTC → fallback; a camera with one stream only: the light copy from the fast_camera integration first) | webrtc | mse | hls | light
  hd_mode: 'auto',
  snapshot: true,           // a fresh still picture before live video
  snapshot_height: 360,     // px of that still picture (0 = full size)
  timeline_window: 3600,    // s shown when the timeline opens
  archive_days: 0,          // days the day picker / zoom go back; 0 = the oldest recording the engine has
  media_limit: 60,          // events in the gallery
  known_sub_labels: [],     // sub labels of known objects (Frigate object classification / face, any engine's `sub`, e.g. the owner's own truck): such events get their own colour and legend chip «Known», and their name
  ptz: 'auto',              // PTZ arrows: auto (what Frigate reports) | true | false
  ptz_zoom: 'auto',         // optical zoom ±: auto | true | false
  double_tap: 'expand',     // expand | fullscreen | none
  pinch_popup: true,        // pinch on the tile opens a zoom popup
  rotate_fullscreen: true,  // phone turned landscape → open view goes fullscreen
  muted: true,              // start without sound
  ui_timeout: 6,            // s until the controls hide (0 = never)
  hide_grace: 2.5,          // s the streams keep running after the page is hidden
  offline_after: 9,         // s without a picture → "no signal" screen
  // what is shown — every element can be turned off (timeline / events appear only for a Frigate camera anyway)
  show_name: true,          // camera name on the tile
  show_status: true,        // resolution and FPS badge (bottom corner)
  show_mute: true,          // sound button
  show_photo: true,         // save-photo button
  show_record: true,        // record-video button (record → mm:ss timer → stop → the file is saved)
  show_pip: true,           // picture-in-picture button
  // controls: [light, siren, talk, any entity…] — buttons for the camera's floodlight / siren / microphone / gate…: see FCC_DOMAINS and README
  show_fullscreen: true,    // fullscreen button
  show_menu: true,          // ⋮ menu (hidden by itself when nothing is left in it)
  show_expand: true,        // ⋮ → expand
  show_events: true,        // ⋮ → events gallery
  show_zoom: true,          // ⋮ → digital zoom 1× / 2× / 4×
  show_quality: true,       // ⋮ → quality Auto / HD / SD
  show_timeline: true,      // recordings timeline in the opened views
};
// recorder options (the backend engine) — written in YAML as one `nvr:` block; `frigate:` and flat keys still accepted
const FCC_NVR = { timeline: 'show_timeline', timeline_window: 'timeline_window', archive_days: 'archive_days', events: 'show_events',
  media_limit: 'media_limit', known_sub_labels: 'known_sub_labels', ptz: 'ptz', ptz_zoom: 'ptz_zoom', instance: 'instance', quality: 'rec_quality' };
// show_* key → what it hides
const FCC_SHOW = { show_name: '.name', show_status: '.st', show_mute: '[data-a=mute]', show_photo: '[data-a=snap]', show_record: '[data-a=rec]', show_pip: '[data-a=pip]',
  show_fullscreen: '[data-a=full]', show_menu: '[data-a=more]', show_expand: '.menu [data-a=exp]', show_events: '.menu [data-a=media]',
  show_zoom: '.menu .mz:not(.mq)', show_quality: '.menu .mq', show_timeline: '.tl' };
// known_sub_labels: a YAML list or "a, b" → trimmed names (compared without case)
const fccSubList = v => (Array.isArray(v) ? v : String(v ?? '').split(',')).map(x => String(x ?? '').trim()).filter(Boolean);
const fccBlock = c => { const o = x => x && typeof x === 'object' ? x : null, a = o(c.frigate), b = o(c.nvr); return a || b ? { ...a, ...b } : null; };
// sd / hd when not set: Frigate camera → `<camera>_sub` + the entity (WebRTC, fallback stream `<camera>`);
// other camera → the entity + its `*_clear` / `*_main` sibling if there is one; no entity → hd = sd
let FCC_FRIGATE = null;   // Frigate integration: true / false as HA itself answered (get_config), null = not asked
const fccFrigProbe = h => h.callWS({ type: 'get_config' }).then(r => { const cs = r?.components; FCC_FRIGATE = Array.isArray(cs) ? cs.includes('frigate') : null; return r; }, () => null);
function fccAuto(h, c) {
  const ent = c.entity, a = h?.states?.[ent]?.attributes || {};
  const detected = !!(c.url || typeof c.frigate === 'string') || h?.entities?.[ent]?.platform === 'frigate' || ('camera_name' in a && 'client_id' in a);
  // integration installed? HA's own answer (get_config, asked again after a restart), the page's component list, or a live Frigate camera
  // on this page (its state carries camera_name / client_id only while the integration runs). The page's list can stay stale after an HA restart.
  const hasFrigate = FCC_FRIGATE === true || !h?.config?.components || h.config.components.includes('frigate') || (FCC_FRIGATE !== false && Object.values(h.states || {}).some(x => x?.attributes && 'camera_name' in x.attributes && 'client_id' in x.attributes));
  const be = c.backend || 'auto', frigate = !!ent && (be === 'frigate' ? true : be === 'auto' ? detected && hasFrigate : false);
  const live = !!ent && be !== 'ha' && (be === 'frigate' || detected && hasFrigate);   // live picture: a Frigate entity uses Frigate's go2rtc whatever the recorder; backend: ha = no Frigate at all
  // recorder engine: frigate | reolink (the HA Reolink integration: SD card / NVR recordings) | ha (live only)
  const engine = !ent ? 'ha' : frigate ? 'frigate' : be === 'reolink' || (be === 'auto' && h?.entities?.[ent]?.platform === 'reolink') ? 'reolink' : 'ha';
  const cam = c.camera || a.camera_name || (ent ? ent.split('.')[1] : c.title || 'camera');
  let sd = c.sd ?? c.sub_stream ?? c.rtsp, hd = c.hd ?? c.hd_entity ?? c.rtsp_hd ?? (c.stream && !live ? c.stream : undefined);
  const autoSd = sd == null, autoHd = hd == null;
  if (autoSd) sd = live ? `${cam}_sub` : ent;
  if (autoHd) { if (live) hd = ent; else if (ent) { const s2 = ent.replace(/_fluent$/, '_clear').replace(/_sub$/, '_main'); hd = h?.states?.[s2] ? s2 : ent; } else hd = sd; }
  return { frigate, live, engine, detected, hasFrigate, cam, sd, hd, autoSd, autoHd };
}
// ───── recorder engines: one contract, one class per recorder (ideas from Advanced Camera Card engines + Scrypted) ─────
// All times are epoch seconds. Everything goes through Home Assistant (its WebSocket API / signed proxy paths):
// the card never holds recorder credentials.
//   caps                → { timeline, events, ptz: { pt, zoom } }  — what the engine can ever do (forced options can't go beyond it)
//   check()             → null if usable, else a message for the user (integration missing, camera not found…)
//   archiveFrom()       → oldest moment with recordings (or null)
//   timeline(from, to)  → { ranges: [[start, end]…], events: [{ id, start, label }…] }
//   playback(t, end, stat?) → null (nothing at/after t) | { url, kind: 'hls'|'mp4', t (real start), offset (s into the media), map: [[wall, media, len]…] }
//                         stat (optional): the engine stamps stat.segs / stat.sign = performance.now() for the tap timing log
//   tcLevels()          → light-stream levels the server part offers (['360','540','720']) or null — any engine (base class)
//   playback(…, lv)     → lv = '360' | '540' | '720': one light level (an EVENT playlist that grows while HA encodes: pb.live,
//                         pb.sid); 'abr' (when engine.abr): one multi-quality player { abr: true, levels, sid } — the server part
//                         encodes ANY recording (a Frigate span, any media-source file); 'sub' may come back for a light ask when
//                         engine.ownLight (the source's own light copy, nothing encoded); 'hd' / none = the original.
//                         drop(pb) — the card no longer needs that piece (stops the encoder)
//   frame(t)            → (optional) data: URL of a still of moment t, shown at once after a tap (the server part: any source)
//   abr / ownLight / serial / slowFind → capabilities the card asks instead of the engine's type: multi-quality player;
//                         own light copies (Auto stays light, Original shows the light copy first); one load at a time (a new
//                         tap aborts at once); the source searches its storage first (the wait label says so at once)
//   starter             → seconds of the first piece after a tap (0 = the engine serves whole files / pieces as they are).
//                         > 0 means the recorder cuts a piece at any [t, end] (to key frames): the card plays a short piece first,
//                         then chains the next ones from the media end, each as long as the measured link allows (_pbPre)
//   events(limit)       → [{ id, start, label, sub, clip: bool, thumb: bool, raw }] newest first
//   media(ev, kind)     → url for 'thumb' | 'clip' | 'snapshot'  (+ kind of the clip: hls / mp4)
//   ptzCaps()           → { pt, zoom } ;  ptz(action, arg) — only the engine's own services
// wall time y-m-d h:m:s in an IANA zone (HA's time zone) → epoch seconds; no zone → the browser's
function fccWall(tz, y, mo, d, hh = 0, mi = 0, ss = 0) {
  if (!tz) return new Date(y, mo - 1, d, hh, mi, ss).getTime() / 1000;
  const want = Date.UTC(y, mo - 1, d, hh, mi, ss);
  const off = ms => { const p = {}; for (const x of new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(ms))) p[x.type] = +x.value;
    return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - ms; };
  let t = want - off(want); t = want - off(t); return t / 1000;
}
const fccJ = r => typeof r === 'string' ? JSON.parse(r) : r;
class FccEngineHA {   // live only
  constructor(card) { this.card = card; }
  get h() { return this.card._hass; }
  get caps() { return { timeline: false, events: false, ptz: { pt: false, zoom: false } }; }
  get starter() { return 0; }
  get abr() { return false; }       // playback(…, 'abr') gives one multi-quality player (the server part encodes any recording)
  get ownLight() { return false; }  // the source has its own light copy of each recording (a camera's sub-stream file): playback(…, light) may answer lv 'sub'
  get serial() { return false; }    // the source serves one recording at a time (a camera's SD card): a new tap aborts the load at once
  get slowFind() { return false; }  // the source searches its storage before it sends (labels: "the camera is looking…" at once)
  async check() { return null; }
  async archiveFrom() { return null; }
  async timeline() { return { ranges: [], events: [] }; }
  async playback() { return null; }
  // the server part (fast_camera integration): light-stream levels it can encode to, null = not installed (asked again after 5 min)
  tcLevels() { const c = this._tcl; if (c && (c.ok || Date.now() - c.at < 300000)) return c.p;
    const p = this.h.callWS({ type: 'fast_camera/info' }).then(r => { this._vodAt = !!r?.vod_at; return r?.transcode && r.levels?.length ? r.levels : null; }, () => null);
    this._tcl = { at: Date.now(), p }; p.then(v => { if (this._tcl?.p === p) this._tcl.ok = !!v; }); return p; }
  drop(pb) { if (pb?.sid) this.h.callWS({ type: 'fast_camera/transcode/stop', sid: pb.sid }).catch(() => {}); }
  async events() { return []; }
  async media() { return null; }
  async ptzCaps() { return { pt: false, zoom: false }; }
  ptz() {}
}
class FccEngineFrigate extends FccEngineHA {
  get caps() { return { timeline: !this.card.base, events: true, ptz: { pt: true, zoom: true } }; }
  // a tap first plays a short piece: Frigate serves a recording in 10–16 s pieces of the main stream (4–6 MB, 5–15 s on 4G before
  // the first frame); a 4 s piece is ~1.5 MB. The rest of the hour is loaded behind it and takes over seamlessly (_pbPre / _seek swap)
  get starter() { return 4; }
  get abr() { return true; }   // with the server part: one multi-quality playlist per hour (playback(…, 'abr'))
  async check() { return this.card._noFrigate ? T('noFrigate') : null; }
  get q() { return { instance_id: this.card.inst, camera: this.card.cam }; }
  // Frigate 0.17+: a playlist with an init segment for each recorded clip. The plain one has the last clip's for the whole span: what was
  // recorded before a change of the camera's encoder decodes to grey or stripes. The version is in the device: "<integration>/<Frigate>"
  get _vod() { const ver = d => { const m = d?.manufacturer === 'Frigate' && /^(\d+)\.(\d+)/.exec(String(d.model || '').split('/').pop()); return m ? +m[1] * 1000 + +m[2] : 0; }, D = this.h.devices || {};
    const own = ver(D[this.h.entities?.[this.card.c.entity]?.device_id]), all = own ? [own] : Object.values(D).map(ver).filter(Boolean);
    return all.length && Math.min(...all) >= 17 ? 'vod/clip' : 'vod'; }
  // per-day / per-hour summary (one small request; cached 10 min): the archive start and the wide (> 1.5 day) timeline
  async _summary() { const c = this._sum; if (c && Date.now() - c.at < 600000) return c.p;
    const p = this.h.callWS({ type: 'frigate/recordings/summary', ...this.q, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }).then(fccJ).then(r => r || []);
    this._sum = { at: Date.now(), p }; p.catch(() => { if (this._sum?.p === p) this._sum = null; }); return p; }
  async archiveFrom() {
    const d = (await this._summary()).map(x => x.day).filter(Boolean).sort()[0]; if (!d) return null;
    const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd).getTime() / 1000; }
  // recorded segments, cached per covered interval: the 60 s refresh, zoom and every tap ask Frigate only for what is missing
  // (1 h of 10 s segments ≈ 60 KB of JSON — on 4G that was paid again on each refresh and each tap)
  async _segs(a, b) { a = Math.floor(a); b = Math.ceil(b);
    const get = (x, y) => this.h.callWS({ type: 'frigate/recordings/get', ...this.q, after: x, before: y }).then(fccJ).then(r => (r || []).map(g => [g.start_time, g.end_time]));
    const now = Date.now() / 1000, fin = y => Math.min(y, Math.floor(now) - 90);   // Frigate adds a segment a little after it ends: the newest 90 s stay open
    let c = this._sc;
    if (c && a < c.b + 1 && b > c.a - 1) {   // touches the cache: only the missing edges
      const parts = []; if (a < c.a) parts.push(get(a, c.a + 1)); if (b > c.b) parts.push(get(c.b, b));
      if (parts.length) { const add = (await Promise.all(parts)).flat(); if (this._sc !== c) return this._segs(a, b);
        const seen = new Set(c.s.map(g => Math.round(g[0] * 10))); for (const g of add) { const k = Math.round(g[0] * 10); if (!seen.has(k)) { seen.add(k); c.s.push(g); } }
        c.s.sort((x, y) => x[0] - y[0]); c.a = Math.min(c.a, a); c.b = Math.max(c.b, fin(b)); }
    } else { const s = (await get(a, b)).sort((x, y) => x[0] - y[0]); c = this._sc = { a, b: Math.max(a, fin(b)), s }; }
    return c.s.filter(x => x[1] > a && x[0] < b); }   // the API may return segments outside the range
  async _hours(from, to) {   // wide windows: whole hours with recordings from the summary instead of thousands of segments
    const out = []; for (const d of await this._summary()) { const [y, m, dd] = String(d.day || '').split('-').map(Number); if (!y || !Array.isArray(d.hours)) return null;
      for (const h of d.hours) { if (h.duration == null) return null; if (!(+h.duration > 0)) continue;   // block length = recorded time in that hour (1 h ≈ a few px here)
        const a = new Date(y, m - 1, dd, +h.hour).getTime() / 1000; if (a + 3600 > from && a < to) out.push([a, a + Math.min(3600, Math.max(60, +h.duration))]); } }
    return out.sort((x, y) => x[0] - y[0]); }
  // events of the window; cached like the segments — a refresh asks only for new ones and for those still going on
  async _evs(from, to) { from = Math.floor(from); to = Math.ceil(to);
    const get = (x, y) => this.h.callWS({ type: 'frigate/events/get', instance_id: this.card.inst, cameras: [this.card.cam], after: x, before: y, limit: 300 }).then(fccJ).then(r => r || []);
    let c = this._ec;
    if (c && from >= c.a && from < c.b) {
      const open = [...c.m.values()].filter(e => !e.end_time && e.start_time > to - 7200).map(e => e.start_time), x = Math.floor(Math.min(c.b - 60, ...open.map(o => o - 1)));
      if (to > x) { const add = await get(x, to); if (this._ec !== c) return this._evs(from, to); for (const e of add) c.m.set(e.id, e); c.b = Math.max(c.b, to); }
    } else { const r = await get(from, to); c = this._ec = { a: r.length >= 300 ? Math.max(from, Math.floor(Math.min(...r.map(e => e.start_time)))) : from, b: to, m: new Map(r.map(e => [e.id, e])) }; }
    return [...c.m.values()].filter(e => e.start_time >= from - 1 && e.start_time < to); }
  async timeline(from, to) {
    const wide = to - from > 86400 * 1.5;
    const [ranges, ev] = await Promise.all([(wide ? this._hours(from, to).then(h => h || this._segs(from, to)) : this._segs(from, to)).catch(() => []), this._evs(from, to).catch(() => [])]);
    return { ranges, events: (ev || []).map(e => ({ id: e.id, start: e.start_time, end: e.end_time, label: e.label, sub: Array.isArray(e.sub_label) ? e.sub_label[0] : e.sub_label || '',
      zones: e.zones || [], desc: e.data?.description || e.description || '', thumb: true })) }; }   // per event: who / where / how long + the GenAI description, shown when its mark is tapped
  // the VOD playlist is signed in parallel with the segment lookup (one round trip instead of two; a gap jump re-signs)
  // a still of the moment (540p JPEG, ~20–40 KB, one round trip): on screen right after a tap, while the stream starts
  async frame(t) { const r = await this.h.callWS({ type: 'fast_camera/frame', instance_id: this.card.inst, camera: this.card.cam, time: Math.round(t * 100) / 100 }); return `data:image/jpeg;base64,${r.jpeg}`; }
  async playback(t, end, st, lv) {
    const abr = lv === 'abr'; let tc = !!lv && lv !== 'hd' && !abr;
    t = Math.round(t * 100) / 100; end = Math.round(end * 100) / 100;   // exact times (Frigate takes fractions): pieces of a chain must meet
    const span = end - t, now = Math.floor(Date.now() / 1000);   // span: 4 s starter or up to 1 h
    const path = (s, e) => `/api/frigate/${encodeURIComponent(this.card.inst)}/${this._vod}/${encodeURIComponent(this.card.cam)}/start/${s}/end/${e}/index.m3u8`;
    const sign = (s, e, at) => abr ? this.h.callWS({ type: 'fast_camera/vod', instance_id: this.card.inst, camera: this.card.cam, start: s, end: e, ...(this._vodAt && at > 0 ? { at } : {}) })
      .catch(e => { console.warn('fast-camera-card: multi-quality playlist failed, original recording', e); lv = 'hd'; return this.h.callWS({ type: 'auth/sign_path', path: path(s, e), expires: 3600 }); })
      : tc ? this.h.callWS({ type: 'fast_camera/transcode', instance_id: this.card.inst, camera: this.card.cam, start: s, end: e, level: lv })
      .catch(e => { console.warn('fast-camera-card: light stream failed, original recording', e); tc = false; return sign(s, e); })   // server part broken → the original
      : this.h.callWS({ type: 'auth/sign_path', path: path(s, e), expires: 3600 });
    // the multi-quality playlist starts at the recording segment's own start (a key frame there): Frigate cuts a span at the first
    // key frame after its start, up to 2 s later — that was the 2–4 s step back after a tap. The player then starts at the exact moment
    if (abr) { const sg = await this._segs(Math.floor(t) - 12, Math.min(now, Math.max(end, Math.floor(t) + 3600))).then(x => x.filter(g => g[1] > t));   // a failed lookup (slow link) is an error, not "nothing recorded" (that went live)
      if (st) st.segs = performance.now(); if (!sg.length) return null;
      const s0 = sg[0][0], t1 = Math.max(t, s0), e1 = Math.min(s0 + 3600, Math.max(end, Math.min(now, t1 + span)));   // a span is at most 1 h (HA refuses longer)
      const r = await sign(Math.round(s0 * 100) / 100, e1, Math.round((t1 - s0) * 100) / 100); if (st) st.sign = performance.now();
      let acc = 0; const map = sg.filter(g => g[0] < e1).map(([a, b]) => { const x0 = Math.max(a, s0), d = Math.max(0, Math.min(b, e1) - x0), m = [x0, acc, d]; acc += d; return m; });
      if (r.levels) return { url: this.h.hassUrl(r.url), kind: 'hls', t: t1, offset: t1 - s0, map, lv: 'abr', sid: r.sid, abr: true, levels: r.levels };
      return { url: this.h.hassUrl(r.path), kind: 'hls', t: t1, offset: t1 - s0, map, lv: 'hd' }; }   // (no server part after all: the original, same start)
    const p0 = sign(t, end); p0.catch(() => {});
    const segs = await this._segs(Math.floor(t) - 12, Math.min(now, Math.max(end, Math.floor(t) + 3600))).then(x => x.filter(g => g[1] > t)).catch(e => { p0.then(r => this.drop(r), () => {}); throw e; }); if (st) st.segs = performance.now();
    if (!segs.length) { p0.then(r => this.drop(r), () => {}); return null; }
    const jump = segs[0][0] > t + 1; if (jump) { t = Math.round(segs[0][0] * 100) / 100; end = Math.max(end, Math.min(now, t + span)); }   // motion-only recording: jump over the gap to the next piece
    let acc = 0; const map = segs.filter(g => g[0] < end).map(([a, b]) => { const s0 = Math.max(a, t), d = Math.max(0, Math.min(b, end) - s0), e = [s0, acc, d]; acc += d; return e; });
    if (!map.length) { p0.then(r => this.drop(r), () => {}); return null; }
    if (jump) p0.then(r => this.drop(r), () => {});
    const r = await (jump ? sign(t, end) : p0); if (st) st.sign = performance.now();
    if (r.levels) return { url: this.h.hassUrl(r.url), kind: 'hls', t, offset: 0, map, lv: 'abr', sid: r.sid, abr: true, levels: r.levels };
    return r.sid ? { url: this.h.hassUrl(r.url), kind: 'hls', t, offset: 0, map, lv, sid: r.sid, live: true } : { url: this.h.hassUrl(r.path), kind: 'hls', t, offset: 0, map, lv: 'hd' }; }
  async events(limit) {
    const ev = fccJ(await this.h.callWS({ type: 'frigate/events/get', instance_id: this.card.inst, cameras: [this.card.cam], limit }));
    return (ev || []).map(e => ({ id: e.id, start: e.start_time, end: e.end_time, label: e.label || '', sub: Array.isArray(e.sub_label) ? e.sub_label[0] : e.sub_label || '', clip: !!e.has_clip, thumb: true, raw: e })); }
  async media(e, kind) {
    const id = encodeURIComponent(e.id), b = this.card.base;
    if (b) return { url: `${b.http}/api/events/${id}/${kind === 'thumb' ? 'thumbnail.webp' : kind === 'clip' ? 'clip.mp4' : 'snapshot.jpg'}`, kind: 'mp4' };
    return { url: this.h.hassUrl(`/api/frigate/${encodeURIComponent(this.card.inst)}/notifications/${id}/${kind === 'clip' ? 'clip.mp4' : kind === 'thumb' ? 'thumbnail.jpg' : 'snapshot.jpg'}`), kind: 'mp4' }; }
  async ptzCaps() { const r = fccJ(await this.h.callWS({ type: 'frigate/ptz/info', ...this.q })), f = r?.features || [];
    return { pt: f.includes('pt'), zoom: f.includes('zoom') || f.includes('zoom-r') }; }
  ptz(action, argument) { const data = { entity_id: this.card.c.entity, action }; if (argument) data.argument = argument;
    return this.h.callService('frigate', 'ptz', data); }
}
// Reolink integration: recordings on the camera's SD card / the NVR, through HA's media browser
// (camera → resolution → day → files "HH:MM:SS 0:01:12 Person"); each file = a timeline piece and an event.
class FccEngineReolink extends FccEngineHA {
  get caps() { return { timeline: true, events: true, ptz: { pt: false, zoom: true } }; }
  get abr() { return true; } get ownLight() { return true; } get serial() { return true; } get slowFind() { return true; }
  async check() {
    if (this.h.config?.components && !this.h.config.components.includes('reolink')) return T('noReolink');
    try { if (!await this._root()) return T('noReolinkCam'); } catch (_) { return T('noReolinkCam'); }
    return null; }
  get tz() { return this.h.config?.time_zone; }
  _ts(s) { return s.length < 14 ? NaN : fccWall(this.tz, +s.slice(0, 4), +s.slice(4, 6), +s.slice(6, 8), +s.slice(8, 10), +s.slice(10, 12), +s.slice(12, 14)); }   // camera wall time = HA's time zone
  async _root() {   // media-source id of this camera: CAM|<config entry>|<channel>
    if (this._cam) return this._cam;
    const ent = this.card.c.entity, dev = this.h.devices?.[this.h.entities?.[ent]?.device_id], entry = dev?.config_entries?.[0]; if (!entry) return null;
    const r = await this.h.callWS({ type: 'media_source/browse_media', media_content_id: 'media-source://reolink' });
    const mine = (r.children || []).filter(x => x.media_content_id.includes(`|${entry}|`));
    const ch = JSON.stringify(dev?.identifiers || []).match(/_ch(\d+)"/)?.[1];   // NVR channel device: "<uid>_ch<N>"
    const c = (ch != null && mine.find(x => x.media_content_id.endsWith(`|${entry}|${ch}`))) || mine.find(x => x.title === dev?.name_by_user || x.title === dev?.name)
      || (mine.length === 1 ? mine[0] : null);   // several channels and no match → none (never another camera's archive)
    return this._cam = c && c.media_content_id.replace('media-source://reolink/CAM|', ''); }   // "<entry>|<ch>"
  async _days(stream = this.stream) { const k = await this._root(); if (!k) return [];
    const today = new Date().toDateString(), c = (this._dc ||= {})[stream]; if (c && Date.now() - c.at < 300000 && c.day === today) return c.list;
    const r = await this.h.callWS({ type: 'media_source/browse_media', media_content_id: `media-source://reolink/RES|${k}|${stream}` });
    return (this._dc[stream] = { at: Date.now(), day: today, list: (r.children || []).map(x => { const [y, m, d] = x.title.split('/').map(Number); return { t: fccWall(this.tz, y, m, d), id: x.media_content_id }; }).sort((a, b) => a.t - b.t) }).list; }
  get stream() { return 'main'; }
  async _files(day) {   // one day, cached (today: 1 min)
    this._fc ||= {}; const today = day.t > Date.now() / 1000 - 90000, c = this._fc[day.id];
    if (c && (!today || Date.now() - c.at < 60000)) return c.f;
    const r = await this.h.callWS({ type: 'media_source/browse_media', media_content_id: day.id });
    const f = (r.children || []).map(x => { const p = x.media_content_id.split('|'), a = this._ts(p[p.length - 2] || ''), b = this._ts(p[p.length - 1] || '');
      const tr = x.title.trim().split(/\s+/).slice(2).map(w => w.toLowerCase());   // triggers after time + duration
      return { id: x.media_content_id, start: a, end: b > a ? b : a + 30, label: tr.join(' '), tag: tr[0] || '' }; })
      .filter(x => isFinite(x.start)).sort((x, y) => x.start - y.start);
    this._fc[day.id] = { at: Date.now(), f }; return f; }
  async _range(from, to, stream) { const days = (await this._days(stream)).filter(d => d.t + 86400 > from && d.t < to); let out = [];
    for (const d of days) out = out.concat(await this._files(d)); return out.filter(x => x.end > from && x.start < to); }
  async archiveFrom() { return (await this._days())[0]?.t ?? null; }
  async timeline(from, to) { const f = await this._range(from, to);
    return { ranges: f.map(x => [x.start, x.end]), events: f.filter(x => x.tag && x.tag !== 'motion' && x.tag !== 'timer').map(x => ({ id: x.id, start: x.start, label: x.tag })) }; }
  // a still of the moment from the file that holds it (the light stream's server part)
  async frame(t) { const x = (await this._range(t - 600, t + 600)).find(f => f.end > t); if (!x) throw new Error('no file');
    const r = await this.h.callWS({ type: 'fast_camera/frame', media_id: x.id, seek: Math.max(0, t - x.start) }); return `data:image/jpeg;base64,${r.jpeg}`; }
  async playback(t, end, st, lv) {   // the file that holds t, else the next one (files are motion clips); lv = a light-stream level: HA re-encodes the file from t
    const f = await this._range(t - 300, t + 86400); const x = f.find(y => y.end > t); if (!x) return null;
    const s = Math.max(t, x.start);
    // a light level on a Reolink: the camera records a sub-stream copy of every file (640×480, a few hundred kbit/s) — play it as it is:
    // no encoding on HA's 2 cores and a fraction of the bytes; the server re-encodes the main file only when there is no sub file
    if (lv && lv !== 'hd') try { const y = (await this._range(s - 1, s + 1, 'sub')).find(z => z.end > s && z.start <= s + 1);
      if (y) { const r = await this.h.callWS({ type: 'media_source/resolve_media', media_content_id: y.id });
        console.info(`[fcc] reolink recording ${new Date(s * 1000).toLocaleTimeString()}: sub-stream file (asked ${lv})`);
        return { url: this.h.hassUrl(r.url), kind: /\.m3u8/.test(r.url) ? 'hls' : 'mp4', t: s, offset: s - y.start, map: [[y.start, 0, y.end - y.start]], lv: 'sub' }; } } catch (e) { console.warn('fast-camera-card: sub-stream file', e); }
    if (lv === 'abr') try { const q = await this.h.callWS({ type: 'fast_camera/vod', media_id: x.id, levels: ['360', '540', '720'], ...(this._vodAt && s > x.start ? { at: s - x.start } : {}) });   // no sub file: the server's multi-quality player of the file
      return { url: this.h.hassUrl(q.url), kind: 'hls', t: s, offset: s - x.start, map: [[x.start, 0, x.end - x.start]], lv: 'abr', sid: q.sid, abr: true, levels: q.levels }; } catch (e) { console.warn('fast-camera-card: multi-quality player failed, original file', e); }
    if (lv && lv !== 'hd' && lv !== 'abr') try { const q = await this.h.callWS({ type: 'fast_camera/transcode', media_id: x.id, seek: s - x.start, level: lv });
      return { url: this.h.hassUrl(q.url), kind: 'hls', t: s, offset: 0, map: [[s, 0, x.end - s]], lv, sid: q.sid, live: true }; } catch (e) { console.warn('fast-camera-card: light stream failed, original file', e); }
    const r = await this.h.callWS({ type: 'media_source/resolve_media', media_content_id: x.id });   // signed by HA
    return { url: this.h.hassUrl(r.url), kind: /\.m3u8/.test(r.url) ? 'hls' : 'mp4', t: s, offset: s - x.start, map: [[x.start, 0, x.end - x.start]], lv: 'hd' }; }
  async events(limit) { const days = (await this._days()).slice().reverse(); let out = [];
    for (const d of days) { out = out.concat((await this._files(d)).slice().reverse()); if (out.length >= limit) break; }
    return out.slice(0, limit).map(x => ({ id: x.id, start: x.start, end: x.end, label: x.label || 'motion', sub: '', clip: true, thumb: false })); }
  async media(e, kind) { if (kind !== 'clip') return null; const r = await this.h.callWS({ type: 'media_source/resolve_media', media_content_id: e.id });
    return { url: this.h.hassUrl(r.url), kind: /\.m3u8/.test(r.url) ? 'hls' : 'mp4' }; }
  _zoomEnt() { const dev = this.h.entities?.[this.card.c.entity]?.device_id; if (!dev) return null;
    return Object.values(this.h.entities || {}).find(e => e.device_id === dev && e.platform === 'reolink' && e.entity_id.startsWith('number.') && /_zoom$/.test(e.entity_id))?.entity_id; }
  async ptzCaps() { return { pt: false, zoom: !!this._zoomEnt() }; }   // pan / tilt: Reolink PTZ models use reolink.ptz_move — not wired yet
  ptz(action, argument) { const z = this._zoomEnt(); if (action !== 'zoom' || !z) return;
    const st = this.h.states[z], a = st?.attributes || {}, step = Math.max(1, Math.round(((a.max ?? 33) - (a.min ?? 0)) / 8));
    const v = Math.max(a.min ?? 0, Math.min(a.max ?? 33, (+st?.state || 0) + (argument === 'out' ? -step : step)));
    return this.h.callService('number', 'set_value', { entity_id: z, value: v }); }
}
const FCC_ENGINES = { frigate: FccEngineFrigate, reolink: FccEngineReolink, ha: FccEngineHA };
// a confirm dialog over the whole Home Assistant page, in HA's own look: its dialog tokens (surface, radius, fonts, scrim) and its own
// ha-button elements; follows the theme (dark / light / custom). Resolves true / false; Esc, a tap on the scrim or Cancel = false.
function fccConfirm(title, sub, yes, icon = 'mdi:help-circle-outline', sl = null) {   // sl = { value, min, max, step, unit, icon } → resolves with the chosen value instead of true
  document.querySelector('.fcc-confirm')?.remove();
  return new Promise(done => {
    const o = document.createElement('div'); o.className = 'fcc-confirm';
    const css = `.fcc-confirm{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;
        background:var(--mdc-dialog-scrim-color,rgba(0,0,0,.32));-webkit-backdrop-filter:var(--dialog-backdrop-filter,brightness(68%));backdrop-filter:var(--dialog-backdrop-filter,brightness(68%));
        font-family:var(--ha-font-family-body,Roboto,Noto,sans-serif);animation:fcc-cf-in .15s ease-out}
      .fcc-confirm .sf{width:100%;max-width:400px;box-sizing:border-box;padding:24px 24px 16px;border-radius:var(--ha-dialog-border-radius,24px);
        background:var(--ha-dialog-surface-background,var(--mdc-theme-surface,var(--card-background-color,#1c1c1c)));color:var(--primary-text-color);
        box-shadow:var(--ha-dialog-box-shadow,0 11px 15px -7px rgba(0,0,0,.2),0 24px 38px 3px rgba(0,0,0,.14),0 9px 46px 8px rgba(0,0,0,.12));animation:fcc-cf-up .18s ease-out}
      .fcc-confirm .hd{display:flex;gap:16px;align-items:center}
      .fcc-confirm .ic{flex:none;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(var(--rgb-primary-color,0,154,199),.15);color:var(--primary-color)}
      .fcc-confirm .t{font-size:var(--ha-font-size-2xl,24px);font-weight:var(--ha-font-weight-normal,400);line-height:1.3}
      .fcc-confirm .s{margin-top:2px;font-size:var(--ha-font-size-m,14px);color:var(--secondary-text-color)}
      .fcc-confirm .ac{display:flex;gap:8px;justify-content:flex-end;margin-top:24px}
      .fcc-confirm .sl{display:flex;align-items:center;gap:12px;margin-top:20px;color:var(--secondary-text-color)}
      .fcc-confirm .sl input{flex:1;min-width:0;height:28px;margin:0;accent-color:var(--state-light-active-color,#ffb300)}
      .fcc-confirm .sl span{min-width:44px;text-align:right;font-weight:500;color:var(--primary-text-color);font-variant-numeric:tabular-nums}
      .fcc-confirm .fb{min-width:64px;height:40px;padding:0 16px;border:0;border-radius:20px;font:inherit;font-weight:500;font-size:14px;cursor:pointer;background:transparent;color:var(--primary-color)}
      .fcc-confirm .fb.pr{background:var(--primary-color);color:var(--text-primary-color,#fff)}
      @keyframes fcc-cf-in{from{opacity:0}} @keyframes fcc-cf-up{from{opacity:0;transform:scale(.96)}}`;
    o.innerHTML = `<style>${css}</style><div class="sf" role="alertdialog" aria-modal="true"><div class="hd"><div class="ic"><ha-icon></ha-icon></div><div><div class="t"></div><div class="s"></div></div></div>${sl ? '<div class="sl"><ha-icon></ha-icon><input type="range"><span></span></div>' : ''}<div class="ac"></div></div>`;
    o.querySelector('.ic ha-icon').setAttribute('icon', icon); o.querySelector('.t').textContent = title; o.querySelector('.s').textContent = sub; if (!sub) o.querySelector('.s').remove();
    const btn = (label, primary, val) => { let b;
      if (customElements.get('ha-button')) { b = document.createElement('ha-button'); if (!primary) b.setAttribute('appearance', 'plain'); }   // HA's own button: its theme, ripple and focus ring
      else { b = document.createElement('button'); b.className = 'fb' + (primary ? ' pr' : ''); }
      b.textContent = label; b.dataset.c = val; o.querySelector('.ac').appendChild(b); return b; };
    const no = btn(T('cancel'), false, 'no'); btn(yes, true, 'yes');
    const rg = sl && o.querySelector('.sl input');
    if (rg) { o.querySelector('.sl ha-icon').setAttribute('icon', sl.icon || 'mdi:brightness-6'); Object.assign(rg, { min: sl.min ?? 1, max: sl.max ?? 100, step: sl.step ?? 1 }); rg.value = sl.value; if (sl.color) rg.style.accentColor = sl.color;
      const pv = () => { o.querySelector('.sl span').textContent = fccPv(rg.value, sl.unit ?? '%'); }; pv(); rg.addEventListener('input', pv); }
    const end = v => { removeEventListener('keydown', key, true); o.remove(); done(v && rg ? +rg.value : v); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } };
    o.addEventListener('click', e => { const c = e.composedPath().find(x => x.dataset?.c)?.dataset.c; if (c) end(c === 'yes'); else if (e.target === o) end(false); });
    addEventListener('keydown', key, true); document.body.appendChild(o); setTimeout(() => no.focus?.(), 50);   // Enter on the focused Cancel never switches anything by accident
  });
}
// event label → kind (colour + legend group): Frigate objects / audio labels, Reolink triggers
const FCC_KINDS = ['known', 'person', 'vehicle', 'animal', 'audio', 'motion', 'other'];
const fccKind = l => { l = String(l || '').toLowerCase();
  if (/person|people|face|visitor|human/.test(l)) return 'person';
  if (/car|vehicle|truck|bus|motorcycle|bicycle|bike|boat|license/.test(l)) return 'vehicle';
  if (/dog|cat|bird|animal|pet|horse|bear|deer|fox|raccoon|squirrel/.test(l)) return 'animal';
  if (/speech|bark|scream|yell|shout|crying|glass|siren|alarm|audio|sound|music|knock|doorbell|baby|cry/.test(l)) return 'audio';
  if (/motion|move/.test(l)) return 'motion';
  return 'other'; };
// an event's kind: 'known' when its sub label is one of known_sub_labels (set when the timeline loads), else by its label
const fccEvK = e => e.kind || fccKind(e.label);
// ───── camera controls (`controls:`): buttons for any Home Assistant entity, or a talk stream — one contract, no brand-specific code ─────
// item = { preset?: light | siren | talk, entity | source, action?, confirm?, level?, level_from?, duration?, data?, name?, icon?, icon_off?, color?, place?: bar | menu }
// FCC_DOMAINS = what the card knows about HA entity types: default tap action, service, what counts as "on", the entity's own level (slider)
const fccFeat = (s, bit) => !!((s?.attributes?.supported_features || 0) & bit);
const fccOnOff = on => on ? 'turn_on' : 'turn_off';
const FCC_DOMAINS = {
  light: { act: 'toggle', on: s => s === 'on', svc: fccOnOff, icon: 'mdi:lightbulb',
    lvl: { ok: s => (s?.attributes?.supported_color_modes || []).some(m => m !== 'onoff'), icon: 'mdi:brightness-6', min: 1, live: 'on',
      get: s => s?.state === 'on' && s.attributes.brightness != null ? Math.max(1, Math.round(s.attributes.brightness / 2.55)) : null,
      set: v => ['turn_on', { brightness_pct: v }], onData: v => ({ brightness_pct: v }) } },
  switch: { act: 'toggle', on: s => s === 'on', svc: fccOnOff, icon: 'mdi:toggle-switch-variant' },
  input_boolean: { act: 'toggle', on: s => s === 'on', svc: fccOnOff, icon: 'mdi:toggle-switch-variant' },
  siren: { act: 'toggle', on: s => s === 'on', svc: fccOnOff, icon: 'mdi:alarm-light', dur: s => fccFeat(s, 16),   // SirenEntityFeature.DURATION
    lvl: { ok: s => fccFeat(s, 8), icon: 'mdi:volume-high', min: 0, live: 'on', get: () => null,   // VOLUME_SET; the volume is not reported back
      set: v => ['turn_on', { volume_level: v / 100 }], onData: v => ({ volume_level: v / 100 }) } },
  fan: { act: 'toggle', on: s => s === 'on', svc: fccOnOff, icon: 'mdi:fan',
    lvl: { ok: s => fccFeat(s, 1), icon: 'mdi:fan', min: 0, live: true, get: s => s?.attributes?.percentage ?? null, set: v => ['set_percentage', { percentage: v }] } },
  cover: { act: 'toggle', on: s => s === 'open' || s === 'opening', svc: on => on ? 'open_cover' : 'close_cover', icon: 'mdi:garage-open', icon_off: 'mdi:garage', open: true,
    lvl: { ok: s => fccFeat(s, 4), icon: 'mdi:arrow-expand-vertical', min: 0, live: true, get: s => s?.attributes?.current_position ?? null, set: v => ['set_cover_position', { position: v }] } },
  valve: { act: 'toggle', on: s => s === 'open' || s === 'opening', svc: on => on ? 'open_valve' : 'close_valve', icon: 'mdi:valve-open', icon_off: 'mdi:valve-closed', open: true,
    lvl: { ok: s => fccFeat(s, 4), icon: 'mdi:arrow-expand-vertical', min: 0, live: true, get: s => s?.attributes?.current_position ?? null, set: v => ['set_valve_position', { position: v }] } },
  lock: { act: 'toggle', on: s => ['unlocked', 'open', 'opening', 'unlocking'].includes(s), svc: on => on ? 'unlock' : 'lock', icon: 'mdi:lock-open-variant', icon_off: 'mdi:lock', open: true },
  button: { act: 'press', svc: () => 'press', icon: 'mdi:gesture-tap-button' },
  input_button: { act: 'press', svc: () => 'press', icon: 'mdi:gesture-tap-button' },
  script: { act: 'press', on: s => s === 'on', svc: () => 'turn_on', icon: 'mdi:script-text-play' },
  scene: { act: 'press', svc: () => 'turn_on', icon: 'mdi:palette' },
  automation: { act: 'press', svc: () => 'trigger', icon: 'mdi:robot' },
  number: { act: 'level', icon: 'mdi:tune-variant', lvl: { ok: () => true, num: true, icon: 'mdi:tune-variant', live: true, get: s => s && !isNaN(+s.state) ? +s.state : null, set: v => ['set_value', { value: v }] } },
  input_number: { act: 'level', icon: 'mdi:tune-variant', lvl: { ok: () => true, num: true, icon: 'mdi:tune-variant', live: true, get: s => s && !isNaN(+s.state) ? +s.state : null, set: v => ['set_value', { value: v }] } },
  media_player: { act: 'level', on: s => s === 'playing', icon: 'mdi:speaker',
    lvl: { ok: s => fccFeat(s, 4), icon: 'mdi:volume-high', min: 0, live: true, get: s => s?.attributes?.volume_level != null ? Math.round(s.attributes.volume_level * 100) : null, set: v => ['volume_set', { volume_level: v / 100 }] } },
};
const FCC_LEVEL_DOMAINS = ['number', 'input_number', 'media_player'];
// presets = data only: icon, colour, confirm, which domains the editor offers (and puts first when a name matches `prefer`)
const FCC_PRESETS = {
  light: { icon: 'mdi:flashlight', icon_off: 'mdi:flashlight-off', color: '#ffb300', confirm: true, domains: ['light', 'switch', 'input_boolean'], prefer: /flood|spot/, lprefer: /bright/, licon: 'mdi:brightness-6' },
  siren: { icon: 'mdi:alarm-light', icon_off: 'mdi:alarm-light-off-outline', color: '#e53935', confirm: true, domains: ['siren', 'switch', 'input_boolean'], prefer: /siren|alarm/, lprefer: /siren|alarm|volume/, licon: 'mdi:volume-high' },
  talk: { icon: 'mdi:microphone', icon_off: 'mdi:microphone-off', color: '#e53935', lprefer: /speak|talk|volume/, licon: 'mdi:volume-high' },
};
// editor only: every entity of these domains, the camera's device first, then its area, then the rest; `prefer` (name match) first in each group
function fccCandidates(h, cam, domains, prefer) {
  if (!h?.states) return [];
  const reg = h.entities || {}, area = id => { const r = reg[id]; return r?.area_id || h.devices?.[r?.device_id]?.area_id || null; };
  const cdev = reg[cam]?.device_id, carea = cam ? area(cam) : null;
  return Object.keys(h.states).filter(id => domains.includes(id.split('.')[0]) && !reg[id]?.hidden && !reg[id]?.disabled_by).map(id => {
    const g = cdev && reg[id]?.device_id === cdev ? 0 : carea && area(id) === carea ? 1 : 2;
    return { id, g, p: prefer && prefer.test(id) ? 0 : 1, name: h.states[id].attributes?.friendly_name || id, area: area(id) };
  }).sort((a, b) => a.g - b.g || a.p - b.p || a.name.localeCompare(b.name));
}
// a `controls:` value (list, or the { light: {…}, siren: {…} } shorthand) → normalised items with ids
function fccCtlItems(v) {
  const l = Array.isArray(v) ? v : v && typeof v === 'object' ? Object.entries(v).map(([preset, x]) => ({ preset, ...(x && typeof x === 'object' ? x : {}) })) : [];
  let n = 0;
  return l.map(x => typeof x === 'string' ? (x.includes('.') ? { entity: x } : { preset: x }) : x && typeof x === 'object' ? { ...x } : null).filter(Boolean)
    .map(x => ({ ...x, id: x.preset === 'talk' ? 'talk' : 'c' + n++ }));
}
class FastCameraCard extends HTMLElement {
  setConfig(c) {
    const entity = c.entity || (c.camera && `camera.${c.camera}`);
    if (!entity && !(c.sd || c.rtsp)) throw new Error(T('noEntity'));   // without an entity: sd / hd sources only (go2rtc stream or URL)
    const url = c.url || (typeof c.frigate === 'string' ? c.frigate : null);   // optional direct host; a string `frigate:` = legacy alias of `url`
    this.c = { ...FCC_DEFAULTS, ...c, entity };
    const blk = fccBlock(c);   // nvr: { … } (old name: frigate:, merged)
    if (blk) for (const [k, flat] of Object.entries(FCC_NVR)) if (blk[k] !== undefined) this.c[flat] = blk[k];
    if (c.sub_mode && !c.sd_mode) this.c.sd_mode = c.sub_mode;   // old names
    if (c.timeline === false && c.show_timeline == null) this.c.show_timeline = false;
    if (c.events === false && c.show_events == null) this.c.show_events = false;
    if (this.c.backend === 'ha') for (const k of ['sd', 'hd']) if (this.c[k] && !/^camera\./.test(this.c[k])) throw new Error(T('haOnly'));
    this.base = url ? baseUrl(url) : null; this._kind = null;
    if (!this.shadowRoot) this._build();
    if (this.isConnected && this._hass) { this._stopAll(); this._start(); }
  }
  set hass(h) { const first = !this._hass; this._hass = h; if (first && this.isConnected) this._start(); if (!first && this._noFrigate && this.isConnected) this._frigRecheck(h); if (this._ctls) this._ctlUi(); if (this._popK) this._popSync(); }
  // "Frigate is not installed" is never final while HA starts: right after a restart config.components is not complete yet.
  // Frigate shows up → resolve again (live, timeline); HA finished starting without it → the error (until then: the loading bar)
  _frigRecheck(h) { if (fccAuto(h, this.c).hasFrigate) { this._reResolve(); return; }
    if (this._frigWait && h.config?.state === 'RUNNING') { this._frigWait = false; this._startSub(); } }
  // while "not installed" shows: ask HA directly (not the page's list, which can stay stale after a restart) after 3, 6, 12 … 60 s, then every minute
  _frigPoll() { if (this._fpT || !this.isConnected) return; this._fpD = this._fpD || 3000;
    const go = () => { this._fpT = null; if (!this._noFrigate || !this.isConnected || !this._hass) { this._fpD = 0; return; }
      fccFrigProbe(this._hass).then(() => { if (!this._noFrigate || !this.isConnected) return; if (FCC_FRIGATE === true) { this._fpD = 0; return this._reResolve(); }
        this._fpD = Math.min(this._fpD * 2, 60000); this._frigPoll(); }); };
    this._fpT = setTimeout(go, this._fpD); }
  _reResolve() { this._stopAll(); this._kind = null; this._frigWait = false; this._setOff(false); this.box.classList.add('wait'); this._start(); }
  static getConfigElement() { return document.createElement('fast-camera-card-editor'); }
  static getStubConfig(hass) { return { entity: Object.keys(hass?.states || {}).find(k => k.startsWith('camera.')) || 'camera.example' }; }

  // decide how to reach the camera — needs hass (entity registry / state attributes)
  _resolve() {
    const h = this._hass, c = this.c, ent = c.entity, a = h.states[ent]?.attributes || {}, g = () => this._hass;
    const isFrig = e => !!e && (h.entities?.[e]?.platform === 'frigate' || ('camera_name' in (h.states[e]?.attributes || {}) && 'client_id' in (h.states[e]?.attributes || {})));
    const { live, engine, cam, sd, hd, hasFrigate } = fccAuto(h, c);
    const needsFrigate = c.backend === 'frigate' || [sd, hd].some(x => x && !/^camera\./.test(x));
    this._noFrigate = !this.base && needsFrigate && !hasFrigate;
    this.eng = new FCC_ENGINES[engine](this);   // recorder engine: timeline / playback / events / PTZ
    this._kind = this.base ? 'direct' : ent ? engine : 'streams';
    this.cam = cam; this._tileArInit(`fcc-ar:${c.url || c.instance || ''}|${cam || ''}|${sd || ent || ''}`);
    this.inst = c.instance || a.client_id || Object.values(h.states).find(x => x.attributes && 'camera_name' in x.attributes && 'client_id' in x.attributes)?.attributes.client_id || 'frigate';
    this.shadowRoot.querySelector('.name').textContent = c.title || a.friendly_name || this.cam;
    const b = this.box;
    const cap = this.eng.caps;
    b.classList.toggle('norec', !cap.timeline && !cap.events); b.classList.toggle('notl', !!this.base || !ent || !c.show_timeline || !cap.timeline); b.classList.toggle('noevents', !cap.events);
    for (const k in FCC_SHOW) b.classList.toggle('h-' + k, c[k] === false);
    b.classList.toggle('norecv', !FastCameraCard.recOk());   // no MediaRecorder here: no record button
    this._ctlResolve();
    this._ptzCaps(); this._menuVis();
    // a source is: camera.xxx → WebRTC through HA (fallback MSE for Frigate cameras, HLS otherwise); anything else (go2rtc stream name or URL) → MSE through the HA Frigate proxy
    const mse = v => new MseStream(v, src => this._wsUrl(src), null);
    const mk = (video, spec, mode, onStall) => {
      const tile = video === this.subV, none = { start() { setTimeout(() => this.onStall?.(), 0); }, stop() {}, live: false };   // none: a light copy without a stream to fall back to
      const quick = (e, name, ms = 8000) => ({ s: new CopyStream(video, g, name), src: e, ms, kind: 'quick hls' }), l720 = e => ({ s: new LightStream(video, g, none, e, '720'), src: e, ms: 20000, kind: 'light 720p', copy: true });
      // no MSE in this browser (the HA app on macOS, old iOS): the camera entity over WebRTC where there is one, then HLS (the built-in player) — the quick one from our
      // server part (for the tile: the camera's sub-stream), else Home Assistant's own
      if (!window.MediaSource && !window.ManagedMediaSource) { const own = /^camera\./.test(spec), e = own ? spec : ent;
        if (e) return { s: new ChainStream([...(window.RTCPeerConnection ? [{ s: new WebRtcStream(video, g, null), src: e, ms: FIRST_MS, kind: 'webrtc' }] : []), quick(e, own ? null : spec, 12000),
          { s: new HlsStream(video, g, null), src: e, ms: 20000, kind: 'hls' }, ...(tile ? [] : [l720(e)])], onStall), src: e }; }
      if (!/^camera\./.test(spec)) { const s1 = mse(video); s1.onStall = onStall; return { s: s1, src: spec }; }
      const fr = spec === ent ? live : isFrig(spec);
      const fbSrc = fr ? (spec === ent ? c.stream || this.cam : h.states[spec]?.attributes?.camera_name || spec.split('.')[1]) : spec;
      const fb = fr ? mse(video) : new HlsStream(video, g, null), rtc = new WebRtcStream(video, g, null);
      const chain = mode === 'auto' && !fr && window.RTCPeerConnection;
      const s1 = mode === 'webrtc' ? rtc : mode === 'mse' && fr || mode === 'hls' && !fr ? fb
        : chain ? new ChainStream([{ s: rtc, src: spec, ms: FIRST_MS, kind: 'webrtc' }, quick(spec), { s: fb, src: spec, ms: tile ? 10000 : 8000, kind: 'hls' },
          // last: the copy our HA server encodes (the engine contract: any stream the link can't carry goes through it) — 540p for
          // the tile, 720p for HD (a 2560×1920 main stream over 4G); busy (2 at most) = this step fails, the card stays on SD
          tile ? { s: new LightStream(video, g, new HlsStream(video, g, null), spec), src: spec, ms: 15000, kind: 'light', copy: true } : l720(spec)], onStall)
        : mode === 'auto' && (!fr || this.base == null) ? new AutoStream(rtc, spec, fb, fbSrc, onStall) : fb;
      if (!(s1 instanceof AutoStream) && !(s1 instanceof ChainStream)) s1.onStall = onStall;
      // one stream only (no sub-stream): the tile gets a light copy encoded by HA (sd_mode: light forces it, another sd_mode turns it off)
      if (tile && !fr && (mode === 'light' || mode === 'auto' && spec === hd)) { const l = new LightStream(video, g, s1, s1 === rtc ? spec : fbSrc); l.onStall = onStall; return { s: l, src: spec }; }
      return { s: s1, src: s1 === rtc ? spec : fbSrc };
    };
    [this.sub, this.hdFull, this.hdMid].forEach(x => x && x.stop());
    const sub = mk(this.subV, sd, c.sd_mode, () => this._subFailed());
    const hdS = mk(this.hdV, hd, c.hd_mode, () => { this._subBack(); if (!this._wantHd()) return;   // every way of a chain failed before any picture (Auto): SD with a toast, not an endless retry
      if (this.hd instanceof ChainStream && !this.hd.got && this._hdLv === 'full' && this._qual === 'auto' && this.c.slow_link && this.sub?.live) return this._hdGiveUp('every way failed');
      const t = Date.now(), n = this._hdFails = t - (this._hdFailAt || 0) < 30000 ? (this._hdFails || 0) + 1 : 1; this._hdFailAt = t; clearTimeout(this._hdRt);   // again in 0.5 s, then 1, 2, 4… while no picture comes
      this._hdRt = setTimeout(() => this._wantHd() && this._startHd(), Math.min(15000, 500 * 2 ** (n - 1))); });
    this.sub = sub.s; this.subSrc = sub.src; this.sub.onChange = () => this._ld();
    this.hd = this.hdFull = hdS.s; this.hdSrc = this.hdFullSrc = hdS.src; this.hd.onChange = () => this._ld(); this._hdLv = 'full'; this._subOff = false;
    // the middle stream (optional, a go2rtc name): plays in the HD slot instead of the original — by choice, or in Auto on a weak link
    this.hdMid = null; if (c.mid) { const m = mse(this.hdV); m.onChange = () => this._ld(); m.onStall = () => { this._subBack(); if (this._wantHd()) { clearTimeout(this._hdRt); this._hdRt = setTimeout(() => this._wantHd() && this._startHd(), 1000); } }; this.hdMid = m; }
    this.shadowRoot.querySelector('.mq [data-a=qmid]').hidden = !c.mid; this._midName();
    this._sdSpec = sd; this._hdSpec = hd;
    this._qInit();
  }
  _qInit() { let q = null; try { q = sessionStorage.getItem(this._qKey()); } catch (_) {} this._q = ['auto', 'hd', 'mid', '720', 'sd'].includes(q) ? q : ['auto', 'hd', 'mid', '720', 'sd'].includes(this.c.quality) ? this.c.quality : 'auto'; this._qUi(); }
  async _wsUrl(src) {
    if (this.base) return `${this.base.ws}/live/mse/api/ws?src=${encodeURIComponent(src)}`;
    const r = await fccCall(() => this._hass, { type: 'auth/sign_path', path: `/api/frigate/${this.inst}/mse/api/ws?src=${encodeURIComponent(src)}`, expires: 60 });
    return this._hass.hassUrl(r.path).replace(/^http/, 'ws');
  }
  getCardSize() { return 5; }
  getGridOptions() { return { columns: 12, rows: 'auto', min_columns: 6 }; }

  _build() {
    const r = this.attachShadow({ mode: 'open' });
    r.innerHTML = `<style>
      :host{display:block}
      ha-card{overflow:hidden;background:#000}
      ha-card.settle{opacity:0!important;transition:none}ha-card.settled{animation:fcc-in .25s ease-out}
      /* an open view (pinch popup / expanded / full): the scrim and the popup live in ha-card, which must not fade, move or become a stacking context or a
         containing block (the page-load fade, HA's own transition: all, a theme's --ha-card-backdrop-filter): the popup would sit under the scrim = "only blur" */
      ha-card.open{opacity:1!important;animation:none!important;transition:none!important;transform:none!important;filter:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;contain:none!important;will-change:auto!important;isolation:auto!important}   /* page load: hidden (place kept) until the layout around stops moving, see _layWait */
      .box{position:relative;aspect-ratio:var(--tar,4/3);background:#000;touch-action:pan-y;user-select:none;-webkit-user-select:none}   /* tile: the shape of the camera's picture (--tar, _tileFit), 4:3 until it is known; one finger scrolls the page, two fingers pinch */
      .box.odd:not(.zoom,.exp,.full) :is(img,video){object-fit:contain}   /* a very tall / very wide picture: the tile stops at a sane shape, the picture stays whole */
      .box.zoom,.box.exp,.box.full{touch-action:none}
      /* the phone's status bar, camera cutout and home strip: the Home Assistant app draws the page under them and sends their sizes as --app-safe-area-inset-*,
         a browser reports them as env(). .sa is an invisible probe of these sizes: _zoomFit reads them, and a ResizeObserver tells when they arrive after a rotation */
      .box{--sat:var(--app-safe-area-inset-top,env(safe-area-inset-top,0px));--sar:var(--app-safe-area-inset-right,env(safe-area-inset-right,0px));--sab:var(--app-safe-area-inset-bottom,env(safe-area-inset-bottom,0px));--sal:var(--app-safe-area-inset-left,env(safe-area-inset-left,0px))}
      .sa{position:absolute;left:0;top:0;box-sizing:content-box;width:var(--sal);height:var(--sat);padding:var(--sat) var(--sar) var(--sab) var(--sal);visibility:hidden;pointer-events:none}
      .box.full{position:fixed;inset:0;z-index:9999;aspect-ratio:auto}
      .box.zoom{position:fixed;z-index:9999;aspect-ratio:auto;overflow:hidden;border-radius:12px;box-shadow:0 10px 40px #000;animation:fcc-zin .18s ease-out}   /* pinch: a player popup over the page (Reolink-like, size in _zoomBox); the page layout does not move */
      .zoom .stage{bottom:var(--pnl,0px);background:none}.zoom img,.zoom video{object-fit:contain}   /* picture letterboxed at 1×; zoom fills the bands */
      .box.zoom{background:linear-gradient(#000,#000) top / 100% calc(100% - var(--pnl,0px)) no-repeat,var(--card-background-color,#1c1c1e)}   /* black player area (stays black when pinched under 1×), panel below */
      @keyframes fcc-zin{from{opacity:.6;transform:scale(.96)}}
      .box.exp{position:fixed;z-index:9999;left:50%;top:50%;transform:translate(-50%,-50%);width:min(96vw,calc(92vh*4/3));aspect-ratio:4/3;border-radius:12px;overflow:hidden;box-shadow:0 10px 40px #000}
      .back{display:none;position:fixed;inset:0;z-index:9998;background:#000c}.back.on{display:block}
      .stage{position:absolute;inset:0;transform-origin:0 0;pointer-events:none}
      img,video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
      .full img,.full video,.exp img,.exp video{object-fit:contain}   /* the open view never crops the camera's OSD */
      /* tiny window = the HA app's picture-in-picture (fullscreen card shrunk to a mini window): picture only, no chrome, no bars */
      .bar [data-a=talk].on{background:#e53935e6;filter:none}.bar [data-a=talk].wait{background:#e5393580;filter:none;animation:fcc-talk 1s infinite}
      .tkb{display:none;position:absolute;left:50%;bottom:10px;z-index:6;transform:translateX(-50%);align-items:center;gap:8px;height:44px;padding:0 14px 0 12px;border:0;border-radius:22px;background:#e53935e6;color:#fff;box-shadow:0 2px 8px #0008;cursor:pointer}
      .tkb canvas{width:120px;height:28px;display:block}.talkwait .tkb{background:#e5393599;animation:fcc-talk 1s infinite}
      .talking .tkb,.talkwait .tkb{display:flex}.exp:not(.norec) .tkb,.full:not(.norec) .tkb,.zoom:not(.norec) .tkb{bottom:calc(var(--tlh,72px) + 14px)}
      @keyframes fcc-talk{50%{box-shadow:0 0 0 8px #e5393540}}
      .pop{position:absolute;top:46px;left:50%;transform:translateX(-50%);z-index:6;display:none;align-items:center;gap:8px;width:min(340px,88%);box-sizing:border-box;padding:4px 4px 4px 12px;border-radius:22px;background:#1d1d1fee;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 8px 28px #000b;color:#fff;animation:fcc-in .12s}
      .pop.on{display:flex}.ui.on .pop.on{pointer-events:auto}.pop .pi{--mdc-icon-size:20px;flex:none}
      .pop input{flex:1;min-width:0;height:28px;margin:0;accent-color:#ffb300;touch-action:none}
      .pop.busy .pv{opacity:.55}.pop.busy .pi{animation:fcc-talk 1s infinite}.pop .pv{font:600 12px system-ui;min-width:40px;text-align:right;font-variant-numeric:tabular-nums}.pop button{flex:none;background:#ffffff1f}
      /* archive playback: no camera controls (PTZ, optical zoom, controls: buttons, talk) — they act on the live camera */
      .pb :is(.ctls,.mctl,.pad,.oz),.pb .bar [data-a=talk]{display:none!important}
      .ctls,.mctl{display:contents}.ctls [hidden],.mctl [hidden],.pop [hidden],.notalk .bar [data-a=talk]{display:none!important}
      .bar [data-c].on{background:color-mix(in srgb,var(--cc) 82%,transparent);filter:none}.menu [data-c].on ha-icon{color:var(--cc)}
      .tiny .ui,.tiny .name,.tiny .st,.tiny .toast,.tiny .pbt,.tiny .ld,.tiny .menu,.tiny .off-ov button{display:none!important}
      .tiny .stage{transform:none!important}
      .tb{display:none}.tiny .tb{display:block;position:absolute;left:4px;top:4px;z-index:5;font:600 10px system-ui,sans-serif;line-height:1.3;color:#fff;background:#0009;padding:1px 5px;border-radius:7px;pointer-events:none}   /* mini window (HA app PiP): state only, taps go to the system there */
      .tiny img,.tiny video,.tiny canvas.pbf{object-fit:cover!important}
      /* same without JS: in the app's PiP the page scripts may be paused, the CSS still applies */
      @media (max-width:480px) and (max-height:280px){
        .full .ui,.full .name,.full .st,.full .toast,.full .pbt,.full .ld,.full .menu,.full .off-ov button{display:none!important}
        .full .stage{transform:none!important}.full img,.full video,.full canvas.pbf{object-fit:cover!important} }
      video{opacity:0}video.live{opacity:1;transition:opacity .2s}video.hd{z-index:1}   /* fade in only — hide instantly */
      img{opacity:0;transition:opacity .25s,filter .4s}.hasimg img{opacity:1}
      .stage img:not([src]){visibility:hidden}   /* an <img> without a picture: Firefox draws a frame around it */
      /* stream down: blurred last snapshot (or a dark animated backdrop) + "no signal", countdown and a retry button */
      .off-ov{position:absolute;inset:0;z-index:2;display:none;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#fff;font:500 14px Roboto,sans-serif;text-align:center;pointer-events:none;overflow:hidden;
        background:radial-gradient(ellipse at 50% 40%,#16202c 0%,#080a0d 75%)}
      .off .off-ov{display:flex;animation:fcc-in .4s ease-out}
      .hasimg.off .off-ov{background:#0000005c}
      .off.hasimg .stage img{filter:blur(7px) grayscale(.7) brightness(.45);transform:scale(1.08)}
      .box.off:not(.hasimg) .off-ov::before{content:'';position:absolute;inset:-50% 0;background:repeating-linear-gradient(0deg,#ffffff07 0 1px,transparent 1px 4px);animation:fcc-scan 8s linear infinite}
      .off-ov .ic{position:relative;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#ffffff14;margin-bottom:4px}
      .off-ov .ic::before,.off-ov .ic::after{content:'';position:absolute;inset:0;border-radius:50%;border:2px solid #03a9f4;opacity:0;animation:fcc-ping 2.4s ease-out infinite}
      .off-ov .ic::after{animation-delay:1.2s}
      .off-ov .ic ha-icon{--mdc-icon-size:28px;color:#ffffffe0}
      .off-ov .t2{font-size:12px;opacity:.65;min-height:15px}
      .off-ov button{pointer-events:auto;margin-top:6px;background:#ffffff1f;padding:0 14px}
      .off-ov button ha-icon{--mdc-icon-size:18px}
      .off .ld{opacity:0 !important}
      @keyframes fcc-ping{0%{transform:scale(1);opacity:.75}100%{transform:scale(2);opacity:0}}
      @keyframes fcc-scan{from{transform:translateY(0)}to{transform:translateY(50%)}}
      @keyframes fcc-in{from{opacity:0}to{opacity:1}}
      .box:not(.hasimg) .stage{background:linear-gradient(100deg,#0b0b0b 30%,#1d1d1d 50%,#0b0b0b 70%);background-size:300% 100%;animation:fcc-sh 1.4s linear infinite}
      .ld{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .35s}
      .wait .ld,.hdwait .ld{opacity:1}
      .pb .stage img,.pb video.sub,.pb video.hd{visibility:hidden}   /* recording mode: the live picture must not show through */
      .pbt{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:4;display:none;max-width:90%;padding:7px 14px;border-radius:16px;background:#000b;text-align:center;color:#fff;font:600 14px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
      canvas.pbf{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;z-index:3;display:none;pointer-events:none}.pbfz canvas.pbf{display:block}.pbdim canvas.pbf{filter:brightness(.4) blur(3px)}
      .pb .pbt{display:block}.pb:not(.wait) .pbt:not(.msg){display:none}
      .ld .pg{position:absolute;left:0;right:0;bottom:0;height:3px;overflow:hidden}
      .ld .pg::before{content:'';position:absolute;top:0;bottom:0;width:40%;background:linear-gradient(90deg,transparent,#03a9f4,transparent);animation:fcc-bar 1.1s ease-in-out infinite}
      .tmr{display:none}   /* the hide-timer bar was distracting */
      @keyframes fcc-tmr{from{width:100%}to{width:0}}
      @keyframes fcc-bar{from{left:-40%}to{left:100%}}
      @keyframes fcc-sh{from{background-position:100% 0}to{background-position:0 0}}
      .ui{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;transition:opacity .2s}
      .ui.on{opacity:1}.ui.on .bar,.ui.on .pad,.ui.on .oz{pointer-events:auto}
      .bar{position:absolute;left:4px;right:4px;top:4px;display:flex;gap:2px;flex-wrap:wrap}
      /* YouTube-style chrome: soft scrims instead of a pill behind every button, flat icons, rarely used actions in the ⋮ menu */
      .ui::before,.ui::after{content:'';position:absolute;left:0;right:0;pointer-events:none;z-index:-1}   /* the shade sits under the controls, not over them */
      .ui::before{top:0;height:76px;background:linear-gradient(#000000c4,#0000)}
      .exp:not(.norec):not(.notl) .ui::after,.full:not(.norec):not(.notl) .ui::after,.zoom:not(.norec):not(.notl) .ui::after{bottom:0;height:calc(var(--tlh,72px) + 44px);background:linear-gradient(#0000,#000000a6)}
      .bar button,.tlb button:not(.lv){background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none;filter:drop-shadow(0 1px 2px #000d)}
      .bar button:hover,.tlb button:not(.lv):hover{background:#ffffff26}.bar button:active,.tlb button:not(.lv):active{background:#ffffff40}
      .bar [data-a=mute].on{background:transparent}
      .bar ha-icon{--mdc-icon-size:22px}
      .box[data-pip=no] [data-a=pip],.bar [data-a=more].empty{display:none}
      .menu{position:absolute;top:46px;right:8px;z-index:6;display:none;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none;flex-direction:column;gap:2px;min-width:200px;padding:6px;border-radius:12px;background:#1d1d1fee;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 8px 28px #000b;animation:fcc-in .12s}
      .mq [hidden]{display:none!important}.mq:has([data-a=qmid]:not([hidden])) button{padding:0 7px;min-width:0}
      .menu>*{flex:none}.menu.on{display:flex}.ui.on .menu.on{pointer-events:auto}
      .menu .mi{background:transparent;justify-content:flex-start;gap:14px;width:100%;height:42px;border-radius:8px;padding:0 12px;font:500 14px Roboto,sans-serif}
      .menu .mi:hover,.menu .mi:active{background:#ffffff1c}
      .mz{display:flex;align-items:center;gap:4px;height:42px;padding:0 4px 0 12px;color:#fff;font:500 14px Roboto,sans-serif}.mz span{flex:1;margin-left:14px}
      .nohd .mq{display:none}
      .mz button{height:30px;min-width:40px;padding:0 8px;border-radius:15px;background:#ffffff17}.mz button.on{background:#03a9f4cc}
      .fl{position:absolute;inset:0;z-index:7;background:#fff;opacity:0;pointer-events:none}.fl.go{animation:fcc-flash .4s ease-out}
      @keyframes fcc-flash{0%{opacity:.75}100%{opacity:0}}
      /* event card: what a tapped timeline mark is (snapshot, kind, zone, length, description) */
      .evc{position:absolute;left:8px;right:8px;top:54px;z-index:7;display:flex;gap:10px;align-items:center;max-width:460px;margin:0 auto;padding:6px 12px 6px 6px;border-radius:14px;background:#000000c4;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff;font:13px/1.3 var(--ha-font-family-body,Roboto),sans-serif;opacity:0;transform:translateY(-6px);transition:opacity .2s,transform .2s;pointer-events:none}
      .evc.on{opacity:1;transform:none;pointer-events:auto;cursor:pointer}.evc img{position:static;inset:auto;opacity:1;filter:none;transform:none;width:72px;height:54px;flex:none;border-radius:8px;object-fit:cover;background:#fff1}.evc.noimg img{display:none}
      .evc div{min-width:0;display:flex;flex-direction:column;gap:2px}.evc b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.evc span{opacity:.85;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.evc span:empty{display:none}
      .toast{position:absolute;left:50%;top:54px;z-index:7;transform:translateX(-50%);max-width:90%;padding:7px 14px;border-radius:16px;background:#000c;color:#fff;font:600 13px system-ui;width:max-content;text-align:center;overflow-wrap:anywhere;opacity:0;transition:opacity .25s;pointer-events:none}.toast.on{opacity:1}
      .bar .sp{flex:1}
      /* video recording: red stop button in the bar + a "● 01:23" badge at the bottom centre (stays when the controls hide; a tap stops) */
      .box.norecv [data-a=rec]{display:none!important}
      .bar [data-a=rec].on{background:#e53935d9;filter:none}
      .recb{display:none;position:absolute;left:50%;bottom:8px;z-index:6;transform:translateX(-50%);height:26px;min-width:0;padding:0 10px 0 8px;gap:6px;border-radius:13px;background:#000000b3;color:#fff;font:600 13px Roboto,sans-serif;font-variant-numeric:tabular-nums;pointer-events:auto}
      .recb i{width:10px;height:10px;border-radius:50%;background:#e53935;animation:fcc-recb 1s steps(1) infinite}
      @keyframes fcc-recb{50%{opacity:.25}}
      .box.recon .recb{display:flex}
      :is(.full,.exp,.zoom) .recb{bottom:calc(var(--pnl,0px) + 8px)}.box.full:not(.norec):not(.notl) .recb{bottom:calc(var(--tlh,72px) + 14px + var(--gb,0px))}
      .tiny .recb{display:none!important}
      button{background:#000a;color:#fff;border:0;border-radius:18px;min-width:36px;height:36px;padding:0 10px;font:600 13px Roboto,sans-serif;display:flex;align-items:center;justify-content:center}
      button.on{background:#03a9f4cc}
      ha-icon{--mdc-icon-size:20px}
      .pad{position:absolute;right:56px;bottom:8px;display:grid;grid-template-columns:repeat(3,38px);grid-template-rows:repeat(3,38px);gap:4px}
      .nozoom .pad,.norec .pad{right:8px}
      /* optical zoom: one vertical pill (+ over −), bottom right — like a map zoom control */
      .oz{position:absolute;right:8px;bottom:8px;display:flex;flex-direction:column;background:#000a;border-radius:20px;overflow:hidden;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:0 1px 4px #0006}
      .oz button{background:transparent;border-radius:0;width:40px;min-width:40px;height:40px;padding:0}
      .oz button+button{border-top:1px solid #ffffff2e}
      .oz button:active{background:#ffffff26}.oz,.pad button{transition:background-color .25s,color .25s}
      /* over a dark part of the picture (night, the popup's black bands) the dark pill would vanish: it turns light (_ozTone samples what is under it) */
      .oz.lt{background:#ffffffd9;box-shadow:0 1px 6px #0009}.oz.lt button{color:#111}.oz.lt button+button{border-top-color:#0000001f}.oz.lt button:active{background:#0000001a}
      .pad.lt button{background:#ffffffd9;color:#111;box-shadow:0 1px 4px #0008}
      .oz ha-icon{--mdc-icon-size:22px}
      .pad button{min-width:38px;height:38px;padding:0;border-radius:50%}
      .zoomv{position:absolute;left:8px;bottom:8px;display:flex;flex-direction:column;gap:6px}
      .zoomv button{pointer-events:auto}
      .name{position:absolute;left:8px;bottom:8px;z-index:2;color:#fff;background:#0008;padding:2px 8px;border-radius:10px;font:500 12px Roboto,sans-serif}
      .ui.on ~ .name{display:none}.ui.on ~ .st{right:auto;left:8px}   /* tile with controls up: the badge takes the name's corner (zoom ± / PTZ use the right one) */
      .box:is(.full,.exp,.zoom):is(.norec,.notl) .name{bottom:calc(30px + var(--gb,0px))}   /* open view without a timeline: the badge takes the bottom-left corner, the name stands above it */
      .st{position:absolute;white-space:nowrap;right:8px;bottom:8px;z-index:2;color:#fff;font:11px Roboto,sans-serif;font-variant-numeric:tabular-nums;background:#0008;padding:1px 6px;border-radius:8px;opacity:.8;pointer-events:none}
      .hdtag{display:none}.full .hdtag{display:block}
      :is(.full,.exp,.zoom) .st{right:auto;left:8px;bottom:calc(var(--pnl,0px) + 8px)}   /* open views: bottom-left corner of the picture, just above the timeline (the right corner holds zoom ± and PTZ) */
      .noevents [data-a=media]{display:none}
      ${Object.entries(FCC_SHOW).map(([k, sel]) => `.h-${k} ${sel}`).join(',')}{display:none!important}
      .noptz .pad,.nozoom .oz{display:none}
      .zclose{display:none}.zoom .zclose{display:flex}   /* the pinch popup closes only with this button */
      /* desktop popup: a header strip above the picture holds the buttons (absolute above the box, which is clipped by clip-path with the strip left open), ✕ outside at the top right */
      .box.zpc{border-top-left-radius:0!important;border-top-right-radius:0!important;box-shadow:none;overflow:visible!important;clip-path:inset(-52px 0 0 0 round 0 0 12px 12px)}   /* WebKit (the HA Mac app / iOS) clips a position:fixed child of an overflow:hidden + rounded box → the header is absolute INSIDE the box and the player is clipped by clip-path, which leaves the 52 px strip above it open */
      .zpc .bar{position:absolute;left:0;top:-52px;width:100%;right:auto;height:52px;z-index:8;box-sizing:border-box;padding:6px 8px;align-items:center;flex-wrap:nowrap;background:var(--card-background-color,#1c1c1e);border-radius:var(--ha-card-border-radius,16px) var(--ha-card-border-radius,16px) 0 0;border-bottom:1px solid var(--divider-color,rgba(255,255,255,.08));box-shadow:0 -8px 40px rgba(0,0,0,.35),0 0 0 1px rgba(255,255,255,.06);pointer-events:auto;opacity:1!important}
      .zpc .bar button{filter:none;color:var(--primary-text-color,#fff)}.zpc .bar button:hover{background:rgba(127,127,127,.16)}
      .zpc .ui::before{display:none}
      .zpc .zclose{position:static;margin-left:4px;width:40px;height:40px;min-width:40px;padding:0;border-radius:50%;justify-content:center;background:transparent!important;color:var(--primary-text-color,#fff)!important;flex:none}   /* Material 3 windowed dialog: ✕ inside the header, at its trailing end */
      .zpc .zclose:hover{background:rgba(127,127,127,.16)!important}
      .zpc .menu{top:8px}
      .box:is(.zoom,.full) .menu [data-a=exp]{display:none}   /* already in the popup / fullscreen: «Развернуть» would only swap one big view for another */
      .box.zoom.zpc{animation:fcc-in .18s ease-out}   /* no scale-in: a transform would move the header / ✕ for a moment */
      /* timeline (Frigate recordings) — in the expanded / fullscreen / pinch views, not on the tile */
      .tl{position:absolute;left:6px;right:6px;bottom:6px;display:none;flex-direction:column;gap:6px;padding:6px;border-radius:14px;background:#000000b8;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 2px 12px #0008}   /* one dark panel: readable over snow / sky */
      .exp:not(.norec) .tl,.full:not(.norec) .tl,.zoom:not(.norec) .tl{display:flex}
      .ui.on .tl{pointer-events:auto}
      .notl .tl{display:none!important}
      .exp:not(.norec) .pad,.full:not(.norec) .pad,.zoom:not(.norec) .pad,.exp:not(.norec) .oz,.full:not(.norec) .oz,.zoom:not(.norec) .oz{bottom:calc(var(--tlh,72px) + 14px)}   /* above the timeline, whatever its height */
      .notl .pad,.notl .oz{bottom:8px!important}
      /* phone fullscreen: keep the controls out of the system gesture strips (home swipe at the bottom, back swipe at the sides) */
      /* phone fullscreen: keep the top buttons out of the camera cutout / status area — the browser reports it (viewport-fit=cover) as safe-area insets; where it reports none, a margin of the usual punch-hole size */
      @media (pointer:coarse) and (orientation:portrait){ .box.full{--gt:max(30px,var(--sat));--gx:max(4px,var(--sal),var(--sar))} }
      @media (pointer:coarse) and (orientation:landscape){ .box.full{--gt:max(4px,var(--sat));--gx:max(36px,var(--sal),var(--sar))} }
      .box.zoom:not(.zpc){--gt:max(4px,var(--sat));--gx:max(4px,var(--sal),var(--sar))}   /* the phone popup fills the screen too */
      .box.zoom:not(.zpc) .ui::before{height:calc(72px + var(--gt))}
      .box:is(.full,.zoom:not(.zpc)) :is(.toast,.evc){top:calc(50px + var(--gt,4px))}
      .box:is(.full,.zoom:not(.zpc)) :is(.gal,.view){box-sizing:border-box;padding:var(--sat) var(--sar) var(--sab) var(--sal)}
      .box:is(.full,.zoom:not(.zpc)) .bar{top:var(--gt,4px);left:var(--gx,4px);right:var(--gx,4px)}
      .box:is(.full,.zoom:not(.zpc)) :is(.menu,.pop){top:calc(42px + var(--gt,4px))} .box.full .menu{right:calc(4px + var(--gx,4px))} .box.full .st{left:calc(4px + var(--gs,var(--gx,4px)));bottom:var(--gb,8px)}.box.full:not(.norec):not(.notl) .st{bottom:calc(var(--tlh,72px) + 14px + var(--gb,0px))}
      @media (pointer:coarse){ .box.full{--gb:max(32px,var(--sab));--gs:max(20px,var(--sal),var(--sar))}
        .full .tl{bottom:var(--gb);left:var(--gs);right:var(--gs)}
        .full:not(.norec):not(.notl) :is(.pad,.oz,.tkb){bottom:calc(var(--tlh,72px) + 14px + var(--gb))}
        .full:not(.norec):not(.notl) .ui::after{height:calc(var(--tlh,72px) + 44px + var(--gb))} }
      /* phone held sideways: zoom ± and PTZ clear of the cutout strip; the pad is a little smaller to fit between the top buttons and the timeline, and under a full panel it moves to the free middle */
      @media (max-height:500px) and (orientation:landscape) and (pointer:coarse){
        .box:is(.full,.exp,.zoom) .oz{right:calc(8px + var(--sar))} .box:is(.full,.exp,.zoom) .pad{right:calc(56px + var(--sar));transform:scale(.75);transform-origin:100% 100%} .box.nozoom:is(.full,.exp,.zoom) .pad{right:calc(8px + var(--sar))}
        .box:is(.exp,.zoom):not(.norec):not(.notl) :is(.oz,.pad){bottom:calc(var(--tlh,72px) + 4px)} .box:is(.exp,.zoom):not(.norec):not(.notl) .pad{right:calc(300px + var(--sar))} .box:is(.exp,.zoom) .st{left:calc(8px + var(--sal))} }
      .tlb{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.tlb .sp{flex:1}
      .tld{display:flex;align-items:center;gap:6px;margin-left:auto}   /* narrow screens: ‹ date › and the window size wrap to a second line on the right */
      /* … always below 820 px, not by what the row happens to hold: a row that wrapped when the speed / quality / time appeared made the panel
         taller, and the popup (sized from picture + panel) jumped by a row's height */
      .tlb{container-type:inline-size}@container (max-width:820px){.tld{flex-basis:100%;justify-content:flex-end}}
      .tlb button{height:32px;min-width:32px;padding:0 9px}
      .tlb .dn{min-width:26px;padding:0 2px}
.tlb .pq{width:6.2em;padding:0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}.tlb button:disabled{opacity:.35}
      input.dayp{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;bottom:0;right:60px}
      .box:not(.pb) [data-t=pp]{display:none}
      .tlb [data-t=rate]{min-width:6.4em;white-space:nowrap}   /* "8× · 2×" (the link can't keep up) does not shift the row */
      .box:not(.pb) .tlb :is([data-t=fwd],[data-t=rate]){opacity:.35;pointer-events:none}   /* live: +10 s and the speed do nothing, shown disabled (−10 s works: it jumps into the recording) */
      .cpp{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:64px;height:64px;border-radius:50%;padding:0;display:none;--mdc-icon-size:38px;z-index:1}
      .pb .ui.on .cpp{display:flex;pointer-events:auto}.pb.wait .cpp{display:none}
      .tlb .lv{background:#000a;letter-spacing:.5px}.tlb .lv::before{content:'';width:7px;height:7px;border-radius:50%;background:#888;margin-right:6px}
      .box:not(.pb) .tlb .lv{background:#e53935d9}.box:not(.pb) .tlb .lv::before{background:#fff;animation:fcc-blink 1.6s infinite}
      .tlt{color:#fff;font:600 13px Roboto,sans-serif;text-shadow:0 1px 3px #000;border-radius:16px;padding:7px 6px;line-height:15px;min-height:15px;font-variant-numeric:tabular-nums;white-space:nowrap;flex:1 1 0;min-width:5.4em;overflow:hidden;text-overflow:ellipsis}.tlt:empty{visibility:hidden}   /* the row keeps its height while empty: the first time text (~1 s after opening) grew the panel by 15 px and pushed the picture up */
      /* the playing time keeps one place in the row, with or without a date: a row that wrapped / unwrapped as it changed made the panel (and the popup) jump */
      .tlb button{white-space:nowrap}
      .trk{position:relative;height:36px;border-radius:8px;background:#0b0f14eb;overflow:hidden;touch-action:none;cursor:grab;box-shadow:inset 0 0 0 1px #ffffff33,0 1px 6px #0009}
      .trk.tlld::after{content:'';position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(100deg,transparent 20%,#ffffff1f 45%,#90caf947 50%,#ffffff1f 55%,transparent 80%);background-size:250% 100%;animation:fcc-tlld 1.2s ease-in-out infinite}
      .trk.tlld .rec>i{opacity:.55;transition:opacity .2s}
      @keyframes fcc-tlld{from{background-position:130% 0}to{background-position:-30% 0}}
      .trk .rec>i{position:absolute;top:0;bottom:14px;background:#1e88e5a6;box-shadow:inset 0 -2px 0 #64b5f6}
      .trk .evs>i{position:absolute;top:3px;height:16px;width:4px;margin-left:-2px;border-radius:2px;background:#fff;box-shadow:0 0 0 1px #0008}
      .trk .evs>i.person{background:#ff9800}.trk .evs>i.car,.trk .evs>i.vehicle{background:#4caf50}.trk .evs>i.dog,.trk .evs>i.cat,.trk .evs>i.animal,.trk .evs>i.pet{background:#ab47bc}
      .trk .tks>i{position:absolute;bottom:1px;transform:translateX(-50%);color:#ffffffeb;font:600 11px Roboto,sans-serif;font-style:normal;white-space:nowrap;text-shadow:0 1px 2px #000}
      .trk .tks>b{position:absolute;top:0;bottom:0;width:1px;background:#ffffff26}
      .trk>:is(.rec,.evs,.tks){position:absolute;inset:0;contain:strict;pointer-events:none}   /* each layer lays out on its own: a redraw of the marks does not re-lay the panel */
      .trk .ph{position:absolute;top:0;bottom:0;width:3px;margin-left:-1.5px;background:#ffeb3b;box-shadow:0 0 0 1px #000a,0 0 8px #ffeb3b;right:0}
      .box:not(.pb) .trk .ph{background:#e53935;box-shadow:0 0 6px #e53935}
      .trk .hv{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#fff;box-shadow:0 0 0 1px #000a;display:none}
      .trk .hv span{position:absolute;bottom:100%;left:50%;transform:translateX(-50%)}
      .trk .mag{position:absolute;top:0;bottom:0;width:3px;margin-left:-1.5px;background:#ffd54f;box-shadow:0 0 10px #ffd54f;display:none;pointer-events:none;z-index:2}.trk.drag .hv{display:block}.trk.drag{cursor:grabbing}
      .trk .rec>b.fut{position:absolute;top:0;bottom:0;right:0;background:repeating-linear-gradient(135deg,#ffffff0d 0 4px,transparent 4px 9px)}
      video.pbv{z-index:2}.pb video.pbv{opacity:1}video.pbq{z-index:0;opacity:0!important;pointer-events:none}.pbold{z-index:1;opacity:1!important;pointer-events:none}.pbv.pbnew{opacity:0!important}   /* pbq = the next recording, loaded in the background */
      @keyframes fcc-blink{50%{opacity:.25}}   /* ptz / ptz_zoom: auto | true | false */
      .gal,.view{position:absolute;inset:0;z-index:5;background:#000;display:none;flex-direction:column}
      .gal.on,.view.on{display:flex}
      .ghead{display:flex;align-items:center;gap:6px;padding:6px;background:#111}
      .ghead .t{flex:1;color:#fff;font:500 13px Roboto,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .grid{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:3px;padding:3px;align-content:start;grid-auto-rows:max-content;min-height:0;-webkit-overflow-scrolling:touch;touch-action:pan-y}
      .it{position:relative;height:0;padding-bottom:75%;background:#222;border-radius:4px;overflow:hidden;cursor:pointer;border:2px solid transparent}
      .it img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
      .it .cap{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;padding:1px 4px;background:#000a;color:#fff;font:500 11px Roboto,sans-serif}
      .it.person{border-color:#e53935}.it.car{border-color:#fb8c00}
      .msg{color:#aaa;font:13px Roboto,sans-serif;padding:16px;text-align:center}

      /* ── open views (expand / pinch) follow phone-player practice (Google Photos, UniFi Protect, Material 3 sheets): the picture at its own aspect,
         controls in a panel UNDER it on the theme surface — never over the video; only the top bar floats on the picture and fades;
         light 40 % scrim with blur instead of near-black; on a phone the expanded view is a bottom sheet ── */
      ha-card{position:relative}
      .ghost{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;filter:blur(3px) brightness(.55) saturate(.85);transform:scale(1.04);transition:opacity .25s;pointer-events:none}
      ha-card.held .ghost[src]{opacity:1}
      .held-ic{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:none;align-items:center;gap:6px;padding:6px 12px;border-radius:16px;background:#0000008c;color:#fff;font:500 12px var(--ha-font-family-body,Roboto),sans-serif;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
      ha-card.held .held-ic{display:flex}.held-ic ha-icon{--mdc-icon-size:16px}
      .back{background:rgba(0,0,0,.4);-webkit-backdrop-filter:blur(12px) saturate(.9);backdrop-filter:blur(12px) saturate(.9)}
      @supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.back{background:rgba(0,0,0,.6)}}
      .box:is(.exp,.zoom):not(.norec):not(.notl){--pnl:var(--tlh,72px)}
      .no720 [data-a=q720]{display:none}
      .box.exp{--pnl:0px;--mt:max(32px,calc(var(--sat) + 8px));--mb:max(32px,calc(var(--sab) + 8px));--ew:min(calc(100vw - 64px),calc((100dvh - var(--mt) - var(--mb) - var(--pnl)) / var(--arh,.5625)));top:calc(50% + (var(--mt) - var(--mb)) / 2);width:var(--ew);height:calc(var(--ew) * var(--arh,.5625) + var(--pnl));aspect-ratio:auto;
        border-radius:var(--ha-card-border-radius,16px);background:var(--card-background-color,#1c1c1e);box-shadow:0 24px 64px rgba(0,0,0,.4),0 0 0 1px rgba(255,255,255,.06);animation:fcc-pop .18s ease-out}
      .box.exp:not(.norec):not(.notl){--pnl:var(--tlh,72px)}
      /* the picture sits at the top edge: a big corner radius would clip the camera OSD (name / clock in the corners) */
      .box.exp,.box.zoom{border-top-left-radius:6px!important;border-top-right-radius:6px!important}
      .box.zoom{border-radius:var(--ha-card-border-radius,16px);box-shadow:0 24px 64px rgba(0,0,0,.4),0 0 0 1px rgba(255,255,255,.06)}
      @keyframes fcc-pop{from{opacity:0;transform:translate(-50%,-48%) scale(.97)}}
      @keyframes fcc-up{from{transform:translateY(40%);opacity:.4}}
      /* phone: expanded view = bottom sheet, full width, video edge to edge, rounded top, safe-area padding under the controls */
      @media (max-width:600px) and (orientation:portrait){
        .box.exp{--ew:100vw;left:0;top:auto;bottom:0;transform:none;width:100vw;height:calc(100vw * var(--arh,.5625) + var(--pnl));border-radius:24px 24px 0 0;animation:fcc-up .22s cubic-bezier(.2,.8,.2,1)}
        .box.exp .tl{padding-bottom:calc(12px + var(--sab))}
        .box.exp::before{content:'';position:absolute;left:50%;top:6px;z-index:5;width:36px;height:4px;margin-left:-18px;border-radius:2px;background:#ffffff8c;box-shadow:0 1px 3px #0006;pointer-events:none} }
      /* a phone held sideways is too low for a window with margins (the picture shrank to nothing): the whole screen, controls clear of the cutout */
      @media (max-height:500px) and (orientation:landscape) and (pointer:coarse){
        .box.exp{--ew:100vw;left:0;top:0;transform:none;width:100vw;height:100dvh;border-radius:0!important;animation:none;--gt:max(4px,var(--sat));--gx:max(4px,var(--sal),var(--sar))}
        .box.exp .bar{top:var(--gt);left:var(--gx);right:var(--gx)} .box.exp :is(.toast,.evc){top:calc(50px + var(--gt))}
        .box.exp :is(.gal,.view){box-sizing:border-box;padding:var(--sat) var(--sar) var(--sab) var(--sal)} }
      :is(.exp,.zoom) .ld,:is(.exp,.zoom) .off-ov,:is(.exp,.zoom) .fl{bottom:var(--pnl,0px)}
      .exp .stage{bottom:var(--pnl,0px);background:#000}
      :is(.exp,.zoom) .pbt{top:calc((100% - var(--pnl,0px)) / 2)}
      :is(.exp,.zoom) .cpp{display:none!important}   /* play / pause lives in the panel — no big button over the picture */
      :is(.exp,.zoom) .ui{opacity:1}:is(.exp,.zoom) .ui > *{transition:opacity .2s}:is(.exp,.zoom) .ui:not(.on) > :not(.tl){opacity:0}
      :is(.exp,.zoom) .ui::before{height:72px;background:linear-gradient(rgba(0,0,0,.55),transparent);transition:opacity .2s}:is(.exp,.zoom) .ui:not(.on)::before{opacity:0}
      :is(.exp,.zoom) .ui::after{display:none}
      :is(.exp,.zoom) .tl{left:0;right:0;bottom:0;gap:6px;padding:8px 12px 12px;border-radius:0;background:var(--card-background-color,#1c1c1e);-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none;border-top:1px solid var(--divider-color,rgba(255,255,255,.08));pointer-events:auto}
      .box.zoom:not(.zpc) .tl{padding-bottom:calc(12px + var(--sab))}
      @media (max-height:500px) and (orientation:landscape) and (pointer:coarse){.box:is(.exp,.zoom) .tl{padding:4px max(12px,var(--sar)) max(4px,var(--sab)) max(12px,var(--sal))}}
      :is(.exp,.zoom) .tlb{gap:2px}:is(.exp,.zoom) .tlb button{height:40px;min-width:40px}
      :is(.exp,.zoom) .tlb button:not(.lv){color:var(--primary-text-color,#fff);filter:none}
      :is(.exp,.zoom) .tlb button:not(.lv):hover{background:rgba(127,127,127,.16)}:is(.exp,.zoom) .tlb button:not(.lv):active{background:rgba(127,127,127,.26)}
      :is(.exp,.zoom) .tlb .lv{height:32px;padding:0 12px;margin-right:4px;font-size:12px}.pb:is(.exp,.zoom) .tlb .lv{background:var(--secondary-background-color,#2c2c2e);color:var(--primary-text-color,#fff)}
      :is(.exp,.zoom) .tlt{color:var(--primary-text-color,#fff);text-shadow:none}
      :is(.exp,.zoom) .trk{height:52px;border-radius:10px;background:color-mix(in srgb,var(--primary-text-color,#fff) 7%,transparent);box-shadow:none}
      :is(.exp,.zoom) .trk .rec>i{bottom:22px;background:color-mix(in srgb,var(--primary-color,#03a9f4) 38%,transparent);box-shadow:inset 0 -2px 0 var(--primary-color,#03a9f4)}
      :is(.exp,.zoom) .trk .tks>i{color:var(--primary-text-color,#e1e1e1);opacity:.8;text-shadow:none;font-weight:500;font-size:13px;bottom:3px}   /* a clear gap under the recording bar */@media (min-width:900px) and (pointer:fine){:is(.exp,.zoom) .trk .tks>i{font-size:14px}}
      :is(.exp,.zoom) .trk .tks>b{background:var(--divider-color,rgba(255,255,255,.1))}
      :is(.exp,.zoom) .trk .evs>i{top:5px;height:18px;width:5px;margin-left:-2.5px;border-radius:3px;box-shadow:none}
      /* event colours (marks + legend) */
      .trk .evs>i.k-person,.lgd .k-person i{background:#ff9800}.trk .evs>i.k-vehicle,.lgd .k-vehicle i{background:#43a047}.trk .evs>i.k-animal,.lgd .k-animal i{background:#ab47bc}
      .trk .evs>i.k-audio,.lgd .k-audio i{background:#29b6f6}.trk .evs>i.k-motion,.lgd .k-motion i{background:#90a4ae}.trk .evs>i.k-other,.lgd .k-other i{background:#ec407a}.trk .evs>i.k-known,.lgd .k-known i{background:#fff}
      .lgd{display:none;flex-wrap:wrap;gap:4px 6px;align-items:center;min-height:28px}.lgd.on{display:flex}:is(.exp,.zoom):not(.noevents) .lgd:not(.on){display:flex;visibility:hidden}   /* the open views keep the legend row even with no events in the window: no jump when they come and go */
      .lgd button{height:28px;min-width:0;padding:0 10px 0 8px;gap:6px;border-radius:14px;background:#ffffff1a;transition:opacity .15s;font:500 12px var(--ha-font-family-body,Roboto),sans-serif;filter:none}
      .lgd button.off{opacity:.45;background:transparent;text-decoration:line-through}.lgd button.off i{background:transparent!important;box-shadow:inset 0 0 0 2px currentColor}
      .lgd button i{width:10px;height:10px;border-radius:50%;flex:none}.lgd button b{font-weight:600;opacity:.7;font-variant-numeric:tabular-nums}
      :is(.exp,.zoom) .lgd button{background:color-mix(in srgb,var(--primary-text-color,#fff) 8%,transparent);color:var(--primary-text-color,#fff)}:is(.exp,.zoom) .lgd button.off{background:transparent}
      .full .lgd button{background:#000000c2;box-shadow:0 0 0 1px #ffffff2e;font-size:13px;height:30px}.full .lgd button b{opacity:.85}.full .lgd button.off{background:#00000080}   /* fullscreen: chips sit over the picture */
      .view video,.view img{position:relative;flex:1;width:100%;min-height:0;object-fit:contain;pointer-events:auto;background:#000;opacity:1}
    </style>
    <ha-card><img class="ghost" alt=""><div class="held-ic"><ha-icon icon="mdi:arrow-expand"></ha-icon><span>${T('opened')}</span></div><div class="back"></div><div class="box"><div class="sa"></div>
      <div class="stage"><img><video class="sub" muted playsinline poster="${NOPOSTER}"></video><video class="hd" muted playsinline poster="${NOPOSTER}"></video><canvas class="pbf"></canvas><video class="pbv" muted playsinline poster="${NOPOSTER}"></video><video class="pbq" muted playsinline poster="${NOPOSTER}"></video><video class="pipv" muted playsinline poster="${NOPOSTER}"></video></div>
      <div class="ld"><div class="pg"></div></div><div class="pbt"></div>
      <div class="off-ov"><div class="ic"><ha-icon icon="mdi:video-off-outline"></ha-icon></div><div class="t1">${T('noSignal')}</div><div class="t2"></div><button data-a="retry"><ha-icon icon="mdi:refresh"></ha-icon>&nbsp;${T('retry')}</button></div>
      <div class="tb"></div><button class="recb" data-a="rec" title="${T('recStop')}"><i></i><span>00:00</span></button>
      <div class="ui"><div class="tmr"></div><button class="cpp" data-t="pp"><ha-icon icon="mdi:pause"></ha-icon></button>
        <div class="bar">
          <button data-a="mute" title="${T('mute')}"><ha-icon icon="mdi:volume-off"></ha-icon></button>
          <button data-a="talk" title="${T('talk')}"><ha-icon icon="mdi:microphone-off"></ha-icon></button>
          <span class="sp"></span>
          <span class="ctls"></span>
          <button data-a="snap" title="${T('snap')}"><ha-icon icon="mdi:camera-outline"></ha-icon></button>
          <button data-a="rec" title="${T('rec')}"><ha-icon icon="mdi:record-rec"></ha-icon></button>
          <button data-a="pip" title="${T('pip')}"><ha-icon icon="mdi:picture-in-picture-bottom-right"></ha-icon></button>
          <button data-a="full" title="${T('full')}"><ha-icon icon="mdi:fullscreen"></ha-icon></button>
          <button data-a="more" title="${T('more')}"><ha-icon icon="mdi:dots-vertical"></ha-icon></button>
          <button data-a="close" class="zclose" title="${T('close')}"><ha-icon icon="mdi:close"></ha-icon></button>
        </div>
        <div class="menu"><div class="mctl"></div>
          <button data-a="media" class="mi"><ha-icon icon="mdi:filmstrip-box-multiple"></ha-icon><span>${T('media')}</span></button>
          <button data-a="exp" class="mi"><ha-icon icon="mdi:arrow-expand"></ha-icon><span>${T('exp')}</span></button>
          <div class="mz"><ha-icon icon="mdi:magnify-plus-outline"></ha-icon><span>${T('dzoom')}</span><button data-a="z1" class="on">1×</button><button data-a="z2">2×</button><button data-a="z4">4×</button></div>
          <div class="mz mq"><ha-icon icon="mdi:high-definition-box"></ha-icon><span>${T('quality')}</span><button data-a="qauto">${T('qauto')}</button><button data-a="qhd">${T('qorig')}</button><button data-a="qmid" hidden>${T('qmid')}</button><button data-a="q720">720p</button><button data-a="qsd">SD</button></div>
        </div>
        <div class="pop"><ha-icon class="pi"></ha-icon><input type="range" min="0" max="100" step="1"><span class="pv"></span><button data-p="x"><ha-icon></ha-icon></button></div>
        <div class="pad">
          <span></span><button data-ptz="move:up"><ha-icon icon="mdi:chevron-up"></ha-icon></button><span></span>
          <button data-ptz="move:left"><ha-icon icon="mdi:chevron-left"></ha-icon></button>
          <span></span>
          <button data-ptz="move:right"><ha-icon icon="mdi:chevron-right"></ha-icon></button>
          <span></span><button data-ptz="move:down"><ha-icon icon="mdi:chevron-down"></ha-icon></button><span></span>
        </div>
        <div class="tl">
          <div class="tlb"><button data-t="live" class="lv">${T('live')}</button><button data-t="pp" title="${T('pause')}"><ha-icon icon="mdi:pause"></ha-icon></button><button data-t="back" title="${T('back10')}"><ha-icon icon="mdi:rewind-10"></ha-icon></button><button data-t="fwd" title="${T('fwd10')}"><ha-icon icon="mdi:fast-forward-10"></ha-icon></button><button data-t="mute" title="${T('mute')}"><ha-icon icon="mdi:volume-off"></ha-icon></button><button data-t="rate">1×</button><button data-t="pq" class="pq" hidden></button><span class="tlt"></span><span class="sp"></span><span class="tld"><button data-t="dprev" class="dn" title="−1 ${T('ud')}"><ha-icon icon="mdi:chevron-left"></ha-icon></button><button data-t="day" title="${T('day')}">${T('today')}</button><button data-t="dnext" class="dn" title="+1 ${T('ud')}" disabled><ha-icon icon="mdi:chevron-right"></ha-icon></button><input class="dayp" type="date" tabindex="-1"><button data-t="zout" class="dn" title="${T('zout')}"><ha-icon icon="mdi:magnify-minus-outline"></ha-icon></button><button data-t="win">${FastCameraCard.winLabel(this._win)}</button><button data-t="zin" class="dn" title="${T('zin')}"><ha-icon icon="mdi:magnify-plus-outline"></ha-icon></button></span></div>
          <div class="trk"><div class="rec"></div><div class="evs"></div><div class="ph"></div><div class="hv"><span></span></div><div class="tks"></div></div><div class="lgd"></div>
        </div>
        <div class="oz">
          <button data-ptz="zoom:in" title="${T('zin')}"><ha-icon icon="mdi:plus"></ha-icon></button>
          <button data-ptz="zoom:out" title="${T('zout')}"><ha-icon icon="mdi:minus"></ha-icon></button>
        </div>
      </div>
      <div class="gal"><div class="ghead"><button data-g="close" title="${T('live')}"><ha-icon icon="mdi:cctv"></ha-icon></button><span class="t">${T('events')}</span><button data-g="reload" title="${T('reload')}"><ha-icon icon="mdi:refresh"></ha-icon></button></div><div class="grid"></div></div>
      <div class="view"><div class="ghead"><button data-g="back" title="${T('toEvents')}"><ha-icon icon="mdi:arrow-left"></ha-icon></button><span class="t"></span><button data-g="close" title="Live"><ha-icon icon="mdi:cctv"></ha-icon></button></div><video controls playsinline poster="${NOPOSTER}"></video><img></div>
      <div class="name"></div><button class="tkb" data-a="talk" title="${T('talkStop')}"><ha-icon icon="mdi:microphone"></ha-icon><canvas width="120" height="28"></canvas></button><div class="st"></div><div class="fl"></div><div class="toast"></div><div class="evc"><img alt=""><div><b></b><span></span></div></div>
    </div></ha-card>`;
    const $ = s => r.querySelector(s);
    this.card = $('ha-card'); this.box = $('.box'); this.backEl = $('.back'); this.backEl.addEventListener('click', () => { if ((this.mode !== 'zoom' || this.box.classList.contains('zpc')) && Date.now() - (this._openedAt || 0) > 500) this._setMode('tile'); });  /* Android fires a ghost click right after a double-tap — ignore it */
    this.stage = $('.stage'); this.img = $('.stage img'); this.ui = $('.ui'); this.st = $('.st');
    this.subV = $('video.sub'); this.hdV = $('video.hd');
    [this.subV, this.hdV, $('video.pbv'), $('video.pbq')].forEach(v => ['resize', 'loadedmetadata'].forEach(n => v.addEventListener(n, () => this._picFit(true))))   /* zoom popup: the window follows the aspect of the picture that plays (live SD 16:9 → original 4:3, a recording) */;
    this.muted = true; this.z = { s: 1, x: 0, y: 0 };   // real start value comes from `muted` in _start
    r.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this._act(b.dataset.a); this._showUi(this._menuOn || !!this._popK); }));
    const vPip = !!HTMLVideoElement.prototype.requestPictureInPicture && document.pictureInPictureEnabled !== false;   // Firefox 153+ has the call but may leave pictureInPictureEnabled undefined (seen on 161 over http)
    if (!vPip && !window.documentPictureInPicture) $('.box').dataset.pip = window.externalAppV2 || window.externalApp ? 'app' : 'no';   // HA Android app: no web PiP API, the app itself does PiP from fullscreen
    if (/Firefox\//.test(navigator.userAgent) && (vPip || window.documentPictureInPicture)) this.shadowRoot.querySelectorAll('video:not(.pipv)').forEach(v => v.setAttribute('disablepictureinpicture', ''));   // Firefox 153+: hide its own PiP toggle on the card's videos — it would put the tile's SD video into a window that never moves to HD; the card's PiP button opens ours (Document PiP, or the proxy window of _ffPip)
    $('.box').addEventListener('pointerdown', e => { if (this._popK && !e.composedPath().some(x => x.classList?.contains('pop') || (x.dataset?.a && x.dataset.a === this._popK))) { e.stopPropagation(); this._pop(null); } }, true);   // a tap outside closes the slider
    { const p = $('.pop'), rg = p.querySelector('input'), unit = () => this._popVal(this._popK).unit;
      ['pointerdown', 'pointerup', 'pointermove', 'dblclick', 'wheel', 'touchstart', 'touchmove'].forEach(t => p.addEventListener(t, e => e.stopPropagation()));
      const send = () => { clearTimeout(rg._t); rg._drag = false; if (+rg.value !== rg._sent) { rg._sent = +rg.value; this._popSet(this._popK, +rg.value); } };
      rg.addEventListener('input', () => { rg._drag = true; p.querySelector('.pv').textContent = fccPv(rg.value, unit()); this._showUi(true); clearTimeout(rg._t); rg._t = setTimeout(send, 600); });   // a pause while dragging also applies
      rg.addEventListener('change', send); ['pointerup', 'touchend', 'pointercancel'].forEach(t => rg.addEventListener(t, () => setTimeout(send, 0)));   // some touch browsers skip `change`
      rg.addEventListener('pointerdown', () => { rg._sent = +rg.value; });
      p.querySelector('[data-p=x]').addEventListener('click', e => { e.stopPropagation(); const k = this._popK, x = this._ctlById(k); this._pop(null); if (k === 'talk') this._talk(false); else if (x) this._ctlAsk(x, false); }); }
    $('.box').addEventListener('pointerdown', e => { if (this._menuOn && !e.composedPath().some(x => x.classList?.contains('menu') || x.dataset?.a === 'more')) { e.stopPropagation(); this._menu(false); } }, true);   // a tap outside closes the menu (and does nothing else)
    [this.subV, this.hdV, $('video.pbv'), $('video.pbq')].forEach(v => v.addEventListener('leavepictureinpicture', () => { if (this._pipSwap) return;   // our own swap sub ↔ HD, PiP stays open
      setTimeout(() => { if (this._pipSwap || this._inPip()) return; this._pipEnd(); }, 0); }));
    // the sound button of the browser's own PiP window toggles only the video in the window (Frigate HD often has no sound, the sound plays from the sub-stream):
    // take it as the card's sound button. Our own changes set the card's value, so they don't come back here.
    [this.subV, this.hdV, $('video.pbv'), $('video.pbq'), $('video.pipv')].forEach(v => v.addEventListener('volumechange', () => {
      if (this._dpw || this._dpSilent || !this._inPip() || this.view?.classList.contains('on')) return;
      const pe = this._ffp || this.shadowRoot.pictureInPictureElement; if (v !== pe || v.muted === this.muted) return;
      this._act('mute'); }));
    $('video.pipv').addEventListener('leavepictureinpicture', () => { if (!this._ffp) return; this._ffOff(); this._audio(); this._pipEnd(); });   // Firefox proxy PiP window closed
    r.querySelectorAll('[data-ptz]').forEach(b => {
      const [action, argument] = b.dataset.ptz.split(':');
      const go = e => { e.preventDefault(); e.stopPropagation(); this._ptz(action, argument); this._showUi(true); };   // keep UI while held
      const stop = e => { e.stopPropagation(); this._ptz('stop'); if (this.ui.classList.contains('on')) this._showUi(); };
      b.addEventListener('pointerdown', go); b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop);
    });
    this.gal = $('.gal'); this.grid = $('.grid'); this.view = $('.view'); this.vv = $('.view video'); this.vi = $('.view img');
    r.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const g = b.dataset.g;
      if (g === 'close') this._closeMedia(); else if (g === 'back') this._closeView(); else if (g === 'reload') this._loadEvents(); }));
    [this.gal, this.view].forEach(el => ['pointerdown','pointerup','pointermove','dblclick','wheel'].forEach(t => el.addEventListener(t, e => e.stopPropagation())));
    this._gestures();
    this.pbV = $('video.pbv'); this.pbQ = $('video.pbq'); for (const v of [this.subV, this.hdV, this.pbV, this.pbQ]) for (const e of ['resize', 'playing', 'emptied']) v.addEventListener(e, () => setTimeout(() => this._st()));   /* after the card's own handlers (first frame, live flags) */ this.trk = $('.trk');
    { const ec = $('.evc'); ['pointerdown', 'pointerup', 'dblclick'].forEach(n => ec.addEventListener(n, e => e.stopPropagation())); }
    { const lg = $('.lgd'); ['pointerdown', 'pointerup', 'dblclick'].forEach(n => lg.addEventListener(n, e => e.stopPropagation()));
      lg.addEventListener('click', e => { e.stopPropagation(); const b = e.composedPath().find(x => x.dataset?.k); if (!b) return; const off = this._evOff();
        off.has(b.dataset.k) ? off.delete(b.dataset.k) : off.add(b.dataset.k); try { localStorage.setItem('fcc-evoff', JSON.stringify([...off])); } catch (_) {} this._tlDraw(); }); }
    if (window.ResizeObserver) new ResizeObserver(() => { const h = $('.tl').offsetHeight; if (!h) return; const was = parseFloat(this.box.style.getPropertyValue('--tlh')); this.box.style.setProperty('--tlh', h + 'px'); if (this.mode === 'zoom' && !(Math.abs(was - h) <= 1)) this._refit?.(); }).observe($('.tl'));   // !(… <= 1): the FIRST measure (was = NaN) re-fits too — the popup was sized with the half-laid-out panel and kept black side bands until HD came
    if (window.ResizeObserver) new ResizeObserver(() => { if (this.mode === 'zoom') this._refit?.(); }).observe($('.sa'), { box: 'border-box' });   // the app sends the new insets after the rotation's resize
    if (window.ResizeObserver) new ResizeObserver(en => { this._trkW = en[0].contentRect.width || this._trkW; }).observe($('.trk'));   // the track width for drawing, without a forced layout per frame   /* zoom popup: the panel grew (legend chips, a wrapped row) → the window grows with it, the picture keeps its size, no side bands */
    { const d = $('input.dayp'); ['pointerdown', 'pointerup', 'click'].forEach(n => d.addEventListener(n, e => e.stopPropagation()));
      d.addEventListener('change', () => { if (!d.value) return; const [y, m, dd] = d.value.split('-').map(Number); this._pickDay(new Date(y, m - 1, dd, 12).getTime() / 1000); this._showUi(); }); }
    r.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this._tlAct(b.dataset.t); this._showUi(); }));   // timeline buttons restart the hide timer, they do not pin the controls
    this._tlGestures();
    this._vis = () => { if (this._inPip()) return;   // picture in picture keeps playing while the app is in the background
      if (this._pb) { document.visibilityState === 'visible' ? this.pbV.play().catch(() => {}) : this.pbV.pause(); return; }
      // a short hide (screen rotation, notification shade, quick app switch) does not drop the streams: stop only after hide_grace ms
      clearTimeout(this._hideT);
      if (document.visibilityState === 'visible') { if (this._hidStop || !this.sub?.live) { this._hidStop = false; this._start(); } }
      else { const g = (this.c.hide_grace ?? 2.5) * 1000; const stop = () => { this._hidStop = true; this._stopAll(); }; g ? this._hideT = setTimeout(stop, g) : stop(); } };
  }

  connectedCallback() { this._busy ||= e => { const { card, on } = e.detail; if (card === this || this._pb || !this._kind) return;   // not started yet: nothing to pause
      if (on) { this._busyStop = true; this._stopAll(); clearInterval(this._hdChk); this._snapshot(false); this.box.classList.remove('wait', 'hdwait'); } else if (this._busyStop) { this._busyStop = false;   // resume: cards on screen at once, the rest spread out (nine streams at once choke a 4G link)
        const r = this.getBoundingClientRect(), vis = r.bottom > 0 && r.top < innerHeight; clearTimeout(this._busyT);
        this._busyT = setTimeout(() => { if (!this._busyStop && !this._pb && !fccOther(this) && this.isConnected && document.visibilityState === 'visible') this._start(); }, vis ? 0 : 1500 + Math.random() * 3000); } };
    window.addEventListener('fcc-busy', this._busy); document.addEventListener('visibilitychange', this._vis); this._layWait(); this._start(); clearInterval(this._ozIv); this._ozIv = setInterval(() => this._ozTone(), 700); clearInterval(this._fpsIv); this._fpsIv = setInterval(() => this._fpsTick(), 1000);
    // phone rotation (like YouTube): an open view (expanded / pinch popup) goes fullscreen in landscape and comes back in portrait;
    // any viewport change re-fits the popup
    this._mq = this._mq || matchMedia('(orientation: landscape)');
    this._orient = this._orient || (() => this._onOrient(this._mq.matches));
    this._refit = this._refit || (() => { if (!this.box) return; this._tinyChk(); if (this.mode === 'zoom') this._zoomBox(); this._clamp(); this._apply(); if (this._menuOn) this._menuAt(); });
    this._mq.addEventListener?.('change', this._orient); addEventListener('resize', this._refit); window.visualViewport?.addEventListener('resize', this._refit); }
  _tinyChk() { const vv = window.visualViewport, w = vv?.width || innerWidth, h = vv?.height || innerHeight;
    const t = (this.mode === 'full' || matchMedia('(display-mode: picture-in-picture)').matches) && w <= 480 && h <= 280;
    if (t === this.box.classList.contains('tiny')) return;
    this.box.classList.toggle('tiny', t); clearInterval(this._tbIv); if (t) { this._tbUpd(); this._tbIv = setInterval(() => this._tbUpd(), 1000); }
    if (t) { this._menu?.(false); this.ui.classList.remove('on'); clearTimeout(this._uit); } }
  _tbUpd() { const e = this.shadowRoot.querySelector('.tb'); if (e) e.textContent = (this._talkOn ? '🎙 ' : '') + (this.muted ? '🔇' : '🔊') + ' ' + (this._pb ? 'REC' : this._curVideo() === this.hdV ? 'HD' : 'SD'); }
  // double tap: a zoomed-in picture goes back to 1× first (animated); otherwise the double_tap action
  _dblTap() { if (this.z.s > 1.01) { const z = { s: 1, x: 0, y: 0 }; this._clamp(z); this._animTo(z, 250); } else this._dbl(); }
  _dbl() { const d = this.c.double_tap; if (d === 'none') return; this._setMode(this.mode === 'tile' || !this.mode ? (d === 'fullscreen' ? 'full' : 'zoom') : 'tile'); }   // double tap / double click: the same popup a pinch opens (timeline and buttons in it)
  // a phone held sideways: no room for a window with margins
  _lowLand() { return matchMedia('(max-height: 500px) and (orientation: landscape) and (pointer: coarse)').matches; }
  _onOrient(landscape, force) {
    if (!this.c.rotate_fullscreen) return;
    if (!force && !matchMedia('(pointer: coarse)').matches) return;          // phones / tablets only
    if (landscape && (this.mode === 'exp' || this.mode === 'zoom')) { this._autoFull = this.mode; this._setMode('full'); }
    else if (!landscape && this._autoFull && this.mode === 'full') { const back = this._autoFull; this._autoFull = null;
      this._setMode(back); }
    else if (!landscape) this._autoFull = null;
  }
  // optical zoom pill / PTZ pad: light when what is under it is dark (luminance of the picture under it; the letterbox bands count as black)
  _ozTone() { if (document.visibilityState !== 'visible' || !this.ui?.classList.contains('on')) return;
    const v = this._curVideo(), src = v?.videoWidth && v.classList.contains('live') || (this._pb && v?.videoWidth) ? v : this.img?.naturalWidth ? this.img : null;
    for (const el of this.shadowRoot.querySelectorAll('.oz,.pad')) { if (!el.offsetWidth) continue; const o = el.getBoundingClientRect(); let lum = 0;
      if (src) try { const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight, r = src.getBoundingClientRect();
        const k = getComputedStyle(src).objectFit === 'cover' ? Math.max(r.width / sw, r.height / sh) : Math.min(r.width / sw, r.height / sh);
        const cx = r.left + (r.width - sw * k) / 2, cy = r.top + (r.height - sh * k) / 2;
        const x0 = Math.max(o.left, cx), x1 = Math.min(o.right, cx + sw * k), y0 = Math.max(o.top, cy), y1 = Math.min(o.bottom, cy + sh * k);
        if (x1 > x0 && y1 > y0) { const c = this._ozc ||= Object.assign(document.createElement('canvas'), { width: 6, height: 6 }), g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(src, (x0 - cx) / k, (y0 - cy) / k, (x1 - x0) / k, (y1 - y0) / k, 0, 0, 6, 6); const d = g.getImageData(0, 0, 6, 6).data; let t = 0;
          for (let i = 0; i < d.length; i += 4) t += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          lum = t / (36 * 255) * ((x1 - x0) * (y1 - y0)) / (o.width * o.height); } } catch (_) { lum = 0.5; }   // unreadable frame: keep the dark pill
      el.classList.toggle('lt', lum < 0.22); } }
  // page load: the dashboard keeps re-laying out for a moment (badges get their text and widen, cards above load later) and would drag the
  // picture down with it. The card stays invisible (its place kept, the stream starts as usual) until its place has not moved for 0.3 s,
  // at most 3 s, then fades in where it stays. Opening a view ends it at once.
  _layWait() { cancelAnimationFrame(this._stlF); const c = this.card; if (!c) return; c.classList.remove('settled'); c.classList.add('settle');
    const t0 = performance.now(); let k = null, since = t0;
    const tick = now => { if (!this.isConnected) return; const r = this.getBoundingClientRect(), nk = r.width ? `${Math.round(r.left)},${Math.round(r.top + scrollY)},${Math.round(r.width)}` : '';
      if (nk !== k) { k = nk; since = now; }
      if (nk && now - since >= 300 || now - t0 > 3000) return this._layShow();
      this._stlF = requestAnimationFrame(tick); };
    this._stlF = requestAnimationFrame(tick); }
  _layShow(now) { cancelAnimationFrame(this._stlF); this._stlF = 0; const c = this.card; if (c?.classList.contains('settle')) { c.classList.remove('settle'); if (!now) c.classList.add('settled'); } }   // now: a view opens — no fade
  disconnectedCallback() { cancelAnimationFrame(this._stlF); if (this._recR) this._rec(false); clearTimeout(this._fpT); this._fpT = null; if (FCC_BUSY === this) fccBusy(this, false); window.removeEventListener('fcc-busy', this._busy); clearInterval(this._ozIv); clearInterval(this._fpsIv); if (this._hist) { this._hist = null; this._histUnwait(); removeEventListener('popstate', this._onPop); } document.removeEventListener('visibilitychange', this._vis); this._mq?.removeEventListener?.('change', this._orient); removeEventListener('resize', this._refit); window.visualViewport?.removeEventListener('resize', this._refit); if (this.mode && this.mode !== 'tile') this._setMode('tile'); this._vvKey = null; this._vvHls?.destroy(); this._vvHls = null; this._stopAll(); }

  _start() { if (!this.c || !this._hass || document.visibilityState !== 'visible') return; if (!this._kind) { this._resolve(); if (this.c.muted === false && this.muted) this._act('mute'); }
    this._snapshot(false); this._startSub(); if (this._wantHd()) this._startHd(); }
  // HD only when the link can carry it: if media arrives slower than real time, stay on the sub-stream
  // (otherwise HD plays in slow motion, stalls and restarts). Retried after 2 minutes.
  _startHd() {
    if (!this.hd || this._noFrigate || this._pb || fccOther(this)) return;   // a recording is on screen: live stays off (it would eat the link the recording needs)
    if (this._qual === 'sd' || this._lightOnly()) { this._subBack(); this._st(); this._ld(); return; }
    const lv = this._level(); if (this.hdMid && lv !== this._hdLv) { this.hd.stop(); this._hdLv = lv; this.hd = lv === 'mid' ? this.hdMid : this.hdFull; this.hdSrc = lv === 'mid' ? this.c.mid : this.hdFullSrc; }
    if (this._qual !== 'hd') this._subBack();
    if (this._qual === 'auto' && this.c.slow_link && (lv === 'mid' ? this._midSlowUntil : this._hdSlowUntil) > Date.now()) { this._subBack(); this._st(); this._ld(); return; }
    // a camera reached through HA (no Frigate): HD waits for the SD picture — both at once overload HA and the link, and SD took 30 s
    if (this.hd instanceof ChainStream && this._qual === 'auto' && this.sub && !this.sub.live) { this._hdAfterSub = true; this._ld(); return; }
    this._hdAfterSub = false;
    if (!this.sub?.live) this._snapshot(true);
    this._st(); this.hdV.muted = this.muted; this.hd.start(this.hdSrc, () => { clearTimeout(this._hdFirst); this._hdFails = 0; this._subRest(); this._st(); }, this._qual === '720' ? 'copy' : 'full');   // Auto and Original: the original (WebRTC → HLS); the server's 720p copy only when chosen — on HA's 2 cores it does not keep up with a 2560×1920 main stream   // HD chosen = the original, never a copy; 720p chosen = our server's copy
    this._ld();
    // Auto: HD that shows no frame in 12 s (a heavy main stream over 4G: WebRTC finds no route, HLS of 2560×1920 does not get
    // through) is dropped for 2 min — the picture stays SD, the loading bar goes, a toast says why; the quality button forces HD
    clearTimeout(this._hdFirst); const hd = this.hd;
    const wait = 12000;   // the whole HD budget in Auto, counted from the SD picture (HD starts only once SD shows)
    if (this._qual === 'auto' && this.c.slow_link) this._hdFirst = setTimeout(() => { if (this.hd !== hd || hd.live || !this._wantHd() || !this.sub?.live) return; this._hdGiveUp(`no picture in ${wait / 1000} s`); }, wait);
    clearInterval(this._hdChk); let bad = 0, seen = -1, usual = [], was = false, froze = [];
    this._hdChk = setInterval(() => {
      if (!this._wantHd() || !this.hd) return clearInterval(this._hdChk);
      if (this._qual !== 'auto' || !this.c.slow_link) return;   // a quality chosen by hand / slow_link: false — no fallback
      // the picture itself keeps stopping (any transport; a mobile network the browser does not report): 3 freezes within 30 s. A freeze = a second with under 40 % of the usual frames (a 1.6 s gap rarely fills a whole tick)
      const n = this.hd.live && this.sub?.live && !document.hidden ? fccFrames(this.hdV) : -1, now = Date.now();
      froze = froze.filter(t => now - t < 30000);
      if (n >= 0 && seen >= 0 && n >= seen) { const d = n - seen, top = Math.max(0, ...usual), low = top >= 3 && d < top * 0.4; if (low && !was) froze.push(now); was = low; if (!low) { usual.push(d); if (usual.length > 10) usual.shift(); } } seen = n;
      if (froze.length >= 3) return this._hdGiveUp('the picture keeps freezing');
      const r = this.hd.rate?.(); if (r == null) return;
      bad = r < 0.85 ? bad + 1 : 0;
      if (bad >= 3) this._hdGiveUp(`too slow for this link (${r.toFixed(2)}× real time)`);
    }, 1000);
  }
  // live HD status: the original with its size when known (Original 2560×1920), or 720p for our server's copy
  // Auto, one step down: original → middle stream (where there is one) → the light stream; the step left is tried again after 2 min
  _hdGiveUp(why) { clearTimeout(this._hdFirst); clearInterval(this._hdChk); const mid = this._hdLv === 'mid';
    // back up by itself while the camera stays open: after 2 min, then 4, then 8 if the step keeps failing
    const wait = 120000 * 2 ** Math.min(2, this._upN || 0); this._upN = (this._upN || 0) + 1;
    if (mid) this._midSlowUntil = Date.now() + wait; else this._hdSlowUntil = Date.now() + wait;
    clearTimeout(this._upT); this._upT = setTimeout(() => this._hdUp(), wait + 500);
    const next = !mid && this.hdMid && !(this._midSlowUntil > Date.now());
    console.info(`[fcc] ${mid ? 'middle stream' : 'HD'}: ${why} — ${next ? 'the middle stream' : 'SD'} for ${wait / 60000} min`); this.hd?.stop(); this._subBack(); if (next) this._startHd(); this._st(); this._ld(); }
  _hdUp() { if (this._qual !== 'auto' || this._pb || !this._wantHd() || document.visibilityState !== 'visible') return;
    if (this.hd?.live && (!this.hdMid || this._level() === this._hdLv)) return; this._startHd(); }
  // which stream fills the HD slot
  _level() { if (!this.hdMid) return 'full'; if (this._qual === 'mid') return 'mid';
    return this._qual === 'auto' && this.c.slow_link && (fccCellular() || this._hdSlowUntil > Date.now()) ? 'mid' : 'full'; }
  // "Original" chosen by hand in an opened view: the light stream under it stops (on a mobile link it only takes from the original)
  _subRest() { if (this._qual !== 'hd' || !this.mode || this.mode === 'tile' || this._pipHd || this._pb || this._subOff || !this.sub) return;
    this._subOff = true; clearTimeout(this._ffT); clearTimeout(this._offT); clearTimeout(this._rt); clearTimeout(this._snT); this.sub.stop(); }
  _subBack() { if (!this._subOff) return; this._subOff = false; if (!this._pb) this._startSub(); }
  _midName() { let h = 0; try { h = +localStorage.getItem(`fcc-mid:${this.c.mid}`) || 0; } catch (_) {} if (this.hdMid?.live && this.hdV.videoHeight) { h = this.hdV.videoHeight; try { localStorage.setItem(`fcc-mid:${this.c.mid}`, h); } catch (_) {} }
    const b = this.shadowRoot.querySelector('.mq [data-a=qmid]'); if (b) b.textContent = h ? `${h}p` : T('qmid'); }
  _startSub() { if (this._pb || fccOther(this)) return; if (this._noFrigate) { this._frigPoll(); const hs = this._hass?.config?.state; if (hs && hs !== 'RUNNING') { this._frigWait = true; this._setOff(false); this.box.classList.add('wait'); return; } this._setOff(true, T('noFrigateHint')); this.shadowRoot.querySelector('.off-ov .t1').textContent = T('noFrigate'); return; }
    this._st(); this.box.classList.add('wait'); clearTimeout(this._offT);
    const t0 = Date.now(), off = () => { if (this.sub?.live) return; if (this.sub?.slow && Date.now() - t0 < 16000) { this._offT = setTimeout(off, 1000); return; } this._setOff(true, T('conn')); };
    this._offT = setTimeout(off, (this.c.offline_after ?? 9) * 1000);     // no picture after 9 s → "no signal" screen
    this._snapRun();
    clearTimeout(this._ffT); const sub = this.sub;   // still no picture after 20 s (a transport that never starts on this link): restart, next try may take another transport
    this._ffT = setTimeout(() => { if (this.sub !== sub || sub.live || this._pb) return;
      console.warn('fast-camera-card: no picture —', this.subSrc, sub.kind || '');
      if (sub instanceof LightStream && sub.cur === sub) LightStream.badUntil = Date.now() + 600000;   // the light copy never started here: the camera's own stream for 10 min
      sub.stop(); this._subFailed(); }, sub instanceof ChainStream ? 40000 : 20000);   // a chain of transports has its own steps (6 + 8 + 10 + 15 s)
    this.sub.start(this.subSrc, () => { clearTimeout(this._ffT); this._st(); this._fails = 0; this._setOff(false);
      if (this._hdAfterSub) { this._hdAfterSub = false; if (this._wantHd() && !this.hd?.live) this._startHd(); } }); }
  // sub-stream dropped / failed: retry with back-off (0.5, 1, 2, 4, 8, 15 s…); from the 3rd failure in a row show the "no signal" screen
  _subFailed() { if ((document.visibilityState !== 'visible' && !this._inPip()) || !this.isConnected) return;
    const n = this._fails = (this._fails || 0) + 1, ms = Math.min(15000, 500 * 2 ** (n - 1));
    if (n >= 3 || this.box.classList.contains('off')) this._setOff(true, null, ms);
    clearTimeout(this._rt); this._rt = setTimeout(() => this._startSub(), ms); }
  _setOff(on, text, ms) { const b = this.box, t2 = this.shadowRoot.querySelector('.off-ov .t2');
    clearInterval(this._cd); clearInterval(this._offSnap);
    b.classList.toggle('off', !!on); if (!on) return; this.shadowRoot.querySelector('.off-ov .t1').textContent = T('noSignal');
    if (ms) { const end = Date.now() + ms, tick = () => { const n = Math.ceil((end - Date.now()) / 1000); t2.textContent = n > 0 ? T('reconn').replace('{n}', n) : T('conn'); };
      tick(); this._cd = setInterval(tick, 500); } else t2.textContent = text || '';
    this._snapshot(false); this._offSnap = setInterval(() => this._snapshot(false), 15000); }   // keep the still picture fresh while the stream is down
  _retryNow() { if (this._noFrigate) { this._setOff(false); this.box.classList.add('wait'); return fccFrigProbe(this._hass).then(() => this._reResolve()); }   /* Retry: HA's own answer first, then everything from the start */ clearTimeout(this._rt); clearTimeout(this._ffT); this._fails = 0; this._setOff(true, T('conn')); this.sub.stop(); this._startSub(); }
  _stopAll() { clearTimeout(this._snT); clearTimeout(this._hdFirst); clearTimeout(this._hdRt); if (this._talkOn) this._talk(false); clearTimeout(this._rt); clearTimeout(this._offT); clearTimeout(this._ffT); clearInterval(this._cd); clearInterval(this._offSnap); this.sub && this.sub.stop(); this.hd && this.hd.stop(); }
  // loading state: .wait = no live video yet (only the progress bar over the snapshot / skeleton, no spinner), .hdwait = live sub, HD still loading
  _ld() { if (!this.box) return; const live = this.sub?.live || this.hd?.live;
    this.box.classList.toggle('wait', !live); this.box.classList.toggle('hdwait', false); this._st(); if (this.hdMid) this._midName(); if (!this._pb) this._pqUi(); this._picFit(); }   // HD loading over a live SD picture: only the status text ("Original…"), no progress bar over a picture that plays   // always a boolean: toggle(x, undefined) would flip
  // the badge: the resolution of the picture that plays now (live SD / original / server copy / recording) and its measured frame rate, at the bottom; empty while nothing plays
  _st() { if (!this.st) return; const v = this._curVideo(), on = v?.videoWidth && !(this._pb ? !this._pbSt?.frame : !(this.sub?.live || this.hd?.live)), t = on ? `${v.videoWidth}×${v.videoHeight}${this._fps && (this._fpsV === v || [v, this._fpsV].every(x => x === this.subV || x === this.hdV)) && this._fpsFit() ? ` · ${this._fps} fps` : ''}` : '';
    if (this.st.textContent !== t) this.st.textContent = t; this.st.style.display = t ? '' : 'none'; }
  // a narrow tile has no room for the camera name, the resolution and the FPS in one row: the FPS waits for the opened view
  _fpsFit() { const n = this._nameEl ||= this.shadowRoot.querySelector('.name'); return (this.mode && this.mode !== 'tile') || !n?.offsetWidth || this.box.clientWidth >= n.offsetWidth + 135; }
  // frames really shown per second over the last 4 s (dropped ones do not count); no number until 2 s are measured, on pause, or where the browser does not count frames
  _fpsTick() { const v = this._curVideo(), n = fccFrames(v), now = performance.now(), l = this._fpsL ||= [];
    const live = x => x === this.subV || x === this.hdV, swap = this._fpsV !== v && live(v) && live(this._fpsV);   // SD ↔ original on open / close: the last number stays until the new one is measured
    if (this._fpsV !== v || v.paused || v.seeking || document.hidden || n < 0 || (l.length && n < l[l.length - 1][1])) { l.length = 0; if (!swap || v.paused || document.hidden) this._fps = 0; this._fpsV = v; }
    if (!v.paused && !v.seeking && !document.hidden && n >= 0) { l.push([now, n]); while (l.length > 2 && now - l[1][0] >= 4000) l.shift();
      const dt = (now - l[0][0]) / 1000, f = dt >= 1.9 ? (n - l[0][1]) / dt : 0;
      if (dt >= 1.9 && (!f || Math.abs(f - this._fps) > .7)) this._fps = Math.round(f); }   // 14.6 ↔ 15.4 must not make the number flicker
    this._st(); }
  // While the video starts, the still is asked for again and again — the next one when the last has come — so the tile shows what happens now from the
  // first moment on any transport. MSE and WebRTC start within a second or so: they get 1.5 s first (on a slow link the stills would take it from them).
  _snapRun() { clearTimeout(this._snT); if (!this.c.snapshot) return; const sub = this.sub, t0 = performance.now();
    const next = () => { const a = performance.now(); if (this.sub !== sub || sub.live || this._pb || a - t0 > 30000 || !this.isConnected || document.visibilityState !== 'visible' || this.box.classList.contains('off')) return;
      this._snapshot(false, ok => { clearTimeout(this._snT); this._snT = setTimeout(next, ok ? Math.max(250, (performance.now() - a) * 2) : 3000); }); };
    this._snT = setTimeout(next, window.MediaSource || window.ManagedMediaSource ? 1500 : 250); }
  _snapshot(full, done) {
    if (!full && !this.c.snapshot) return;   // snapshot: false → live video only
    const H = this.c.snapshot_height ? `height=${this.c.snapshot_height}&` : '';
    const i = this._snapI = new Image(); i.onload = () => { if (this._snapI === i) this._snapI = null; this.img.src = i.src; this.box.classList.add('hasimg'); done?.(true); }; i.onerror = () => done?.(false);
    if (this.base) i.src = `${this.base.http}/api/${this.cam}/latest.jpg?${full ? '' : H}quality=${full ? 85 : 70}&t=${Date.now()}`;
    else { const p = this._hass.states[this.c.entity]?.attributes?.entity_picture; if (!p) return;      // camera_proxy with a rotating token
      i.src = this._hass.hassUrl(`${p}${p.includes('?') ? '&' : '?'}${full ? '' : H}t=${Date.now()}`); }
  }

  _act(a) {
    if (a === 'mute') { this.muted = !this.muted; this._audio(true);
      this.shadowRoot.querySelectorAll('[data-a=mute],[data-t=mute]').forEach(b => { b.classList.toggle('on', !this.muted); b.querySelector('ha-icon').setAttribute('icon', this.muted ? 'mdi:volume-off' : 'mdi:volume-high'); });
      this._dpUi(); }
    else if (a === 'full') this._setMode(this.mode === 'full' ? 'tile' : 'full');
    else if (a === 'exp') this._setMode(this.mode === 'exp' ? 'tile' : 'exp');
    else if (a === 'more') this._menu(!this._menuOn);
    else if (a === 'snap') this._snap();
    else if (a === 'rec') this._rec(!this._recR);
    else if (a === 'pip') this._pip();
    else if (/^c\d+$/.test(a)) { const x = this._ctlById(a); if (x) this._ctlTap(x); }
    else if (a === 'talk') this._talk(!this._talkOn);
    else if (a === 'media') this._openMedia();
    else if (a === 'retry') this._retryNow();
    else if (a === 'close') this._setMode('tile');
    else if (a[0] === 'q') this._setQ(a.slice(1));
    else if (a[0] === 'z') this._zoomTo(+a.slice(1));
    if (a !== 'more' && this._menuOn) this._menu(false);
  }
  // ───── controls: buttons from `controls:` (no `controls:` = no buttons) — see FCC_DOMAINS / FCC_PRESETS ─────
  _ctlResolve() {
    const h = this._hass, c = this.c, R = this.shadowRoot;
    const items = fccCtlItems(c.controls);
    this._ctls = []; this._talkCtl = null;
    for (const it of items) {
      const P = FCC_PRESETS[it.preset] || null;
      if (it.preset === 'talk') { if (!this._talkCtl && it.source !== false && it.source !== 'none' && it.source !== '') this._talkCtl = { id: 'talk', cfg: it, P, lv: typeof it.level === 'string' && it.level.includes('.') ? it.level : null }; continue; }
      const e = typeof it.entity === 'string' && it.entity.includes('.') ? it.entity : null, dom = e && e.split('.')[0], A = dom && FCC_DOMAINS[dom];
      if (!A) continue;
      const lv = it.level === 'self' || it.level === true ? (A.lvl ? e : null) : typeof it.level === 'string' && it.level.includes('.') ? it.level : null;
      this._ctls.push({ id: it.id, cfg: it, P, e, dom, A, lv, act: it.action || A.act, place: it.place === 'menu' ? 'menu' : 'bar',
        color: it.color || P?.color || 'var(--primary-color,#03a9f4)', confirm: it.confirm ?? P?.confirm ?? false, until: 0 });
    }
    this.box.classList.toggle('notalk', !this._talkCtl);
    // buttons: one in the top bar and one in the ⋮ menu per control; _ctlFit shows the one that fits
    const bw = R.querySelector('.ctls'), mw = R.querySelector('.mctl'); bw.textContent = ''; mw.textContent = '';
    for (const x of this._ctls) {
      const mk = (cls, label) => { const b = document.createElement('button'); b.dataset.a = x.id; b.dataset.c = ''; if (cls) b.className = cls; b.style.setProperty('--cc', x.color);
        b.innerHTML = '<ha-icon></ha-icon>' + (label ? '<span></span>' : ''); b.title = this._ctlName(x);
        if (label) b.querySelector('span').textContent = this._ctlName(x);
        if (x.act === 'hold') { const up = e => { e.stopPropagation(); if (b._held) { b._held = false; this._ctlSet(x, false); } };
          b.addEventListener('pointerdown', e => { e.stopPropagation(); b._held = true; this._ctlSet(x, true); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, up));
          b.addEventListener('click', e => e.stopPropagation()); }
        else b.addEventListener('click', e => { e.stopPropagation(); this._act(x.id); this._showUi(this._menuOn || !!this._popK); });
        return b; };
      x.bb = mk('', false); x.mb = mk('mi', true); bw.appendChild(x.bb); mw.appendChild(x.mb); x._on = undefined;
    }
    this._ctlUi(); this._ctlFit();
    if (!this._ctlRo && window.ResizeObserver) { this._ctlRo = new ResizeObserver(() => this._ctlFit()); this._ctlRo.observe(this.box); }
  }
  _ctlName(x) { return x.cfg.name || (x.P ? T(x.cfg.preset) : '') || this._hass?.states?.[x.e]?.attributes?.friendly_name || x.e; }
  _ctlById(k) { return k === 'talk' ? this._talkCtl : (this._ctls || []).find(x => x.id === k) || null; }
  // what does not fit in one row of the top bar goes to ⋮ (from the end of the list); `place: menu` goes there at once
  _ctlFit() { const bar = this.shadowRoot.querySelector('.bar'), xs = this._ctls || []; if (!bar) return;
    xs.forEach(x => { const m = x.place === 'menu'; x.bb.hidden = m; x.mb.hidden = !m; });
    const row = bar.querySelector('[data-a=mute]')?.offsetHeight || 40;
    if (bar.offsetWidth) for (let i = xs.length - 1; i >= 0 && bar.offsetHeight > row * 1.5; i--) if (!xs[i].bb.hidden) { xs[i].bb.hidden = true; xs[i].mb.hidden = false; }
    this._menuVis(); }
  _ctlOn(x) { if (!x) return false; if (x.id === 'talk') return !!this._talkOn;
    const s = this._hass?.states?.[x.e]?.state, loc = (x.until || 0) > Date.now();
    if (!s || s === 'unavailable') return false;
    if (!x.A.on || s === 'unknown') return loc;   // button / scene (pressed just now) · siren that reports no state (Reolink): what the card itself switched
    return x.A.on(s); }
  _ctlUi() { for (const x of this._ctls || []) { const on = this._ctlOn(x); if (x._on === on) continue; x._on = on;
      const st = this._hass?.states?.[x.e], ic = on ? (x.cfg.icon || x.P?.icon || st?.attributes?.icon || x.A.icon) : (x.cfg.icon_off || x.P?.icon_off || x.cfg.icon || st?.attributes?.icon || x.A.icon_off || x.A.icon);
      [x.bb, x.mb].forEach(b => { if (!b) return; b.classList.toggle('on', on); b.querySelector('ha-icon').setAttribute('icon', ic); }); } }
  // the slider of a control: { e (entity that carries the level), self, A (domain level adapter), s (its state) } or null
  _ctlLv(x) { if (!x?.lv) return null; const s = this._hass?.states?.[x.lv], A = FCC_DOMAINS[x.lv.split('.')[0]]?.lvl;
    return A && s && s.state !== 'unavailable' && A.ok(s) ? { e: x.lv, self: x.lv === x.e, A, s } : null; }
  _ctlKey(e) { return 'fcc-level:' + e; }
  // current value + range; nothing reported (off, or a siren) → `level_from` entity → last value set here → max
  _ctlLvVal(x) { const L = this._ctlLv(x); if (!L) return { v: 0, min: 0, max: 100, step: 1, unit: '%' };
    const a = L.s.attributes || {}, r = L.A.num ? { min: a.min ?? 0, max: a.max ?? 100, step: a.step ?? 1, unit: a.unit_of_measurement || ((a.max ?? 100) === 100 && !(a.min > 0) ? '%' : '') } : { min: L.A.min ?? 0, max: 100, step: 1, unit: '%' };
    let v = L.A.get(L.s);
    if (v == null && x.cfg?.level_from) { const fs = this._hass?.states?.[x.cfg.level_from], fa = fs?.attributes || {};
      if (fs && !isNaN(+fs.state)) { const mn = fa.min ?? 0, mx = fa.max ?? 100; v = Math.round(mx === 100 || fa.unit_of_measurement === '%' ? +fs.state : (+fs.state - mn) / ((mx - mn) || 1) * 100); } }
    if (v == null) for (const k of [this._ctlKey(L.e), 'fcc-bright:' + L.e, 'fcc-sirvol:' + x.e]) { try { const s = localStorage.getItem(k); if (s != null && !isNaN(+s) && +s >= r.min && +s <= r.max) { v = +s; break; } } catch (_) {} }
    if (v == null) v = r.max;
    return { ...r, v: Math.max(r.min, Math.min(r.max, v)) }; }
  _ctlSave(L, v) { try { localStorage.setItem(this._ctlKey(L.e), v); } catch (_) {} }
  _ctlTap(x) {
    if (this._popK === x.id) return this._pop(null);
    const st = this._hass?.states?.[x.e];
    if (!st || st.state === 'unavailable') return this._toast(T('ctlNA').replace('{n}', this._ctlName(x)));
    if (x.act === 'level') return this._ctlLv(x) ? this._pop(x.id) : this._toast(T('ctlNA').replace('{n}', this._ctlName(x)));
    if (x.act === 'press') return this._ctlAsk(x, true);
    const on = this._ctlOn(x);
    if (on && this._ctlLv(x)) return this._pop(x.id);   // lit / sounding → its slider (its ✕ turns it off)
    this._ctlAsk(x, x.act === 'on' ? true : !on); }
  _ctlAsk(x, on) {
    const cf = x.confirm === true || (x.confirm === 'on' && on) || (x.confirm === 'off' && !on);
    const L = on && x.act !== 'press' ? this._ctlLv(x) : null, lv = L && (!L.self || L.A.onData) ? this._ctlLvVal(x) : null;   // pick the level before turning on
    if (!cf) return this._ctlSet(x, on, lv ? lv.v : null);
    const nm = this._ctlName(x), P = x.cfg.preset;
    const title = P && x.P ? T(P + (on ? 'On' : 'Off')) : T(x.act === 'press' ? 'ctlPress' : on ? (x.A.open ? 'ctlOpen' : 'ctlOn') : (x.A.open ? 'ctlClose' : 'ctlOff')).replace('{n}', nm);
    const yes = T(x.act === 'press' ? 'yesRun' : x.A.open ? (on ? 'yesOpen' : 'yesClose') : on ? 'yesOn' : 'yesOff');
    const sl = lv ? { value: lv.v, min: lv.min, max: lv.max, step: lv.step, unit: lv.unit, icon: x.P?.licon || L.A.icon, color: x.color } : null;
    fccConfirm(title, this.c.title || this._hass.states[this.c.entity]?.attributes?.friendly_name || (P ? this._hass.states[x.e]?.attributes?.friendly_name : '') || '', yes,
      on ? (x.cfg.icon || x.P?.icon || x.A.icon) : (x.cfg.icon_off || x.P?.icon_off || x.A.icon_off || x.A.icon), sl).then(r => { this._ctlUi(); if (r !== false) this._ctlSet(x, on, typeof r === 'number' ? r : null); }); }
  async _ctlSet(x, on, v) {
    const A = x.A, s = this._hass.states[x.e], L = on && v != null ? this._ctlLv(x) : null, data = { entity_id: x.e, ...(on && x.cfg.data && typeof x.cfg.data === 'object' ? x.cfg.data : {}) };
    const dur = on && x.act !== 'press' ? +x.cfg.duration || 0 : 0, native = dur > 0 && A.dur && A.dur(s);
    if (native) data.duration = dur;
    if (!on && this._popK === x.id) this._pop(null);
    if (L) { this._ctlSave(L, v); if (L.self && L.A.onData) Object.assign(data, L.A.onData(v)); }
    const slider = on && x.act !== 'press' && this._ctlLv(x);
    if (slider && L?.self) { this._popPend = { k: x.id, v, until: Date.now() + 15000 }; this._popBusy = true; }   // the light reports its brightness a moment later: show the chosen one meanwhile
    if (slider && this._popK !== x.id) this._pop(x.id);
    try {
      if (L && !L.self) { const [sv, d] = L.A.set(v); await this._hass.callService(L.e.split('.')[0], sv, { entity_id: L.e, ...d }); }   // a separate volume / brightness entity first
      await this._hass.callService(x.dom, x.act === 'press' ? A.svc(true) : A.svc(on), data);
      clearTimeout(x._t); clearTimeout(x._dt);
      x.until = x.act === 'press' ? Date.now() + 1500 : on ? (dur ? Date.now() + dur * 1000 : Infinity) : 0;   // only used while HA reports no state
      if (x.until && x.until !== Infinity) x._t = setTimeout(() => { this._ctlUi(); this._popSync(); }, x.until - Date.now() + 50);
      if (dur && !native) x._dt = setTimeout(() => this._hass.callService(x.dom, A.svc(false), { entity_id: x.e }).catch(() => {}), dur * 1000);   // no duration in the service: the card switches it off
      this._ctlUi(); }
    catch (err) { this._popPend = null; if (this._popK === x.id) this._pop(null); this._toast(T('error') + ': ' + (err.message || err.code || err)); }
    finally { if (this._popBusy && this._popPend?.k === x.id) { this._popBusy = false; const n = this._popNext; this._popNext = null; if (n && n.k === this._popK) this._popSet(n.k, n.v); else this._popSync(true); } } }
  // ───── slider (pop): the level of the control whose button was tapped, or the speaker volume while talking ─────
  _popVal(k) { return this._ctlLvVal(this._ctlById(k)); }
  _pop(k) { const p = this.shadowRoot.querySelector('.pop'), x = k ? this._ctlById(k) : null, L = x && this._ctlLv(x);
    if (k && !L) k = null;
    this._popK = k || null; p.classList.toggle('on', !!k);
    if (!k) { if (!this._menuOn) this._showUi(); return; }
    if (this._menuOn) this._menu(false);
    p.querySelector('input').style.accentColor = x.color; p.querySelector('.pi').setAttribute('icon', x.P?.licon || L.A.icon); p.title = this._ctlName(x) + ' · ' + T('level');
    const b = p.querySelector('[data-p=x]'); b.hidden = x.act === 'level'; b.title = T(k === 'talk' ? 'talkStop' : 'yesOff');
    b.querySelector('ha-icon').setAttribute('icon', k === 'talk' ? 'mdi:microphone-off' : x.cfg.icon_off || x.P?.icon_off || x.A.icon_off || x.A.icon);
    if (this._popPend?.k !== k) this._popPend = null; this._popSync(true); p.querySelector('input')._sent = +p.querySelector('input').value; this._showUi(true); }
  _popSync(force) { const k = this._popK; if (!k) return; const x = this._ctlById(k);
    if (!x || !this._ctlLv(x)) return this._pop(null);
    if (k !== 'talk' && x.act !== 'level' && !this._ctlOn(x) && !(this._popPend?.k === k && this._popPend.until > Date.now())) return this._pop(null);   // switched off elsewhere
    const p = this.shadowRoot.querySelector('.pop'), rg = p.querySelector('input'); if (rg._drag && !force) return;
    const r = this._popVal(k), pd = this._popPend; let v = r.v;
    // the device applies a new value with a delay and HA keeps reporting the old one meanwhile: show what was set until HA catches up (max 15 s)
    if (pd && pd.k === k && pd.until > Date.now()) { if (Math.abs(r.v - pd.v) <= (r.step || 1) && !this._popBusy) this._popPend = null; else v = pd.v; } else this._popPend = null;
    rg.min = r.min; rg.max = r.max; rg.step = r.step; rg.value = v; p.querySelector('.pv').textContent = fccPv(v, r.unit);
    p.classList.toggle('busy', !!this._popPend); }
  // one call at a time; values set while a call is running are merged — only the latest is sent next
  async _popSet(k, v) { const x = this._ctlById(k), L = this._ctlLv(x); if (!L) return;
    this._popPend = { k, v, until: Date.now() + 15000 }; this._popSync(true);
    if (this._popBusy) { this._popNext = { k, v }; return; }
    this._popBusy = true;
    try { this._ctlSave(L, v);
      if (L.self && L.A.live === 'on' && !this._ctlOn(x)) this._popPend = null;   // off: only remembered, used at the next turn-on
      else { const [sv, d] = L.A.set(v), data = { entity_id: L.e, ...d };
        if (L.self && sv === 'turn_on' && x.cfg.data) Object.assign(data, x.cfg.data, d);
        if (L.self && sv === 'turn_on' && +x.cfg.duration > 0 && x.A.dur?.(L.s)) data.duration = +x.cfg.duration;
        await this._hass.callService(L.e.split('.')[0], sv, data);
        if (L.A.get(L.s) == null) this._popPend = null; } }   // nothing reported back (siren volume): no waiting
    catch (err) { this._popPend = null; this._toast(T('error') + ': ' + (err.message || err.code || err)); }
    finally { this._popBusy = false; }
    const n = this._popNext; this._popNext = null;
    if (n && n.k === this._popK) return this._popSet(n.k, n.v);
    this._popSync(true); }
  // ───── two-way audio: tap the microphone to talk, tap again (or the red badge) to stop ─────
  // live spectrum of the microphone in the red badge — you see that your voice is picked up (voice band ~90 Hz – 4 kHz, 20 bars)
  _vizStart(stream) { this._vizStop();
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    let ctx; try { ctx = new AC(); } catch (_) { return; }
    ctx.resume?.().catch(() => {});
    const an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.6; an.minDecibels = -85; an.maxDecibels = -25;
    ctx.createMediaStreamSource(stream).connect(an);   // analyser only — nothing goes to the speakers
    const cv = this.shadowRoot.querySelector('.tkb canvas'), g = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = 120 * dpr; cv.height = 28 * dpr;
    const N = 20, hz = ctx.sampleRate / an.fftSize, data = new Uint8Array(an.frequencyBinCount), lo = 90, hi = 4000;
    const edges = Array.from({ length: N + 1 }, (_, i) => Math.max(1, Math.round(lo * (hi / lo) ** (i / N) / hz)));   // log-spaced bands
    const W = cv.width, H = cv.height, bw = W / N;
    const draw = () => { this._vizRaf = requestAnimationFrame(draw); an.getByteFrequencyData(data); g.clearRect(0, 0, W, H);
      for (let i = 0; i < N; i++) { let m = 0; for (let k = edges[i]; k <= Math.max(edges[i], edges[i + 1] - 1); k++) m = Math.max(m, data[k] || 0);
        const v = m / 255, h = Math.max(2 * dpr, v * H);
        g.fillStyle = `rgba(255,255,255,${0.45 + 0.55 * v})`; g.beginPath();
        (g.roundRect ? g.roundRect(i * bw + bw * 0.18, (H - h) / 2, bw * 0.64, h, bw * 0.32) : g.rect(i * bw + bw * 0.18, (H - h) / 2, bw * 0.64, h)); g.fill(); } };
    this._viz = ctx; draw(); }
  _vizStop() { cancelAnimationFrame(this._vizRaf); this._vizRaf = 0; if (this._viz) { try { this._viz.close(); } catch (_) {} this._viz = null; } }
  _talkRoute() { const t = this._talkCtl?.cfg.source; if (!this._talkCtl) return null;
    const s = typeof t === 'string' && t && t !== 'card' && t !== 'auto' && t !== 'stream' ? t : this.subSrc; if (!s || (this._noFrigate && !/^camera\./.test(s))) return null;   // `talk:` = go2rtc stream (Frigate) or camera entity with a speaker backchannel
    if (/^camera\./.test(s)) return { entity: s };   // HA's own go2rtc
    const q = `src=${encodeURIComponent(s)}`;
    return { wsUrl: () => this.base ? Promise.resolve(`${this.base.ws}/live/webrtc/api/ws?${q}`)
      : this._hass.callWS({ type: 'auth/sign_path', path: `/api/frigate/${this.inst}/webrtc/api/ws?${q}`, expires: 60 }).then(r => this._hass.hassUrl(r.path).replace(/^http/, 'ws')) }; }
  _talkUi(st) { this._talkOn = st === 'live' || st === 'wait'; this.box.classList.toggle('talking', st === 'live'); this.box.classList.toggle('talkwait', st === 'wait');
    this.shadowRoot.querySelectorAll('.bar [data-a=talk]').forEach(b => { b.classList.toggle('on', st === 'live'); b.classList.toggle('wait', st === 'wait');
      b.querySelector('ha-icon').setAttribute('icon', this._talkOn ? 'mdi:microphone' : 'mdi:microphone-off'); }); }
  async _talk(on) {
    this.talk = this.talk || new TalkStream(() => this._hass); this.talk.onMic = m => this._vizStart(m);
    if (!on) { this._vizStop(); this.talk.stop(); this._talkUi('off'); if (this._popK === 'talk') this._pop(null); return; }
    const r = this._talkRoute(); if (!r) { this._toast(T('talkNA'), 3500); return; }
    this._talkUi('wait'); if (this._ctlLv(this._talkCtl) && this._popK !== 'talk') this._pop('talk');   // volume slider at once, like the brightness one — set it while the microphone connects
    try { await this.talk.start(r, (st, why) => { if (st === 'live') { this._talkUi('live'); this._toast(T('talkOn')); }
        else { this._vizStop(); this._talkUi('off'); if (this._popK === 'talk') this._pop(null);
          this._toast(why === 'nospeaker' ? T('talkNA') + (this._talkCtl?.cfg.source && this._talkCtl.cfg.source !== 'card' ? '' : ' — ' + T('talkHint')) : `${T('talkErr')}: ${String(why).replace(/^error: /, '').slice(0, 90)}`, 6000); } }); }
    catch (e) { this._vizStop(); this.talk.stop(); this._talkUi('off'); if (this._popK === 'talk') this._pop(null); this._toast(T({ https: 'talkHttps', denied: 'talkDenied' }[e.message] || 'talkErr') + (e.message === 'https' ? ` (${location.origin})` : ''), 6000); }   // show where the page really came from (HA app on home Wi-Fi uses its internal URL)
  }
  // ⋮ disappears when every item in it is hidden (show_* off, no Frigate camera, one stream only)
  _menuVis() { const c = this.c, b = this.box, any = c.show_expand !== false || c.show_zoom !== false
      || (c.show_events !== false && !b.classList.contains('noevents')) || (c.show_quality !== false && !b.classList.contains('nohd')) || (this._ctls || []).some(x => x.mb && !x.mb.hidden);
    this.shadowRoot.querySelector('[data-a=more]').classList.toggle('empty', !any); }
  _menu(on) { this._menuOn = on; this.shadowRoot.querySelector('.menu').classList.toggle('on', on); this.shadowRoot.querySelector('[data-a=more]').classList.toggle('act', on); this._showUi(on); if (on) this._menuAt(); }
  // the ⋮ menu drops down right under the ⋮ button (right edges aligned), kept inside the picture (4 px margin, like the bar)
  _menuAt() {
    const R = this.shadowRoot, m = R.querySelector('.menu'), b = R.querySelector('[data-a=more]'), u = m?.parentElement;
    if (!m || !b || !u) return; m.style.top = m.style.right = m.style.maxHeight = '';
    const br = b.getBoundingClientRect(), ur = u.getBoundingClientRect(); if (!br.width || !ur.width) return;
    const mw = m.getBoundingClientRect().width || 200;
    m.style.right = Math.max(4, Math.min(ur.width - mw - 4, ur.right - br.right)) + 'px';
    // a low tile (16:9 on a phone): the card would cut the menu's last rows — it moves up over the bar, and scrolls if even that is not enough
    m.style.top = Math.max(4, Math.min(br.bottom - ur.top + 4, ur.height - m.offsetHeight - 4)) + 'px'; m.style.maxHeight = Math.max(80, ur.height - 8) + 'px';
  }
  _toast(t, ms = 2200) { const pt = this._dpw?.document.querySelector('.tst'); if (pt) { pt.textContent = t; pt.classList.add('on'); clearTimeout(this._dptt); this._dptt = setTimeout(() => pt.classList.remove('on'), ms); }
    const e = this.shadowRoot.querySelector('.toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => e.classList.remove('on'), ms); }
  _inPip() { if (this._dpw || this._ffp) return true;   // Firefox proxy: tracked by us — Firefox has no ShadowRoot.pictureInPictureElement
    if (this.shadowRoot.pictureInPictureElement === undefined) return document.pictureInPictureElement === this;   // Firefox: no ShadowRoot.pictureInPictureElement, the document's one is this card (retargeted)
    const p = this.shadowRoot.pictureInPictureElement;   /* document's one is retargeted to the outer host */ return !!p && [this.subV, this.hdV, this.pbV, this._ffp].includes(p); }
  // the video on screen now: recording, HD, or the sub-stream
  _curVideo() { if (this._pb) return this.pbV; if (this.hd?.live && this.hdV.videoWidth) return this.hdV; return this.subV; }
  // picture in picture: HA Android app → its own activity PiP from fullscreen (unchanged);
  // Chrome / Edge / Firefox desktop → a small window of our own (Document PiP) with Auto / HD / SD and sound; the card stays where it is, the window shows a copy of its picture;
  // elsewhere (Safari, Android Chrome) → native video PiP: starts on what is shown, moves to HD as soon as HD plays (quality: ⋮ menu of the card)
  async _pip() { if (this.box.dataset.pip === 'app') { if (this.mode !== 'full') this._setMode('full'); this._toast(T('pipHint'), 5000); return; }   // the app enters PiP when it is left while a fullscreen video is shown
    try {
      if (this._dpw) return this._dpw.close();
      if (this._inPip()) return await document.exitPictureInPicture();
      const v = this._curVideo(); if (!v.videoWidth) return this._toast(T('loading'));
      if (window.documentPictureInPicture && (v.srcObject || v.captureStream || v.mozCaptureStream)) { try { return await this._docPip(v); } catch (e) { console.info('fast-camera-card: document PiP not available, native PiP', e); this._toast('PiP: ' + (e.message || e), 4000); } }
      if (!window.isSecureContext && !this._pipHttpHint) { this._pipHttpHint = true; this._toast(T('pipHttp'), 6000); }   // http: browsers give the window with our buttons (Document PiP) to https pages only
      if (/Firefox\//.test(navigator.userAgent)) { if (await this._ffPip(v)) return; v.removeAttribute('disablepictureinpicture'); }   // Firefox: proxy window that follows SD → HD; refused → the plain one on the video itself
      await v.requestPictureInPicture(); this._pipStart();
    } catch (e) { console.warn('fast-camera-card pip', e); this._toast(T('error') + ': ' + (e.message || e));
      if (/Firefox\//.test(navigator.userAgent)) this.shadowRoot.querySelectorAll('video[disablepictureinpicture]').forEach(x => x.removeAttribute('disablepictureinpicture')); } }   // our PiP failed in Firefox → give its own toggle back
  // Firefox native PiP: its window can't be moved to another <video> without a fresh click (the sub → HD swap in _pipSync is refused there and the window stays on SD),
  // so the window shows a hidden proxy <video> of our own, fed like the Document PiP one (_dpFeed): what plays now, then HD / a recording as soon as they play
  async _ffPip(v) { const pv = this.shadowRoot.querySelector('video.pipv'); if (!pv?.requestPictureInPicture) return false;
    this._dpv = pv; this._dpSrc = null; this._dpKey = null; this._dpFeed(v);
    if (!pv.srcObject) { this._ffOff(); return false; }
    for (let i = 0; i < 70 && !(pv.videoWidth && pv.srcObject?.getVideoTracks().length); i++) { await new Promise(ok => setTimeout(ok, 50)); if (i === 30 && !pv.srcObject?.getVideoTracks().length && this._dpv === pv) { this._dpKey = null; this._dpT = 0; this._dpFeed(v); } }   // PiP needs a video track with a frame: Firefox's mozCaptureStream of an MSE video adds the track a moment later ("Video element has no video track"); ≤3.5 s, inside the click's 5 s activation
    try { await pv.requestPictureInPicture(); } catch (e) { console.info('fast-camera-card: Firefox proxy PiP refused, plain PiP', e); this._ffOff(); return false; }
    this._ffp = pv; this._audio(); this._pipStart(); return true; }
  _ffOff() { this._ffp = null; this._dpUncap(); const pv = this.shadowRoot.querySelector('video.pipv'); if (pv) { pv.pause(); pv.srcObject = null; } if (this._dpv === pv) this._dpv = null; this._dpSrc = null; this._dpKey = null; this._dpSilent = false; }
  _pipStart() { this._pipHd = true; this._msOn(); if (!this._pb && this._wantHd() && !this.hd?.live) this._startHd(); this._pipSync(); }
  _pipEnd() { this._pipHd = false; this._msOff(); clearInterval(this._pipIv); this._pipIv = null;
    if (!this._pb && !this._wantHd()) { clearInterval(this._hdChk); this.hd?.stop(); this._st(); this._ld(); }
    if (document.visibilityState !== 'visible') this._vis(); }
  // native PiP window (Android / desktop Chrome, Safari): the browser draws its own buttons from Media Session — pause / play
  _msOn() { const ms = navigator.mediaSession; if (!ms) return; const set = (a, f) => { try { ms.setActionHandler(a, f); } catch (_) {} };
    try { ms.metadata = new MediaMetadata({ title: this.c.title || this.cam || "Camera", artist: "Fast Camera Card" }); } catch (_) {}
    set("play", () => { ms.playbackState = "playing"; if (this._msPaused) return this._msResume(); this._curVideo().play().catch(() => {}); });
    set("pause", () => { ms.playbackState = "paused"; this._msPause(); });
    set("togglemicrophone", null);   // no microphone button: with it Chrome turns the window into its video-call layout, which has no pause / play (talk stays in the card and in our own PiP window)
    ms.playbackState = "playing"; }
  // pause in the PiP window = really stop the camera streams (no traffic, no battery); the window keeps the last frame. Play = back to live.
  _msPause() { if (this._pb) { this.pbV.pause(); return; }
    if (this._talkOn) this._talk(false);
    this._msPaused = true; clearTimeout(this._rt); clearTimeout(this._offT); clearInterval(this._hdChk);
    for (const st of [this.sub, this.hd]) { if (!st) continue;
      const vs = [...new Set([st, st.prim, st.fb].map(x => x?.v).filter(Boolean))];
      for (const v of vs) { const so = v.srcObject; v.pause();
        Object.defineProperty(v, "srcObject", { configurable: true, get: () => so, set: () => {} }); v.load = () => {}; v.removeAttribute = () => {}; }   // stop the network side only, keep the frame on screen
      try { st.stop(); } finally { for (const v of vs) { delete v.srcObject; delete v.load; delete v.removeAttribute; } } } }
  _msResume() { this._msPaused = false; if (this._pb) { this.pbV.play().catch(() => {}); return; } this._startSub(); if (this._wantHd()) this._startHd(); this._pipSync(); }   // not _start(): the page is hidden while in PiP
  _msOff() { if (this._msPaused) { this._msPaused = false; this._start(); } const ms = navigator.mediaSession; if (!ms) return; for (const a of ["play", "pause", "togglemicrophone"]) { try { ms.setActionHandler(a, null); } catch (_) {} } }
  // keep the PiP picture on the best video: HD once it plays (and the quality wants it), else the sub-stream; recordings as they are
  _pipSync() { if (!this._inPip()) return;
    const tick = () => { if (!this._inPip()) { clearInterval(this._pipIv); this._pipIv = null; return; }
      if (this._msPaused) return; const want = this._curVideo();
      if (this._dpw || this._ffp) { this._dpFeed(want); return this._dpUi(); }   // our own window / Firefox proxy: just feed it the best video
      const cur = this.shadowRoot.pictureInPictureElement; if (cur === want || this._pipSwap || !want.videoWidth) return;
      this._pipSwap = true; Promise.resolve(want.requestPictureInPicture()).catch(() => {}).finally(() => { this._pipSwap = false; }); };   // swap without a gesture while PiP is open (spec); refused → stays as is
    tick(); if (!this._pipIv) this._pipIv = setInterval(tick, 700); }
  // Document PiP window: own small player fed with the card's current video (MediaStream as is, MSE / HLS via captureStream)
  async _docPip(v) {
    const ar = v.videoWidth / v.videoHeight || 16 / 9, w = Math.min(640, Math.round(screen.availWidth * 0.3)) || 480;
    const pw = await window.documentPictureInPicture.requestWindow({ width: w, height: Math.round(w / ar) });
    const d = pw.document; d.title = this.c.title || this.shadowRoot.querySelector('.name').textContent || 'Camera';
    const st = d.createElement('style');
    st.textContent = `html,body{margin:0;height:100%;background:#000;overflow:hidden;font:600 13px system-ui,sans-serif;color:#fff}
      video{width:100%;height:100%;object-fit:contain;display:block;background:#000}
      .bar{position:fixed;left:0;right:0;bottom:0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:28px 8px 8px;background:linear-gradient(transparent,#000b);opacity:0;transition:opacity .2s}
      .top{position:fixed;left:0;right:0;top:0;display:flex;gap:8px;align-items:center;padding:8px 10px 24px;background:linear-gradient(#000a,transparent);opacity:0;transition:opacity .2s;text-shadow:0 1px 3px #000}
      body:hover .bar,body:hover .top,body.ui .bar,body.ui .top{opacity:1} .sp{flex:1} .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      button{all:unset;box-sizing:border-box;cursor:pointer;height:32px;min-width:32px;padding:0 9px;border-radius:16px;background:#0008;border:1px solid #fff3;display:inline-flex;align-items:center;justify-content:center;gap:4px;line-height:1}
      button:hover{background:#fff3} button svg{width:20px;height:20px;fill:currentColor} button[hidden]{display:none}
      .q button.on{background:#fff;color:#000} .q{display:flex;gap:4px}
      .b.on{background:#fff;color:#000} .b[data-c].on{background:color-mix(in srgb,var(--cc) 82%,transparent);color:#fff} .b.wait{opacity:.6}
      .b.arm{background:#d32f2f;color:#fff;border-color:#fff8;animation:fp .6s infinite alternate} @keyframes fp{to{opacity:.6}}
      .badge{opacity:.85;font-weight:600;padding:2px 6px;border-radius:6px;background:#0007}
      .pp{position:fixed;left:50%;top:50%;width:72px;height:72px;margin:-36px 0 0 -36px;border-radius:50%;background:#000a;border:2px solid #fff8;opacity:0;transition:opacity .2s} .pp svg{width:44px;height:44px} body:hover .pp,body.ui .pp,body.paused .pp{opacity:1} .pp:hover{background:#000d}
      .tst{position:fixed;left:50%;top:44px;transform:translateX(-50%);max-width:90%;padding:6px 12px;border-radius:10px;background:#000c;opacity:0;transition:opacity .2s;pointer-events:none;text-align:center} .tst.on{opacity:1}`;
    d.head.appendChild(st);
    d.body.innerHTML = '<video autoplay playsinline></video><div class="top"><span class="nm"></span><span class="sp"></span><span class="badge"></span></div><div class="tst"></div><button class="pp"></button><div class="bar"><div class="q"></div><span class="sp"></span></div>';
    d.querySelector('.nm').textContent = d.title;
    const q = d.querySelector('.q'), bar = d.querySelector('.bar');
    for (const [k, l] of [['auto', T('qauto')], ['hd', T('qorig')], ['720', '720p'], ['sd', 'SD']]) { if (k === '720' && !(this.hd instanceof ChainStream)) continue; const b = d.createElement('button'); b.dataset.q = k; b.textContent = l; b.title = T('quality'); b.onclick = () => { this._setQ(k); this._dpUi(); }; q.appendChild(b); }
    // the card's own buttons: sound, microphone, every control (floodlight, siren, gate…), photo — same actions, icons copied from the card
    const R = this.shadowRoot, mk = (a, src) => { const b = d.createElement('button'); b.className = 'b'; b.dataset.a = a; b.title = src?.title || ''; b._src = src; bar.appendChild(b); return b; };
    for (const a of ['mute', 'talk']) mk(a, R.querySelector(`.bar [data-a=${a}]`)).onclick = () => { if (a === 'mute' && this._dpSilent) return this._dpUnlock(); this._act(a); this._dpUi(); };
    d.addEventListener('pointerdown', e => { if (!e.target.closest?.('[data-a=mute]')) this._dpUnlock(); }, true);
    for (const x of this._ctls || []) { const b = mk(x.id, x.bb); b.dataset.c = ''; b.style.setProperty('--cc', x.color);
      if (x.act === 'hold') { const up = () => { if (b._held) { b._held = false; this._ctlSet(x, false); } };
        b.onpointerdown = () => { b._held = true; this._ctlSet(x, true); }; b.onpointerup = b.onpointercancel = b.onpointerleave = up; }
      else b.onclick = () => { this._dpCtl(x); this._dpUi(); }; }
    mk('snap', R.querySelector('.bar [data-a=snap]')).onclick = () => this._act('snap');
    // big pause / play in the middle, like a video player: pause stops the camera streams (no traffic), the last frame stays; space does the same
    const pp = d.querySelector('.pp'); pp.onclick = () => { try { if (this._msPaused || (this._pb && this.pbV.paused)) { navigator.mediaSession && (navigator.mediaSession.playbackState = 'playing'); this._msResume(); } else { navigator.mediaSession && (navigator.mediaSession.playbackState = 'paused'); this._msPause(); } } finally { this._dpUi(); } };
    d.addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); pp.onclick(); } });
    let ut; d.addEventListener('pointermove', () => { d.body.classList.add('ui'); clearTimeout(ut); ut = setTimeout(() => d.body.classList.remove('ui'), 2500); });
    this._dpw = pw; this._dpv = d.querySelector('video'); this._dpSrc = null; this._dpArm = null; this._dpSilent = false;
    pw.addEventListener('pagehide', () => { this._dpw = null; this._dpSilent = false; this._dpUncap(); [this.subV, this.hdV].forEach(v => { v.muted = this.muted; }); if (this.pbV) this.pbV.muted = this.muted; if (this._dpv) this._dpv.srcObject = null; this._dpv = null; this._dpSrc = null; this._pipEnd(); });
    this._dpUi(); this._pipStart();
  }
  // a control pressed in the PiP window: the card's sliders / confirm dialogs live in the page, so here it is on / off at the last level,
  // and a control that asks for confirmation needs a second press within 3 s
  _dpCtl(x) {
    const s = this._hass?.states?.[x.e];
    if (!s || s.state === 'unavailable') return this._toast(T('ctlNA').replace('{n}', this._ctlName(x)));
    const on = x.act === 'press' || x.act === 'on' ? true : !this._ctlOn(x);
    const cf = x.confirm === true || (x.confirm === 'on' && on) || (x.confirm === 'off' && !on);
    if (cf && this._dpArm !== x.id) { this._dpArm = x.id; clearTimeout(this._dpArmT); this._dpArmT = setTimeout(() => { this._dpArm = null; this._dpUi(); }, 3000);
      return this._toast(`${this._ctlName(x)}: ${T('tapAgain')}`, 3000); }
    this._dpArm = null; clearTimeout(this._dpArmT);
    let lv = null; if (on && x.act !== 'press') { const L = this._ctlLv(x); if (L && (!L.self || L.A.onData)) lv = this._ctlLvVal(x).v; }
    this._ctlSet(x, on, lv); }
  _dpIco(src) { const hi = src?.querySelector('ha-icon'), sv = hi?.shadowRoot?.querySelector('ha-svg-icon');
    return sv?.path || sv?.shadowRoot?.querySelector('path')?.getAttribute('d') || ''; }
  _dpUi() { const d = this._dpw?.document; if (!d) return;
    d.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('on', b.dataset.q === this._qual));
    d.querySelectorAll('.b').forEach(b => { const src = b._src, a = b.dataset.a;
      b.hidden = a === 'talk' ? !this._talkCtl : !!src && !src.dataset.c && getComputedStyle(src).display === 'none';
      if (a === 'mute') b.classList.toggle('on', !this.muted);
      else if (b.dataset.c !== undefined) b.classList.toggle('on', !!this._ctlOn(this._ctlById(a)));
      else if (src) ['on', 'wait'].forEach(k => b.classList.toggle(k, src.classList.contains(k)));
      b.classList.toggle('arm', this._dpArm === a);
      const p = this._dpIco(src); if (p && b._p !== p) { b._p = p; b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${p}"/></svg>`; }
      else if (!p && !b._p && !b.textContent) b.textContent = (b.title || a).slice(0, 12); });
    { const pp = d.querySelector('.pp'), paused = !!this._msPaused || (!!this._pb && !!this.pbV?.paused); d.body.classList.toggle('paused', paused);
      if (pp._s !== paused) pp.title = paused ? T('play') : T('pause'), pp._s = paused, pp.innerHTML = `<svg viewBox="0 0 24 24"><path d="${paused ? 'M8,5.14V19.14L19,12.14L8,5.14Z' : 'M14,19H18V5H14M6,19H10V5H6V19Z'}"/></svg>`; }
    d.querySelector('.badge').textContent = this._pb ? '▶ REC' : this._dpSrc === this.hdV ? 'HD' : 'SD';
    if (this._dpv) this._dpv.muted = this.muted || !!this._dpSilent;
    if (this._dpSilent) this._audio(); else [this.subV, this.hdV, this.pbV].forEach(v => { if (v) v.muted = true; });   /* sound from one place only: the window, or the card until the window may play it */ }
  _dpUnlock() { const pv = this._dpv; if (!this._dpSilent || !pv) return; pv.muted = false;
    pv.play().then(() => { this._dpSilent = false; this._dpUi(); }).catch(() => { pv.muted = true; }); }
  _dpUncap() { (this._dpCaps || []).forEach(m => m.getTracks().forEach(t => t.stop())); this._dpCaps = []; }   // streams we captured from MSE / HLS videos (never the card's own WebRTC streams)
  _dpMs(v) { if (v.srcObject instanceof MediaStream) return v.srcObject;   // WebRTC: as is
    let m = null; try { m = v.captureStream ? v.captureStream() : v.mozCaptureStream(); } catch (_) {}   // Firefox: mozCaptureStream
    if (m) (this._dpCaps = this._dpCaps || []).push(m); return m; }
  // the window's stream: picture from the video on screen, sound from it — or, when it has none (Frigate HD over WebRTC is often video-only), from the sub-stream
  _dpFeed(v) { const pv = this._dpv; if (!pv || !v.videoWidth) return;
    const keyOf = x => x ? x.srcObject || x.currentSrc : null;
    const hasA = x => x.srcObject instanceof MediaStream ? x.srcObject.getAudioTracks().length > 0 : (x.webkitAudioDecodedByteCount ?? (x.mozHasAudio ? 1 : 0)) > 0 || !!x.audioTracks?.length;
    const au = this._pb || hasA(v) ? v : this.subV !== v && this.subV.videoWidth && hasA(this.subV) ? this.subV : v;
    const live = pv.srcObject?.getVideoTracks?.().some(t => t.readyState === 'live') || (this._dpSrc === v && Date.now() - (this._dpT || 0) < 2500);   // a fresh capture: Firefox adds its video track a moment later — don't re-capture meanwhile
    const key = keyOf(v) + '|' + keyOf(au);
    if (this._dpSrc === v && live && this._dpKey === key) return;
    const old = this._dpCaps || []; this._dpCaps = [];
    const ms = this._dpMs(v); if (!ms) { this._dpCaps = old; return; }
    const am = au === v ? ms : this._dpMs(au), tr = [...ms.getVideoTracks(), ...(am || ms).getAudioTracks()];
    // Firefox proxy PiP: a new srcObject on the PiP video closes Firefox's window, so the same MediaStream stays and only its tracks are swapped
    const keep = !!this._ffp && pv === this._ffp && pv.srcObject instanceof MediaStream, out = keep ? pv.srcObject : new MediaStream(tr);
    if (keep) { out.getTracks().forEach(t => { if (!tr.includes(t) && tr.some(n => n.kind === t.kind)) out.removeTrack(t); }); tr.forEach(t => { if (!out.getTrackById(t.id)) out.addTrack(t); }); }   // old one out FIRST: Firefox picks a newly added video track only while none is selected (else the window freezes on the old one)
    const gen = this._dpGen = (this._dpGen || 0) + 1;
    const late = (src, kind) => src.addEventListener?.('addtrack', e => { if (this._dpGen !== gen || e.track.kind !== kind || pv.srcObject !== out || out.getTrackById(e.track.id)) return;
      if (keep && kind === 'video') out.getVideoTracks().forEach(t => out.removeTrack(t)); out.addTrack(e.track); });   // Firefox's mozCaptureStream adds its tracks a moment later: follow them
    late(ms, 'video'); late(am || ms, 'audio');
    old.forEach(m => m.getTracks().forEach(t => t.stop()));   // the previous capture, once the new one is in
    if (this._ffp || pv.classList.contains('pipv')) console.info(`[fcc] pip feed ${v.className} ${v.videoWidth}x${v.videoHeight} keep=${keep} tracks=${out.getTracks().map(t => t.kind[0] + ':' + t.readyState).join(',')}`);
    this._dpSrc = v; this._dpKey = key; this._dpT = Date.now(); if (!keep) pv.srcObject = out; pv.muted = this.muted;
    pv.play().catch(() => { if (this.muted) return; this._dpSilent = true; pv.muted = true; pv.play().catch(() => {}); this._dpUi(); });   // the window may not start with sound: the card keeps playing it until a click in the window
    this._dpUi(); }
  // photo of the current frame, full resolution: recording frame / HD frame / a fresh full-size camera picture (the sub-stream is small)
  async _snap() {
    const fl = this.shadowRoot.querySelector('.fl'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
    const t = this._pb ? (this._pbNow() ?? Date.now() / 1000) : Date.now() / 1000;
    const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
    let el = null;
    if (this._pb) el = this.pbV.readyState >= 2 && this.pbV.videoWidth ? this.pbV : (this.box.classList.contains('pbfz') ? this.shadowRoot.querySelector('canvas.pbf') : null);
    else if (this.hd?.live && this.hdV.videoWidth) el = this.hdV;
    else { const p = this.c.entity && this._hass.states[this.c.entity]?.attributes?.entity_picture;
      if (p) el = await load(this._hass.hassUrl(`${p}${p.includes('?') ? '&' : '?'}t=${Date.now()}`)).catch(() => null);
      if (!el && this.subV.videoWidth) el = this.subV; }
    const w = el && (el.videoWidth || el.naturalWidth || el.width), h = el && (el.videoHeight || el.naturalHeight || el.height);
    if (!w || !h) return this._toast(T('snapErr'));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    let blob; try { cv.getContext('2d').drawImage(el, 0, 0, w, h); blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92)); } catch (e) { console.warn('fast-camera-card snap', e); }
    if (!blob) return this._toast(T('snapErr'));
    return this._saveFile(blob, this._fileName(t, 'jpg'), T('saved'));
  }
  // "<camera>_2026-12-09_18-14-26.<ext>" — the local time of the moment (the photo's frame / the recording's start)
  _fileName(t, ext) { const d = new Date(t * 1000), z = n => String(n).padStart(2, '0');
    return `${(this.c.title || this.cam || 'camera').replace(/[^\p{L}\p{N}_-]+/gu, '_')}_${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}-${z(d.getSeconds())}.${ext}`; }
  // hands a file to the user: HA app → its download handler, phone browser → share sheet, else a download link
  async _saveFile(blob, name, okMsg) {
    const file = new File([blob], name, { type: blob.type });
    // HA companion app (WebView): a blob link loses the file name there — hand the file to the app's download handler directly
    // (as a data: URL through the app bridge — fine for photos and short clips; a very big video goes the link way instead)
    const bus = window.externalAppV2?.postMessage ? m => window.externalAppV2.postMessage(JSON.stringify({ type: 'externalBus', payload: m }))
      : window.externalApp?.externalBus ? m => window.externalApp.externalBus(JSON.stringify(m)) : null;
    if (bus && blob.size < 48e6) { try { const data = await new Promise((ok, no) => { const fr = new FileReader(); fr.onloadend = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(blob); });
      bus({ type: 'handleBlob', data, filename: name }); this._toast(`${okMsg} · ${name}`, 3000); return; } catch (e) { console.warn('fast-camera-card save (app)', e); } }
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } }   // phone: system share sheet (Gallery, Telegram…)
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    this._toast(`${okMsg} · ${name}`, 3000);
  }
  // video recording of what the card shows (live SD/HD or a recording being played): ● Record → "● mm:ss" → ■ Stop → the file is saved.
  // The picture is drawn into a canvas, so the SD → HD swap, quality changes and the switch to a recording never break the file; sound goes
  // through Web Audio for the same reason. MP4 (H.264) where the browser can (Chrome 126+, Safari, new Firefox), else WebM.
  // Encoding is local: a slow link only makes the source picture lighter, the recording itself sends nothing.
  static recOk() { return !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream); }
  static recType() { const M = window.MediaRecorder;
    return ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,opus', 'video/mp4;codecs=avc1', 'video/mp4',
      'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => { try { return M.isTypeSupported(t); } catch (_) { return false; } }) || ''; }
  _rec(on) {
    const R = this.shadowRoot, ui = st => { this.box.classList.toggle('recon', st); R.querySelectorAll('.bar [data-a=rec]').forEach(b => { b.classList.toggle('on', st);
      b.title = T(st ? 'recStop' : 'rec'); b.querySelector('ha-icon').setAttribute('icon', st ? 'mdi:stop' : 'mdi:record-rec'); }); };
    if (!on) { const r = this._recR; if (!r) return; this._recR = null; clearInterval(r.iv); clearInterval(r.tick); ui(false);
      try { r.mr.state !== 'inactive' ? r.mr.stop() : r.done(); } catch (_) { r.done(); } return; }
    if (!FastCameraCard.recOk()) return this._toast(T('recNA'), 3500);
    const v0 = this._curVideo(); if (!v0.videoWidth) return this._toast(T('recWait'), 3000);
    // canvas: the aspect of the picture now, at least 1280 wide (HD that arrives later stays sharp), at most 1920; even sizes for H.264
    const ar = v0.videoWidth / v0.videoHeight, W = Math.min(1920, Math.max(1280, v0.videoWidth)) & ~1, H = Math.round(W / ar) & ~1, fps = 25;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.className = 'reccv';
    cv.style.cssText = 'position:fixed;left:-10000px;top:0;width:2px;height:2px;pointer-events:none';   // in the document: Safari captures a detached canvas badly
    R.appendChild(cv);
    const g = cv.getContext('2d'); g.fillStyle = '#000';
    const draw = () => { const v = this._curVideo(), vw = v.videoWidth, vh = v.videoHeight; if (!vw || v.readyState < 2) return;
      const k = Math.min(W / vw, H / vh), dw = vw * k, dh = vh * k; g.fillRect(0, 0, W, H); try { g.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh); } catch (_) {} };
    draw();
    const out = cv.captureStream(fps);
    // sound: the playing video's own track (WebRTC) or a capture of it (MSE / HLS), mixed into one Web Audio track that survives source swaps
    let ac = null, dst = null, src = null, srcKey = null, gain = null; const caps = [], ff = !HTMLMediaElement.prototype.captureStream && !!HTMLMediaElement.prototype.mozCaptureStream;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); dst = ac.createMediaStreamDestination(); out.addTrack(dst.stream.getAudioTracks()[0]); ac.resume?.(); } catch (_) { ac = null; }
    const hasA = x => x.srcObject instanceof MediaStream ? x.srcObject.getAudioTracks().length > 0 : (x.webkitAudioDecodedByteCount ?? (x.mozHasAudio ? 1 : 0)) > 0 || !!x.audioTracks?.length;
    const audio = () => { if (!ac) return; const v = this._curVideo(), a = this._pb || hasA(v) ? v : this.subV.videoWidth && hasA(this.subV) ? this.subV : null;
      const key = a ? a.srcObject || a.currentSrc || a : null;
      if (gain) gain.gain.value = a && !a.muted ? 1 : 0;   // Firefox: a captured element goes silent — its sound is played from here instead
      if (key === srcKey) return; srcKey = key; try { src?.disconnect(); } catch (_) {} src = null; if (gain) { try { gain.disconnect(); } catch (_) {} gain = null; }
      if (!a) return;
      let ms = a.srcObject instanceof MediaStream ? a.srcObject : null;
      if (!ms) { try { ms = a.captureStream ? a.captureStream() : a.mozCaptureStream?.(); } catch (_) {} if (ms) caps.push(ms); }
      const tr = ms?.getAudioTracks()[0]; if (!tr) { srcKey = null; return; }   // a capture adds its track a moment later: try again on the next tick
      try { src = ac.createMediaStreamSource(new MediaStream([tr])); src.connect(dst);
        if (ff && !(a.srcObject instanceof MediaStream)) { gain = ac.createGain(); gain.gain.value = a.muted ? 0 : 1; src.connect(gain); gain.connect(ac.destination); } } catch (e) { console.info('fast-camera-card rec audio', e); } };
    audio();
    const type = FastCameraCard.recType(), kb = W >= 1600 ? 4500 : 2500;
    let mr; try { mr = new MediaRecorder(out, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: kb * 1000, audioBitsPerSecond: 128000 }); }
    catch (e) { console.warn('fast-camera-card rec', e); cv.remove(); out.getTracks().forEach(t => t.stop()); ac?.close(); return this._toast(T('recErr'), 3500); }
    const chunks = [], t0 = Date.now(), MAXM = 30, el = R.querySelector('.recb span'), z = n => String(n).padStart(2, '0');
    const r = this._recR = { mr, iv: 0, tick: 0, fin: false };
    r.done = () => { if (r.fin) return; r.fin = true; clearInterval(r.iv); clearInterval(r.tick); out.getTracks().forEach(t => t.stop()); caps.forEach(m => m.getTracks().forEach(t => t.stop()));
      try { src?.disconnect(); gain?.disconnect(); } catch (_) {} ac?.close().catch?.(() => {}); cv.remove();
      const mt = (mr.mimeType || type || 'video/webm').split(';')[0], blob = new Blob(chunks, { type: mt });
      if (!blob.size) return this._toast(T('recErr'), 3500);
      this._saveFile(blob, this._fileName(t0 / 1000, mt.includes('mp4') ? 'mp4' : 'webm'), T('recSaved')); };
    mr.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
    mr.onstop = () => r.done();
    mr.onerror = e => { console.warn('fast-camera-card rec', e.error || e); if (this._recR === r) this._rec(false); else r.done(); };
    // the picture: 25 fps while the page is visible (a hidden tab's timers slow down — the last frame repeats)
    r.iv = setInterval(draw, 1000 / fps);
    r.tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); el.textContent = `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`; audio();
      if (s >= MAXM * 60 && this._recR === r) { this._toast(T('recMax').replace('{m}', MAXM), 4000); this._rec(false); } }, 500);
    el.textContent = '00:00'; ui(true);
    try { mr.start(1000); } catch (e) { console.warn('fast-camera-card rec', e); this._recR = null; ui(false); r.done(); }   // done(): nothing recorded → the error toast
  }
  // quality: auto = sub-stream on the tile, HD when opened (drops to SD on a slow link); hd = HD everywhere, no fallback; sd = sub-stream only
  get _qual() { return this._q || 'auto'; }
  // Auto on a mobile network: the opened camera stays on its light stream (when it has one); "Original" in the menu still plays the original
  _lightOnly() { return this._qual === 'auto' && !!this.c.slow_link && !this.hdMid && this.subSrc !== this.hdSrc && fccCellular(); }
  _wantHd() { if (this._lightOnly()) return false; return this._qual === 'hd' || (this._qual !== 'sd' && (this.isFull || !!this._pipHd)); }   // picture-in-picture counts as an opened view
  // a quality picked by hand lasts while the view is open: closing it goes back to the card's default (Auto unless quality / rec_quality say otherwise)
  _qReset() { this._qOver = null; try { sessionStorage.removeItem('fcc_q'); sessionStorage.removeItem(this._qKey()); } catch (_) {} const q = this._q; this._qInit(); if (q !== this._q && !this._wantHd()) this.hd?.stop(); }
  _qKey() { return 'fcc-quality:' + (this.c.entity || this.c.sd || this.c.rtsp || ''); }
  _qUi() { const r = this.shadowRoot; r.querySelectorAll('.mq [data-a]').forEach(b => b.classList.toggle('on', b.dataset.a === 'q' + this._qual));
    this.box.classList.toggle('nohd', !this.hd || this._hdSpec === this._sdSpec); this.box.classList.toggle('no720', !(this.hd instanceof ChainStream)); this._menuVis(); }
  _setQ(q) { this._q = q; try { sessionStorage.setItem(this._qKey(), q); } catch (_) {} this._qUi();
    if (!this._pb && q !== '720') { this._qOver = null; try { sessionStorage.setItem('fcc_q', q); } catch (_) {} this._pqUi(); }   // live: the ⋮ menu and the bar's quality button show the same choice
    if (this._pb) return;   // recording on screen: applies when back to live
    if (this._qual !== 'hd') this._subBack();
    if (this._wantHd()) { this._hdSlowUntil = this._midSlowUntil = 0; this.hd?.stop(); this._startHd(); }   // the chosen quality may need another way (original / our 720p copy)
    else { if (this.shadowRoot.pictureInPictureElement === this.hdV) { this._pipSwap = true; Promise.resolve(this.subV.requestPictureInPicture()).catch(() => {}).finally(() => { this._pipSwap = false; this.hd?.stop(); }); }   // SD: the PiP window moves to the sub-stream first (stop() would blank it)
      else this.hd?.stop();
      clearInterval(this._hdChk); this._st(); this._ld(); }
    this._pipSync(); }
  get isFull() { return this.mode === 'full' || this.mode === 'exp' || this.mode === 'zoom'; }
  // the tile keeps its place while the picture is open elsewhere: the card's height is held and a dimmed still of the last frame stays in it
  _hold(on) { const g = this.card.querySelector('.ghost'); this.card.classList.toggle('held', on);
    if (!on) { if (this.mode !== 'zoom') this.card.style.minHeight = ''; return; }
    if (!this.card.style.minHeight) this.card.style.minHeight = this.card.getBoundingClientRect().height + 'px';
    try { const v = [this.hdV, this.subV].find(x => x.videoWidth && x.classList.contains('live'));
      if (v) { const k = document.createElement('canvas'), w = 480; k.width = w; k.height = Math.round(w * v.videoHeight / v.videoWidth); k.getContext('2d').drawImage(v, 0, 0, k.width, k.height); g.src = k.toDataURL('image/jpeg', .7); return; } } catch (_) {}
    if (this.img.src) g.src = this.img.src; }
  // picture aspect of the open view (--arh = height / width): the sheet is exactly as tall as the picture plus the controls panel
  _pnl() { return this.box.classList.contains('norec') || this.box.classList.contains('notl') ? 0 : (parseFloat(this.box.style.getPropertyValue('--tlh')) || this.shadowRoot.querySelector('.tl').offsetHeight || 72); }
  _arUpd() { const ar = this._ar(0); if (ar) this.box.style.setProperty('--arh', (1 / ar).toFixed(4)); }
  // the shape of the picture may change at any moment (the camera's resolution is switched, live SD 16:9 → original 4:3, a recording): the open view and the
  // tile follow it. Called when a video gets a new size (sized) and when a stream comes or goes (then only a really different shape re-fits the popup)
  _picFit(sized) { if (!this.box) return; const m = this.mode;
    if (m === 'exp') this._arUpd();
    else if (m === 'zoom') { if (sized || Math.abs(this._ar(16 / 9) / this._zAr - 1) > 0.005) this._refit?.(); }
    else if (m !== 'full') this._tileFit(); }
  // the tile takes the shape of its live picture, so nothing is cropped or stretched. The shape is remembered per camera: the next page load
  // starts with it and the dashboard does not jump. ≤ 3 % off (a sub-stream 896×512 beside 3840×2160) is left alone
  _tileFit() { const v = this.hd?.live && this.hdV.videoWidth ? this.hdV : this.sub?.live && this.subV.videoWidth ? this.subV : null; if (!v || this._pb) return;
    const ar = v.videoWidth / v.videoHeight; if (Math.abs(ar / (this._tAr || 4 / 3) - 1) <= 0.03) return;
    this._tileAr(ar); try { localStorage.setItem(this._tArK, ar.toFixed(4)); } catch (_) {} }
  _tileAr(ar) { this._tAr = ar; const a = ar && Math.min(4, Math.max(0.75, ar)); this.box.classList.toggle('odd', !!ar && a !== ar);
    if (ar) this.box.style.setProperty('--tar', a.toFixed(4)); else this.box.style.removeProperty('--tar'); }
  _tileArInit(k) { if (this._tArK === k) return; this._tArK = k; this._arL = 0; let a = 0; try { a = +localStorage.getItem(k) || 0; } catch (_) {} this._tileAr(a); }   // another camera: its own remembered shape
  // system Back (Android button / gesture, iOS edge swipe, browser back) closes the open view, like Home Assistant's own dialogs:
  // opening pushes a history entry with the same URL (the HA router does not navigate), Back pops it → popstate → tile;
  // closing with ✕ / scrim / Esc pops our entry so it does not stay in the history
  _histOpen() { if (this._hist) return; this._hist = Math.random().toString(36).slice(2);
    this._onPop = this._onPop || (() => {
      if (this._popIgnore) { this._popIgnore = false;   // our own history.back() from a close has landed
        if (this._hist && this._histPend) { this._histPend = false; this._histPush(); } else if (!this._hist) removeEventListener('popstate', this._onPop); return; }
      if (!this._hist || history.state?.fcc === this._hist) return;
      this._hist = null; removeEventListener('popstate', this._onPop); if (this.mode && this.mode !== 'tile') this._setMode('tile'); });
    addEventListener('popstate', this._onPop);
    if (this._popIgnore) this._histPend = true; else this._histPush(); }   // closed and reopened before Back landed: push once it has
  // Chrome / Android WebView skip a history entry pushed without a user gesture: Back then left the page (the HA app went to the
  // background) with the popup still open. A pinch opens the popup from touchmove, which is no gesture — push on the fingers' lift.
  _histUnwait() { const f = this._histAct; if (!f) return; this._histAct = null; for (const e of ['touchend', 'pointerup', 'keydown']) removeEventListener(e, f, true); }
  // a pinch (or wheel) opens the popup in the middle of a gesture that is not a user activation: its entry waits for the lift of
  // the LAST finger (no other event of that gesture counts); a tap, a double tap or a button opens it on a fresh gesture
  _histPush() { const lift = this._histLift; this._histLift = false;
    const h = this._hist, go = e => { if (e && (navigator.userActivation?.isActive === false || FCC_HIST.act < performance.now() - 50 || FCC_HIST.down.size || e.touches?.length)) return;   // not a gesture either (a scroll's lift): wait for the next one
      this._histUnwait();
      if (this._hist !== h || history.state?.fcc === h) return; const st = { ...(history.state || {}), fcc: h }; delete st.dialog; history.pushState(st, ''); FCC_HIST.push = performance.now();
      console.info(`[fcc] back entry pushed (${e ? e.type : 'at open'}, gesture ${navigator.userActivation?.isActive}, history ${history.length})`); };
    // one gesture covers one entry: a push spends it, so a popup reopened within the same 5 s (the gesture still "active") needs a new one
    if (!lift && navigator.userActivation?.isActive !== false && FCC_HIST.act > Math.max(FCC_HIST.push, FCC_HIST.pop) && performance.now() - FCC_HIST.act < 1500) return go();   // the gesture that opened it (a tap, a click, a key)
    console.info(`[fcc] popup opened ${lift ? 'by a pinch' : 'without a fresh gesture'}: the back entry waits for the ${lift ? 'fingers\' lift' : 'next gesture'}`);
    if (this._histAct) return; this._histAct = go; addEventListener('touchend', go, true); addEventListener('pointerup', go, true); addEventListener('keydown', go, true); }
  _histClose() { if (!this._hist) return; this._histUnwait(); const mine = !this._histPend && history.state?.fcc === this._hist; this._hist = null; this._histPend = false;
    if (mine) { this._popIgnore = true; history.back(); } else if (!this._popIgnore) removeEventListener('popstate', this._onPop); }
  _setMode(m) { if ((m === 'exp' || m === 'zoom') && this.c.rotate_fullscreen && this._lowLand()) { this._autoFull = m; m = 'full'; }   // opened sideways = opened upright and turned: fullscreen, and the popup once turned back
    if (m !== 'tile') this._layShow(true);
    const prev = this.mode || 'tile'; if (m === prev && (m === 'tile' || this.box.classList.contains(m))) return; this._stopAnim(); this._zOpen = false;
    if (prev === 'tile') this._tileHt = this.card.getBoundingClientRect().height || this.box.getBoundingClientRect().height;   // before the box leaves the page flow
    this.mode = m; this._openedAt = Date.now();
    // an opened camera has the link to itself: the other cards of the page wait behind it (as during a recording)
    if (m !== 'tile') fccBusy(this, true); else if (!this._pb) fccBusy(this, false);
    if (m === 'zoom') { this.card.style.minHeight = (this._tileHt || 0) + 'px'; this._zoomBox(); }   // the tile keeps its place in the page (also after zoom → full → zoom on rotation)
    if (prev === 'zoom') { Object.assign(this.box.style, { left: '', top: '', height: '', width: '' }); this.card.style.minHeight = ''; this.box.classList.remove('zpc'); }
    this.card.classList.toggle('open', m !== 'tile');
    try { this._hold(m === 'exp' || m === 'zoom'); } catch (e) { console.warn('fast-camera-card hold', e); }   // a failed side step must not leave the scrim without the popup
    try { if (m === 'tile') this._histClose(); else if (prev === 'tile') this._histOpen(); } catch (e) { console.warn('fast-camera-card history', e); }
    if (m === 'exp') this._arUpd();
    this.box.classList.toggle('full', m === 'full'); this.box.classList.toggle('exp', m === 'exp'); this.box.classList.toggle('zoom', m === 'zoom'); this.backEl.classList.toggle('on', m === 'exp' || m === 'zoom');
    if (m === 'zoom') this._zoomBox();   // again with the controls panel laid out (its real height)
    if (m === 'exp') for (let i = 0; i < 4 && this._tlhUpd(); i++);   // the expanded window is sized in CSS from --tlh: same dependency, settled before the first frame
    const r = this.shadowRoot;
    r.querySelector('[data-a=full] ha-icon').setAttribute('icon', m === 'full' ? 'mdi:fullscreen-exit' : 'mdi:fullscreen');
    r.querySelector('[data-a=exp] ha-icon').setAttribute('icon', m === 'exp' ? 'mdi:arrow-collapse' : 'mdi:arrow-expand'); r.querySelector('[data-a=exp] span').textContent = T(m === 'exp' ? 'collapse' : 'exp');
    if (prev === 'full' && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (m === 'full') { try { this.box.requestFullscreen && this.box.requestFullscreen().catch(() => {}); } catch (_) {}
      this._fsx = this._fsx || (() => { if (!document.fullscreenElement && this.mode === 'full') this._setMode('tile'); });
      document.addEventListener('fullscreenchange', this._fsx); }
    else if (this._fsx) document.removeEventListener('fullscreenchange', this._fsx);
    this._zoomTo(1);
    this._tinyChk();
    if (m === 'tile' && this._pb) this._goLive(true);
    if (m !== 'tile' && prev === 'tile') this._tlLoad();
    if (m === 'tile') { clearTimeout(this._upT); this._upN = 0; if (this._subOff) { this._snapshot(true); this._subBack(); } this._qReset(); clearInterval(this._hdChk); clearInterval(this._tlIv); clearInterval(this._tlSl); this._tlC = null; this._tlPend = 0; if (!this._wantHd()) this.hd?.stop(); /* HD in picture-in-picture keeps going */ this._st(); this._ld(); document.removeEventListener('keydown', this._esc || (() => {})); return; }
    this._esc = this._esc || (e => { if (e.key !== 'Escape') return; if (this.view.classList.contains('on')) this._closeView(); else if (this.gal.classList.contains('on')) this._closeMedia(); else this._setMode('tile'); }); document.addEventListener('keydown', this._esc);
    if (prev === 'tile' && !this.hd?.live) this._startHd();   // sub keeps playing until HD has a frame (forced HD is already on)
  }
  // ───── timeline: Frigate recordings (continuous) + event marks; drag to go back in time, LIVE to return ─────
  get _win() { return this._tlWin || this.c.timeline_window || 3600; }
  // how far back the archive goes: `archive_days`, else the oldest day the engine has recordings for (else 4 days until known)
  _archSpan() { const d = this.c.archive_days; if (d > 0) return d * 86400; return this._archFrom ? Math.max(86400, Date.now() / 1000 - this._archFrom) : 4 * 86400; }
  async _archLoad() { if (this._archFrom || this.c.archive_days > 0 || !this.eng?.caps.timeline) return;
    try { this._archFrom = await this.eng.archiveFrom() || null; } catch (_) {} }
  static winLabel(w) { return w < 3600 ? `${Math.round(w / 60)} ${T('um')}` : w < 86400 * 1.5 ? `${Math.round(w / 3600)} ${T('uh')}` : `${Math.round(w / 86400)} ${T('ud')}`; }
  // timeline like the Reolink app: the playhead is a fixed line in the CENTRE, the scale moves under it. The centre is the time on
  // screen (the recording's frame, or now when live), or, while the user drags / flings / a tap glides, the time under the line (_tlC)
  _tlCen() { return this._tlC ?? this._pbNow() ?? Date.now() / 1000; }
  _tlSpan() { const c = this._tlCen(), w = this._win; return [c - w / 2, c + w / 2]; }
  // pinch / wheel / − + : zoom the scale around the centre line (10 min … the whole archive); data reloads after a short pause
  _tlZoom(w) { w = Math.max(600, Math.min(this._archSpan(), w)); this._tlWin = w;
    this.shadowRoot.querySelector('[data-t=win]').textContent = FastCameraCard.winLabel(w); this._tlMove(); this.trk?.classList.add('tlld'); }   // the sweep until the new window's data is in
  // the window follows the centre: redraw (once per frame) and load what is not loaded yet
  _tlMove() { const tl = this._tl; if (!tl) return; const [a, b] = this._tlSpan(), w = b - a; if (Math.abs(tl.from - a) < 0.01 && Math.abs(tl.now - b) < 0.01) return;
    tl.from = a; tl.now = b; this._tlDrawSoon(); this._dayLabel();
    const h = tl.have, now = Date.now() / 1000; const f = this._tlFly, inFlight = f && Math.abs(f.w - w) <= 1 && a >= f.lf - 1 && Math.min(b, now) <= f.to + Math.max(1, w * 0.02);   /* a slow load that already covers this place is not restarted every second (live 6 h never finished) */
    if (!inFlight && (!h || a < h[0] - 1 || Math.min(b, now) > h[1] + Math.max(1, w * 0.02) || Math.abs((h[3] || 0) - w) > 1)) { clearTimeout(this._tlZt); this._tlZt = setTimeout(() => this._tlLoad(), 300); } }
  async _tlLoad() {
    if (!this.eng?.caps.timeline || this.base || !this.c.show_timeline) return;
    this._archLoad(); if (!fccNativeHls(this.pbV)) loadHls().catch(() => {});   // the player is ready before the first tap
    this.eng.tcLevels?.().then(l => { this._tcLv = l; this._pqUi(); });
    clearInterval(this._tlIv); this._tlIv = setInterval(() => this._tlLoad(), 60000);
    clearInterval(this._tlSl); this._tlSl = setInterval(() => this._tlFollow(), 1000);   // live: the scale moves with the clock
    const [from, now] = this._tlSpan(), k = this._tlKey = {}, tk = this.trk, o = this._tl;
    // a new window (1 h → 6 h …): what is known stays, re-scaled to it, under a light sweep until the new data is in (not on the minute refresh)
    const moved = !o || Math.abs((o.now - o.from) - (now - from)) > 1 || Math.abs(o.from - from) > 90;
    if (moved) { if (o) { o.from = from; o.now = now; this._tlDraw(); } tk?.classList.add('tlld'); }
    // half a window of margin on each side, so the moving scale does not reload at every step; nothing after now
    const w = now - from, lf = from - w / 2, to = Math.min(Date.now() / 1000, now + w / 2);
    this._tlFly = { lf, to, w, k };
    let d = { ranges: [], events: [] }; try { d = await this.eng.timeline(lf, to); } catch (e) { console.warn('fast-camera-card timeline', e); }
    if (this._tlFly?.k === k) this._tlFly = null;
    if (this._tlKey !== k) return; tk?.classList.remove('tlld');
    const rec = d.ranges || [], kn = this._subKnown(), ev = (d.events || []).map(e => kn(e) ? { ...e, kind: 'known' } : e);   // known objects: own colour + legend chip (can be switched off there)
    const ranges = []; for (const g of rec.slice().sort((a, b) => a[0] - b[0])) {
      const l = ranges[ranges.length - 1]; if (l && g[0] - l[1] < Math.max(3, this._win / 600)) l[1] = Math.max(l[1], g[1]); else ranges.push([...g]); }
    // (the window may have slid while this loaded: keep its current place)
    const cur = this._tlSpan();
    this._tl = { from: cur[0], now: cur[1], ranges, ev: ev || [], have: [lf, to, 0, w], lrec: to > Date.now() / 1000 - 5 && ranges.length && ranges[ranges.length - 1][1] > to - 30 }; this._tlDraw();
  }
  // the scale moves with the time on screen (exactly as fast as the video / the clock); not while the user holds or moves it.
  // A seek lands a moment later: the centre stays where the user put it until the video reports a time near it (or 10 s pass)
  _tlFollow() { if (!this._tl || !this.mode || this.mode === 'tile') return;
    if (this._tlC != null) { if (this._tlGest || this._tlAnim) return; const t = this._pbNow(); if (!this._tlPend) this._tlPend = 1;   // (nothing pending any more: follow the video again)
      const v = this.pbV, moved = t != null && this._tlPendT != null && Math.abs(t - this._tlPendT) > 0.5 && !v.seeking && !this.box.classList.contains('wait');   // playing from the new place (a gap: from the next recording)
      if (!(this._tlPend && ((t != null && Math.abs(t - this._tlC) < 3) || moved || (t == null && !this._pb) || performance.now() > this._tlPend))) return;
      this._tlC = null; this._tlPend = 0; }
    this._tlMove(); }
  // is the event's sub label one of known_sub_labels (e.g. the owner's own truck from Frigate classification)?
  _subKnown() { const s = new Set(fccSubList(this.c.known_sub_labels).map(x => x.toLowerCase())); return e => !!s.size && s.has(String(e.sub || '').trim().toLowerCase()); }
  _tlX(t) { const { from, now } = this._tl || { from: 0, now: 1 }; return Math.max(0, Math.min(100, (t - from) / (now - from) * 100)); }
  _tlT(clientX) { if (!this._tl) return Date.now() / 1000; const r = this.trk.getBoundingClientRect(), { from, now } = this._tl; return from + Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * (now - from); }
  // a pinch / drag / wheel sends 60–120 moves a second: draw once per frame with the latest window (a slow phone fell behind and lagged)
  _tlDrawSoon() { if (!this._tlRaf) this._tlRaf = requestAnimationFrame(() => { this._tlRaf = 0; this._tlDraw(); }); }
  _tlDraw() {
    if (this._tlRaf) { cancelAnimationFrame(this._tlRaf); this._tlRaf = 0; }
    const tl = this._tl; if (!tl) return; const R = this.shadowRoot, pct = v => v.toFixed(3) + '%';
    const rg = tl.lrec ? tl.ranges.map((r, i, l) => i === l.length - 1 ? [r[0], Math.max(r[1], Math.min(tl.now, Date.now() / 1000))] : r) : tl.ranges;   // continuous recording reaches now
    R.querySelector('.rec').innerHTML = rg.filter(([a, b]) => b > tl.from && a < tl.now).map(([a, b]) => `<i style="left:${pct(this._tlX(a))};width:${pct(this._tlX(b) - this._tlX(a))}"></i>`).join('') + (tl.now > Date.now() / 1000 ? `<b class="fut" style="left:${pct(this._tlX(Date.now() / 1000))}"></b>` : '');   // the future (right of now): hatched
    const safe = x => String(x || '').replace(/[^\w-]/g, '');   // labels come from the recorder — never as HTML
    // one mark per kind per 2 px: a busy day has hundreds of events on a 360 px phone timeline, most drawn on top of each other
    const off = this._evOff(), W = (this._trkW || 400) / 2, seen = new Set();
    R.querySelector('.evs').innerHTML = tl.ev.filter(e => { if (off.has(fccEvK(e)) || +e.start < tl.from || +e.start > tl.now) return false; const k = fccEvK(e) + Math.round(this._tlX(+e.start) * W / 100); if (seen.has(k)) return false; seen.add(k); return true; })
      .map(e => `<i class="${safe(e.label)} k-${fccEvK(e)}" style="left:${pct(this._tlX(+e.start || 0))}" title="${safe(e.label)}"></i>`).join('');
    // legend = filter: one chip per kind seen in the window, with a count; tap hides / shows that kind on the timeline (remembered)
    const cnt = {}; for (const e of tl.ev) if (+e.start >= tl.from && +e.start <= tl.now) { const k = fccEvK(e); cnt[k] = (cnt[k] || 0) + 1; }
    const lg = R.querySelector('.lgd'), ks = FCC_KINDS.filter(k => cnt[k]); lg.classList.toggle('on', ks.length > 0);
    const lh = ks.map(k => `<button data-k="${k}" class="k-${k}${off.has(k) ? ' off' : ''}" aria-pressed="${!off.has(k)}" title="${T('evCnt')}"><i></i>${T('k_' + k)}</button>`).join('');
    if (lg._h !== lh) lg.innerHTML = lg._h = lh;   // (unchanged chips are not rebuilt on every frame of a pinch)
    const span = tl.now - tl.from, nLab = Math.max(5, Math.min(12, Math.floor((this._trkW || 400) / 64))), step = [60, 120, 300, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200, 86400].find(x => span / x <= nLab) || 86400;   /* labels as dense as the width allows: ~64 px apart (desktop 10 min = every minute, phone = every 2 min) */
    const fmt = t => { const d = new Date(t * 1000); return step >= 43200 && d.getHours() === 0 ? d.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: '2-digit' }) : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
    let tks = ''; const tz = new Date().getTimezoneOffset() * 60; for (let t = Math.ceil((tl.from - tz) / step) * step + tz; t <= tl.now; t += step)   /* every tick inside the window (the edge ones are cut by x) */ { const x = this._tlX(t); if (x > 4 && x < 96) tks += `<b style="left:${pct(x)}"></b><i style="left:${pct(x)}">${fmt(t)}</i>`; }
    R.querySelector('.tks').innerHTML = tks; this._tlHead();
  }
  _tlHead() { const ph = this.shadowRoot.querySelector('.ph'); if (!this._tlFw) { this._tlFw = true; try { this._tlFollow(); } finally { this._tlFw = false; } } ph.style.left = '50%';
    const t = this._tlC ?? this._pbNow() ?? (this.mode && this.mode !== 'tile' ? Date.now() / 1000 : null);   // live: the clock (the row never empties, the panel does not jump)
    this.shadowRoot.querySelector('.tlt').textContent = t == null ? '' : new Date(t * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
      (new Date(t * 1000).toDateString() !== new Date().toDateString() ? ' · ' + fullDate(t) : ''); }
  // wall-clock time of the frame on screen: VOD glues recorded segments together, so walk the segment map
  _pbNow() { const p = this._pb; if (!p) return null; const c = this.pbV.currentTime || 0;
    if (!p.map || !p.map.length) return p.t0 + c;
    let m = p.map[0]; for (const x of p.map) { if (x[1] <= c) m = x; else break; } return m[0] + Math.min(c - m[1], m[2]); }
  _mediaAt(t) { const p = this._pb, v = this.pbV; if (!p || !p.map || !p.map.length || !(v.duration > 0) || t < p.map[0][0] - 1) return null;   // before the loaded piece → reload
    const ok = x => { if (x > v.duration - 0.5) return null; if (!this.eng?.starter || this._pbCur?.abr) return x;   // Frigate: only where it is already downloaded (the multi-quality playlist: anywhere, 2 s segments) —
      const b = v.buffered; for (let i = 0; i < b.length; i++) if (x >= b.start(i) - 0.2 && x < b.end(i) - 0.3) return x; return null; };   // elsewhere a 4 s starter is faster than a 10 s piece
    for (const [w, m, d] of p.map) { if (t < w) return ok(m);   // in a gap → next recording
      if (t < w + d) return ok(m + (t - w)); }
    return null; }
  // gestures on the timeline, like the Reolink app (the playhead line stays in the centre):
  // - drag (finger or mouse) scrolls the scale under the line, with a fling; the recording pauses meanwhile, the time under the line
  //   shows above it; resting the finger for 0.4 s shows that moment; on release (or when the fling stops) it plays from there;
  // - a tap / click: that point glides to the centre and plays (a tap on an event mark: that event); past now → live;
  // - two fingers: zoom around the centre; mouse wheel: zoom, sideways swipe / Shift + wheel: scroll.
  // fast playback buffers further ahead (hls.js reads its config live): 20 s of recording at 8× would last 2.5 s
  _rateBuf() { const h = this._pbHls, r = this._rate || 1; if (h?.config) { h.config.maxBufferLength = Math.min(160, 20 * r); h.config.maxMaxBufferLength = Math.min(320, 40 * r); } }
  // the speed button: the chosen speed, and the real one while the link can't keep up ("8× · 2×")
  _rateUi() { const b = this.shadowRoot.querySelector('[data-t=rate]'); if (!b) return; const n = this._rate || 1, r = this.pbV.playbackRate, t = n > 1 && r < n ? `${n}× · ${r}×` : n + '×'; if (b.textContent !== t) b.textContent = t; }
  _tlGestures() {
    const trk = this.trk, hv = this.shadowRoot.querySelector('.hv'), lab = hv.querySelector('span');
    const W = () => trk.getBoundingClientRect().width || 1, now = () => Date.now() / 1000;
    const label = t => now() - t < 5 ? T('live') : new Date(t * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + (new Date(t * 1000).toDateString() !== new Date().toDateString() ? ' · ' + fullDate(t) : '');
    const clampC = c => Math.max(now() - this._archSpan(), Math.min(now(), c));
    // snap: released in a gap within ~20 px of a recording edge → that edge (the end: its last 3 s; the start: from it). Farther: as before (the next recording / live)
    const snapAt = t => { const tl = this._tl; if (!tl || t == null || now() - t < 5) return null; let pv = null, nx = null;
      for (const r of tl.ranges) { if (t >= r[0] && t < r[1]) return null; if (r[1] <= t) pv = r; else if (!nx) nx = r; }
      const px = 20 / W() * this._win, dp = pv ? t - pv[1] : Infinity, dn = nx ? nx[0] - t : Infinity; if (Math.min(dp, dn) > px) return null;
      return dp < dn ? Math.max(pv[0], pv[1] - 3) : nx[0]; };
    const mag = trk.querySelector('.mag') || trk.appendChild(Object.assign(document.createElement('div'), { className: 'mag' }));
    const showMag = t => { if (t == null || !this._tl) { mag.style.display = 'none'; return; } mag.style.left = this._tlX(t) + '%'; mag.style.display = 'block'; };   // while dragging: the edge it will stick to
    const setC = c => { this._tlC = clampC(c); hv.style.left = '50%'; lab.textContent = label(this._tlC); this._tlMove(); this._tlHead(); showMag(this._tlGest || this._tlAnim ? snapAt(this._tlC) : null); };
    const stopAnim = () => { if (this._tlAnim) { cancelAnimationFrame(this._tlAnim); this._tlAnim = 0; } };
    // play from the centre: a moment a little later lands the video there and the scale follows it again
    const commit = () => { trk.classList.remove('drag'); showMag(null); const t0 = this._tlC; if (t0 == null) return; const sn = snapAt(t0);
      if (sn != null && Math.abs(sn - t0) > 0.3) { const a0 = performance.now(); this._tlPend = performance.now() + 8000;   // glide to the edge (0.3 s), then play there
        const gl = () => { const k = Math.min(1, (performance.now() - a0) / 300); this._tlC = t0 + (sn - t0) * (1 - Math.pow(1 - k, 3)); this._tlMove(); this._tlHead();
          if (k < 1) this._tlAnim = requestAnimationFrame(gl); else { this._tlAnim = 0; go(sn); } };
        stopAnim(); this._tlAnim = requestAnimationFrame(gl); return; }
      go(t0); };
    const go = t => { this._tlC = t; this._tlPend = performance.now() + 8000; this._tlPendT = this._pbNow();
      if (now() - t < 5) { pause = false; this._tlC = null; this._tlPend = 0; this._goLive(); this._tlMove(); } else { this._seek(t); if (pause) { pause = false; this.pbV.play().catch(() => {}); } } this._showUi(); };
    let pause = false; const hold = () => { if (this._pb && !this.pbV.paused) { pause = true; this.pbV.pause(); } };
    const pts = new Map(); let pz = null, g = null;
    const dist = () => { const [a, b] = [...pts.values()]; return Math.abs(a - b) || 1; };
    trk.addEventListener('pointerdown', e => { pts.set(e.pointerId, e.clientX); if (pts.size === 2) { g = null; this._tlGest = false; clearTimeout(this._scrubT); trk.classList.remove('drag'); pz = { d: dist(), w: this._win }; } }, true);
    trk.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e.clientX); if (pz && pts.size === 2) { this._tlZoom(pz.w * pz.d / dist()); this._showUi(true); } }, true);
    const lift = e => { pts.delete(e.pointerId); if (pts.size < 2) { if (pz) this._showUi(); pz = null; } };
    trk.addEventListener('pointerup', lift, true); trk.addEventListener('pointercancel', lift, true);
    let wt = 0; trk.addEventListener('wheel', e => { e.preventDefault(); this._showUi();
      const dx = e.shiftKey ? e.deltaX || e.deltaY : Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;   // trackpad sideways swipe / Shift + wheel: scroll in time
      if (!dx) return this._tlZoom(this._win * Math.pow(1.0015, e.deltaY));
      stopAnim(); if (!this._tlGest) { hold(); trk.classList.add('drag'); } this._tlGest = true; setC(this._tlCen() + dx * (e.deltaMode === 1 ? 16 : 1) / W() * this._win);
      clearTimeout(wt); wt = setTimeout(() => { this._tlGest = false; commit(); }, 450); }, { passive: false });
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'dblclick', 'click'].forEach(n => trk.addEventListener(n, e => e.stopPropagation()));
    trk.addEventListener('pointerdown', e => { this._ptype = e.pointerType; if (!this._tl || pts.size > 1 || e.button > 0) return; stopAnim();
      g = { x: e.clientX, c: this._tlCen(), on: false, v: 0, lx: e.clientX, lt: performance.now() }; try { trk.setPointerCapture?.(e.pointerId); } catch (_) {} this._showUi(true); });
    trk.addEventListener('pointermove', e => { if (!g || pz) return; const dx = e.clientX - g.x;
      if (!g.on) { if (Math.abs(dx) < 6) return; g.on = true; this._tlGest = true; hold(); trk.classList.add('drag'); }
      const t = performance.now(), dt = t - g.lt; if (dt > 0) { g.v = 0.6 * g.v + 0.4 * (e.clientX - g.lx) / dt; g.lx = e.clientX; g.lt = t; }
      setC(g.c - dx / W() * this._win);
      clearTimeout(this._scrubT); this._scrubT = setTimeout(() => { if (g?.on && this._tlC != null && now() - this._tlC > 5) this._seek(this._tlC); }, 400); });   // finger rests: show that moment
    const end = e => { if (!g) return; const p = g; g = null; clearTimeout(this._scrubT); this._showUi();
      if (e.type !== 'pointerup') { this._tlGest = false; return commit(); }
      if (p.on) { this._tlGest = false; let v = performance.now() - p.lt > 80 ? 0 : p.v, last = performance.now();   // fling: the scale rolls on and slows down
        if (Math.abs(v) < 0.15) return commit();
        const roll = () => { const t = performance.now(), dt = t - last; last = t; setC(this._tlC - v * dt / W() * this._win); v *= Math.pow(0.94, dt / 16);
          if (Math.abs(v) > 0.03 && this._tlC > now() - this._archSpan() && this._tlC < now()) this._tlAnim = requestAnimationFrame(roll); else { this._tlAnim = 0; commit(); } };
        this._tlAnim = requestAnimationFrame(roll); return; }
      // a tap: that point glides to the centre (0.3 s) and plays from there
      const ev = this._evNear(e.clientX), tt = this._tlT(e.clientX), to = clampC(ev ? +ev.start - 2 : snapAt(tt) ?? tt), from = this._tlCen(), t0 = performance.now();
      if (ev) this._evCard(ev);
      this._tlC = from; this._tlPend = performance.now() + 8000; this._tlPendT = this._pbNow(); if (now() - to < 5) { this._tlC = null; this._tlPend = 0; this._goLive(); this._tlMove(); return; }
      const glide = () => { const k = Math.min(1, (performance.now() - t0) / 300), q = 1 - Math.pow(1 - k, 3); this._tlC = from + (to - from) * q; this._tlMove(); this._tlHead();
        this._tlAnim = k < 1 ? requestAnimationFrame(glide) : 0; };
      this._tlAnim = requestAnimationFrame(glide); this._seek(to); };   // (the glide is on before the seek: a seek that lands at once, e.g. over a gap, must not be undone by it)
    trk.addEventListener('pointerup', end); trk.addEventListener('pointercancel', end);
  }
  // events of one kind, newest first; each tap on its legend chip steps one event back in time
  _evJump(e) { const t = +e.start; this._evCard(e); this._showUi(); this._seek(t - 2); }   // 2 s before the event
  _evCard(e) { const c = this.shadowRoot.querySelector('.evc'), img = c.querySelector('img'), t = +e.start;
    const k = T('k_' + fccKind(e.label)), lbl = e.label && T('k_' + fccKind(e.label)).toLowerCase() !== e.label.toLowerCase() && fccKind(e.label) === 'other' ? e.label : '', who = e.kind === 'known' ? `${T('k_known')}: ${e.sub}` : e.sub || k;
    const dur = e.end > t ? Math.max(1, Math.round(e.end - t)) + ' ' + T('sec') : '';
    c.querySelector('b').textContent = [new Date(t * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }), who, lbl, (e.zones || []).join(', '), dur].filter(Boolean).join(' · ');
    c.querySelector('span').textContent = e.desc || '';
    c.classList.add('noimg'); img.onload = () => c.classList.remove('noimg'); img.onerror = () => c.classList.add('noimg'); img.removeAttribute('src');
    if (e.thumb && this.eng.media) this.eng.media(e, 'thumb').then(m => { if (m && c._ev === e) img.src = m.url; }).catch(() => {});
    c._ev = e; c.classList.add('on'); c.onclick = ev => { ev.stopPropagation(); c.classList.remove('on'); };
    clearTimeout(this._evcT); this._evcT = setTimeout(() => c.classList.remove('on'), e.desc ? 9000 : 5000); }
  // the event mark nearest to a tap, within 6 px (11 px for a finger). It was 14 / 22 px: on a busy 1 h timeline that caught most taps,
  // and the recording started at that event (up to ~3 min before the tapped moment) instead of where the user tapped
  _evOff() { if (!this._evOffS) { let a = []; try { a = JSON.parse(localStorage.getItem('fcc-evoff') || '[]'); } catch (_) {} this._evOffS = new Set(a); } return this._evOffS; }   // kinds hidden on the timeline
  _evNear(clientX) { const tl = this._tl; if (!tl || !tl.ev.length) return null; const off = this._evOff(); const r = this.trk.getBoundingClientRect(); let best = null, bd = this._ptype === 'mouse' ? 7 : 12;
    for (const e of tl.ev) { if (off.has(fccEvK(e)) || +e.start < tl.from || +e.start > tl.now) continue; const x = r.left + this._tlX(+e.start) / 100 * r.width, d = Math.abs(x - clientX); if (d < bd) { bd = d; best = e; } } return best; }
  _tlDragging() { return !!this.trk?.classList.contains('drag'); }
  _dayStart(t) { const d = new Date(t * 1000); d.setHours(0, 0, 0, 0); return d.getTime() / 1000; }
  // calendar: show one whole day (00:00–24:00, today up to now) on the timeline
  // calendar / ‹ ›: play that day from its first recording (the scale keeps its zoom, the day is under the centre line); today's future → live
  _pickDay(t) { const now = Date.now() / 1000, a = this._dayStart(Math.max(Math.min(t, now), now - this._archSpan()));
    if (a >= now - 5) return this._tlAct('live');
    this._tlC = a; this._tlPend = performance.now() + 8000; this._tlPendT = this._pbNow(); this._tlMove(); this._seek(a); }
  _dayLabel() { const b = this.shadowRoot.querySelector('[data-t=day]'); if (!b) return; const [f, e0] = this._tlSpan(), now = Date.now() / 1000, e = Math.min(e0, now);
    const a = this._dayStart(f + 1), same = this._dayStart(e - 1) === a;
    const sd = t => new Date(t * 1000).toLocaleDateString([], { day: '2-digit', month: '2-digit' }), y = t => new Date(t * 1000).getFullYear();   /* a window over two days: a short range "07.12 – 08.12" that fits a phone, not a cut "07.12.2026…" */
    b.textContent = same ? (a === this._dayStart(now) ? T('today') : fullDate(a)) : y(f) === y(e - 1) ? `${sd(f)} – ${sd(e - 1)}` : `${fullDate(f)} – ${fullDate(e - 1)}`;
    this.shadowRoot.querySelector('[data-t=dnext]').disabled = this._dayStart(this._tlCen()) >= this._dayStart(now);
    const w = this._win; this.shadowRoot.querySelector('[data-t=zin]').disabled = w <= 601;   /* the window length, not its part before now (live: + stayed off at 11 min) */ this.shadowRoot.querySelector('[data-t=zout]').disabled = w >= this._archSpan() - 1; }
  _ppIcon() { const p = this.pbV.paused; this.shadowRoot.querySelectorAll('[data-t=pp]').forEach(b => { b.querySelector('ha-icon').setAttribute('icon', p ? 'mdi:play' : 'mdi:pause'); b.title = T(p ? 'play' : 'pause'); }); }
  _tlAct(a) {
    const now = Date.now() / 1000, cur = this._pbNow() ?? now;
    if (a === 'live') { this._tlC = null; this._tlPend = 0; this._goLive(); this._tlMove(); }
    else if (a === 'pp') { const v = this.pbV; if (!this._pb) return; this._pbUserPaused = !v.paused; v.paused ? v.play().catch(() => {}) : v.pause(); this._ppIcon(); }
    else if (a === 'mute') this._act('mute');
    else if (a === 'back') { let t = cur - 10; const m0 = this._pb?.map?.[0];   // before the loaded piece in a gap → end of the previous recording
      if (m0 && t < m0[0]) { const prev = (this._tl?.ranges || []).filter(r => r[1] <= m0[0] + 0.5).pop(); if (prev && t > prev[1]) t = Math.max(prev[0], prev[1] - 10); }
      this._seek(t); }
    else if (a === 'fwd') this._pb && this._seek(cur + 10);
    else if (a === 'pq') { const m = ['auto', 'hd', 'sd'], n = m[(m.indexOf(this._qMode()) + 1) % m.length]; this._qOver = null; try { sessionStorage.setItem('fcc_q', n); } catch (_) {}   // remembered on this device
      // one button, one choice: it sets live too (before 1.34.3 it changed only the recording quality, so «Оригинал» picked in LIVE
      // after Auto had dropped to SD on a slow link left the picture at SD — the label said Original, the badge 640×480)
      this._setQ(n); if (!this._pb) { this._pqUi(); return; }
      if (this._pb && (!this._pbSt?.frame || this.box.classList.contains('wait'))) { this._pqUi(); return this._seek((this._pbSt?.frame ? this._pbNow() : this._pbSt?.t) ?? this._pb.t0, true); }   // still loading / stalled: start again in the new quality at once (no waiting for what was asked before)
      if (this._pbCur?.abr && n !== 'hd') { this._abrApply(); this._pqUi(); return; }   // the same player, no reload
      const lv = this._lvFor(); if (this._pb && (lv === 'abr' || this._pbCur?.abr)) { this._pqUi(); return this._seek(this._pbNow() ?? this._pb.t0, true); }   /* to / from the multi-quality player: restart at the playhead */ this._pqUi(lv); if (this._pb && lv !== (this._pbCur?.lv || 'hd')) this._qSwap(lv); }   // the other quality loads beside, the current one plays on
    else if (a === 'rate') { const r = [1, 2, 4, 8], n = r[(r.indexOf(this._rate || 1) + 1) % r.length]; this._rate = n; this.pbV.playbackRate = this.pbV.defaultPlaybackRate = n;   /* (default: a new source from hls.js resets the speed to it) */
      this._rateBuf(); this._rateUi(); this._rateLv(); }
    // − / +: the window twice as long / short (10 min … the whole archive), around the playhead when it is in view, else at the right edge
    else if (a === 'zin' || a === 'zout') this._tlZoom(this._win * (a === 'zin' ? 0.5 : 2));   // around the centre line
    else if (a === 'win') { const w = [3600, 21600, 86400, this._archSpan()].filter((x, i, l) => i < 3 || x > l[2]); this._tlZoom(w.find(x => x > this._win * 1.01 + 60) || w[0]); }   // (the archive span grows with the clock: a tolerance, or it would match itself again)
    else if (a === 'day') { const d = this.shadowRoot.querySelector('input.dayp'); const day = x => new Date(x * 1000 - new Date(x * 1000).getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      const now = Date.now() / 1000; d.max = day(now); d.min = day(now - this._archSpan()); d.value = day(this._tlSpan()[0] + 1);
      try { d.showPicker(); } catch (_) { d.click(); } }
    else if (a === 'dprev' || a === 'dnext') this._pickDay(this._dayStart(this._tlCen()) + (a === 'dprev' ? -86400 : 86400) + 3600);
  }
  // play recordings from time t (Frigate VOD = HLS through the HA Frigate proxy); within 5 s of now → live
  // what to ask the engine for: 'abr' (one player, all qualities — the engine and the server part can) or one level
  _lvFor() { if (this._tcLv && this.eng?.abr && this._qMode() !== 'hd') { const bw = fccBw(); const sure = fccBwSure(); if (this._qMode() === 'auto' && !this.eng.ownLight && sure && sure >= FCC_LV.hd * 1500) return 'hd';   /* (own light copy: the source, not the link, is the bottleneck — Original only when chosen) */   /* only on a steady fresh measurement (a VPN / relay link changes: Tailscale; one burst is not the link) */ return 'abr'; }   /* Auto on a link that carries the original with room (Wi-Fi): the recorder's own stream, nothing encoded on HA's 2 cores */ const l = fccLvPick(this._qMode(), this._tcLv);   // Original: the recorder's own stream as it is — no multi-quality player, nothing encoded
    return l === 'hd' && this._qMode() === 'auto' && this.eng?.ownLight && this._tcLv?.length ? this._tcLv[this._tcLv.length - 1] : l; }   // Reolink Auto: light from the tapped moment (the camera's SD card is the bottleneck, not the link); HD only when chosen
  // the multi-quality player follows the button: Auto = its own choice by the link, HD = the original only, SD = light levels only
  // the multi-quality player: HA encodes only the level being watched, so the player never steps onto a level HA has not started —
  // up: only with a healthy buffer, after the next level's first 2 segments (where the buffer ends) are ready (_abrUp); down on its own
  _abrMax(L, m) { if (m !== 'sd') return L.length - 1; let i = 0; L.forEach((x, j) => { if (x !== 'hd' && (FCC_LV[x] ?? 1e9) <= FCC_LV['540']) i = j; }); return i; }   // SD = the light picture: up to 540p
  _abrWarm(lv, n, done) { this._abrW?.ac.abort(); const p = this._pbCur, h = this._pbHls, k = this._pbKey, base = p.url.replace(/master\.m3u8.*$/, lv + '/');
    const w = this._abrW = { ac: new AbortController() }, o = { signal: w.ac.signal };   // aborted by a seek (it would restart HA's encoder at the old place)
    const seg = j => fetch(`${base}seg${String(j).padStart(5, '0')}.m4s`, o).then(r => r.ok && r.arrayBuffer());
    fetch(base + 'init.mp4', o).then(() => seg(n)).then(() => seg(n + 1)).catch(() => {})
      .then(() => { if (this._abrW === w) this._abrW = null; if (this._pbKey === k && this._pbHls === h && this._abrW === null) done(); }); }
  _abrApply(first) { const h = this._pbHls, p = this._pbCur; if (!h || !p?.abr || !h.levels?.length) return; const m = this._qMode(), L = p.levels, hd = L.indexOf('hd');
    this._abrW?.ac.abort(); this._abrW = null;
    if (m === 'hd' && hd >= 0) { h.autoLevelCapping = -1; if (first) h.startLevel = hd; else h.loadLevel = hd; return; }   // pinned: what is buffered plays on, HD loads behind it (no flush, no frozen frame while the original crawls over 4G)
    const mx = this._abrMax(L, m);
    if (first) { h.autoLevelCapping = Math.min(mx, Math.max(0, h.config.startLevel)); this._abrHold = performance.now() + 10000; return; }
    const cur = h.currentLevel;
    if (cur > mx) {   // from HD to SD: HD keeps playing while HA starts the light level at the playhead; then at once (the buffered HD dropped)
      const lv = fccLvPick('sd', L.slice(0, mx + 1).filter(x => x !== 'hd')), i = Math.max(0, L.indexOf(lv));
      return this._abrWarm(L[i], Math.floor(this.pbV.currentTime / 2), () => { if (this._qMode() === m) { h.autoLevelCapping = i; h.currentLevel = i; h.loadLevel = -1; } }); }
    h.autoLevelCapping = Math.max(0, Math.min(cur, mx)); if (h.manualLevel !== -1) h.loadLevel = -1; }   // automatic again, up step by step (_abrUp)
  // fast playback in Auto: HA's encoder makes ~2× real time on its 2 cores, the recorder's original needs no encoding — so at 2×–8× take
  // the original when the link carries it at that speed (Wi-Fi / LAN). In the same player, from the next segment: what is buffered plays on, no pause
  _rateHd() { const h = this._pbHls, p = this._pbCur, r = this._rate || 1; if (!h || !p?.abr || r <= 1 || this._qMode() !== 'auto') return false;
    const hd = p.levels.indexOf('hd'), pr = this._rp && performance.now() - this._rp.at < 120000 ? this._rp.bps : 0;
    const bw = Math.max(fccBw() ?? 0, h.bandwidthEstimate || 0, pr); if (hd < 0) return false; if (bw >= FCC_LV.hd * 1000 * Math.min(r, 4)) return hd; this._rateProbe(hd); return false; }
  // the link, not HA's encoder: the encoded levels arrive only as fast as HA encodes them, so their download speed says little —
  // fetch one original segment ahead of the playhead and time it (at most every 30 s)
  _rateProbe() { const p = this._pbCur, v = this.pbV, n0 = performance.now(); if (!p?.url || (this._rpT && n0 - this._rpT < 30000)) return; this._rpT = n0;
    const n = Math.floor(v.currentTime / 10) + 1, u = p.url.replace(/master\.m3u8.*$/, `hd/seg${String(n).padStart(5, '0')}.m4s`);
    fetch(u).then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (!b || b.byteLength < 50000) return; this._rp = { at: performance.now(), bps: b.byteLength * 8 / Math.max(0.05, (performance.now() - n0) / 1000) }; this._rateLv(); }).catch(() => {}); }
  _rateLv() { const h = this._pbHls, hd = this._rateHd(); if (hd === false || h.autoLevelCapping === hd) return;
    this._abrW?.ac.abort(); this._abrW = null; h.autoLevelCapping = hd; h.nextLoadLevel = hd; }
  _abrUp() { const h = this._pbHls, p = this._pbCur, v = this.pbV; if (!h || !p?.abr || this._abrW || this._qMode() === 'hd') return;
    const L = p.levels, cap = h.autoLevelCapping, nx = cap + 1; if (cap < 0 || nx > this._abrMax(L, this._qMode()) || performance.now() < (this._abrHold || 0)) return;   // not in the first 10 s after a tap, nor 20 s after a step down
    const bw = fccBw(), b = v.buffered, ct = v.currentTime; let end = ct; for (let i = 0; i < b.length; i++) if (ct >= b.start(i) - 0.1 && ct <= b.end(i)) end = b.end(i);
    const bwh = Math.min(bw ?? Infinity, h.bandwidthEstimate || Infinity); if (!isFinite(bwh) || FCC_LV[L[nx]] * 1600 > bwh || end - ct < 10) return;   // the link carries the next level with room (both estimates), and 10 s of buffer cover its start
    const go = () => { if (h.autoLevelCapping === cap) { h.autoLevelCapping = nx; h.nextLoadLevel = nx; } };
    if (L[nx] === 'hd') return go();   // Frigate's original: nothing to encode
    this._abrWarm(L[nx], Math.floor(end / 2), go); }
  _qMode() { if (this._qOver) return this._qOver; let m = null; try { m = sessionStorage.getItem('fcc_q'); } catch (_) {} m ||= this.c.rec_quality; return ['hd', 'sd'].includes(m) ? m : 'auto'; }
  // the recording quality button: Auto 540p / HD / SD 360p — only with the server part (the light stream)
  _pqUi(lv) { const b = this.shadowRoot?.querySelector('[data-t=pq]'); if (!b) return; b.hidden = !this._tcLv; if (!this._tcLv) return;
    const m = this._qMode(); // live: what really plays (the light stream, the middle one, the original) — not the quality a recording would get
    lv ||= this._pb ? (this._pbCur?.abr ? this._abrName : this._pbCur?.lv) || 'hd' : !this.hd?.live ? 'sub' : this._hdLv === 'mid' ? String(this.hdV.videoHeight || '') : 'hd';
    if (!this._pb) { const o = T('qorigS'), t = lv === 'hd' ? o : lv === 'sub' ? 'SD' : `${lv}p`; b.textContent = this._qual === 'auto' ? `A · ${t}` : t; b.title = `${T('quality')}: ${t}`; return; } if (lv === 'abr') lv = this._abrName || '540'; const l = lv === 'hd' ? T('qorig') : lv === 'sub' ? 'SD' : lv + 'p';
    const o = T('qorigS'); b.textContent = m === 'auto' ? `A · ${lv === 'hd' ? o : l}` : m === 'hd' ? o : lv === 'hd' || lv === 'sub' ? 'SD' : `SD ${l}`; b.title = `${T('quality')}: ${m === 'auto' ? T('qauto') + ' · ' : ''}${l}\n${T('recQ')}`; }   // short, in a fixed slot: the bar never re-wraps when the label changes   // one label for what plays: never "SD Original"
  async _seek(t, force) { this._pbUserPaused = false; this._lblRank = -1; this._fl = null; this._kbLast = 0; this._qPrep?.drop(); this._qPrep = null;
    const now = Date.now() / 1000; if (t >= now - 5) return this._goLive();
    t = Math.max(t, now - 86400 * 30);
    const pend = !!this._pb && !!this._pbSt && !this._pbSt.frame && this._pbSt.k === this._pbKey;   // a load still on its way
    if (!force && !pend) { const m = this._mediaAt(t); if (m != null) { this._abrW?.ac.abort(); this._abrW = null; const h = this._pbHls;
      if (this._pbCur?.abr && h && this._qMode() !== 'hd' && h.currentLevel >= 0) h.autoLevelCapping = h.currentLevel;   // after a jump: stay on the level HA encodes (no step onto one it has not started); up again via _abrUp
      this.pbV.currentTime = m; this._tlHead(); this._showUi(this._tlDragging()); return; } }   // already loaded: just seek, no reload
    const k = this._pbKey = {}, st = this._pbSt = { k, t: Math.round(t), at: performance.now() };   // timings of this tap (fccTlPerf / localStorage fcc_debug)
    const nx = this._pbNext; this._pbNext = null; const pre = !force && nx && t >= nx.req - 30 && t <= nx.pb.t + 1.5 ? nx : null;   // nothing recorded between the asked time and the preloaded piece
    if (nx && !pre) this._pbDrop(nx);   // a preload for another moment: stop it (it would keep downloading next to this one)
    const was = !!this._pb;
    // keep a picture on screen while the next piece loads. Playing already: the current video stays on screen (paused) until the next one
    // shows its first frame (Android hands back a grey / empty image when a video is copied to a canvas — that was the grey flash).
    // Coming from live: a dimmed live frame on the canvas, then the still of the moment
    const rl1 = !!this.eng?.serial;
    let keep = false;   // the picture on screen stays while the new moment loads (a second tap no longer blanks it)
    if (was && !pre && (pend || rl1)) {   // a new tap aborts what is still loading: the camera (Reolink: one recording at a time) and the link go to the new moment at once
      const unload = v => { v.onended = v.ontimeupdate = v.onplaying = v.onloadedmetadata = v.onwaiting = v.onerror = v.onprogress = null; v.pause(); v.removeAttribute('src'); v.load(); };
      const still = el => { const c = this.shadowRoot.querySelector('canvas.pbf'); try { if (el?.readyState >= 2 && el.videoWidth) { c.width = el.videoWidth; c.height = el.videoHeight; c.getContext('2d').drawImage(el, 0, 0); this.box.classList.add('pbfz'); } } catch (_) {} };
      clearTimeout(this._stallT); this.box.classList.remove('pbdim');
      if (pend) { this._pbHls?.destroy(); this._pbHls = null; unload(this.pbV);   // the pending one was not on screen yet
        const o = this._pbOld; if (o?.hls) { o.hls.stopLoad(); keep = true; } else if (o) { still(o.el); this._pbOldDone(); } }   // on screen: its player stops downloading, the frame stays
      else if (this._pbHls) { this._pbHls.stopLoad(); this.pbV.pause(); }   // playing: stays on screen (moved aside below), its download stops
      else { still(this.pbV); unload(this.pbV); }   // a plain file: only a still can stay
      if (this._pbCur) { this.eng.drop(this._pbCur); this._pbCur = null; } }   // its HA encoder stops too
    else if (was) { if (!pre) { this.pbV.pause(); this.box.classList.remove('pbfz', 'pbdim'); } }
    else { const c = this.shadowRoot.querySelector('canvas.pbf'), pv = this.pbV;
      const draw = el => { const w = el.videoWidth || el.naturalWidth, h = el.videoHeight || el.naturalHeight; if (!w || !h) return false;
        try { c.width = w; c.height = h; c.getContext('2d').drawImage(el, 0, 0); return true; } catch (_) { return false; } };
      const ok = [this.img, this.hdV, this.subV].some(el => (el.tagName !== 'VIDEO' || el.readyState >= 2) && draw(el));   // the snapshot image first (no video readback)
      this.box.classList.toggle('pbfz', ok); this.box.classList.toggle('pbdim', ok); }
    if (!this._pb) { this._stopAll(); clearInterval(this._hdChk); this._st();   /* the live status ("Original 2560×1920") does not describe a recording */ fccBusy(this, true); if (this._snapI) { const i = this._snapI; this._snapI = null; i.onload = null; i.src = ''; }   // a full-size picture still downloading competes with the recording
      this.box.classList.add('pb'); this._setOff(false); if (this._popK) this._pop(null); }
    this._pb = { t0: this.eng?.starter ? t : Math.floor(t) }; this._audio(); this._tlHead(); if (!pre) this.box.classList.add('wait'); this._showUi(this._tlDragging());   // pinned only while a finger is on the timeline; a ready next piece: no spinner flash
    const fmt = x => new Date(x * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + (new Date(x * 1000).toDateString() !== new Date().toDateString() ? ' · ' + fullDate(x) : '');
    const pbt = this.shadowRoot.querySelector('.pbt'); if (!pre) { pbt.classList.remove('msg'); pbt.textContent = `${T('recLoad')} · ${fmt(t)}`; }
    const end = Math.min(Math.floor(now), Math.floor(t) + 3600), st0 = this.eng.starter ? Math.min(end, t + this.eng.starter) : 0;
    if (!pre && this.eng.tcLevels && this._tcLv === undefined) this._tcLv = await this.eng.tcLevels(); if (this._pbKey !== k) return;
    let lv = this._lvFor(); st.lv = lv;
    // Reolink, Original: the main file crawls off the camera's card (25 s on 4G) — the sub-stream file of the same moment plays first,
    // the original loads beside it and takes over at the playhead (_qSwap: "Original is loading — the current quality plays meanwhile")
    if (!pre && lv === 'hd' && this._qMode() === 'hd' && this.eng?.ownLight) { lv = '540'; st.orig = true; }
    // Auto chose the original from the link estimate: no first frame in 4 s = the estimate was wrong (a slow proxy, a busy Wi-Fi) —
    // the estimate drops below the original's bitrate and the moment restarts in the light player. A quality picked by hand waits
    if (!pre && lv === 'hd' && this._qMode() === 'auto' && this._tcLv && this.eng?.abr) setTimeout(() => { if (this._pbKey !== k || st.frame || this._qMode() !== 'auto') return;
      console.info('[fcc] recording: Auto, the original gave no frame in 4 s — light stream'); fccBwSet(Math.min(fccBw() ?? Infinity, FCC_LV.hd * 1000) * 0.4); this._seek(st.t, true); }, 4000);
    if (!pre && this._tcLv && this.eng.frame) this.eng.frame(t).then(src => { if (this._pbKey !== k || st.frame) return; const i = new Image();   // the still first, whatever the link
      i.onload = () => { if (this._pbKey !== k || st.frame) return; const c = this.shadowRoot.querySelector('canvas.pbf'); c.width = i.naturalWidth; c.height = i.naturalHeight;
        c.getContext('2d').drawImage(i, 0, 0); this.box.classList.add('pbfz'); this.box.classList.remove('pbdim'); st.still = performance.now(); }; i.src = src; }, () => {});   // the light stream: no short starter (its first 2 s come in ~1 s), 30 s pieces (a level change at each)
    // why it is slow, after 1 s without a picture: which stage the wait is in (the camera searching its card / sending / HA compressing) and the speed
    const rl = !!this.eng?.slowFind, stage = x => { st.stage = x; tick(); }, tick = () => { if (this._pbKey !== k || st.frame || pre) return clearInterval(st.tk);
      if (performance.now() - st.at < (rl ? 0 : 1000) || pbt.classList.contains('msg') || !st.stage) return;   // Reolink: at once (its waits are long)
      this._lblSet(st.stage === 'find' ? T(rl ? 'stFindR' : 'stFind') : this._waitTxt()); this._hdCheck(k, st.at); };
    if (!pre) st.tk = setInterval(tick, 500); stage('find');
    let pb = null, bad = null; try { bad = await this.eng.check(); if (!bad) pb = pre ? pre.pb : await this.eng.playback(t, lv === 'abr' ? end : lv !== 'hd' ? Math.min(end, t + 30) : st0 && st0 < end - 5 ? st0 : end, st, lv); } catch (e) { console.warn('fast-camera-card playback', e); bad = `${T('error')}: ${e.message || e.code || e}`; }
    if (this._pbKey !== k) { if (pb && !pre) this.eng.drop(pb); return; }
    { const prev = this._pbCur; this._pbCur = pb; if (prev && prev !== pb) this.eng.drop(prev); this._pqUi(); }   // the previous piece's encoder can stop
    if (!pb && !bad && this.eng?.caps.timeline) { this.box.classList.remove('wait'); pbt.classList.remove('msg'); this._toast(`${T('noRecAfter')} ${fmt(t)} — ${T('live')}`, 3500); return this._goLive(); }   // nothing recorded from here on: the nearest picture there is, live (a gap before a later piece is jumped by playback itself)
    if (!pb) { this.box.classList.remove('pbfz', 'pbdim'); this._pbOldDone(); this._pbHls?.destroy(); this._pbHls = null; { const v = this.pbV; v.onended = v.ontimeupdate = v.onplaying = v.onloadedmetadata = null; v.removeAttribute('src'); v.load(); } pbt.classList.add('msg'); pbt.textContent = bad || `${T('noRec')} · ${fmt(t)}`; this.box.classList.remove('wait');
      return; }   // stay on the chosen time (history browsing); LIVE / another point on the timeline moves on
    if (pb.t > t + 1) { const t2 = pb.t; pbt.textContent = `${fmt(t)} — ${T('jump')} ${fmt(t2)}`; pbt.classList.add('msg'); setTimeout(() => { if (this._pbKey === k) pbt.classList.remove('msg'); }, 3500);   // keep the hint readable after playback starts
      this._pb.t0 = this.eng?.starter ? pb.t : Math.floor(pb.t); }
    console.info(`[fcc] recording ${fmt(t)}: mode ${this._qMode()}, asked ${st.orig ? 'hd (its light copy first)' : lv || 'hd'}, playing ${pb.abr ? 'multi-quality' : pb.lv || 'hd'} (${pb.kind})`);
    stage(pb.abr || (pb.lv && pb.lv !== 'hd' && pb.lv !== 'sub') ? 'enc' : 'send'); st.short = !pre && lv === 'hd' && !!st0 && st0 < end - 5; if (pb.abr) this._abrName = null; if (!pre) this._pbAt = { k, at: st.at };
    t = pb.t; this._pb.map = pb.map; const lastM = pb.map?.[pb.map.length - 1], endW = lastM ? lastM[0] + lastM[2] : null; const url = pb.url, off = Math.max(0, pb.offset || 0);   // a whole file (Reolink): start inside it
    if (pre && pre === nx && this._pbKey === k) {   // the next piece is already loaded in the background element: swap, no wait
      this._pbAt = { k, at: pre.at, done: pre.done }; this.pbQ.onprogress = null;
      const old = this.pbV; this._pbHide(old, this._pbHls); this._pbHls = pre.hls;   // the last frame stays on screen until the next piece shows its first
      this.pbQ.classList.replace('pbq', 'pbv'); this.pbQ.classList.add('pbnew'); this.pbV = this.pbQ; this.pbQ = old;
      const v = this.pbV; v.onplaying = null; st.pre = true; return this._pbRun(k, v, endW, end); }
    if (pre) this._pbDrop(pre);
    let v = this.pbV;
    if (was && v.readyState >= 2) { this._pbHide(v, this._pbHls); this._pbHls = null; v = this.pbQ;   // load into the other element; this one stays visible (paused) meanwhile
      v.classList.replace('pbq', 'pbv'); v.classList.add('pbnew'); this.pbQ = this.pbV; this.pbV = v; }
    else { if (!keep) this._pbOldDone(); this._pbHls?.destroy(); this._pbHls = null; }
    const Hls = pb.kind !== 'hls' || fccNativeHls(v) ? null : await loadHls().catch(() => null);
    if (this._pbKey !== k) return;
    st.pre = !!pre; st.hlsjs = !!Hls; st.mod = performance.now();
    // the other player once, if this one gives no picture (fatal error, or nothing in 12 s)
    const other = why => { if (this._pbKey !== k || st.frame || st.swapped) return; const nat = !Hls; if (nat ? !window.MediaSource && !window.ManagedMediaSource : !v.canPlayType('application/vnd.apple.mpegurl')) return;
      st.swapped = why; console.warn(`fast-camera-card: recording — ${why}, switching to ${nat ? 'hls.js' : 'the built-in player'}`); FCC_PLAYER = nat ? 'hlsjs' : 'native'; v.onerror = null; this._seek(st.t); };
    const nopic = () => { if (this._pbKey !== k || st.frame) return; if (st.frag || this._fl?.stats.loaded > 0 || v.buffered.length) return void setTimeout(nopic, 12000);   // data is coming (a slow link): let it, no restart
      other('no picture in 12 s'); }; setTimeout(nopic, 12000); v.onerror = () => { st.err ||= 'media ' + (v.error?.code || ''); other(st.err); };
    const abrCfg = () => { const L = pb.levels, m = this._qMode(), lo = L.slice(0, this._abrMax(L, m) + 1).filter(x => x !== 'hd'), pk = fccBwSure() == null && m === 'auto' ? lo[0] : fccLvPick(m === 'sd' ? 'sd' : 'auto', lo), i = Math.max(0, L.indexOf(m === 'hd' ? 'hd' : pk === 'hd' ? lo[lo.length - 1] : pk));   // Auto starts at 720p at most (the first 2 s come fast), HD follows a segment later
      return { ...FCC_HLS, startLevel: i, startPosition: off, testBandwidth: false, abrEwmaDefaultEstimate: fccBw() || 5e5, abrBandWidthFactor: 0.8, abrBandWidthUpFactor: 0.6, abrEwmaFastVoD: 2, abrEwmaSlowVoD: 5, maxBufferLength: 20 }; };   // start light, up as the buffer allows
    if (Hls && Hls.isSupported()) { const hls = this._pbHls = new Hls(pb.abr ? abrCfg() : pb.live ? { ...FCC_HLS, startPosition: 0 } : FCC_HLS);   // a growing (EVENT) playlist: from its start, not its end
      if (pb.abr) { hls.on(Hls.Events.MANIFEST_PARSED, () => this._abrApply(true));
        hls.on(Hls.Events.LEVEL_SWITCHED, (_, d) => { this._abrName = pb.levels[d.level]; this._pqUi(); if (this._qMode() !== 'hd' && hls.autoLevelCapping > d.level) { hls.autoLevelCapping = d.level; this._abrHold = performance.now() + 20000; } });   // stepped down: back up only through _abrUp
        hls.on(Hls.Events.FRAG_BUFFERED, () => this._abrUp()); }
      if (pb.live) hls.on(Hls.Events.LEVEL_LOADED, (_, d) => { if (d.details && !d.details.live) pb.fin = true; });
      hls.on(Hls.Events.ERROR, (_, d) => { st.err ||= d.details; if (d.fatal) other('hls.js ' + d.details); });
      hls.on(Hls.Events.MANIFEST_LOADED, () => { st.manifest ??= performance.now(); }); hls.on(Hls.Events.FRAG_LOADING, (_, d) => { this._fl = this._hdF = d.frag; if (!st.frame) st.fl = d.frag; });
      hls.on(Hls.Events.FRAG_LOADED, (_, d) => { fccFragBw(d); this._slowHd(k, d.frag); if (st.frag) return; st.frag = performance.now(); st.fragKB = Math.round((d.frag?.stats?.loaded || d.stats?.loaded || 0) / 1024); st.fragS = +(d.frag?.duration || 0).toFixed(1); });
      hls.loadSource(url); hls.attachMedia(v); } else v.src = url;
    v.onloadedmetadata = () => { st.meta ??= performance.now(); if (this._pbKey !== k) return;
      if (!pb.live) fccFitMap(pb.map, v.duration);   // the real length: a file's name can lie, a Frigate piece runs to the next key frame (light stream: still growing)
      if (off > 0.5) v.currentTime = Math.min(off, Math.max(0, (v.duration || off) - 0.5)); else if (pb.live && v.currentTime > 1) v.currentTime = 0; };
    this._pbRun(k, v, endW, end); }
  // play the loaded piece in v; once it plays, load the next piece in the background (motion clips are short: no wait between them)
  _pbRun(k, v, endW0, end) {
    const endW = () => { const m = this._pbKey === k && this._pb?.map, l = m?.[m.length - 1]; return l ? l[0] + l[2] : endW0; };   // grows once the real length is known
    this._audio(); v.playbackRate = v.defaultPlaybackRate = this._rate || 1;
    v.onplaying = () => { if (this._pbKey !== k) return; clearTimeout(this._wT); clearInterval(this._wI); v.playbackRate = this._rate || 1; this._rateBuf(); this._rateLv(); this._ppIcon();
      const shown = () => { if (this._pbKey !== k) return; this.box.classList.remove('wait', 'pbfz', 'pbdim'); this._pbOldDone(); this._pbStat(k); };
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => requestAnimationFrame(shown)); else { const t0 = v.currentTime, f = () => { if (v.currentTime > t0 + 0.05) { v.removeEventListener('timeupdate', f); shown(); } }; v.addEventListener('timeupdate', f); } };
    v.onpause = () => this._ppIcon();
    // the next piece is loaded only once this one is fully downloaded: a Reolink camera serves one recording at a time
    v.ontimeupdate = () => { if (this._pbKey !== k) return; this._tlHead(); this._slowHd(k);
      if ((this._rate || 1) > 1) { const b = v.buffered, ct = v.currentTime; let ah = 0; for (let i = 0; i < b.length; i++) if (ct >= b.start(i) - 0.1 && ct <= b.end(i)) ah = b.end(i) - ct;   // fast playback: as fast as the download keeps up —
        // the fastest of 1/2/4/8× the buffer holds for ~1 s of wall time (up: ~2 s), so a slow link plays at its real pace (2×, 4×) instead of 8 → 1 → 8 jumps
        const cur = v.playbackRate, r = v.duration - ct < 3 ? this._rate : [1, 2, 4, 8].filter(x => x <= this._rate).reduce((m, x) => ah >= x * (x > cur ? 2 : 1) ? x : m, 1);
        if (cur !== r) v.playbackRate = r; this._rateUi(); if (r < this._rate) this._rateLv(); }   // slower than chosen: the original, if the link has grown
      { const a = this._pbAt, b = v.buffered;   // link speed in "seconds of recording per second" from this piece's download
        if (a && a.k === k && !a.r && !this._pbCur?.live && v.duration > 0 && isFinite(v.duration) && b.length && b.end(b.length - 1) >= v.duration - 0.3) { a.r = v.duration / Math.max(0.2, ((a.done || performance.now()) - a.at) / 1000); this._pbR = a.r; } }   // (light stream: its download waits for the encoder — the link is measured per segment instead)
      const b = v.buffered, cp = this._pbCur, len = cp?.map?.reduce((x, m) => x + m[2], 0) || 0;
      if (!this._pbNext && v.duration > 0 && b.length && b.end(b.length - 1) >= v.duration - 0.3 && (!cp?.live || cp.fin || v.currentTime > len - 15)) this._pbPre(k, endW()); };   // light stream: once HA has encoded it all
    // a stall on a slow link: the link estimate drops below this level and, in Auto / SD, the rest plays in a lighter level from here
    v.onwaiting = () => { if (this._pbKey !== k) return; clearTimeout(this._wT); this._wT = setTimeout(() => this._stallLbl(k, v), 1000);   // a stall over 1 s: the loading bar + why (whatever caused it: a quality switch, the link, the camera)
      if (!this._pbSt?.frame || !this._tcLv || this._qMode() === 'hd' || this._pbCur?.abr) return; clearTimeout(this._stallT);   // (the multi-quality player steps down itself)
      this._stallT = setTimeout(() => { if (this._pbKey !== k || v.readyState >= 3 || v.paused || v.ended) return; const cur = this._pbCur?.lv || 'hd'; if (cur === 'sub') return;   // the camera's sub-stream file: nothing lighter to step down to
        FCC_BWS = [];   // the samples from before the link got slow kept Auto on the original: a stop at every 10 s piece
        fccBwSet(Math.min(fccBw() ?? Infinity, FCC_LV[cur] * 1000) * 0.4); if (this._lvFor() !== cur) { this._pqUi(); this._seek(this._pbNow() ?? this._pb.t0, true); } }, 2000); };
    v.onended = () => { if (this._pbKey === k) this._seek(Math.max(this._pbNow() ?? this._pb.t0, endW() ?? 0) + (this.eng?.starter ? 0 : 1)); };   // Frigate pieces are cut exactly: no 1 s step   // next piece / file, or live once we reach now
    v.play().catch(() => {});
  }
  // another quality of the same moment (a single-piece engine: Reolink files, the light stream): loaded in the background element while
  // the current one keeps playing; swapped in at the playhead once it can play there — no frozen picture while HD crawls from the camera
  async _qSwap(lv) { const k = this._pbKey, t0 = this._pbNow(); if (t0 == null) return; this._qPrep?.drop(); if (this._pbNext) this._pbDrop(this._pbNext);
    const prep = this._qPrep = { drop: () => {} }, now = Date.now() / 1000, end = Math.min(Math.floor(now), Math.floor(t0) + 3600), stale = () => this._pbKey !== k || this._qPrep !== prep;
    this._toast(T('qPrep').replace('{q}', lv === 'hd' ? T('qorig') : lv + 'p'), 3000);
    const lead = (lv === 'hd' ? 12 : 4) * (this._rate || 1);   // it starts that far ahead of the playhead: ready by the time the playhead gets there
    let pb = null; try { pb = await this.eng.playback(t0 + lead, lv === 'hd' ? end : Math.min(end, t0 + 60), null, lv); } catch (_) {}
    if (!pb || stale()) { if (pb) this.eng.drop(pb); if (!pb && !stale()) this._seek(this._pbNow() ?? t0, true); return; }
    const q = this.pbQ, Hls = pb.kind !== 'hls' || fccNativeHls(q) ? null : await loadHls().catch(() => null); if (stale()) return this.eng.drop(pb);
    let hls = null; q.muted = true; q.onpause = q.onended = q.ontimeupdate = q.onprogress = null;
    prep.drop = () => { clearTimeout(prep.tw); hls?.destroy(); q.oncanplay = q.onplaying = q.onloadedmetadata = null; q.pause(); q.removeAttribute('src'); q.load(); this.eng.drop(pb); };
    if (Hls && Hls.isSupported()) { hls = new Hls(pb.live ? { ...FCC_HLS, startPosition: 0 } : FCC_HLS); hls.on(Hls.Events.FRAG_LOADING, (_, d) => { this._fl = d.frag; }); hls.loadSource(pb.url); hls.attachMedia(q); } else q.src = pb.url;
    const at = () => { const w = this._pbNow(); for (const [a, m, d] of pb.map || []) if (w >= a && w < a + d) return m + (w - a); return null; };
    q.onloadedmetadata = () => { if (!pb.live) fccFitMap(pb.map, q.duration); const o = Math.max(0, pb.offset || 0); if (o > 0.5) q.currentTime = o; };
    q.onplaying = () => q.pause(); q.play().catch(() => {});
    const wall = () => { const c = q.currentTime; let m = pb.map?.[0]; for (const x of pb.map || []) if (x[1] <= c) m = x; return m ? m[0] + Math.min(c - m[1], m[2]) : null; };   // q's own frame, in wall time
    q.oncanplay = () => { if (stale()) return; const w = this._pbNow(), qw = wall(); if (w == null || qw == null) return;
      if (w > qw + 1.5) { const m = at(); if (m == null) { prep.drop(); this._qPrep = null; return this._seek(w, true); } q.currentTime = m; return; }   // the playhead passed it: catch up there
      if (w < qw - 0.3) { clearTimeout(prep.tw); prep.tw = setTimeout(() => q.oncanplay?.(), Math.min(1000, (qw - w) * 1000 / (this.pbV.playbackRate || 1))); return; }   // ready ahead: swap when the playhead gets there
      this._qPrep = null; q.oncanplay = q.onplaying = null; clearTimeout(prep.tw); const old = this.pbV; this._pbHide(old, this._pbHls); this._pbHls = hls;
      q.classList.replace('pbq', 'pbv'); q.classList.add('pbnew'); this.pbV = q; this.pbQ = old;
      const prev = this._pbCur; this._pbCur = pb; if (prev && prev !== pb) this.eng.drop(prev);
      const k2 = this._pbKey = {}; this._pbSt = { k: k2, t: Math.round(this._pbNow() ?? t0), at: performance.now(), frame: performance.now() };
      this._pb.map = pb.map; const l = pb.map?.[pb.map.length - 1]; this._pqUi(); this._st(); this._audio(); this._pbRun(k2, q, l ? l[0] + l[2] : null, end); }; }
  // a stall while playing: the loading bar and what is slow (the camera sends / the download at N KB/s), updated until it plays again
  _stallLbl(k, v) { if (this._pbKey !== k || !this._pbSt?.frame || v.readyState >= 3 || v.paused || v.ended) return;   /* (before the first frame the tap's own label runs) */ const at = performance.now() - 1000; this._lblRank = -1; this.box.classList.add('wait');
    const up = () => { if (this._pbKey !== k || v.readyState >= 3 || v.paused) { clearInterval(this._wI); if (this._pbKey === k) this.box.classList.remove('wait'); return; }
      if (!this.shadowRoot.querySelector('.pbt').classList.contains('msg')) this._lblSet(this._waitTxt()); this._hdCheck(k, at); };
    clearInterval(this._wI); up(); this._wI = setInterval(up, 500); }
  // what the wait is: HA still starting the light level (no byte of it yet after 0.7 s) or the download, with its speed (kept between pieces)
  _waitTxt() { const f = this._fl, p = this._pbCur, n = performance.now(), rl = !!this.eng?.slowFind;
    const h = this._pbHls, li = f ? f.level : h ? (h.nextLoadLevel >= 0 ? h.nextLoadLevel : h.startLevel) : -1, lv = p?.abr ? (this._qMode() === 'hd' ? 'hd' : p.levels?.[li]) : p?.lv, light = !!lv && lv !== 'hd' && lv !== 'sub', loading = !f || !f.stats.loading.end, got = f?.stats.loaded > 0;   // HD (the original) never waits for HA's encoder
    let kb = got && n - f.stats.loading.start > 300 ? Math.round(f.stats.loaded / (n - f.stats.loading.start)) : 0; if (kb) this._kbLast = kb; else kb = this._kbLast || 0;
    if (light && loading && !got && (!f || n - f.stats.loading.start > 700)) return T('stEnc') + '…';   // HA has not sent a byte of the light level yet
    const pc = loading && got && f.stats.total > f.stats.loaded ? Math.floor(f.stats.loaded * 100 / f.stats.total) : null;   // the original's first piece is 4–6 MB: how far it is
    return T(rl ? 'stSendR' : 'stSend') + (kb ? ` · ${kb} ${T('kbs')}` : '…') + (pc != null ? ` · ${pc}%` : ''); }
  // one owner of the wait label: a new text only after the last one has been readable 1.5 s (no flicker between stages)
  // stages only move forward within one wait (searching < compressing < downloading); the speed refreshes at most every 1.5 s
  _lblSet(x) { const pbt = this.shadowRoot.querySelector('.pbt'), n = performance.now(), r = x.startsWith(T('stEnc')) ? 1 : x.startsWith(T('stSend')) || x.startsWith(T('stSendR')) ? 2 : 0;
    if (pbt.textContent === x || r < (this._lblRank ?? -1)) return; if (r === this._lblRank && n - this._lblAt < 1500) return;
    pbt.textContent = x; this._lblRank = r; this._lblAt = n; }
  // HD chosen but the link can't carry the original: after 5 s of waiting, the light stream from here (until the quality button is pressed)
  // Auto on the original as it is: a piece (10 s, 3–5 MB) that loads slower than it plays means a stop at every piece. Seen while it is
  // still loading (this._hdF, checked as the video plays): go on in the light player from the playhead. Original chosen by hand stays
  _slowHd(k, f = this._hdF) { const s = f?.stats, l = s?.loading, v = this.pbV, dur = f?.duration || 0; if (this._pbKey !== k || !l?.start || dur < 3 || !s.loaded || !this._tcLv || !this.eng?.abr || !this._pbSt?.frame || this._qMode() !== 'auto' || (this._pbCur?.lv || 'hd') !== 'hd') return;
    const run = (l.end || performance.now()) - l.start; if (!l.end && (run < 2000 || !s.total)) return;   // 2 s tell the speed
    const took = l.end ? run : run * s.total / s.loaded; if (took * (this._rate || 1) < dur * 900) return;
    const b = v.buffered, ct = v.currentTime; let left = 0; for (let i = 0; i < b.length; i++) if (ct >= b.start(i) - 0.1 && ct <= b.end(i)) left = b.end(i) - ct;
    if (left * 1000 / (this._rate || 1) > (l.end ? 15000 : took - run + 1000)) return;   // it still comes in time
    const now = this._pbNow(); if (now == null) return; FCC_BWS = []; fccBwSet(Math.min(fccBw() ?? Infinity, s.loaded * 8000 / run, FCC_LV.hd * 1000)); if (this._lvFor() === 'hd') return;
    this._hdF = null; console.info(`[fcc] recording: Auto, ${dur.toFixed(0)} s of the original need ${(took / 1000).toFixed(0)} s to load — light stream`); this._pqUi(); setTimeout(() => { if (this._pbKey === k) this._seek(this._pbNow() ?? now, true); }, 0); }
  _hdCheck(k, since) { return;   // a quality chosen by hand is kept (the user's rule): Original waits as long as it takes; Auto adapts by itself
    if (this._pbKey !== k || this._qOver || this._qMode() !== 'hd' || !this._tcLv?.length || performance.now() - since < 5000) return;
    const bw = this._kbLast ? this._kbLast * 8000 : fccBw(); if (this._pbSt?.frame && bw && bw >= FCC_LV.hd * 1000 * 1.3) return;   // not started in 5 s: SD whatever the speed; a stall later: only when the link is short of HD's bitrate
    this._qOver = 'sd'; this._abrName = null; this._pqUi(); this._toast(T('hdSlow'), 5000); this._seek((this._pbSt?.frame ? this._pbNow() : this._pbSt?.t) ?? this._pb?.t0, true); }   // in memory only: the saved choice stays HD (fast Wi-Fi later gets HD)
  // one line per tap: tap → segments+signature → hls.js → playlist → first piece → first frame (ms)
  _pbStat(k) { const st = this._pbSt; if (!st || st.k !== k || st.frame) return; st.frame = performance.now(); this._st();
    if (st.orig && this._pbCur?.lv === 'sub') { let n = 0; const go = () => { if (this._pbKey !== k || this._qMode() !== 'hd') return; if (this._pbNow() == null && n++ < 20) return setTimeout(go, 250);   // (the playhead is known a moment after the first frame)
      console.info('[fcc] recording: SD file plays, the original loads beside it'); this._qSwap('hd'); }; setTimeout(go, 0); }
    const d = x => x == null ? '-' : Math.round(x - st.at); const r = { t: st.t, lv: st.lv, still: d(st.still), segs: d(st.segs), sign: d(st.sign), mod: d(st.mod), manifest: d(st.manifest), frag: d(st.frag), fragKB: st.fragKB, fragS: st.fragS, meta: d(st.meta), frame: d(st.frame), pre: st.pre, hlsjs: st.hlsjs, short: st.short, err: st.err, swapped: st.swapped };
    (this._pbLog ||= []).push(r); if (this._pbLog.length > 30) this._pbLog.shift();
    let dbg = false; try { dbg = !!localStorage.getItem('fcc_debug'); } catch (_) {} console.info(`[fcc] tap→frame ${JSON.stringify(r)}`); const sid = this._pbCur?.abr && this._pbCur.sid; if (sid) this._hass?.callWS({ type: 'fast_camera/info' }).then(i => { const x = (i.vod || []).find(v => sid.startsWith(v.sid)); if (x) console.info(`[fcc] server: levels ${x.levels.join('/')}, from segment ${x.from}, first segment in ${x.first_s ?? '-'} s${x.err ? ', error ' + x.err : ''}`); }, () => {}); if (dbg) console.info('fast-camera-card tap→frame', r); }
  async _pbPre(k, endW) {
    if (endW == null || this._pbNext || this._pbPreK === k || this._pbOld) return; this._pbPreK = k;   // (the other element still shows the previous piece)
    const req = this.eng?.starter ? Math.max(this._pbNow() ?? 0, endW) - 0.05 : Math.floor(Math.max(this._pbNow() ?? 0, endW)) + 1, now = Date.now() / 1000;   // Frigate: right at this piece's last key frame → the next one starts where this ends
    if (req >= now - 5 || endW - (this._pb?.t0 ?? endW) > 900) return;   // long piece (Frigate hour) or reaching live: nothing to preload
    // Frigate: the next piece is as long as the link can fetch while this one plays (pieces load one after another, each must be
    // ready before the current one ends): 4 s pieces on a link barely faster than the recording, the rest of the hour once it is fast
    // Auto: the level of the next piece follows the link (up when it got better, down when worse); the light stream comes in 60 s pieces
    const lv = this._lvFor(), cp = this._pbCur, hdR = cp?.live ? (fccBw() ?? 0) / (FCC_LV.hd * 1000) : null;
    const cur = endW - (this._pb?.t0 ?? endW), r = hdR ?? (this._pbR || 1), len = lv === 'abr' ? 3600 : lv !== 'hd' ? 60 : !this.eng?.starter ? 3600 : r >= 1.5 && cur >= 10 / r + 2 ? 3600 : Math.max(4, Math.min(60, Math.floor(cur * r * 0.8)));
    const nx = { k, req, at: performance.now() };
    let pb = null; try { pb = await this.eng.playback(req, Math.min(Math.floor(now), req + len), null, lv); } catch (_) {}
    if (!pb || this._pbKey !== k || this._pbNext) { if (pb) this.eng.drop(pb); return; }
    const q = this.pbQ, off = Math.max(0, pb.offset || 0); q.muted = true; q.onpause = q.onended = q.ontimeupdate = null;
    q.onprogress = () => { const b = q.buffered; if (!nx.done && q.duration > 0 && b.length && b.end(b.length - 1) >= q.duration - 0.3) nx.done = performance.now(); };
    const Hls = pb.kind !== 'hls' || fccNativeHls(q) ? null : await loadHls().catch(() => null);
    if (this._pbKey !== k || this._pbNext) { this.eng.drop(pb); return; }
    let hls = null; if (Hls && Hls.isSupported()) { hls = new Hls(pb.live ? { ...FCC_HLS, startPosition: 0 } : FCC_HLS); hls.on(Hls.Events.FRAG_LOADING, (_, d) => { this._hdF = d.frag; }); hls.on(Hls.Events.FRAG_LOADED, (_, d) => { fccFragBw(d); this._slowHd(k, d.frag); });
      if (pb.live) hls.on(Hls.Events.LEVEL_LOADED, (_, d) => { if (d.details && !d.details.live) pb.fin = true; }); hls.loadSource(pb.url); hls.attachMedia(q); } else q.src = pb.url;
    q.onloadedmetadata = () => { if (!pb.live) fccFitMap(pb.map, q.duration); if (off > 0.5) q.currentTime = Math.min(off, Math.max(0, (q.duration || off) - 0.5)); else if (pb.live && q.currentTime > 1) q.currentTime = 0; };
    q.onplaying = () => q.pause(); q.play().catch(() => {});   // decode the first frames, then wait
    this._pbNext = Object.assign(nx, { pb, hls }); }
  // the piece being replaced: stays on screen (paused, its player attached) until the next one has a frame — then _pbOldDone clears it
  _pbHide(el, hls) { this._pbOldDone(); el.onended = el.ontimeupdate = el.onplaying = el.onloadedmetadata = el.onpause = el.onwaiting = el.onerror = el.onprogress = null; el.pause();
    el.classList.replace('pbv', 'pbold'); this._pbOld = { el, hls }; }
  _pbOldDone() { this.pbV?.classList.remove('pbnew'); const o = this._pbOld; if (!o) return; this._pbOld = null; o.hls?.destroy();
    o.el.removeAttribute('src'); o.el.load(); o.el.classList.replace('pbold', 'pbq'); }
  _pbDrop(n) { if (this._pbNext === n) this._pbNext = null; n?.hls?.destroy(); if (n?.pb && n.pb !== this._pbCur) this.eng?.drop(n.pb); const q = this.pbQ; q.onplaying = q.onloadedmetadata = q.onprogress = null; q.pause(); q.removeAttribute('src'); q.load(); }
  // sound follows what is on screen (like YouTube / UniFi Protect): the recording while one plays, else the live stream — never both;
  // the Document PiP window, when open, is the only one with sound (_dpUi)
  _audio(gesture) { if (this._dpw && !this._dpSilent) return;
    if (this._ffp && !this._dpSilent) { [this.subV, this.hdV, this.pbV].forEach(v => { if (v) v.muted = true; }); this._ffp.muted = this.muted; return; }   /* Firefox proxy PiP: sound from the window only */
    const pb = !!this._pb, clip = this.view?.classList.contains('on');
    [this.subV, this.hdV].forEach(v => { v.muted = this.muted || pb || clip; if (gesture && !v.muted) v.play().catch(() => {}); });
    if (this.pbV) { this.pbV.muted = this.muted || !pb || clip; if (gesture && !this.pbV.muted && this.pbV.src && this.pbV.paused && !this._pbUserPaused) this.pbV.play().catch(() => {}); }
    if (this.vv) this.vv.muted = this.muted || !clip; }
  _goLive(quiet) {
    this.shadowRoot.querySelector('.evc')?.classList.remove('on');
    this._pbKey = null; this._pbOldDone(); if (this._pbNext) this._pbDrop(this._pbNext); if (this._pbCur) { this.eng?.drop(this._pbCur); this._pbCur = null; } clearTimeout(this._stallT); this._pbHls?.destroy(); this._pbHls = null; const v = this.pbV; v.onended = v.ontimeupdate = v.onplaying = v.onloadedmetadata = null; v.removeAttribute('src'); v.load();
    const was = !!this._pb; this._pb = null; if (was) fccBusy(this, !!this.mode && this.mode !== 'tile'); this.box.classList.remove('pb', 'pbfz', 'pbdim'); this._tlHead(); this._audio();
    this._rate = 1; v.playbackRate = v.defaultPlaybackRate = 1; { const rb = this.shadowRoot.querySelector('[data-t=rate]'); if (rb) rb.textContent = '1×'; }   // back to live → playback speed resets to 1×
    if (was && !quiet) { this._start(); this._showUi(); } else if (was) { this._snapshot(false); this._startSub(); this.ui.classList.remove('on'); clearTimeout(this._uit); }   // quiet = closing: don't leave controls pinned
  }
  async _openMedia() { this.gal.classList.add('on'); this.ui.classList.remove('on'); await this._loadEvents(); }
  _closeMedia() { this._closeView(); this.gal.classList.remove('on'); }
  _closeView() { this._vvKey = null; this._vvHls?.destroy(); this._vvHls = null; this._vvDrop(); this.vv.onloadedmetadata = this.vv.onerror = null; this.vv.pause(); this.vv.removeAttribute('src'); this.vv.load(); this.vi.removeAttribute('src'); this.view.classList.remove('on');
    if (this._pausedLive) { this._pausedLive = false; this._start(); } }
  async _loadEvents() {
    const g = this.grid, msg = t => { g.innerHTML = ''; const m = document.createElement('div'); m.className = 'msg'; m.textContent = t; g.appendChild(m); };
    msg(T('loading'));
    if (!this._hass) return msg(T('noHass'));
    try {
      const bad = await this.eng.check(); if (bad) return msg(bad);
      const ev = await this.eng.events(this.c.media_limit || 60), kn = this._subKnown();
      if (!ev.length) return msg(T('none'));
      g.innerHTML = '';
      for (const e of ev) {
        const d = new Date(e.start * 1000), today = new Date().toDateString() === d.toDateString();
        const tm = (today ? '' : fullDate(d.getTime() / 1000) + ' ') + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const lab = String(e.sub || e.label || ''), L = (kn(e) ? T('k_known') + ' · ' : '') + lab.charAt(0).toUpperCase() + lab.slice(1);
        const it = document.createElement('div'); it.className = 'it ' + String(e.label || '').split(' ')[0].replace(/[^\w-]/g, '');   // recorder text never goes in as HTML
        const img = document.createElement('img'); img.loading = 'lazy';
        if (e.thumb) this.eng.media(e, 'thumb').then(m => { if (m) img.src = m.url; }).catch(() => {}); else it.classList.add('nothumb');
        const cap = document.createElement('div'); cap.className = 'cap'; const s1 = document.createElement('span'), s2 = document.createElement('span');
        s1.textContent = L; s2.textContent = tm; cap.append(s1, s2); it.append(img, cap);
        it.addEventListener('click', ev2 => { ev2.stopPropagation(); this._play(e, `${L} · ${tm}`); });
        g.appendChild(it);
      }
    } catch (err) { msg(`${T('error')}: ${err.message || err.code || err}`); }
  }
  _vvDrop() { const p = this._vvPb; this._vvPb = null; if (p) this.eng?.drop(p); }   // the server stops encoding the event
  // an event of the gallery as the light stream: SD chosen, or Auto on a mobile / measured slow link (the clip is the original, several MB).
  // null = play the original clip
  async _evLight(e) {
    const m = this._qMode(), sure = fccBwSure(); if (!e.clip || !this.eng?.abr || !(m === 'sd' || (m === 'auto' && (fccCellular() || (sure && sure < FCC_LV.hd * 1500))))) return null;
    const now = Date.now() / 1000 - 1, t = +e.start - (this.eng.serial ? 0 : 2), end = Math.min(now, (e.end > e.start ? +e.end : now) + 3);
    try { if (!await this.eng.tcLevels()) return null;
      const pb = await this.eng.playback(t, Math.min(end, t + 3600), null, 'abr'); if (pb && pb.lv !== 'hd') return pb; if (pb) this.eng.drop(pb); } catch (x) { console.warn('fast-camera-card: light stream of an event failed, original clip', x); }
    return null; }
  async _play(e, title, orig) {
    this.view.querySelector('.t').textContent = title; this.view.classList.add('on');
    this._stopAll(); this._pausedLive = true;           // free the live connection while a clip is playing
    const k = this._vvKey = {}, v = this.vv; this._vvHls?.destroy(); this._vvHls = null; this._vvDrop(); v.onloadedmetadata = v.onerror = null;
    const pb = orig ? null : await this._evLight(e); if (this._vvKey !== k) { if (pb) this.eng?.drop(pb); return; }
    if (pb) { this._vvPb = pb; this.vi.style.display = 'none'; v.style.display = ''; v.muted = this.muted;
      const off = Math.max(0, pb.offset || 0), fail = why => { if (this._vvKey !== k) return; console.warn(`fast-camera-card: light stream of an event: ${why}, original clip`); this._play(e, title, true); };
      const Hls = pb.kind !== 'hls' || fccNativeHls(v) ? null : await loadHls().catch(() => null); if (this._vvKey !== k) return;
      if (Hls && Hls.isSupported()) { const lo = (pb.levels || []).filter(x => x !== 'hd'), i = Math.max(0, lo.indexOf(fccBwSure() == null ? lo[0] : fccLvPick(this._qMode() === 'sd' ? 'sd' : 'auto', lo)));   // one level for the whole event: a step up would start the encoder again
        const hls = this._vvHls = new Hls({ ...FCC_HLS, startLevel: i, startPosition: off }); hls.on(Hls.Events.MANIFEST_PARSED, () => { hls.autoLevelCapping = i; });   // (hls.js clears a cap that is set before)
        hls.on(Hls.Events.FRAG_LOADED, (_, d) => fccFragBw(d)); hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail('hls.js ' + d.details); }); hls.loadSource(pb.url); hls.attachMedia(v); }
      else { v.onerror = () => fail('media ' + (v.error?.code || '')); v.onloadedmetadata = () => { if (off > 0.5) v.currentTime = Math.min(off, Math.max(0, (v.duration || off) - 0.5)); }; v.src = pb.url; }
      v.play().catch(() => {}); return; }
    const m = await this.eng.media(e, e.clip ? 'clip' : 'snapshot').catch(() => null); if (!m || this._vvKey !== k) return;
    if (e.clip) { this.vi.style.display = 'none'; this.vv.style.display = ''; this.vv.muted = this.muted;
      const Hls = m.kind === 'hls' && !this.vv.canPlayType('application/vnd.apple.mpegurl') ? await loadHls().catch(() => null) : null;
      if (this._vvKey !== k) return; this._vvHls?.destroy(); this._vvHls = null;
      if (Hls && Hls.isSupported()) { this._vvHls = new Hls(); this._vvHls.loadSource(m.url); this._vvHls.attachMedia(this.vv); } else this.vv.src = m.url;
      this.vv.play().catch(() => {}); }
    else { this.vv.style.display = 'none'; this.vi.style.display = ''; this.vi.src = m.url; }
  }
  // PTZ buttons: `ptz` (pan/tilt arrows) and `ptz_zoom` (optical zoom ±): auto = what the engine reports, true / false = force (never beyond engine caps).
  // Note: some cameras report pan/tilt over ONVIF without having motors (e.g. Reolink RLC-511WA) — set `ptz: false` for those.
  async _ptzCaps() {
    const c = this.c, b = this.box, set = (pt, zm) => { b.classList.toggle('noptz', !pt); b.classList.toggle('nozoom', !zm); };
    const want = v => v === true || v === 'true' ? true : v === false || v === 'false' ? false : null;
    const can = this.eng?.caps.ptz || { pt: false, zoom: false };   // what the engine can ever do — `true` can't add buttons that do nothing
    let pt = want(c.ptz), zm = want(c.ptz_zoom); set(!!pt && can.pt, !!zm && can.zoom);
    if (pt !== null && zm !== null) return;
    const eng = this.eng; let f = { pt: false, zoom: false }; try { f = await eng.ptzCaps(); } catch (_) {}
    if (this.eng !== eng) return; set((pt ?? f.pt) && can.pt, (zm ?? f.zoom) && can.zoom);
  }
  _ptz(action, argument) {   // only the engine's own service (frigate.ptz / the camera's Reolink zoom) — never an arbitrary one
    if (!this._hass || !this.c.entity || !this.eng) return;
    Promise.resolve(this.eng.ptz(action, argument)).catch(e => console.warn('ptz', e));
  }

  _apply() { const z = this.z; this.stage.style.transform = `translate(${z.x}px,${z.y}px) scale(${z.s})`;
    (this._zb ||= [...this.shadowRoot.querySelectorAll('.mz:not(.mq) [data-a]')]).forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.a.slice(1) - z.s) < 0.05)); }
  // contain modes (full / zoom) letterbox the picture: clamp to the picture itself, centre it while it is smaller than the box
  _clamp(z = this.z) { const w = this.box.clientWidth, h = this.mode === 'exp' || this.mode === 'zoom' ? this.box.clientHeight - this._pnl() : this.box.clientHeight;
    if (this.mode !== 'full' && this.mode !== 'zoom') { if (z.s < 1) { z.x = (w - w * z.s) / 2; z.y = (h - h * z.s) / 2; return; }   // pinched below 1× (rubber band): centred
      z.x = Math.min(0, Math.max(w - w * z.s, z.x)); z.y = Math.min(0, Math.max(h - h * z.s, z.y)); return; }
    const ar = this._ar(4 / 3);
    const cw = Math.min(w, h * ar), ch = cw / ar, ox = (w - cw) / 2, oy = (h - ch) / 2;
    const fit = (pos, o, c, size) => c * z.s <= size ? (size - c * z.s) / 2 - o * z.s : Math.min(-o * z.s, Math.max(size - (o + c) * z.s, pos));
    z.x = fit(z.x, ox, cw, w); z.y = fit(z.y, oy, ch, h); }
  // pinch popup = a player over the page, like the Reolink app: the whole width on a phone, most of the screen elsewhere; the picture is
  // letterboxed in it at 1× and zooming in fills the black bands (above / below on a phone) before it crops
  // aspect of the picture on screen: the playing video (recording / HD / sub), else the snapshot
  _ar(dflt) { const v = [this._pb ? this.pbV : null, this.hd?.live ? this.hdV : null, this.sub?.live ? this.subV : null, this.hdV, this.subV].find(x => x?.videoWidth && x.videoHeight);
    if (v) return this._arL = v.videoWidth / v.videoHeight;
    return this._arL || (this.img.naturalWidth ? this.img.naturalWidth / this.img.naturalHeight : dflt); }   // between two streams (a reconnect): the last video's shape — the still may be older
  // the panel's height depends on the window's width (its buttons wrap to a second row below 820 px) and the window's size on the panel's height:
  // settle both at once. Waiting for the ResizeObserver showed the still picture between black side bands until it reported the new row
  _zoomBox() { for (let i = 0; i < 4; i++) { this._zoomFit(); if (!this._tlhUpd()) return; } }
  // take the panel's real height now; true = it has changed
  _tlhUpd() { const h = this.shadowRoot.querySelector('.tl').offsetHeight, was = parseFloat(this.box.style.getPropertyValue('--tlh'));
    if (!h || Math.abs(was - h) <= 1) return false;
    this.box.style.setProperty('--tlh', h + 'px'); return true; }
  _zoomFit() { const vv = window.visualViewport, vw = vv?.width || innerWidth, vh = vv?.height || innerHeight, pn = this._pnl();
    const ar = this._zAr = this._ar(16 / 9);
    // phone: the whole screen, like the Reolink player; desktop / tablet: a window over the page as big as the screen allows (32 px margins) at the picture's aspect
    // desktop: the buttons sit in a strip above the picture (never over the camera's own name / clock stamp), ✕ at the strip's right end (Material 3 windowed dialog)
    const phone = vw <= 600 && vh > vw || this._lowLand(), hd = phone ? 0 : 52, sa = getComputedStyle(this.shadowRoot.querySelector('.sa')), m = s => Math.max(32, (parseFloat(sa['padding' + s]) || 0) + 8);   // margins: 32 px, more where a system bar is wider
    const mt = m('Top'), ml = m('Left'), aw = vw - ml - m('Right'), ah = vh - mt - m('Bottom');
    const W = Math.round(phone ? vw : Math.min(aw, (ah - pn - hd) * ar)), H = Math.round(phone ? vh : W / ar + pn), L = phone ? 0 : Math.round(ml + (aw - W) / 2), T0 = phone ? 0 : Math.round(mt + (ah - H - hd) / 2) + hd;
    this.box.classList.toggle('zpc', !phone);
    Object.assign(this.box.style, { left: L + 'px', top: T0 + 'px', width: W + 'px', height: H + 'px' });
    this.box.style.setProperty('--zl', L + 'px'); this.box.style.setProperty('--zt', T0 + 'px'); this.box.style.setProperty('--zw', W + 'px'); }
  _zoomTo(s, cx, cy, soft) { const w = this.box.clientWidth, h = this.mode === 'exp' || this.mode === 'zoom' ? this.box.clientHeight - this._pnl() : this.box.clientHeight, z = this.z;
    cx ??= w / 2; cy ??= h / 2; const k = s / z.s; z.x = cx - (cx - z.x) * k; z.y = cy - (cy - z.y) * k; z.s = s;
    if (soft) this._soft(); else this._clamp(); this._apply(); }   // soft: rubber band
  // rubber band: past an edge the picture follows the finger at 30 % (springs back on release — _settle)
  _soft() { const h = { ...this.z }; this._clamp(h); this.z.x = h.x + (this.z.x - h.x) * 0.3; this.z.y = h.y + (this.z.y - h.y) * 0.3; }
  _stopAnim() { cancelAnimationFrame(this._zAf); this._zAf = 0; }
  // animate the zoom to z1 (ease-out); used for the spring-back and the double-tap reset
  _animTo(z1, ms = 220, done) { this._stopAnim(); const z0 = { ...this.z }, t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3), s = z0.s + (z1.s - z0.s) * e;
      this.z = { s, x: z0.x + (z1.x - z0.x) * e, y: z0.y + (z1.y - z0.y) * e };
      this._apply();
      if (k < 1) this._zAf = requestAnimationFrame(step); else { this._zAf = 0; this._clamp(); this._apply(); done?.(); } };
    this._zAf = requestAnimationFrame(step); }
  // after a gesture: scale back into 1…8 (around the box centre) and the picture back inside its edges
  _settle(ms) { const z = { ...this.z }, w = this.box.clientWidth, h = this.box.clientHeight - (this.mode === 'exp' || this.mode === 'zoom' ? this._pnl() : 0), s = Math.min(8, Math.max(1, z.s));
    if (s !== z.s) { const k = s / z.s; z.x = w / 2 - (w / 2 - z.x) * k; z.y = h / 2 - (h / 2 - z.y) * k; z.s = s; }
    this._clamp(z); if (Math.abs(z.x - this.z.x) + Math.abs(z.y - this.z.y) + Math.abs(z.s - this.z.s) < 0.5) { this.z = z; this._apply(); return; }
    this._animTo(z, ms); }
  // one-finger pan let go with speed: the picture glides on and slows down (≈ phone galleries), stops at the edges
  _fling(vx, vy) { this._stopAnim(); let t0 = performance.now();
    const step = t => { const dt = Math.min(40, t - t0); t0 = t; const f = Math.pow(0.95, dt / 16);
      vx *= f; vy *= f; const z = this.z; z.x += vx * dt; z.y += vy * dt; const h = { ...z }; this._clamp(h);
      if (h.x !== z.x) vx = 0; if (h.y !== z.y) vy = 0; this.z = h; this._apply();
      if (Math.hypot(vx, vy) > 0.02) this._zAf = requestAnimationFrame(step); else { this._zAf = 0; } };
    this._zAf = requestAnimationFrame(step); }
  _toggleUi() { if (this.ui.classList.contains('on')) { clearTimeout(this._uit); this.ui.classList.remove('on'); } else this._showUi(); }
  // controls auto-hide after ui_timeout seconds (default 6, 0 = never); a thin line on top shows the countdown
  _showUi(hold) { this.ui.classList.add('on'); clearTimeout(this._uit); this._ozTone();
    const ms = (this.c.ui_timeout ?? 6) * 1000, t = this.shadowRoot.querySelector('.tmr');
    t.style.animation = 'none'; void t.offsetWidth;
    if (hold || !ms) { t.style.width = '0'; return; }
    t.style.animation = `fcc-tmr ${ms}ms linear forwards`;
    this._uit = setTimeout(() => this.ui.classList.remove('on'), ms); }
  _gestures() {
    const pts = new Map(); let start = null, lastTap = 0, moved = false, pan = false, trail = [];
    const box = this.box;
    // pointer positions are kept in client coords: the box itself moves/grows when the zoom view opens mid-gesture
    const P = e => ({ x: e.clientX, y: e.clientY });
    const L = p => { const r = box.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top }; };
    const mid = l => ({ x: (l[0].x + l[1].x) / 2, y: (l[0].y + l[1].y) / 2 });
    const tile = () => (this.mode || 'tile') === 'tile';
    const rebase = () => { start = { z: { ...this.z }, pts: new Map([...pts].map(([k, v]) => [k, { ...v }])) }; trail = []; };
    box.addEventListener('pointerdown', e => { this._ptype = e.pointerType; if (e.target.closest && e.target.closest('button')) return;
      this._stopAnim(); box.setPointerCapture(e.pointerId); pts.set(e.pointerId, P(e)); moved = false; pan = false; rebase(); });
    box.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, P(e));
      const a = [...start.pts.values()], b = [...pts.values()];
      if (b.length >= 2 && a.length >= 2) { moved = true; pan = false;
        const d0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), d1 = Math.hypot(b[0].x - b[1].x, b[0].y - b[1].y);
        // pinch-out on a tile: open the zoom view (all available height, HD starts loading) and keep zooming from there
        // the pinch that opens the popup only opens it: the whole frame at 1×; zooming starts with the next pinch
        if (tile()) { if (d1 / d0 > 1.1 && this.c.pinch_popup) { this._histLift = true; this._setMode('zoom'); this._histLift = false; this._zOpen = true; rebase(); } return; }   // no zoom on the tile itself
        if (this._zOpen) return;
        // the picture stays under the fingers: the point between them at the start follows the point between them now,
        // so moving both fingers pans while they pinch (Reolink / phone galleries). Past 8× / under 1× it gives like rubber.
        const c0 = L(mid(a)), c1 = L(mid(b)); let sc = start.z.s * d1 / d0;
        if (sc < 1) sc = Math.max(0.5, 1 - (1 - sc) * 0.4);
        if (sc > 8) sc = 8 * Math.pow(sc / 8, 0.15);   // past 8×: grows ever slower
        this.z = { ...start.z, x: start.z.x + c1.x - c0.x, y: start.z.y + c1.y - c0.y }; this._zoomTo(sc, c1.x, c1.y, true);
      } else if (b.length === 1) { const dx = b[0].x - a[0].x, dy = b[0].y - a[0].y;
        if (Math.abs(dx) + Math.abs(dy) > 10) moved = true;   // a drag is not a tap
        if (this.z.s > 1.01) { if (Math.abs(dx) + Math.abs(dy) > 4) moved = pan = true;
          this.z.x = start.z.x + dx; this.z.y = start.z.y + dy; this._soft(); this._apply();
          const t = performance.now(); trail.push({ t, x: b[0].x, y: b[0].y }); while (trail.length > 2 && t - trail[0].t > 100) trail.shift(); } } });
    const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (!pts.size && this._zOpen) { this._zOpen = false; rebase(); return; } const wasPan = pan && pts.size === 0, tr = trail; rebase();
      if (pts.size === 0 && moved) { const f = tr[0], l = tr[tr.length - 1], dt = l && f ? l.t - f.t : 0;
        const vx = dt > 0 ? (l.x - f.x) / dt : 0, vy = dt > 0 ? (l.y - f.y) / dt : 0, h = { ...this.z }; this._clamp(h);
        const inside = Math.abs(h.x - this.z.x) + Math.abs(h.y - this.z.y) < 0.5 && this.z.s >= 1 && this.z.s <= 8;
        if (wasPan && inside && Math.hypot(vx, vy) > 0.3 && performance.now() - l.t < 80) this._fling(vx, vy); else this._settle();
        return; }
      if (pts.size === 0 && !moved && e.pointerType === 'mouse') { this._toggleUi(); return; }
      if (pts.size === 0 && !moved) { const now = Date.now();
        if (now - lastTap < 350) { this._dblTap(); lastTap = 0; } else { lastTap = now; this._toggleUi(); } } };
    box.addEventListener('dblclick', e => { if (this._ptype && this._ptype !== 'mouse') return; if (e.target.closest && e.target.closest('button')) return; this._dblTap(); });
    // tile is touch-action:pan-y so one finger scrolls the page. A second finger must not let the browser start a scroll
    // (that would cancel the pinch): with 2+ touches the touch events are taken here.
    const two = e => { if (e.touches.length >= 2 && e.cancelable) e.preventDefault(); };
    box.addEventListener('touchstart', two, { passive: false }); box.addEventListener('touchmove', two, { passive: false });
    box.addEventListener('pointerup', up);
    // pointercancel = the browser took the gesture (page scroll over a tile): forget the finger, never treat it as a tap
    box.addEventListener('pointercancel', e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); moved = true; if (!pts.size) this._zOpen = false; rebase(); if (!pts.size) this._settle(); });
    // wheel: trackpad pinch / Ctrl+wheel zooms smoothly (scale follows the gesture, not a fixed step per event — a trackpad
    // fires dozens of events per pinch). On a tile a plain wheel scrolls the page; only a pinch opens the zoom view.
    box.addEventListener('wheel', e => {
      const pinch = e.ctrlKey, onTile = tile();
      if (onTile && (!pinch || !this.c.pinch_popup)) return;
      e.preventDefault(); this._stopAnim();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      if (onTile) { if (dy < 0) { this._histLift = true; this._setMode('zoom'); this._histLift = false; this._wGate = true; clearTimeout(this._wgT); this._wgT = setTimeout(() => this._wGate = false, 300); } return; }
      if (this._wGate) { clearTimeout(this._wgT); this._wgT = setTimeout(() => this._wGate = false, 300); return; }   // the rest of the gesture that opened the popup
      const s = Math.min(8, Math.max(1, this.z.s * Math.exp(-dy * (pinch ? 0.01 : 0.002))));
      const p = L(P(e)); this._zoomTo(s, p.x, p.y); }, { passive: false });
  }
}
// visual editor (ha-form): every option, grouped; empty sd / hd show what the card picks automatically
class FastCameraCardEditor extends HTMLElement {
  setConfig(c) { this._c = { ...c }; this._render(); }
  set hass(h) { this._hass = h; this._render(); }
  _render() {
    if (!this._hass || !this._c) return;
    if (!this._f) { this._f = document.createElement('ha-form'); this.appendChild(this._f);
      this._f.computeLabel = x => x.title || T('ed_' + x.name);
      this._f.computeHelper = x => { if (x.name === 'known_sub_labels') return T('edh_known_sub_labels'); if (x.name === 'backend') { const a = fccAuto(this._hass, { ...this._c, backend: 'auto' }); return this._c.entity ? T('edh_backend_auto') + T('o_' + a.engine) : undefined; }
        if (x.name !== 'sd' && x.name !== 'hd') return undefined;
        const a = fccAuto(this._hass, { ...this._c, entity: this._c.entity || (this._c.camera && `camera.${this._c.camera}`) }), auto = x.name === 'sd' ? a.autoSd : a.autoHd, v = a[x.name];
        return T('edh_' + x.name) + (auto && v ? ` · ${T('auto_is')}${v}` : ''); };
      this._f.addEventListener('value-changed', e => this._changed(e.detail.value)); }
    const sel = (...o) => ({ select: { mode: 'dropdown', options: o.map(([value, label]) => ({ value, label })) } });
    const tri = sel(['auto', T('o_auto')], ['on', T('o_on')], ['off', T('o_off')]), tr = sel(['auto', 'Auto'], ['webrtc', 'WebRTC'], ['mse', 'MSE'], ['hls', 'HLS']), trs = sel(['auto', 'Auto'], ['webrtc', 'WebRTC'], ['mse', 'MSE'], ['hls', 'HLS'], ['light', 'Light (HA, 540p)']);
    const bool = { boolean: {} }, num = (min, max, step = 1) => ({ number: { min, max, step, mode: 'box' } }), txt = { text: {} };
    const sec = (title, schema, expanded) => ({ type: 'expandable', name: '', flatten: true, title: T(title), expanded, schema });
    const engN = this._engine(), fr = engN !== 'ha', can = (() => { try { return new FCC_ENGINES[engN]({ c: {} }).caps; } catch (_) { return { ptz: { pt: true, zoom: true } }; } })();
    this._f.schema = [
      { name: 'entity', selector: { entity: { domain: 'camera' } } },
      { name: 'backend', selector: sel(['auto', T('o_auto')], ['frigate', T('o_frigate')], ['reolink', T('o_reolink')], ['ha', T('o_ha')]) },
      { name: 'title', selector: txt },
      sec('sec_video', [
        { name: 'sd', selector: txt }, { name: 'hd', selector: txt }, { name: 'mid', selector: txt },
        { name: 'quality', selector: sel(['auto', T('qauto')], ['hd', T('qorig')], ['720', '720p'], ['sd', 'SD']) },
        { name: 'slow_link', selector: bool }, { name: 'snapshot', selector: bool }, { name: 'snapshot_height', selector: num(0, 2160, 10) },
        { type: 'grid', name: '', schema: [{ name: 'sd_mode', selector: trs }, { name: 'hd_mode', selector: tr }] }], true),
      // recorder options, in one place — stored as the `nvr:` block
      { type: 'expandable', name: 'nvr', title: T(fr ? 'sec_frigate' : 'sec_frigate_off'), expanded: fr, schema: [
        { name: 'timeline', selector: bool, disabled: !fr },
        { name: 'timeline_window', disabled: !fr, selector: sel(['600', '10 ' + T('um')], ['3600', '1 ' + T('uh')], ['21600', '6 ' + T('uh')], ['86400', '24 ' + T('uh')]) },
        { name: 'archive_days', selector: num(0, 365), disabled: !fr },
        { name: 'events', selector: bool, disabled: !fr }, { name: 'media_limit', selector: num(10, 500, 10), disabled: !fr },
        { name: 'known_sub_labels', selector: txt, disabled: !fr },
        { type: 'grid', name: '', schema: [{ name: 'ptz', selector: tri, disabled: !can.ptz.pt }, { name: 'ptz_zoom', selector: tri, disabled: !can.ptz.zoom }] },
        { name: 'instance', selector: txt, disabled: engN !== 'frigate' }] },
      sec('sec_show', Object.keys(FCC_SHOW).filter(k => k !== 'show_timeline' && k !== 'show_events').map(name => ({ name, selector: bool }))),
      sec('sec_controls', [
        { name: 'double_tap', selector: sel(['expand', T('o_expand')], ['fullscreen', T('o_fullscreen')], ['none', T('o_none')]) },
        { name: 'pinch_popup', selector: bool }, { name: 'rotate_fullscreen', selector: bool }, { name: 'muted', selector: bool }, { name: 'ui_timeout', selector: num(0, 120) }]),
      sec('sec_advanced', [{ name: 'hide_grace', selector: num(0, 60, 0.5) }, { name: 'offline_after', selector: num(3, 60) }, { name: 'url', selector: txt }])];
    const t = v => v === true || v === 'true' ? 'on' : v === false || v === 'false' ? 'off' : 'auto', c = this._c;
    this._f.hass = this._hh();
    const full = { ...FCC_DEFAULTS, ...c }, ob = fccBlock(c); if (c.timeline === false && c.show_timeline == null) full.show_timeline = false; if (c.events === false && c.show_events == null) full.show_events = false; if (ob) for (const [k, flat] of Object.entries(FCC_NVR)) if (ob[k] !== undefined) full[flat] = ob[k];
    const frig = {}; for (const [k, flat] of Object.entries(FCC_NVR)) frig[k] = full[flat];
    Object.assign(frig, { ptz: t(frig.ptz), ptz_zoom: t(frig.ptz_zoom), timeline_window: String(frig.timeline_window ?? FCC_DEFAULTS.timeline_window), instance: frig.instance || '', known_sub_labels: Array.isArray(frig.known_sub_labels) ? fccSubList(frig.known_sub_labels).join(', ') : String(frig.known_sub_labels || '') });
    this._f.data = { ...full, backend: this._backend(), nvr: frig };
    this._ctlEditor();
  }
  // ───── buttons (`controls:`): one block per item under the form — preset / entity picked from what was found, slider, confirm, place ─────
  // the dropdowns list every entity of the right type: the camera's own device first, then its area, then the rest; empty = no button
  _ctlEditor() {
    const h = this._hass, c = this._c, cam = c.entity || (c.camera && `camera.${c.camera}`);
    if (!this._cw) { this._cw = document.createElement('div'); this._cw.className = 'fcc-ctls'; this.appendChild(this._cw);
      const st = document.createElement('style'); st.textContent = `.fcc-ctls{margin-top:16px}.fcc-ctls h3{margin:0 0 4px;font:500 16px var(--ha-font-family-body,Roboto,sans-serif)}
        .fcc-ctls .hint{color:var(--secondary-text-color);font-size:13px;margin-bottom:8px}
        .fcc-ctls .it{border:1px solid var(--divider-color,#8884);border-radius:12px;padding:8px 12px 12px;margin-bottom:10px}
        .fcc-ctls .hd{display:flex;align-items:center;gap:10px;margin-bottom:4px;font-weight:500}.fcc-ctls .hd .t{flex:1}
        .fcc-ctls .hd button{border:0;background:transparent;color:var(--secondary-text-color);width:36px;height:36px;border-radius:18px;cursor:pointer;display:flex;align-items:center;justify-content:center}
        .fcc-ctls .hd button:hover{background:var(--secondary-background-color,#8882)}.fcc-ctls .hd button[disabled]{opacity:.3;cursor:default}`;
      this._cw.appendChild(st); this._cwh = document.createElement('div'); this._cwh.innerHTML = `<h3>${T('sec_buttons')}</h3><div class="hint">${T('edh_buttons')}</div>`; this._cw.appendChild(this._cwh);
      this._cwl = document.createElement('div'); this._cw.appendChild(this._cwl);
      this._cwa = document.createElement('ha-form'); this._cw.appendChild(this._cwa); this._cwa.computeLabel = () => T('add');
      this._cwa.addEventListener('value-changed', e => { const p = e.detail.value?.add; if (!p) return;
        const it = p === 'entity' ? { entity: '' } : { preset: p, ...(p === 'talk' ? { source: 'card' } : { entity: (fccCandidates(h, cam, FCC_PRESETS[p].domains, FCC_PRESETS[p].prefer)[0] || {}).id || '' }), ...(p === 'light' ? { level: 'self' } : {}) };
        this._ctlCommit([...this._ctlList(), it]); }); }
    this._cwa.hass = this._hh(); this._cwa.data = { add: '' };
    this._cwa.schema = [{ name: 'add', selector: { select: { mode: 'dropdown', options: [['light', T('light')], ['siren', T('siren')], ['talk', T('p_talk')], ['entity', T('p_entity')]].map(([value, label]) => ({ value, label })) } } }];
    const list = this._ctlList(), forms = this._cwl.children;
    while (forms.length > list.length) this._cwl.lastChild.remove();
    while (forms.length < list.length) { const d = document.createElement('div'); d.className = 'it';
      d.innerHTML = '<div class="hd"><ha-icon></ha-icon><span class="t"></span><button data-m="-1"><ha-icon icon="mdi:arrow-up"></ha-icon></button><button data-m="1"><ha-icon icon="mdi:arrow-down"></ha-icon></button><button data-m="x"><ha-icon icon="mdi:delete-outline"></ha-icon></button></div>';
      const f = document.createElement('ha-form'); d.appendChild(f); this._cwl.appendChild(d);
      f.computeLabel = x => T('ed_c_' + x.name); f.computeHelper = x => x.name === 'level' ? T('edh_c_level') : x.name === 'source' ? T('edh_talk') : undefined;
      d.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { const i = [...this._cwl.children].indexOf(d), l = this._ctlList(), m = b.dataset.m;
        if (m === 'x') l.splice(i, 1); else { const j = i + +m; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; } this._ctlCommit(l); }));
      f.addEventListener('value-changed', e => { const i = [...this._cwl.children].indexOf(d), l = this._ctlList(); l[i] = this._ctlClean({ ...(l[i].preset ? { preset: l[i].preset } : {}), ...e.detail.value }); this._ctlCommit(l); }); }
    const sel = (opts, custom) => ({ select: { mode: 'dropdown', custom_value: !!custom, options: opts.map(([value, label]) => ({ value, label })) } });
    const grp = x => x.g === 0 ? ' · ' + T('g_cam') : x.g === 1 && x.area ? ' · ' + (h.areas?.[x.area]?.name || x.area) : '';
    const cands = (doms, pref) => fccCandidates(h, cam, doms, pref).map(x => [x.id, `${x.name} (${x.id})${grp(x)}`]);
    const none = ['', T('o_none_sel')];
    list.forEach((it, i) => { const d = forms[i], f = d.querySelector('ha-form'), P = FCC_PRESETS[it.preset];
      const ent = it.entity || '', dom = ent.split('.')[0], A = FCC_DOMAINS[dom], st = h.states[ent];
      d.querySelector('.hd ha-icon').setAttribute('icon', it.icon || P?.icon || st?.attributes?.icon || A?.icon || 'mdi:gesture-tap-button');
      d.querySelector('.t').textContent = it.preset === 'talk' ? T('p_talk') : P ? T(it.preset) : (it.name || st?.attributes?.friendly_name || T('p_entity'));
      d.querySelector('[data-m="-1"]').disabled = i === 0; d.querySelector('[data-m="1"]').disabled = i === list.length - 1;
      const lvOpts = (self, pref) => [none, ...(self ? [['self', T('o_self')]] : []), ...cands(FCC_LEVEL_DOMAINS, pref)];
      const place = { name: 'place', selector: sel([['bar', T('o_bar')], ['menu', T('o_menu')]]) };
      const cf = { name: 'confirm', selector: sel([['no', T('o_no')], ['yes', T('o_yes')], ['on', T('o_cf_on')]]) };
      let schema;
      if (it.preset === 'talk') {
        const src = [['card', T('o_card')], ...cands(['camera']).filter(([id]) => id !== cam), ['stream', T('o_stream')]];
        const isStream = it.source === 'stream' || (it.source && !src.some(([v]) => v === it.source));
        schema = [{ name: 'source', selector: sel(src) }, ...(isStream ? [{ name: 'stream', selector: { text: {} } }] : []), { name: 'level', selector: sel(lvOpts(false, P.lprefer)) }];
      } else if (P) {
        const e = [none, ...cands(P.domains, P.prefer)]; if (ent && !e.some(([v]) => v === ent)) e.push([ent, ent]);
        schema = [{ name: 'entity', selector: sel(e) }, { name: 'level', selector: sel(lvOpts(!!A?.lvl, P.lprefer)) },
          ...(it.preset === 'light' && it.level === 'self' ? [{ name: 'level_from', selector: sel([none, ...cands(['number', 'input_number'], /bright/)]) }] : []),
          cf, ...(it.preset === 'siren' ? [{ name: 'duration', selector: { number: { min: 0, max: 600, step: 1, mode: 'box' } } }] : []), place];
      } else {
        const e = [none, ...cands(Object.keys(FCC_DOMAINS))]; if (ent && !e.some(([v]) => v === ent)) e.push([ent, ent]);
        schema = [{ name: 'entity', selector: sel(e) }, { name: 'name', selector: { text: {} } }, { name: 'icon', selector: { icon: {} } },
          { name: 'action', selector: sel([['', T('o_act_def')], ['toggle', T('o_toggle')], ['on', T('o_aon')], ['press', T('o_press')], ['hold', T('o_hold')]]) },
          ...(A?.lvl || it.level ? [{ name: 'level', selector: sel(lvOpts(!!A?.lvl)) }] : [{ name: 'level', selector: sel(lvOpts(false)) }]),
          cf, { name: 'duration', selector: { number: { min: 0, max: 3600, step: 1, mode: 'box' } } }, place];
      }
      f.hass = this._hh(); f.schema = schema;
      const cfv = it.confirm ?? P?.confirm ?? false;
      f.data = { ...it, entity: ent, level: it.level === true ? 'self' : it.level || '', level_from: it.level_from || '', place: it.place || 'bar', action: it.action || '', duration: it.duration || 0,
        confirm: cfv === true ? 'yes' : cfv === 'on' ? 'on' : 'no', source: it.source || '', stream: '' };
      if (it.preset === 'talk' && it.source && it.source !== 'card' && it.source !== 'stream' && !/^camera\./.test(it.source)) Object.assign(f.data, { source: 'stream', stream: it.source }); });
  }
  // ha-form and its selectors call hass.localize; outside HA's own edit dialog it can be missing — give them a fallback
  _hh() { const h = this._hass; if (typeof h?.localize === 'function') return h; if (this._hhSrc !== h) { this._hhSrc = h; this._hhv = { ...h, localize: (k, ...a) => '' }; } return this._hhv; }
  _ctlList() { const v = this._c.controls; return (Array.isArray(v) ? v : fccCtlItems(v).map(({ id, ...x }) => x)).map(x => typeof x === 'string' ? (x.includes('.') ? { entity: x } : { preset: x }) : { ...x }); }
  // only what differs from the defaults goes to YAML
  _ctlClean(x) { const P = FCC_PRESETS[x.preset], o = { ...x };
    o.confirm = o.confirm === 'yes' ? true : o.confirm === 'on' ? 'on' : o.confirm === 'no' ? false : o.confirm;
    if (o.confirm === (P?.confirm ?? false)) delete o.confirm;
    if (o.place === 'bar') delete o.place; if (!+o.duration) delete o.duration; else o.duration = +o.duration;
    for (const k of Object.keys(o)) if (o[k] === '' || o[k] == null) delete o[k];
    if (x.preset !== 'light' || o.level !== 'self') delete o.level_from;
    if (x.preset === 'talk') { delete o.entity; if (o.source === 'stream') o.source = (x.stream || '').trim() || 'stream'; } else delete o.source;
    delete o.stream;
    return o; }
  _ctlCommit(l) { this._c = { ...this._c, controls: l.map(x => this._ctlClean(x)) }; this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._c }, bubbles: true, composed: true })); this._render(); }
  // the engine the card will actually use (backend: auto resolved)
  _engine() { const c = this._c; if (!c.entity) return 'ha'; try { return fccAuto(this._hass, { ...c, backend: this._backend() }).engine; } catch (_) { return 'ha'; } }
  // the source shown and written: an explicit backend, else what the card would pick
  _backend() { const c = this._c; if (c.backend) return c.backend; if (!c.entity) return 'auto'; return fccAuto(this._hass, { ...c, backend: 'auto' }).engine; }
  _changed(v) {
    const b = x => x === 'on' ? true : x === 'off' ? false : 'auto', o = { ...this._c, ...v };
    // recorder options → one `nvr:` block with only what differs from the defaults
    const f = { ...(v.nvr || {}), ptz: b(v.nvr?.ptz), ptz_zoom: b(v.nvr?.ptz_zoom), timeline_window: +(v.nvr?.timeline_window ?? FCC_DEFAULTS.timeline_window) }, blk = {};
    if (!fccSubList(f.known_sub_labels).length) f.known_sub_labels = undefined;   // kept as typed ("a, b" — the card reads a string or a list); a comma mid-typing must survive the re-render
    for (const [k, flat] of Object.entries(FCC_NVR)) { delete o[flat]; const val = f[k];
      if (val === undefined || val === '' || val === null || (flat in FCC_DEFAULTS && val === FCC_DEFAULTS[flat])) continue; blk[k] = val; }
    if (typeof o.frigate !== 'string') delete o.frigate; delete o.nvr; delete o.timeline; delete o.events; if (Object.keys(blk).length) o.nvr = blk;
    for (const k of Object.keys(o)) if (k !== 'backend' && k !== 'nvr' && (o[k] === undefined || o[k] === '' || o[k] === null || (k in FCC_DEFAULTS && o[k] === FCC_DEFAULTS[k]))) delete o[k];   // YAML keeps only what differs from the defaults — backend is always written
    this._c = o; this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: o }, bubbles: true, composed: true }));
    this._render();
  }
}
/* Home Assistant's index.html loads its own code and this file at the same time, and its code then replaces the browser's element registry with its own (scoped registries).
   When this file comes first, HA does not find the card in the new one ("Custom element doesn't exist" until the page is reloaded) — so it registers once more as soon as HA is there. */
const fccDefine = () => { const R = window.customElements;
  if (!R.get('fast-camera-card-editor')) R.define('fast-camera-card-editor', FastCameraCardEditor);
  if (!R.get('fast-camera-card')) R.define('fast-camera-card', FastCameraCard);
  return R.get('fast-camera-card') === FastCameraCard; };
/* HACS / Marketplace has its own update entity for this repo, without the "Create backup" switch, and its page always opens that one.
   The update dialog of our own entity has the switch (custom_components/fast_camera/update.py) and installs through the same HACS entity — so open ours instead.
   Only the plain dialog: the entity's settings still open for the entity that was asked for. */
const fccUpdateDialog = (ev, hass) => { const d = ev.detail, id = d?.entityId, E = hass?.entities, S = hass?.states;
  if (!E || !S || !id?.startsWith?.('update.') || (d.view && d.view !== 'info')) return;
  if (!['hacs', 'marketplace'].includes(E[id]?.platform) || !/\/daimonkor\/fast-camera-card\//.test(S[id]?.attributes?.release_url || '')) return;
  const own = Object.keys(E).find(k => k.startsWith('update.') && E[k].platform === 'fast_camera' && S[k] && S[k].state !== 'unavailable' && (S[k].attributes.supported_features & 8));   // 8 = UpdateEntityFeature.BACKUP
  if (own) try { d.entityId = own; } catch (_) { /* a frozen detail: HACS's dialog opens as before */ } };
// loaded twice (the integration serves the card itself; an old dashboard resource may still point at another copy): the first one stays
if (!fccDefine()) console.info(`fast-camera-card ${FCC_VERSION}: another copy is already loaded — remove the old dashboard resource (the integration loads the card itself)`);
else { customElements.whenDefined('home-assistant').then(fccDefine);
window.addEventListener('hass-more-info', ev => fccUpdateDialog(ev, document.querySelector('home-assistant')?.hass), true);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'fast-camera-card', name: 'Fast Camera Card', description: 'Fast-loading camera card: instant snapshot → live sub-stream → HD on expand. Works with any camera entity, Frigate features built in.', preview: false }); }
console.info(`%c fast-camera-card ${FCC_VERSION} `, 'background:#03a9f4;color:#fff');
