import { useEffect, useState } from 'react';
import { LayoutGrid, Plus, X } from 'lucide-react';
import { CopySet, Lang } from '../../lib/i18n';
import { renderFramesScene } from '../../lib/framesEngine';
import {
  DEFAULT_FRAMES_CONFIG,
  FRAME_TEMPLATES,
  FrameTemplateDef,
} from '../../types/frames';

interface FramesTemplateModalProps {
  lang: Lang;
  copy: CopySet;
  activeTemplateId: string | null;
  onSelectTemplate: (template: FrameTemplateDef) => void;
  onSelectBlank: () => void;
  onClose: () => void;
}

function TemplateThumb({ template }: { template: FrameTemplateDef }) {
  const [thumbUrl, setThumbUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const render = () => {
      const frames = template.build();
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 270;
      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;

      renderFramesScene(
        ctx,
        canvas.width,
        canvas.height,
        frames,
        { ...DEFAULT_FRAMES_CONFIG, bgMode: 'transparent' },
        3.2,
        new Map(),
        { isRecording: true }
      );
      if (!cancelled) {
        setThumbUrl(canvas.toDataURL('image/png'));
      }
    };

    // Wait briefly so procedural sample images finish decoding
    const timer = setTimeout(render, 80);
    render();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [template]);

  return (
    <div className="relative h-32 w-full checker-light border-b border-slate-200 overflow-hidden">
      {thumbUrl && (
        <img
          src={thumbUrl}
          alt={template.nameEn}
          draggable={false}
          className="w-full h-full object-contain"
        />
      )}
    </div>
  );
}

export function FramesTemplateModal({
  lang,
  copy,
  activeTemplateId,
  onSelectTemplate,
  onSelectBlank,
  onClose,
}: FramesTemplateModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[86vh] bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <LayoutGrid className="w-5 h-5 text-blue-600 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 truncate">
                {copy.frTemplatesTitle}
              </h3>
              <p className="text-xs text-slate-500 truncate">{copy.frTemplatesSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grid of templates */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Blank custom canvas option */}
            <button
              type="button"
              onClick={() => {
                onSelectBlank();
                onClose();
              }}
              className={`group text-start flex flex-col rounded-xl border transition-all overflow-hidden cursor-pointer ${
                activeTemplateId === 'blank'
                  ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/30'
                  : 'border-slate-200 hover:border-blue-500 bg-white'
              }`}
            >
              <div className="h-32 w-full checker-light border-b border-slate-200 flex flex-col items-center justify-center gap-2 text-slate-500 group-hover:text-blue-600">
                <div className="w-10 h-10 rounded-full border-2 border-dashed border-current flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold">{copy.frBlankTemplate}</span>
              </div>
              <div className="p-3.5 space-y-1">
                <div className="text-sm font-semibold text-slate-900">
                  {copy.frBlankTemplate}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {copy.frBlankTemplateDesc}
                </p>
              </div>
            </button>

            {FRAME_TEMPLATES.map((tmpl) => {
              const active = activeTemplateId === tmpl.id;
              return (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => {
                    onSelectTemplate(tmpl);
                    onClose();
                  }}
                  className={`group text-start flex flex-col rounded-xl border transition-all overflow-hidden cursor-pointer ${
                    active
                      ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/30'
                      : 'border-slate-200 hover:border-blue-500 bg-white'
                  }`}
                >
                  <TemplateThumb template={tmpl} />
                  <div className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 truncate">
                        {lang === 'ur' ? tmpl.nameUr : tmpl.nameEn}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                        {tmpl.frameCount}F · {tmpl.recommendedDuration}s
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                      {lang === 'ur' ? tmpl.descUr : tmpl.descEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
