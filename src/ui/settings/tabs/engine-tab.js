import { Setting } from "obsidian";
import { DEFAULT_API_PROFILES } from "../../../constants/defaults.js";
import { TINYASR_ASSETS, AUTO_LANGUAGES } from "../../../constants/languages.js";
import { ApiTranscriptionClient, getActiveApiProfile } from "../../../engine/api-client.js";
import { avakNotice } from "../../../utils/notice.js";
import { loadLastBenchmark } from "../../../utils/perf.js";
import { formatSecondsClock } from "../../../utils/time.js";

export async function renderEngineTab(panel, t, fa, renderSeq) {
  new Setting(panel).setName("TinyASR + TinyLID").setDesc(this.plugin.settings.uiLanguage === "ru" ? "Распознавание только на устройстве. Интернет нужен для первой загрузки моделей." : "Recognition is local only. Internet is needed for initial model downloads.");
  panel.createEl("h3", {
    cls: "vt-settings-section-title",
    text: fa ? "پردازش و مدیریت حافظه (RAM)" : this.plugin.settings.uiLanguage === "ru" ? "Обработка и управление памятью" : "Processing & Memory Management",
  });

  new Setting(panel)
    .setName(fa ? "حالت پردازش فایل صوتی" : this.plugin.settings.uiLanguage === "ru" ? "Режим обработки аудиофайлов" : "Audio file processing mode")
    .setDesc(fa
      ? "Performance: حداکثر سرعت تبدیل. Balanced: مدیریت تطبیقی سرعت برای کاهش فشار پیوسته CPU و حرارت در فایل‌های طولانی."
      : this.plugin.settings.uiLanguage === "ru" ? "Быстрый режим — максимальная скорость. Сбалансированный — уменьшает нагрузку и нагрев." : "Performance: maximum transcription speed. Balanced: adaptive pacing to reduce sustained CPU load and heat on long files.")
    .addDropdown((dropdown) =>
      dropdown
        .addOption("performance", fa ? "سریع (Performance)" : this.plugin.settings.uiLanguage === "ru" ? "Быстрый" : "Performance")
        .addOption("balanced", fa ? "متعادل (Balanced)" : this.plugin.settings.uiLanguage === "ru" ? "Сбалансированный" : "Balanced")
        .setValue(this.plugin.settings.processingMode || "performance")
        .onChange(async (value) => {
          this.plugin.settings.processingMode = value;
          await this.plugin.saveSettings();
        })
    );

  new Setting(panel).setName(t.idleUnload).setDesc(t.idleUnloadDesc).addText((text) => {
    text.inputEl.setAttribute("dir", "ltr");
    text.setValue(String(this.plugin.settings.idleUnloadMinutes ?? 2)).onChange(async (value) => {
      const parsed = Math.max(0, Math.min(120, parseInt(value || "2", 10) || 0));
      this.plugin.settings.idleUnloadMinutes = parsed;
      this.plugin.recognition.idleDisposeMinutes = parsed;
      await this.plugin.saveSettings();
    });
  });

  new Setting(panel).setName(t.autoUnload).setDesc(t.autoDesc).addToggle((toggle) =>
    toggle.setValue(this.plugin.settings.autoUnloadOnIdleMobile).onChange(async (value) => {
      this.plugin.settings.autoUnloadOnIdleMobile = value;
      this.plugin.recognition.autoUnloadOnIdleMobile = value;
      await this.plugin.saveSettings();
    })
  );

  panel.createEl("h3", { cls: "vt-settings-section-title", text: t.storage });
  const storageWrap = panel.createDiv();
  const assetStatuses = await this.plugin.modelManager.getAssetStatus();
  if (renderSeq !== this._panelRenderSeq) return;

  const cachedAssets = assetStatuses.filter((item) => item.cached);
  const cachedIds = new Set(cachedAssets.map((item) => item.id));
  const coreAssets = [TINYASR_ASSETS.wasm, TINYASR_ASSETS.vad];
  const selectedMode = this.plugin.settings.language;
  const required = [...coreAssets, this.plugin.modelManager.getModelDescriptor(selectedMode)];
  if (AUTO_LANGUAGES[selectedMode]) required.push(TINYASR_ASSETS.lid);
  if (selectedMode === "auto") required.push(TINYASR_ASSETS["lt-lv"]);
  const missing = required.filter(a => !cachedIds.has(a.id));
  const ru = this.plugin.settings.uiLanguage === "ru";
  const preload = new Setting(storageWrap).setName(ru ? "Подготовить офлайн-режим" : "Prepare offline mode")
    .setDesc(missing.length ? (ru ? `Осталось скачать ${missing.length} файлов (~${Math.round(missing.reduce((n,a)=>n+a.approxBytes,0)/1048576)} МБ).` : `${missing.length} files remain to download.`) : (ru ? "Все компоненты выбранного режима загружены." : "All required assets cached."));
  preload.addButton(btn => btn.setButtonText(ru ? "Загрузить" : "Download").setCta().setDisabled(!missing.length).onClick(async () => {
    btn.setDisabled(true);
    try {
      for (const asset of missing) await this.plugin.modelManager.ensureAsset(asset, p => preload.setDesc(`${p.assetLabel} — ${p.percent}%`));
      avakNotice(ru ? "Модели готовы к работе офлайн." : "Offline assets ready.");
    } catch (e) { avakNotice(String(e), {type:"error",duration:6000}); }
    finally { this.renderActiveTabPanel(); }
  }));
  const coreReady = coreAssets.every((asset) => cachedIds.has(asset.id));
  const coreSize = coreAssets.reduce((sum, asset) => sum + (assetStatuses.find((item) => item.id === asset.id)?.sizeBytes || 0), 0);
  const formatMb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;

  new Setting(storageWrap)
    .setName(fa ? "هسته موتور تشخیص" : this.plugin.settings.uiLanguage === "ru" ? "Компоненты движка" : "Recognition engine core")
    .setDesc(`${coreReady ? (fa ? "آماده و ذخیره‌شده" : this.plugin.settings.uiLanguage === "ru" ? "Загружено" : "Ready and cached") : (fa ? "هنوز کامل دانلود نشده" : this.plugin.settings.uiLanguage === "ru" ? "Не все файлы загружены" : "Not fully downloaded")} · ${formatMb(coreSize)}`);

  const selectedDescriptor = this.plugin.modelManager.getModelDescriptor(this.plugin.settings.language);
  const selectedStatus = assetStatuses.find((item) => item.id === selectedDescriptor.id);
  const selectedTitle = fa ? (selectedDescriptor.labelFa || selectedDescriptor.label) : selectedDescriptor.label;
  const selectedSize = selectedStatus?.sizeBytes || selectedDescriptor.approxBytes;
  new Setting(storageWrap)
    .setName(fa ? "بسته زبان انتخاب‌شده" : this.plugin.settings.uiLanguage === "ru" ? "Основной пакет выбранного языка" : "Selected language pack")
    .setDesc(`${selectedTitle} · ${selectedStatus?.cached ? (fa ? "ذخیره‌شده" : this.plugin.settings.uiLanguage === "ru" ? "Загружен" : "Cached") : (fa ? "در اولین استفاده دانلود می‌شود" : this.plugin.settings.uiLanguage === "ru" ? "Будет загружен при первом использовании" : "Downloads on first use")} · ~${formatMb(selectedSize)}`)
    .addButton((btn) => btn
      .setButtonText(fa ? "حذف" : this.plugin.settings.uiLanguage === "ru" ? "Удалить" : "Delete")
      .setWarning()
      .setDisabled(!selectedStatus?.cached)
      .onClick(async () => {
        if (this.plugin.engine.state === "listening") { avakNotice(ru ? "Сначала остановите запись." : "Stop recording first."); return; }
        await this.plugin.engine.dispose();
        await this.plugin.modelManager.deleteAsset(selectedDescriptor.id);
        avakNotice(fa ? "بسته زبان حذف شد." : this.plugin.settings.uiLanguage === "ru" ? "Пакет удалён." : "Language pack deleted.");
        this.renderActiveTabPanel();
      }));

  const otherCached = cachedAssets.filter((item) => !coreAssets.some((asset) => asset.id === item.id) && item.id !== selectedDescriptor.id);
  const details = storageWrap.createEl("details", { cls: "vt-offline-details" });
  const summary = details.createEl("summary");
  summary.setText(fa ? `سایر بسته‌های دانلودشده (${otherCached.length})` : ru ? `Другие загруженные пакеты (${otherCached.length})` : `Other downloaded packs (${otherCached.length})`);
  if (otherCached.length) {
    const modelList = details.createDiv({ cls: "vt-model-list" });
    for (const asset of otherCached) {
      const descriptor = TINYASR_ASSETS[Object.keys(TINYASR_ASSETS).find((key) => TINYASR_ASSETS[key].id === asset.id)];
      if (!descriptor) continue;
      const title = fa ? (descriptor.labelFa || descriptor.label) : descriptor.label;
      new Setting(modelList).setName(title)
        .setDesc(formatMb(asset.sizeBytes))
        .addButton((btn) => btn.setButtonText(fa ? "حذف" : this.plugin.settings.uiLanguage === "ru" ? "Удалить" : "Delete")
          .setWarning().onClick(async () => {
            if (this.plugin.engine.state === "listening") { avakNotice(ru ? "Сначала остановите запись." : "Stop recording first."); return; }
            await this.plugin.engine.dispose();
            await this.plugin.modelManager.deleteAsset(descriptor.id);
            avakNotice(fa ? `مدل ${title} حذف شد.` : `${title} model deleted.`);
            this.renderActiveTabPanel();
          }));
    }
  } else {
    details.createEl("p", { text: fa ? "بسته زبانی دیگری دانلود نشده است." : this.plugin.settings.uiLanguage === "ru" ? "Других загруженных пакетов нет." : "No other language packs downloaded." });
  }

  if (cachedAssets.length) {
    new Setting(storageWrap).setName(t.deleteAll).addButton((btn) =>
      btn.setButtonText(t.deleteAll).setWarning().onClick(async () => {
        if (this.plugin.engine.state === "listening") { avakNotice(ru ? "Сначала остановите запись." : "Stop recording first."); return; }
        await this.plugin.engine.dispose();
        await this.plugin.modelManager.deleteAllAssets();
        avakNotice(fa ? "همه فایل‌های آفلاین حذف شدند." : this.plugin.settings.uiLanguage === "ru" ? "Все локальные модели удалены." : "All offline assets deleted.");
        this.renderActiveTabPanel();
      })
    );
  }

  const lastBench = loadLastBenchmark();
  if (lastBench) {
    panel.createEl("h3", {
      cls: "vt-settings-section-title",
      text: fa ? "گزارش عملکرد آخرین تبدیل (Benchmark)" : this.plugin.settings.uiLanguage === "ru" ? "Последний тест производительности" : "Last Transcription Benchmark",
    });
    const benchBox = panel.createDiv({ cls: "vt-bench-box" });
    const rows = [
      [fa ? "فایل" : this.plugin.settings.uiLanguage === "ru" ? "Файл" : "File", `${lastBench.fileName} (${formatSecondsClock(lastBench.audioDurationSec)})`],
      [fa ? "حالت / Resampler" : this.plugin.settings.uiLanguage === "ru" ? "Режим / ресемплер" : "Mode / Resampler", `${lastBench.processingMode} · ${lastBench.resampler}`],
      [fa ? "زمان کل / نسبت RTF" : this.plugin.settings.uiLanguage === "ru" ? "Время / RTF" : "Total time / RTF", `${(lastBench.totalMs / 1000).toFixed(2)}s · RTF ${lastBench.rtf}x`],
      [fa ? "زمان دیکود" : this.plugin.settings.uiLanguage === "ru" ? "Время декодирования" : "Decode time", `${lastBench.decodeMs} ms`],
      [fa ? "میانگین / حداکثر هر چانک" : this.plugin.settings.uiLanguage === "ru" ? "Среднее / макс. время блока" : "Avg / Max chunk", `${lastBench.avgChunkMs} ms / ${lastBench.maxChunkMs} ms (${lastBench.chunkCount} chunks)`],
    ];
    if (lastBench.peakHeapMb !== null && lastBench.peakHeapMb !== undefined) {
      rows.push([fa ? "اوج مصرف JS Heap" : this.plugin.settings.uiLanguage === "ru" ? "Пиковая память JS" : "Peak JS Heap", `${lastBench.peakHeapMb} MB`]);
    }
    for (const [k, v] of rows) {
      const row = benchBox.createDiv({ cls: "vt-bench-row" });
      row.createSpan({ text: k, cls: "vt-bench-key" });
      row.createSpan({ text: v, cls: "vt-bench-val", attr: { dir: "ltr" } });
    }
  }
}
