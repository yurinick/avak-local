import { Notice, Setting } from "obsidian";
import { AVAK_HIGHLIGHT_COLORS } from "../../../constants/app.js";
import { LANGUAGE_LABELS, languageLabel, LANGUAGE_OPTIONS } from "../../../constants/languages.js";
import { applyAvakHighlightColorToDom } from "../../../sync/playback-highlighter.js";

export function renderAudioReviewTab(panel, t, fa) {
  new Setting(panel)
    .setName(fa ? "پخش‌کننده اختصاصی آواک برای صوت و فیلم‌های داخل متن (![[01.mp3]] / ![[01.mp4]])" : this.plugin.settings.uiLanguage === "ru" ? "Встроенный проигрыватель Avak для аудио и видео" : "Custom Avak player for embedded audio & video (![[01.mp3]] / ![[01.mp4]])")
    .setDesc(fa
      ? "پخش‌کننده پیش‌فرض ابسیدین را با پخش‌کننده مینیمال و تمام‌عرض آواک (شامل نوار سیک گسترده، درج سریع زمان در یادداشت، مرور صوتی، سرعت پخش و تمام‌صفحه) جایگزین می‌کند."
      : this.plugin.settings.uiLanguage === "ru" ? "Заменяет стандартный проигрыватель Obsidian на проигрыватель Avak с отметками времени и регулировкой скорости." : "Replaces Obsidian's default audio/video embeds with Avak's minimalist full-width player (wide seekbar, quick timestamp stamp, Audio Review, speed control & fullscreen).")
    .addToggle((toggle) =>
      toggle.setValue(this.plugin.settings.enableCustomAudioPlayer !== false).onChange(async (val) => {
        this.plugin.settings.enableCustomAudioPlayer = val;
        await this.plugin.saveSettings();
        this.plugin.syncEmbeddedAudioPlayerState?.();
      })
    );

  new Setting(panel)
    .setName(fa ? "درج دکمه‌های پخش زمان‌دار کنار متن" : this.plugin.settings.uiLanguage === "ru" ? "Вставлять кликабельные отметки времени" : "Insert clickable audio-sync timestamps")
    .setDesc(fa
      ? "درج نشانگر ساده و تمیز [01:20] بدون کد اضافه در متن؛ با کلیک روی آن پخش‌کننده مینی باز می‌شود و می‌توانید زمان‌ها را جلو/عقب ببرید یا یکجا حذف کنید."
      : this.plugin.settings.uiLanguage === "ru" ? "Вставляет отметки [01:20] для перехода к соответствующей позиции записи." : "Insert clean [01:20] markers (no URL clutter in text); click to jump in Avak's mini player, shift all times, or remove them in one click.")
    .addDropdown((dropdown) =>
      dropdown
        .addOption("auto", fa ? "هوشمند (در تبدیل فایل و ضبط جلسه با ذخیره صدا)" : this.plugin.settings.uiLanguage === "ru" ? "Авто (файлы и записи встреч)" : "Auto (file transcription & recorded meetings)")
        .addOption("always", fa ? "همیشه (در تمام حالت‌ها)" : this.plugin.settings.uiLanguage === "ru" ? "Всегда" : "Always")
        .addOption("off", fa ? "خاموش" : this.plugin.settings.uiLanguage === "ru" ? "Выключено" : "Off")
        .setValue(this.plugin.settings.timestampMode || "auto")
        .onChange(async (val) => {
          this.plugin.settings.timestampMode = val;
          await this.plugin.saveSettings();
        })
    );

  new Setting(panel)
    .setName(fa ? "فاصله زمانی برچسب‌ها" : this.plugin.settings.uiLanguage === "ru" ? "Интервал отметок времени" : "Timestamp interval")
    .setDesc(fa ? "هر چند ثانیه یک برچسب زمانی جدید در متن درج شود." : this.plugin.settings.uiLanguage === "ru" ? "Частота вставки новой отметки времени." : "How often to insert a new clickable timestamp marker.")
    .addDropdown((dropdown) =>
      dropdown
        .addOption("0", fa ? "ابتدای هر جمله / بخش" : this.plugin.settings.uiLanguage === "ru" ? "Каждая фраза" : "Every segment / sentence")
        .addOption("15", fa ? "هر ۱۵ ثانیه" : this.plugin.settings.uiLanguage === "ru" ? "Каждые 15 секунд" : "Every 15 seconds")
        .addOption("30", fa ? "هر ۳۰ ثانیه (پیشنهادی)" : this.plugin.settings.uiLanguage === "ru" ? "Каждые 30 секунд (рекомендуется)" : "Every 30 seconds (recommended)")
        .addOption("60", fa ? "هر ۱ دقیقه" : this.plugin.settings.uiLanguage === "ru" ? "Каждую минуту" : "Every 1 minute")
        .addOption("120", fa ? "هر ۲ دقیقه" : this.plugin.settings.uiLanguage === "ru" ? "Каждые 2 минуты" : "Every 2 minutes")
        .setValue(String(this.plugin.settings.timestampIntervalSec ?? 30))
        .onChange(async (val) => {
          this.plugin.settings.timestampIntervalSec = Math.max(0, parseInt(val || "30", 10) || 0);
          await this.plugin.saveSettings();
        })
    );

  new Setting(panel)
    .setName(fa ? "هایلایت هم‌زمان متن حین پخش (شبیه تلگرام)" : this.plugin.settings.uiLanguage === "ru" ? "Подсветка текста при воспроизведении" : "Live text highlight during playback (Telegram-style)")
    .setDesc(fa
      ? "هنگام پخش صوت در پخش‌کننده مرور، کلمه یا جمله در حال پخش را با هایلایت کمرنگ روی متن نشان می‌دهد (بدون افزودن کد اضافی به فایل یادداشت)."
      : this.plugin.settings.uiLanguage === "ru" ? "Подсвечивает текущие слова или фразы при воспроизведении без изменения Markdown." : "Subtly highlights the active word or sentence in your note as audio plays (zero markup added to your Markdown file).")
    .addDropdown((dropdown) =>
      dropdown
        .addOption("word", fa ? "کلمه‌به‌کلمه (پیش‌فرض)" : this.plugin.settings.uiLanguage === "ru" ? "По словам" : "Word by word (default)")
        .addOption("sentence", fa ? "جمله‌به‌جمله" : this.plugin.settings.uiLanguage === "ru" ? "По предложениям" : "Sentence by sentence")
        .addOption("off", fa ? "خاموش" : this.plugin.settings.uiLanguage === "ru" ? "Выключено" : "Off")
        .setValue(this.plugin.settings.playbackHighlightMode || "word")
        .onChange(async (val) => {
          this.plugin.settings.playbackHighlightMode = val;
          await this.plugin.saveSettings();
          if (val === "off") {
            this.plugin.playbackHighlighter?.clear?.();
          }
          this.plugin.miniPlayer?.syncHlBtnLabel?.();
          this.renderActiveTabPanel();
        })
    );

  if ((this.plugin.settings.playbackHighlightMode || "word") !== "off") {
    const colorSetting = new Setting(panel)
      .setName(fa ? "رنگ هایلایت پخش" : this.plugin.settings.uiLanguage === "ru" ? "Цвет подсветки" : "Playback highlight color")
      .setDesc(fa
        ? "رنگ دلخواه را انتخاب کنید (درون پخش‌کننده مینی هم می‌توانید سریع تغییرش دهید)."
        : this.plugin.settings.uiLanguage === "ru" ? "Выберите цвет подсветки." : "Pick your preferred subtle highlight color (also switchable directly inside the mini player).");
    colorSetting.settingEl.addClass("vt-hl-color-setting");

    const controlsWrap = colorSetting.controlEl.createDiv({ cls: "vt-hl-picker-wrap" });
         const swatchesWrap = controlsWrap.createDiv({ cls: "vt-hl-swatches" });
    const swatchBtns = [];
    const curColor = this.plugin.settings.playbackHighlightColor || "accent";

    const syncSwatches = (activeId) => {
      for (const { id, btn } of swatchBtns) {
        const isSel = id === activeId;
        btn.classList.toggle("is-selected", isSel);
        btn.setAttribute("aria-pressed", isSel ? "true" : "false");
      }
    };

    for (const item of AVAK_HIGHLIGHT_COLORS) {
      const sBtn = swatchesWrap.createEl("button", {
        type: "button",
        cls: "vt-hl-swatch" + (item.id === curColor ? " is-selected" : ""),
        attr: {
          title: fa ? item.labelFa : item.labelEn,
          "aria-label": fa ? item.labelFa : item.labelEn,
          "aria-pressed": item.id === curColor ? "true" : "false",
        },
      });
      const dot = sBtn.createSpan({ cls: "vt-hl-swatch-dot" });
      dot.style.backgroundColor = item.swatch;
      sBtn.addEventListener("click", async () => {
        this.plugin.settings.playbackHighlightColor = item.id;
        applyAvakHighlightColorToDom(item.id);
        await this.plugin.saveSettings();
        syncSwatches(item.id);
        this.plugin.miniPlayer?.syncHlBtnLabel?.();
      });
      swatchBtns.push({ id: item.id, btn: sBtn });
    }
  }

  new Setting(panel)
    .setName(fa ? "ذخیره خودکار فایل تایم‌سینک جداگانه برای هر یادداشت" : this.plugin.settings.uiLanguage === "ru" ? "Сохранять отдельный файл синхронизации" : "Auto-save separate time-sync file per note")
    .setDesc(fa
      ? "برای هر یادداشت یک فایل جداگانه (.srt یا .avak-sync.json) ذخیره می‌کند تا بتوانید جملات و زمان‌ها را مستقیم ویرایش کنید یا همراه والت همگام‌سازی نمایید. (تراز هوشمند متن ویرایش‌شده همیشه فعال است و از دکمه «تایم‌سینک» پخش‌کننده نیز هر زمان می‌توانید فایل را استخراج یا وارد کنید.)"
      : this.plugin.settings.uiLanguage === "ru" ? "Автоматически сохраняет SRT или JSON для редактирования и синхронизации между устройствами." : "Automatically saves a separate .srt or .avak-sync.json file per note for easy editing or cross-device sync. (Smart edit-proof alignment is always active, and you can also export/import anytime from the player's Sync menu.)")
    .addToggle((toggle) =>
      toggle.setValue(Boolean(this.plugin.settings.autoSaveSeparateSyncFile)).onChange(async (val) => {
        this.plugin.settings.autoSaveSeparateSyncFile = val;
        await this.plugin.saveSettings();
        this.renderActiveTabPanel();
      })
    );

  if (this.plugin.settings.autoSaveSeparateSyncFile) {
    new Setting(panel)
      .setName(fa ? "فرمت پیش‌فرض فایل تایم‌سینک" : this.plugin.settings.uiLanguage === "ru" ? "Формат файла синхронизации" : "Default time-sync file format")
      .setDesc(fa
        ? "SRT: استاندارد، خوانا برای ویرایش جملات و قابل استفاده به‌عنوان زیرنویس. JSON: نگهداری دقیق زمان کلمه‌به‌کلمه."
        : this.plugin.settings.uiLanguage === "ru" ? "SRT — субтитры, JSON — точные отметки отдельных слов." : "SRT: readable standard subtitle format ideal for editing sentences. JSON: preserves exact word-level timings.")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("srt", fa ? "SRT (پیشنهادی — خوانا و استاندارد)" : this.plugin.settings.uiLanguage === "ru" ? "SRT (рекомендуется)" : "SRT (recommended — readable subtitle)")
          .addOption("json", fa ? "JSON (دقیق کلمه‌به‌کلمه)" : this.plugin.settings.uiLanguage === "ru" ? "JSON (по словам)" : "JSON (exact word-level)")
          .setValue(this.plugin.settings.syncFileFormat || "srt")
          .onChange(async (val) => {
            this.plugin.settings.syncFileFormat = val;
            await this.plugin.saveSettings();
          })
      );


  }

    new Setting(panel)
      .setName(fa ? "پوشه اطلاعات تایم‌سینک" : this.plugin.settings.uiLanguage === "ru" ? "Папка данных синхронизации" : "Time-sync data folder")
      .setDesc(fa
        ? "برای هر یادداشت یک فایل JSON مستقل در این پوشه ذخیره می‌شود. این اطلاعات زمان‌بندی کلمه‌ها و بخش‌های صوتی را نگه می‌دارند تا بین دستگاه‌ها همگام شوند. این پوشه را حذف یا جابه‌جا نکنید؛ حذف آن اطلاعات تایم‌سینک را از بین می‌برد."
        : this.plugin.settings.uiLanguage === "ru" ? "Здесь хранятся JSON-файлы с отметками времени. Не удаляйте папку, чтобы не потерять данные." : "A separate JSON file is stored here for every note. These files contain word and section timing data for syncing across devices. Do not delete or move this folder; doing so removes your timing data.")
      .addText((text) => {
        text.inputEl.setAttribute("dir", "ltr");
        text.setPlaceholder("Avak/Sync Data")
          .setValue(this.plugin.settings.syncDataFolder || "Avak/Sync Data");
        text.inputEl.addEventListener("change", async () => {
          const next = text.getValue().trim() || "Avak/Sync Data";
          try {
            await this.plugin.timingStore?.changeDataFolder?.(next);
            new Notice(fa ? "پوشه اطلاعات تایم‌سینک به‌روزرسانی شد." : this.plugin.settings.uiLanguage === "ru" ? "Папка синхронизации обновлена." : "Time-sync data folder updated.");
          } catch (error) {
            new Notice(fa ? "انتقال اطلاعات انجام نشد؛ مسیر قبلی حفظ شد." : this.plugin.settings.uiLanguage === "ru" ? "Не удалось переместить данные; старая папка сохранена." : "Could not move sync data; the previous folder was kept.");
            console.error("[Avak] Sync data folder migration failed", error);
          }
        });
      })
      .addButton((button) => button
        .setButtonText(fa ? "باز کردن پوشه" : this.plugin.settings.uiLanguage === "ru" ? "Открыть папку" : "Open folder")
        .setTooltip(fa ? "نمایش پوشه اطلاعات تایم‌سینک در فایل‌اکسپلورر" : this.plugin.settings.uiLanguage === "ru" ? "Показать папку данных синхронизации" : "Reveal the time-sync data folder")
        .onClick(async () => {
          const opened = await this.plugin.timingStore?.openDataFolder?.();
          if (!opened) new Notice(fa ? "پوشه ساخته شد؛ فایل‌اکسپلورر در دسترس نیست." : this.plugin.settings.uiLanguage === "ru" ? "Папка создана; проводник недоступен." : "Folder created; file explorer is unavailable.");
        }));

  new Setting(panel)
    .setName(fa ? "خواندن پیش‌فرض فایل صوتی از فرانت‌متر در پخش‌کننده" : this.plugin.settings.uiLanguage === "ru" ? "Читать путь аудиофайла из метаданных" : "Read audio file path from frontmatter by default in player")
    .setDesc(fa
      ? "به‌صورت پیش‌فرض هنگام کلیک روی زمان‌های داخل یادداشت، فایل صوتی از آدرس ثبت‌شده در فرانت‌متر خوانده می‌شود (درون پخش‌کننده همچنان می‌توانید فایل دیگری انتخاب کنید)."
      : this.plugin.settings.uiLanguage === "ru" ? "При нажатии на отметку времени воспроизводится связанный с заметкой файл." : "By default, clicking timestamps plays the audio file linked in the note's frontmatter (you can still pick another file inside the player).")
    .addToggle((toggle) =>
      toggle.setValue(this.plugin.settings.readAudioFromFrontmatter !== false).onChange(async (val) => {
        this.plugin.settings.readAudioFromFrontmatter = val;
        await this.plugin.saveSettings();
      })
    );

  new Setting(panel)
    .setName(fa ? "افزودن پیش‌فرض آدرس فایل صوتی به فرانت‌متر" : this.plugin.settings.uiLanguage === "ru" ? "Добавлять путь аудиофайла в метаданные" : "Add audio file path to frontmatter by default")
    .setDesc(fa
      ? "تیک «افزودن آدرس فایل به فرانت‌متر» در پنجره تبدیل فایل و پخش‌کننده به‌صورت پیش‌فرض فعال باشد."
      : this.plugin.settings.uiLanguage === "ru" ? "Отмечает этот вариант по умолчанию в проигрывателе и при расшифровке." : "Pre-check the 'Add audio path to frontmatter' option in the file transcriber and review player.")
    .addToggle((toggle) =>
      toggle.setValue(this.plugin.settings.addAudioPathToFrontmatter !== false).onChange(async (val) => {
        this.plugin.settings.addAudioPathToFrontmatter = val;
        await this.plugin.saveSettings();
      })
    );

  new Setting(panel)
    .setName(fa ? "کپی کردن پیش‌فرض فایل صوتی در والت" : this.plugin.settings.uiLanguage === "ru" ? "Копировать внешние аудиофайлы в хранилище" : "Copy external audio files into Vault by default")
    .setDesc(fa
      ? "تیک «کپی کردن فایل در والت» در پنجره تبدیل فایل و پخش‌کننده به‌صورت پیش‌فرض فعال باشد تا فایل‌های بیرونی در پوشه صوتی والت ذخیره شوند (عالی برای همگام‌سازی مک و موبایل)."
      : this.plugin.settings.uiLanguage === "ru" ? "Помещает внешние медиафайлы в папку аудио хранилища." : "Pre-check 'Copy file to Vault' so external media files are copied into your Vault audio folder (ideal for desktop/mobile sync).")
    .addToggle((toggle) =>
      toggle.setValue(Boolean(this.plugin.settings.copyAudioToVaultByDefault)).onChange(async (val) => {
        this.plugin.settings.copyAudioToVaultByDefault = val;
        await this.plugin.saveSettings();
      })
    );

  new Setting(panel)
    .setName(fa ? "نام فیلد فرانت‌متر برای آدرس فایل صوتی" : this.plugin.settings.uiLanguage === "ru" ? "Имя свойства для пути аудиофайла" : "Frontmatter property name for audio path")
    .setDesc(fa ? "نام کلید YAML که آدرس فایل صوتی در آن ذخیره و خوانده می‌شود (پیش‌فرض: audio)." : this.plugin.settings.uiLanguage === "ru" ? "Ключ YAML для пути аудио (по умолчанию audio)." : "YAML property key used to store and read the audio file path (default: audio).")
    .addText((text) => {
      text.inputEl.setAttribute("dir", "ltr");
      text.setPlaceholder("audio")
        .setValue(this.plugin.settings.frontmatterAudioKey || "audio")
        .onChange(async (val) => {
          this.plugin.settings.frontmatterAudioKey = (val || "audio").trim() || "audio";
          await this.plugin.saveSettings();
        });
    });

  panel.createEl("h3", {
    cls: "vt-settings-section-title",
    text: fa ? "ذخیره‌سازی یادداشت و فایل‌های صوتی" : this.plugin.settings.uiLanguage === "ru" ? "Пути расшифровок и аудиозаписей" : "Transcript & Audio Recording Paths",
  });

  new Setting(panel).setName(t.autoSaveTranscripts).setDesc(t.autoSaveTranscriptsDesc).addToggle((toggle) =>
    toggle.setValue(this.plugin.settings.autoSaveTranscripts !== false).onChange(async (value) => {
      this.plugin.settings.autoSaveTranscripts = value;
      await this.plugin.saveSettings();
    })
  );

  new Setting(panel)
    .setName(fa ? "ذخیره خودکار یادداشت برای API پلاگین‌های دیگر" : this.plugin.settings.uiLanguage === "ru" ? "Сохранять заметки при вызове другими плагинами" : "Auto-save notes for external plugin API calls")
    .setDesc(fa
      ? "وقتی پلاگین‌های دیگر از طریق API آواک ضبط یا تبدیل انجام می‌دهند، در پوشه آواک یادداشت ایجاد شود (خاموش: فقط متن به همان پلاگین برگردانده می‌شود)."
      : this.plugin.settings.uiLanguage === "ru" ? "Создаёт заметку в папке Avak при вызове диктовки другим плагином." : "Create a transcript note in Avak's folder when other plugins dictate or transcribe through AvakAPI (Off: returns text to the caller without creating a note).")
    .addToggle((toggle) =>
      toggle.setValue(Boolean(this.plugin.settings.autoSaveApiTranscripts)).onChange(async (value) => {
        this.plugin.settings.autoSaveApiTranscripts = value;
        await this.plugin.saveSettings();
      })
    );

  new Setting(panel).setName(t.transcriptFolder).setDesc(t.transcriptFolderDesc).addText((text) => {
    text.inputEl.setAttribute("dir", "ltr");
    text.setValue(this.plugin.settings.transcriptSaveFolder || "Avak").onChange(async (value) => {
      this.plugin.settings.transcriptSaveFolder = (value || "Avak").trim();
      await this.plugin.saveSettings();
    });
  });

  new Setting(panel)
    .setName(fa ? "حداکثر تعداد یادداشت‌های اخیر در پوشه آواک" : this.plugin.settings.uiLanguage === "ru" ? "Максимум последних заметок в папке Avak" : "Max recent notes in Avak folder")
    .setDesc(fa
      ? "مثلاً ۲۰ وارد کنید تا حداکثر ۲۰ یادداشت اخیر نگهداری شود و با ایجاد بیست‌ویکمی، قدیمی‌ترین یادداشت خودکار حذف گردد (۰ = نامحدود)."
      : this.plugin.settings.uiLanguage === "ru" ? "0 — без ограничений. При заданном лимите старые заметки удаляются." : "For example, enter 20 to keep the 20 newest notes and automatically remove the oldest when a 21st is created (0 = unlimited).")
    .addText((text) => {
      text.inputEl.type = "number";
      text.inputEl.min = "0";
      text.inputEl.max = "5000";
      text.inputEl.setAttribute("dir", "ltr");
      text.setPlaceholder("0")
        .setValue(String(this.plugin.settings.maxSavedTranscripts ?? 0))
        .onChange(async (value) => {
          const parsed = Math.max(0, Math.min(5000, parseInt(value || "0", 10) || 0));
          this.plugin.settings.maxSavedTranscripts = parsed;
          await this.plugin.saveSettings();
        });
    });

  new Setting(panel).setName(t.recordAudio).setDesc(t.recordAudioDesc).addToggle((toggle) =>
    toggle.setValue(Boolean(this.plugin.settings.recordMeetingAudio)).onChange(async (value) => {
      this.plugin.settings.recordMeetingAudio = value;
      await this.plugin.saveSettings();
      if (this.plugin.recognition?.isRecording) {
        this.plugin.recognition.setRecordAudioEnabled(value, this.plugin.settings.audioSaveFolder);
      }
    })
  );

  new Setting(panel).setName(t.audioFolder).setDesc(t.audioFolderDesc).addText((text) => {
    text.inputEl.setAttribute("dir", "ltr");
    text.setValue(this.plugin.settings.audioSaveFolder || "Avak/Audio").onChange(async (value) => {
      this.plugin.settings.audioSaveFolder = (value || "Avak/Audio").trim();
      await this.plugin.saveSettings();
    });
  });

  panel.createEl("h3", {
    cls: "vt-settings-section-title",
    text: fa ? "زیرنویس روی فیلم (TinyASR آفلاین)" : this.plugin.settings.uiLanguage === "ru" ? "Субтитры видео (локальный TinyASR)" : "Video Subtitles (Offline TinyASR)",
  });

  const applySubStyle = () => {
    this.plugin.embeddedAudioManager?.applySubtitleSettings?.();
  };

  new Setting(panel)
    .setName(fa ? "فعال‌سازی زیرنویس روی فیلم" : this.plugin.settings.uiLanguage === "ru" ? "Включить субтитры видео" : "Enable video subtitles")
    .setDesc(fa ? "نمایش لایه زیرنویس روی پخش‌کننده اختصاصی ویدیو." : this.plugin.settings.uiLanguage === "ru" ? "Показывает субтитры поверх видео." : "Show subtitle overlay on Avak's custom video player.")
    .addToggle((toggle) =>
      toggle.setValue(this.plugin.settings.videoSubtitlesEnabled !== false).onChange(async (val) => {
        this.plugin.settings.videoSubtitlesEnabled = val;
        await this.plugin.saveSettings();
        applySubStyle();
      })
    );

  new Setting(panel)
    .setName(fa ? "زبان پیش‌فرض زیرنویس فیلم" : this.plugin.settings.uiLanguage === "ru" ? "Язык субтитров по умолчанию" : "Default video subtitle language")
    .setDesc(fa ? "می‌توانید روی خود پخش‌کننده ویدیو هم زبان زیرنویس هر فیلم را جداگانه انتخاب کنید." : this.plugin.settings.uiLanguage === "ru" ? "Язык можно изменить в проигрывателе." : "You can also switch subtitle language per video directly on the player bar.")
    .addDropdown((dropdown) => {
      dropdown.addOption("auto", fa ? "هم‌زبان با تنظیم اصلی آواک" : this.plugin.settings.uiLanguage === "ru" ? "Основной язык Avak" : "Same as Avak main language");
      for (const code of LANGUAGE_OPTIONS) {
        dropdown.addOption(code, languageLabel(code, this.plugin.settings.uiLanguage));
      }
      dropdown
        .setValue(this.plugin.settings.videoSubtitleLanguage || "auto")
        .onChange(async (val) => {
          this.plugin.settings.videoSubtitleLanguage = val || "auto";
          await this.plugin.saveSettings();
        });
    });

  new Setting(panel)
    .setName(fa ? "اندازه فونت زیرنویس (پیکسل)" : this.plugin.settings.uiLanguage === "ru" ? "Размер шрифта субтитров (px)" : "Subtitle font size (px)")
    .addSlider((slider) =>
      slider
        .setLimits(12, 36, 1)
        .setValue(this.plugin.settings.videoSubtitleFontSize ?? 18)
        .setDynamicTooltip()
        .onChange(async (val) => {
          this.plugin.settings.videoSubtitleFontSize = val;
          await this.plugin.saveSettings();
          applySubStyle();
        })
    );

  new Setting(panel)
    .setName(fa ? "رنگ متن زیرنویس" : this.plugin.settings.uiLanguage === "ru" ? "Цвет текста субтитров" : "Subtitle text color")
    .addColorPicker((cp) =>
      cp.setValue(this.plugin.settings.videoSubtitleColor || "#ffffff").onChange(async (val) => {
        this.plugin.settings.videoSubtitleColor = val;
        await this.plugin.saveSettings();
        applySubStyle();
      })
    );

  new Setting(panel)
    .setName(fa ? "رنگ و شفافیت پس‌زمینه زیرنویس" : this.plugin.settings.uiLanguage === "ru" ? "Цвет и прозрачность фона субтитров" : "Subtitle background color & opacity")
    .addColorPicker((cp) =>
      cp.setValue(this.plugin.settings.videoSubtitleBgColor || "#000000").onChange(async (val) => {
        this.plugin.settings.videoSubtitleBgColor = val;
        await this.plugin.saveSettings();
        applySubStyle();
      })
    )
    .addSlider((slider) =>
      slider
        .setLimits(0, 1, 0.05)
        .setValue(this.plugin.settings.videoSubtitleBgOpacity ?? 0.65)
        .setDynamicTooltip()
        .onChange(async (val) => {
          this.plugin.settings.videoSubtitleBgOpacity = val;
          await this.plugin.saveSettings();
          applySubStyle();
        })
    );

  new Setting(panel)
    .setName(fa ? "فاصله زیرنویس از پایین تصویر (پیکسل)" : this.plugin.settings.uiLanguage === "ru" ? "Отступ субтитров снизу (px)" : "Subtitle bottom offset (px)")
    .addSlider((slider) =>
      slider
        .setLimits(4, 100, 2)
        .setValue(this.plugin.settings.videoSubtitleBottomOffset ?? 16)
        .setDynamicTooltip()
        .onChange(async (val) => {
          this.plugin.settings.videoSubtitleBottomOffset = val;
          await this.plugin.saveSettings();
          applySubStyle();
        })
    );

  new Setting(panel)
    .setName(fa ? "تأخیر / جلو انداختن زیرنویس (ثانیه)" : this.plugin.settings.uiLanguage === "ru" ? "Смещение субтитров (секунды)" : "Subtitle time offset (seconds)")
    .setDesc(fa ? "عدد منفی زیرنویس را جلو می‌اندازد و عدد مثبت با تأخیر نشان می‌دهد (مثلاً -0.5 یا +1.2)." : this.plugin.settings.uiLanguage === "ru" ? "Отрицательное значение — раньше, положительное — позже." : "Negative shows earlier, positive delays (e.g. -0.5 or +1.2).")
    .addText((text) => {
      text.inputEl.type = "number";
      text.inputEl.step = "0.1";
      text.inputEl.setAttribute("dir", "ltr");
      text.setValue(String(this.plugin.settings.videoSubtitleOffsetSec ?? 0)).onChange(async (val) => {
        const num = parseFloat(val);
        this.plugin.settings.videoSubtitleOffsetSec = Number.isFinite(num) ? num : 0;
        await this.plugin.saveSettings();
        applySubStyle();
      });
    });
}
