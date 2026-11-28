import React, { useEffect, useRef } from 'react';
import { ImagePlus, Trash2, UserCheck } from 'lucide-react';
import {
  ENTITY_COLOR_PALETTE,
  RaceEntityConfig,
  StickmanGlasses,
  StickmanHat,
  StickmanNeck,
} from '../../types/raceStory';
import { drawStickman } from '../../lib/raceStory/stickman';

interface EntityCardsPanelProps {
  entityNames: string[];
  entityConfigs: Record<string, RaceEntityConfig>;
  logoImages: Record<string, HTMLImageElement>;
  showHost: boolean;
  onToggleHost: (show: boolean) => void;
  onUpdateEntity: (name: string, patch: Partial<RaceEntityConfig>) => void;
}

const HATS: { id: StickmanHat; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'cap', label: 'Cap' },
  { id: 'tophat', label: 'Top Hat' },
  { id: 'helmet', label: 'Helmet' },
  { id: 'headband', label: 'Band' },
];

const GLASSES: { id: StickmanGlasses; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'round', label: 'Round' },
  { id: 'shades', label: 'Shades' },
];

const NECKS: { id: StickmanNeck; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'tie', label: 'Tie' },
  { id: 'scarf', label: 'Scarf' },
  { id: 'bowtie', label: 'Bowtie' },
];

const StickmanMiniPreview: React.FC<{
  config: RaceEntityConfig;
  logoImage?: HTMLImageElement;
}> = ({ config, logoImage }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const render = (now: number) => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, c.width, c.height);
      drawStickman(ctx, {
        x: c.width * 0.5,
        y: c.height - 14,
        scale: 0.92,
        pose: 'celebrate',
        time: now / 1000,
        config,
        logoImage,
        inkColor: '#F8FAFC',
        showShadow: true,
      });
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [config, logoImage]);

  return (
    <canvas
      ref={canvasRef}
      width={92}
      height={116}
      className="rounded-lg bg-slate-950 border border-slate-800 shrink-0"
    />
  );
};

export const EntityCardsPanel: React.FC<EntityCardsPanelProps> = ({
  entityNames,
  entityConfigs,
  logoImages,
  showHost,
  onToggleHost,
  onUpdateEntity,
}) => {
  const handleLogoUpload = (name: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateEntity(name, { logoDataUrl: String(reader.result || '') });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3" dir="ltr">
      {/* Top Bar: Entity Count & Corner Host Stickman Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <p className="text-xs text-slate-400">
          {entityNames.length} character{entityNames.length === 1 ? '' : 's'} synced from your data table · Poses switch automatically on climb, overtake, drop, tie, and elimination.
        </p>

        <button
          type="button"
          onClick={() => onToggleHost(!showHost)}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            showHost
              ? 'bg-blue-600/20 border-blue-500/70 text-blue-200'
              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Corner Host Stickman: {showHost ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {/* Entity Character Designer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {entityNames.map((name) => {
          const cfg = entityConfigs[name];
          if (!cfg) return null;

          return (
            <div
              key={name}
              className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex gap-3.5 items-start"
            >
              <StickmanMiniPreview config={cfg} logoImage={logoImages[name]} />

              <div className="flex-1 min-w-0 space-y-2.5">
                {/* Display Name + Color Picker */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={cfg.displayName}
                    onChange={(e) => onUpdateEntity(name, { displayName: e.target.value })}
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-950 border border-slate-800 focus:border-blue-500 text-xs font-semibold text-white focus:outline-none"
                  />
                  <input
                    type="color"
                    value={cfg.color}
                    onChange={(e) => onUpdateEntity(name, { color: e.target.value })}
                    title="Character color"
                    className="w-7 h-7 rounded border border-slate-700 bg-slate-950 cursor-pointer shrink-0"
                  />
                </div>

                {/* Quick Color Swatches */}
                <div className="flex items-center gap-1 flex-wrap">
                  {ENTITY_COLOR_PALETTE.slice(0, 8).map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => onUpdateEntity(name, { color: swatch })}
                      style={{ backgroundColor: swatch }}
                      className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                        cfg.color.toLowerCase() === swatch.toLowerCase()
                          ? 'ring-2 ring-white scale-110'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>

                {/* Accessories Selects: Hat / Glasses / Neck */}
                <div className="grid grid-cols-3 gap-1.5">
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-400 block">Hat</span>
                    <select
                      value={cfg.hat}
                      onChange={(e) =>
                        onUpdateEntity(name, { hat: e.target.value as StickmanHat })
                      }
                      className="w-full px-1.5 py-1 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-200 focus:outline-none"
                    >
                      {HATS.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-400 block">Glasses</span>
                    <select
                      value={cfg.glasses}
                      onChange={(e) =>
                        onUpdateEntity(name, { glasses: e.target.value as StickmanGlasses })
                      }
                      className="w-full px-1.5 py-1 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-200 focus:outline-none"
                    >
                      {GLASSES.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-400 block">Neck</span>
                    <select
                      value={cfg.neck}
                      onChange={(e) =>
                        onUpdateEntity(name, { neck: e.target.value as StickmanNeck })
                      }
                      className="w-full px-1.5 py-1 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-200 focus:outline-none"
                    >
                      {NECKS.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Cap Color + Optional Logo Upload + Placement */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={cfg.capColor}
                      onChange={(e) => onUpdateEntity(name, { capColor: e.target.value })}
                      title="Accessory / cap color"
                      className="w-5 h-5 rounded border border-slate-700 bg-slate-950 cursor-pointer"
                    />
                    <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-200 cursor-pointer whitespace-nowrap">
                      <ImagePlus className="w-3 h-3" />
                      <span>{cfg.logoDataUrl ? 'Change Logo' : 'Logo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleLogoUpload(name, f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {cfg.logoDataUrl && (
                      <>
                        <select
                          value={cfg.logoPlacement}
                          onChange={(e) =>
                            onUpdateEntity(name, {
                              logoPlacement: e.target.value as 'above' | 'body',
                            })
                          }
                          className="px-1.5 py-1 rounded bg-slate-950 border border-slate-800 text-[10px] text-slate-300"
                        >
                          <option value="above">Above</option>
                          <option value="body">Body</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => onUpdateEntity(name, { logoDataUrl: undefined })}
                          className="text-slate-400 hover:text-red-400 cursor-pointer"
                          title="Remove logo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Start Offset */}
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-500">Pos</span>
                    <input
                      type="range"
                      min={-20}
                      max={20}
                      value={cfg.startOffset}
                      onChange={(e) =>
                        onUpdateEntity(name, { startOffset: Number(e.target.value) })
                      }
                      className="w-14 accent-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
