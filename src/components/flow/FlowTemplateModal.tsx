import { useEffect, useMemo, useState } from 'react';
import { Check, LayoutGrid, Plus, X } from 'lucide-react';
import { renderFlowFrame } from '../../lib/flowEngine';
import { FLOW_TEMPLATES, FlowTemplateDefinition } from '../../lib/flowTemplates';
import { CopySet, Lang } from '../../lib/i18n';
import { DEFAULT_FLOW_CONFIG } from '../../types/flow';

interface FlowTemplateModalProps {
  open: boolean;
  activeTemplateId: string;
  lang: Lang;
  copy: CopySet;
  onSelectTemplate: (templateId: string) => void;
  onClose: () => void;
}

const COUNT_FILTERS = ['all', 2, 3, 4, 5, 6, 8, 0] as const;
type CountFilter = (typeof COUNT_FILTERS)[number];

/** Renders a cached miniature canvas thumbnail for a template card */
function TemplateThumb({ template }: { template: FlowTemplateDefinition }) {
  const [thumbUrl, setThumbUrl] = useState<string>('');

  useEffect(() => {
    if (template.frameCount === 0) return;
    const data = template.build();
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    renderFlowFrame(
      ctx,
      canvas.width,
      canvas.height,
      data.frames,
      data.arrows,
      data.texts,
      {
        ...DEFAULT_FLOW_CONFIG,
        duration: template.recommendedDuration,
        defaultShape: template.recommendedShape,
        defaultArrowStyle: template.recommendedArrow,
      },
      template.recommendedDuration * 0.85,
      new Map(),
      { isRecording: true }
    );
    setThumbUrl(canvas.toDataURL('image/png'));
  }, [template]);

  if (template.frameCount === 0) {
    return (
      <div className="h-32 w-full bg-slate-50 border-b border-slate-200 flex flex-col items-center justify-center gap-1.5 text-slate-400">
        <div className="w-9 h-9 rounded-lg border border-dashed border-slate-300 flex items-center justify-center">
          <Plus className="w-4 h-4 text-slate-500" />
        </div>
        <span className="text-[11px] font-medium text-slate-500">100% Custom</span>
      </div>
    );
  }

  return (
    <div className="h-32 w-full bg-[#F8F7F2] border-b border-slate-200 overflow-hidden">
      {thumbUrl && (
        <img
          src={thumbUrl}
          alt={template.nameEn}
          draggable={false}
          className="w-full h-full object-cover"
        />
      )}
    </div>
  );
}

export function FlowTemplateModal({
  open,
  activeTemplateId,
  lang,
  copy,
  onSelectTemplate,
  onClose,
}: FlowTemplateModalProps) {
  const [filter, setFilter] = useState<CountFilter>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return FLOW_TEMPLATES;
    return FLOW_TEMPLATES.filter((t) => t.frameCount === filter);
  }, [filter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[86vh] bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <LayoutGrid className="w-4 h-4 text-blue-600 shrink-0" />
            <div>
              <h3 className="text-base font-bold text-slate-900">{copy.flowTemplatesTitle}</h3>
              <p className="text-xs text-slate-500">{copy.flowTemplatesSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label={copy.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Frame-Count Filter Strip */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-1.5 shrink-0">
          {COUNT_FILTERS.map((cnt) => {
            const active = filter === cnt;
            const label =
              cnt === 'all'
                ? copy.filterAll
                : cnt === 0
                  ? copy.flowFilterCustom
                  : copy.flowFilterCount(cnt);
            return (
              <button
                key={String(cnt)}
                type="button"
                onClick={() => setFilter(cnt)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Template Cards Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((tmpl) => {
              const isCurrent = tmpl.id === activeTemplateId;
              return (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => {
                    onSelectTemplate(tmpl.id);
                    onClose();
                  }}
                  className={`group text-start flex flex-col rounded-xl border overflow-hidden transition-all cursor-pointer ${
                    isCurrent
                      ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/20'
                      : 'border-slate-200 bg-white hover:border-blue-500 hover:shadow-xs'
                  }`}
                >
                  <TemplateThumb template={tmpl} />

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {lang === 'ur' ? tmpl.nameUr : tmpl.nameEn}
                        </h4>
                        {isCurrent && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-500">
                        {lang === 'ur' ? tmpl.descUr : tmpl.descEn}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                      <span>
                        {tmpl.frameCount === 0
                          ? copy.flowFilterCustom
                          : copy.flowFilterCount(tmpl.frameCount)}
                      </span>
                      <span>{tmpl.recommendedDuration}s</span>
                    </div>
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
