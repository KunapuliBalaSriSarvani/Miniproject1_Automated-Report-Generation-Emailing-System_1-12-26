import React, { useEffect, useState } from 'react';
import { MessageSquareText, Send } from 'lucide-react';
import { Badge, Button, Card, CardHeader } from '@/components/ui/Primitives';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { useToast } from '@/components/ui/ToastContext';
import { api } from '@/lib/api';
import { getAskQuestionsForDataset } from '@/lib/sectorPrompts';
import { formatSectorLabel } from '@/lib/utils';
import type { Dataset } from '@/types';

export function AskYourDataPage() {
  const { toast } = useToast();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [datasetId, setDatasetId] = useState('');
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    api
      .get<{ datasets: Dataset[] }>('/api/datasets')
      .then((res) => {
        setDatasets(res.datasets);
        const active = res.datasets.find((d) => d.is_active_workspace) || res.datasets[0];
        if (active) setDatasetId(active.id);
      })
      .catch((err) => toast(err.message, 'error'));
  }, []);

  const currentDataset = datasets.find((d) => d.id === datasetId);
  const suggestedQuestions = getAskQuestionsForDataset(currentDataset);

  const handleDatasetSwitch = (newId: string) => {
    setDatasetId(newId);
    setQuestion('');
    setResult(null);
  };

  const submitQuestion = async (qText: string) => {
    if (!datasetId || !qText.trim()) return;
    setAsking(true);
    try {
      const res = await api.post('/api/ai/ask', { dataset_id: datasetId, question: qText.trim() });
      setResult(res);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setAsking(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(question);
  };

  const evidenceRows: Record<string, any>[] = result?.evidence_rows || [];
  const evidenceCols: ColumnDef<Record<string, any>>[] = evidenceRows.length
    ? Object.keys(evidenceRows[0]).map((k) => ({
        key: k,
        label: k.replace(/_/g, ' '),
        type: typeof evidenceRows[0][k] === 'number' ? 'number' : 'text',
      }))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-navy tracking-tight">Ask Your Data</h1>
            {currentDataset && <Badge tone="blue">{formatSectorLabel(currentDataset.sector)}</Badge>}
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Query active datasets in plain English. Sample questions adapt automatically to the selected dataset.
          </p>
        </div>
        {datasets.length > 0 && (
          <div className="w-80">
            <label htmlFor="ask-ds" className="visually-hidden">
              Target Dataset
            </label>
            <select
              id="ask-ds"
              value={datasetId}
              onChange={(e) => handleDatasetSwitch(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.row_count} rows)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <Card>
        <CardHeader
          title="Natural-Language Query"
          description={
            currentDataset
              ? `Tailored prompts for ${currentDataset.name} (${formatSectorLabel(currentDataset.sector)})`
              : 'Ask about anomalies, rankings, averages, or risks'
          }
        />
        <div className="p-5 space-y-4">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <label htmlFor="ask-input" className="visually-hidden">
              Question about your dataset
            </label>
            <input
              id="ask-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`e.g. ${suggestedQuestions[0]}`}
              className="flex-1 h-10 px-3.5 rounded-lg border border-slate-300 text-sm bg-white"
            />
            <Button type="submit" variant="primary" disabled={asking || !question.trim()}>
              <Send className="w-4 h-4" aria-hidden="true" />
              {asking ? 'Analyzing...' : 'Analyze Data'}
            </Button>
          </form>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Suggested Questions for {formatSectorLabel(currentDataset?.sector)}
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setQuestion(q);
                    submitQuestion(q);
                  }}
                  className="text-xs px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:border-accent hover:bg-accent-soft/50 text-slate-700 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {result && (
        <Card>
          <CardHeader
            title="Verified Answer"
            description={`Computed for: "${result.question}"`}
            action={
              <Badge tone={result.engine_mode === 'llm' ? 'emerald' : 'blue'}>
                {result.engine_mode === 'llm' ? `LLM Grounded (${result.model_name})` : 'Rule-Based Analytics Fallback'}
              </Badge>
            }
          />
          <div className="p-5 space-y-5">
            <div className="p-4 rounded-xl bg-accent-soft/50 border border-blue-200 flex items-start gap-3">
              <MessageSquareText className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-navy leading-relaxed whitespace-pre-line">{result.answer}</p>
            </div>

            {evidenceCols.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-navy mb-2">Supporting Evidence Rows ({evidenceRows.length})</h3>
                <DataTable
                  caption="Supporting evidence records for query"
                  columns={evidenceCols}
                  rows={evidenceRows}
                  maxHeightClass="max-h-80"
                />
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
