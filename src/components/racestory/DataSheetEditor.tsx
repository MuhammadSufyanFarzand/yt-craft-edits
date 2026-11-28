import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ClipboardPaste,
  Download,
  Grid3X3,
  Plus,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  makeRowId,
  RaceReaction,
  RaceStoryRow,
  RaceValidationError,
  SAMPLE_PRESETS,
} from '../../types/raceStory';
import { exportRowsToCsv, parseSpreadsheetText } from '../../lib/raceStory/engine';
import { triggerFileDownload } from '../../lib/raceStory/exporter';

interface DataSheetEditorProps {
  rows: RaceStoryRow[];
  errors: RaceValidationError[];
  onChangeRows: (rows: RaceStoryRow[]) => void;
  onLoadPreset: (presetId: string) => void;
}

const REACTION_OPTIONS: { value: RaceReaction; label: string }[] = [
  { value: '', label: 'Auto' },
  { value: 'happy', label: 'Happy' },
  { value: 'celebrate', label: 'Celebrate' },
  { value: 'sad', label: 'Sad' },
  { value: 'shocked', label: 'Shocked' },
  { value: 'angry', label: 'Angry' },
];

export const DataSheetEditor: React.FC<DataSheetEditorProps> = ({
  rows,
  errors,
  onChangeRows,
  onLoadPreset,
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'matrix'>('table');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);
  const [newYearInput, setNewYearInput] = useState('');
  const [newEntityInput, setNewEntityInput] = useState('');
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  // Derived Years & Entities for Excel-style Matrix View
  const { matrixYears, matrixEntities, cellLookup } = useMemo(() => {
    const ySet = new Set<string>();
    const eList: string[] = [];
    const lookup: Record<string, RaceStoryRow> = {};

    rows.forEach((row) => {
      const y = row.year.trim();
      const e = row.entity.trim();
      if (y) ySet.add(y);
      if (e && !eList.includes(e)) eList.push(e);
      if (y && e) lookup[`${y}__${e}`] = row;
    });

    const sortedYears = Array.from(ySet).sort((a, b) => Number(a) - Number(b));
    return { matrixYears: sortedYears, matrixEntities: eList, cellLookup: lookup };
  }, [rows]);

  const updateRowField = <K extends keyof RaceStoryRow>(
    id: string,
    field: K,
    value: RaceStoryRow[K]
  ) => {
    onChangeRows(rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleAddRow = () => {
    const last = rows[rows.length - 1];
    const nextYear = last && !Number.isNaN(Number(last.year)) ? String(Number(last.year)) : '2021';
    const nextEntity = last?.entity || 'Company A';
    onChangeRows([
      ...rows,
      {
        id: makeRowId(),
        year: nextYear,
        entity: nextEntity,
        value: '10',
        eventTitle: '',
        eventNote: '',
        reaction: '',
        eliminated: false,
      },
    ]);
  };

  const handleDeleteRow = (id: string) => {
    onChangeRows(rows.filter((r) => r.id !== id));
  };

  const handleMatrixCellChange = (year: string, entity: string, value: string) => {
    const key = `${year}__${entity}`;
    const existing = cellLookup[key];
    if (existing) {
      updateRowField(existing.id, 'value', value);
    } else if (value.trim() !== '') {
      onChangeRows([
        ...rows,
        {
          id: makeRowId(),
          year,
          entity,
          value,
          eventTitle: '',
          eventNote: '',
          reaction: '',
          eliminated: false,
        },
      ]);
    }
  };

  const handleAddMatrixYear = () => {
    const y = newYearInput.trim() || String((Number(matrixYears[matrixYears.length - 1]) || 2020) + 1);
    if (!/^\d{3,4}$/.test(y)) return;
    const baseEntities = matrixEntities.length ? matrixEntities : ['Company A', 'Company B'];
    const added: RaceStoryRow[] = baseEntities.map((ent) => ({
      id: makeRowId(),
      year: y,
      entity: ent,
      value: cellLookup[`${matrixYears[matrixYears.length - 1]}__${ent}`]?.value || '10',
      eventTitle: '',
      eventNote: '',
      reaction: '',
      eliminated: false,
    }));
    onChangeRows([...rows, ...added]);
    setNewYearInput('');
  };

  const handleAddMatrixEntity = () => {
    const name = newEntityInput.trim();
    if (!name || matrixEntities.includes(name) || matrixEntities.length >= 10) return;
    const targetYears = matrixYears.length ? matrixYears : ['2020', '2022', '2024'];
    const added: RaceStoryRow[] = targetYears.map((y, idx) => ({
      id: makeRowId(),
      year: y,
      entity: name,
      value: String(10 + idx * 5),
      eventTitle: '',
      eventNote: '',
      reaction: '',
      eliminated: false,
    }));
    onChangeRows([...rows, ...added]);
    setNewEntityInput('');
  };

  const handleImportCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseSpreadsheetText(String(reader.result || ''));
      if (parsed.length > 0) {
        onChangeRows(parsed);
        setPasteFeedback(`Imported ${parsed.length} rows from ${file.name}`);
      } else {
        setPasteFeedback('Could not detect valid Year / Entity / Value rows in CSV.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyPaste = () => {
    const parsed = parseSpreadsheetText(pasteText);
    if (parsed.length > 0) {
      onChangeRows(parsed);
      setPasteFeedback(`Loaded ${parsed.length} rows from pasted table.`);
      setPasteText('');
      setShowPasteBox(false);
    } else {
      setPasteFeedback(
        'Paste either Long Format (Year, Entity, Value, Event Title, Note) or Excel Matrix (Entity followed by Year columns like 2007, 2008, 2009).'
      );
    }
  };

  const handleDownloadSampleCsv = () => {
    const csv = exportRowsToCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    triggerFileDownload(blob, 'racestory-data.csv');
  };

  return (
    <div className="space-y-3" dir="ltr">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented View Toggle: Table vs Excel Matrix */}
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Rows & Events</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'matrix'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>Excel Grid (Years × Entities)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Row</span>
          </button>

          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,.tsv,.txt"
            onChange={handleImportCsvFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setShowPasteBox((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showPasteBox
                ? 'bg-blue-600/20 text-blue-300 border-blue-500/60'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
            }`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>Paste Excel / Sheets</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>

        {/* Instant Sample Dataset Switcher */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 whitespace-nowrap">Sample:</span>
          <select
            onChange={(e) => {
              if (e.target.value) onLoadPreset(e.target.value);
            }}
            defaultValue="phone-wars"
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-medium text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {SAMPLE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Paste from Excel / Google Sheets Drawer */}
      {showPasteBox && (
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-300 font-medium">
              Paste copied cells from Excel or Google Sheets (supports both Year/Entity/Value rows and Year-columns matrix)
            </p>
            <button
              type="button"
              onClick={() => setShowPasteBox(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={4}
            placeholder={'Company\t2007\t2008\t2009\nNokia\t41\t39\t36\nApple\t4\t9\t14'}
            className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 focus:outline-none focus:border-blue-500"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleApplyPaste}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
            >
              Parse & Replace Table
            </button>
          </div>
        </div>
      )}

      {pasteFeedback && (
        <div className="px-3 py-2 rounded-lg bg-blue-950/60 border border-blue-800/70 text-xs text-blue-200 flex items-center justify-between">
          <span>{pasteFeedback}</span>
          <button
            type="button"
            onClick={() => setPasteFeedback(null)}
            className="text-blue-300 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Validation Errors Banner */}
      {errors.length > 0 && (
        <div className="p-3 rounded-xl bg-red-950/50 border border-red-800/70 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Data Check ({errors.length} issue{errors.length > 1 ? 's' : ''})</span>
          </div>
          <ul className="text-xs text-red-200/90 space-y-0.5 pl-6 list-disc">
            {errors.slice(0, 5).map((err, i) => (
              <li key={i}>{err.message}</li>
            ))}
            {errors.length > 5 && <li>…and {errors.length - 5} more rows</li>}
          </ul>
        </div>
      )}

      {/* VIEW 1: Full 7-Column Spreadsheet Table */}
      {viewMode === 'table' && (
        <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
          <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-900 border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 px-2.5 font-semibold w-10 text-center">#</th>
                  <th className="py-2 px-2.5 font-semibold w-24">Year</th>
                  <th className="py-2 px-2.5 font-semibold min-w-[130px]">Entity</th>
                  <th className="py-2 px-2.5 font-semibold w-24">Value</th>
                  <th className="py-2 px-2.5 font-semibold min-w-[160px]">Event Title (Pause)</th>
                  <th className="py-2 px-2.5 font-semibold min-w-[180px]">Event Note (max 6w)</th>
                  <th className="py-2 px-2.5 font-semibold w-28">Reaction</th>
                  <th className="py-2 px-2.5 font-semibold w-16 text-center">Out</th>
                  <th className="py-2 px-2 font-semibold w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {rows.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-slate-900/60 transition-colors">
                    <td className="py-1.5 px-2 text-center font-mono tabular-nums text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-1 px-1.5">
                      <input
                        type="text"
                        value={row.year}
                        onChange={(e) => updateRowField(row.id, 'year', e.target.value)}
                        className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 focus:border-blue-500 text-slate-100 font-mono tabular-nums focus:outline-none"
                      />
                    </td>
                    <td className="py-1 px-1.5">
                      <input
                        type="text"
                        value={row.entity}
                        onChange={(e) => updateRowField(row.id, 'entity', e.target.value)}
                        className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 focus:border-blue-500 text-slate-100 font-medium focus:outline-none"
                      />
                    </td>
                    <td className="py-1 px-1.5">
                      <input
                        type="text"
                        value={row.value}
                        onChange={(e) => updateRowField(row.id, 'value', e.target.value)}
                        className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 focus:border-blue-500 text-slate-100 font-mono tabular-nums text-right focus:outline-none"
                      />
                    </td>
                    <td className="py-1 px-1.5">
                      <input
                        type="text"
                        value={row.eventTitle}
                        placeholder="Optional headline"
                        onChange={(e) => updateRowField(row.id, 'eventTitle', e.target.value)}
                        className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 focus:border-amber-500 text-amber-200 placeholder:text-slate-600 focus:outline-none"
                      />
                    </td>
                    <td className="py-1 px-1.5">
                      <input
                        type="text"
                        value={row.eventNote}
                        placeholder="Short note (max 6 words)"
                        onChange={(e) => updateRowField(row.id, 'eventNote', e.target.value)}
                        className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 focus:border-blue-500 text-slate-200 placeholder:text-slate-600 focus:outline-none"
                      />
                    </td>
                    <td className="py-1 px-1.5">
                      <select
                        value={row.reaction}
                        onChange={(e) =>
                          updateRowField(row.id, 'reaction', e.target.value as RaceReaction)
                        }
                        className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 focus:border-blue-500 text-slate-200 focus:outline-none"
                      >
                        {REACTION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-1 px-1.5 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(row.eliminated)}
                        onChange={(e) => updateRowField(row.id, 'eliminated', e.target.checked)}
                        title="Flag as eliminated (GAME OVER)"
                        className="accent-red-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-1 px-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row.id)}
                        title="Delete row"
                        className="p-1 text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: Excel-Style Matrix Grid (Years Across Top × Entities Down Rows) */}
      {viewMode === 'matrix' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newYearInput}
                onChange={(e) => setNewYearInput(e.target.value)}
                placeholder="Year e.g. 2022"
                className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-slate-100 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleAddMatrixYear}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
              >
                + Add Year
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newEntityInput}
                onChange={(e) => setNewEntityInput(e.target.value)}
                placeholder="New company/entity"
                className="w-40 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleAddMatrixEntity}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
              >
                + Add Entity
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-x-auto max-h-[320px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-900 border-b border-slate-800 text-slate-300">
                <tr>
                  <th className="py-2 px-3 font-semibold min-w-[140px] sticky left-0 bg-slate-900 z-20 border-r border-slate-800">
                    Entity / Date →
                  </th>
                  {matrixYears.map((yr) => (
                    <th key={yr} className="py-2 px-2.5 font-mono tabular-nums font-bold text-center min-w-[84px]">
                      {yr}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {matrixEntities.map((ent) => (
                  <tr key={ent} className="hover:bg-slate-900/50">
                    <td className="py-1.5 px-3 font-semibold text-slate-100 sticky left-0 bg-slate-950 border-r border-slate-800">
                      {ent}
                    </td>
                    {matrixYears.map((yr) => {
                      const cell = cellLookup[`${yr}__${ent}`];
                      return (
                        <td key={yr} className="p-1">
                          <input
                            type="text"
                            value={cell?.value ?? ''}
                            placeholder="—"
                            onChange={(e) => handleMatrixCellChange(yr, ent, e.target.value)}
                            className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 focus:border-blue-500 text-slate-100 font-mono tabular-nums text-center focus:outline-none"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
