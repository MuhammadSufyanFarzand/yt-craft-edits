import { RotateCcw, Sparkles } from 'lucide-react';
import { BgColorPreset, DEFAULT_SETTINGS, RemovalSettings } from '../lib/bgRemover';
import { CopySet, Lang } from '../lib/i18n';
import { ZipExportConfig } from '../types/batch';

interface SidebarControlsProps {
  settings: RemovalSettings;
  onChangeSettings: (next: RemovalSettings) => void;
  zipConfig: ZipExportConfig;
  onChangeZipConfig: (next: ZipExportConfig) => void;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
}

interface ColorPresetOption {
  id: BgColorPreset;
  labelKey: keyof CopySet;
  swatch?: string;
}

const COLOR_PRESETS: ColorPresetOption[] = [
  { id: 'auto', labelKey: 'colorAuto' },
  { id: 'white', labelKey: 'colorWhite', swatch: '#FFFFFF' },
  { id: 'green', labelKey: 'colorGreen', swatch: '#16C458' },
  { id: 'blue', labelKey: 'colorBlue', swatch: '#2563EB' },
  { id: 'red', labelKey: 'colorRed', swatch: '#DC2626' },
  { id: 'black', labelKey: 'colorBlack', swatch: '#111827' },
];

export function SidebarControls({
  settings,
  onChangeSettings,
  zipConfig,
  onChangeZipConfig,
  lang,
  onChangeLang,
  copy,
}: SidebarControlsProps) {
  const update = <K extends keyof RemovalSettings>(key: K, value: RemovalSettings[K]) => {
    onChangeSettings({ ...settings, [key]: value });
  };

  const activePresetLabel = (() => {
    const found = COLOR_PRESETS.find((p) => p.id === settings.colorPreset);
    if (found) return copy[found.labelKey] as string;
    return settings.customHex.toUpperCase();
  })();

  return (
    <aside className="w-full lg:w-[292px] shrink-0 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col min-h-0">
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Background Color Target */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-900">{copy.bgColorTarget}</h3>
            <button
              type="button"
              onClick={() => onChangeSettings(DEFAULT_SETTINGS)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={copy.resetSettings}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{copy.resetSettings}</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {COLOR_PRESETS.map((preset) => {
              const isActive = settings.colorPreset === preset.id;
              const label = copy[preset.labelKey] as string;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => update('colorPreset', preset.id)}
                  className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'border-blue-600 bg-blue-50/70 text-blue-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {preset.id === 'auto' ? (
                    <Sparkles className="w-3 h-3 text-blue-600 shrink-0" />
                  ) : (
                    <span
                      className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                      style={{ backgroundColor: preset.swatch }}
                    />
                  )}
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Custom Color Picker + Hex Input */}
          <div className="flex items-center gap-2 pt-0.5">
            <label
              className={`inline-flex items-center gap-2 flex-1 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                settings.colorPreset === 'custom'
                  ? 'border-blue-600 bg-blue-50/50 text-slate-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
              }`}
            >
              <input
                type="color"
                value={settings.customHex}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    colorPreset: 'custom',
                    customHex: e.target.value.toUpperCase(),
                  })
                }
                className="w-4 h-4 rounded border-0 bg-transparent p-0 cursor-pointer shrink-0"
                aria-label={copy.colorCustom}
              />
              <span className="font-medium whitespace-nowrap">{copy.colorCustom}</span>
              <input
                type="text"
                dir="ltr"
                value={settings.customHex}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeSettings({
                    ...settings,
                    colorPreset: 'custom',
                    customHex: val,
                  });
                }}
                maxLength={7}
                className="w-full bg-transparent font-mono text-xs text-slate-800 focus:outline-none text-right uppercase"
                aria-label="Custom Hex Color"
              />
            </label>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500">
            {settings.colorPreset === 'auto'
              ? copy.colorAutoHint
              : copy.colorPresetHint(activePresetLabel)}
          </p>
        </section>

        <hr className="border-slate-200" />

        {/* Removal Mode */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-900">{copy.removalMode}</h3>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => update('mode', 'edge')}
              className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                settings.mode === 'edge'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.edgeFlood}
            </button>
            <button
              type="button"
              onClick={() => update('mode', 'global')}
              className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                settings.mode === 'global'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.allWhite}
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500">
            {settings.mode === 'edge' ? copy.edgeFloodDesc : copy.allWhiteDesc}
          </p>
        </section>

        <hr className="border-slate-200" />

        {/* Threshold & Edge Cleanup Sliders */}
        <section className="space-y-3.5">
          {/* Color Tolerance */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-tolerance" className="font-medium text-slate-700">
                {copy.colorTolerance}
              </label>
              <span className="font-mono tabular-nums text-slate-900 font-medium">
                {settings.tolerance}%
              </span>
            </div>
            <input
              id="slider-tolerance"
              type="range"
              min={2}
              max={68}
              step={1}
              value={settings.tolerance}
              onChange={(e) => update('tolerance', Number(e.target.value))}
              className="studio-slider"
            />
          </div>

          {/* Anti-Halo & De-Spill */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-defringe" className="font-medium text-slate-700">
                {copy.antiHaloDefringe}
              </label>
              <span className="font-mono tabular-nums text-slate-900 font-medium">
                {settings.defringeStrength}%
              </span>
            </div>
            <input
              id="slider-defringe"
              type="range"
              min={0}
              max={100}
              step={1}
              value={settings.defringeStrength}
              onChange={(e) => update('defringeStrength', Number(e.target.value))}
              className="studio-slider"
            />
          </div>

          {/* Edge Smoothness */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-feather" className="font-medium text-slate-700">
                {copy.edgeFeather}
              </label>
              <span className="font-mono tabular-nums text-slate-900 font-medium">
                {settings.edgeFeather}%
              </span>
            </div>
            <input
              id="slider-feather"
              type="range"
              min={0}
              max={100}
              step={1}
              value={settings.edgeFeather}
              onChange={(e) => update('edgeFeather', Number(e.target.value))}
              className="studio-slider"
            />
          </div>

          {/* Edge Choke */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-choke" className="font-medium text-slate-700">
                {copy.edgeChoke}
              </label>
              <span className="font-mono tabular-nums text-slate-900 font-medium">
                {settings.choke} px
              </span>
            </div>
            <input
              id="slider-choke"
              type="range"
              min={0}
              max={3}
              step={1}
              value={settings.choke}
              onChange={(e) => update('choke', Number(e.target.value))}
              className="studio-slider"
            />
          </div>

          {/* Auto-Crop Transparent Margin */}
          <div className="pt-1 space-y-2.5">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-slate-700">{copy.autoCrop}</span>
              <input
                type="checkbox"
                checked={settings.autoCrop}
                onChange={(e) => update('autoCrop', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
              />
            </label>

            {settings.autoCrop && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="slider-pad" className="text-slate-600">
                    {copy.cropPadding}
                  </label>
                  <span className="font-mono tabular-nums text-slate-900">
                    {settings.cropPadding} px
                  </span>
                </div>
                <input
                  id="slider-pad"
                  type="range"
                  min={0}
                  max={40}
                  step={2}
                  value={settings.cropPadding}
                  onChange={(e) => update('cropPadding', Number(e.target.value))}
                  className="studio-slider"
                />
              </div>
            )}
          </div>
        </section>

        <hr className="border-slate-200" />

        {/* ZIP Folder Export Config */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-900">{copy.zipExportSection}</h3>

          <div className="space-y-1">
            <label htmlFor="zip-folder-name" className="block text-xs font-medium text-slate-600">
              {copy.zipFolderName}
            </label>
            <input
              id="zip-folder-name"
              type="text"
              dir="ltr"
              value={zipConfig.folderName}
              onChange={(e) => onChangeZipConfig({ ...zipConfig, folderName: e.target.value })}
              placeholder="transparent-cartoons"
              className="w-full px-3 py-1.5 text-xs font-mono text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="zip-suffix" className="block text-xs font-medium text-slate-600">
              {copy.filenameSuffix}
            </label>
            <input
              id="zip-suffix"
              type="text"
              dir="ltr"
              value={zipConfig.suffix}
              onChange={(e) => onChangeZipConfig({ ...zipConfig, suffix: e.target.value })}
              placeholder="_nobg"
              className="w-full px-3 py-1.5 text-xs font-mono text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
            />
          </div>

          <label className="flex items-center justify-between gap-3 cursor-pointer pt-0.5">
            <span className="text-xs font-medium text-slate-700">{copy.preserveSubfolders}</span>
            <input
              type="checkbox"
              checked={zipConfig.preserveSubfolders}
              onChange={(e) =>
                onChangeZipConfig({ ...zipConfig, preserveSubfolders: e.target.checked })
              }
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
            />
          </label>
        </section>
      </div>

      {/* Footer Language Switcher */}
      <div className="px-5 py-2.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs text-slate-500">Language / زبان</span>
        <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/80 rounded-md">
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              lang === 'en'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('ur')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              lang === 'ur'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            اردو
          </button>
        </div>
      </div>
    </aside>
  );
}
