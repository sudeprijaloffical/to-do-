import React, { useState } from 'react';
import { Play } from 'lucide-react';
import type { Task } from '../shared/task.ts';
import { executeRawApiRequest, type HttpTraceEntry } from '../utils/taskApi.ts';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface EndpointPreset {
  id: string;
  label: string;
  method: HttpMethod;
  path: string;
  body: string;
  expectedStatus: string;
}

interface ApiExplorerProps {
  sampleTaskId: string | null;
  traces: HttpTraceEntry[];
  onDataMutated: () => void;
}

function statusTone(status: number): string {
  if (status >= 200 && status < 300) return 'text-emerald-700';
  if (status >= 400 && status < 500) return 'text-amber-700';
  return 'text-red-700';
}

export function ApiExplorer({
  sampleTaskId,
  traces,
  onDataMutated,
}: ApiExplorerProps) {
  const targetId = sampleTaskId ?? '00000000-0000-0000-0000-000000000000';

  const presets: EndpointPreset[] = [
    {
      id: 'create-valid',
      label: 'Create Task',
      method: 'POST',
      path: '/api/tasks',
      body: JSON.stringify(
        {
          title: 'Verify REST API response codes',
          description: 'Created from the interactive API Explorer',
          dueDate: '2026-12-22T17:00:00.000Z',
        },
        null,
        2,
      ),
      expectedStatus: '201 Created',
    },
    {
      id: 'list-all',
      label: 'List All Tasks',
      method: 'GET',
      path: '/api/tasks',
      body: '',
      expectedStatus: '200 OK',
    },
    {
      id: 'list-completed',
      label: 'Filter Completed',
      method: 'GET',
      path: '/api/tasks?completed=true',
      body: '',
      expectedStatus: '200 OK',
    },
    {
      id: 'get-one',
      label: 'Get Task by ID',
      method: 'GET',
      path: `/api/tasks/${targetId}`,
      body: '',
      expectedStatus: '200 OK',
    },
    {
      id: 'patch-one',
      label: 'Toggle Complete (PATCH)',
      method: 'PATCH',
      path: `/api/tasks/${targetId}`,
      body: JSON.stringify({ isCompleted: true }, null, 2),
      expectedStatus: '200 OK',
    },
    {
      id: 'put-one',
      label: 'Replace Task (PUT)',
      method: 'PUT',
      path: `/api/tasks/${targetId}`,
      body: JSON.stringify(
        {
          title: 'Replaced task via PUT',
          description: 'Full resource replacement',
          isCompleted: false,
          dueDate: null,
        },
        null,
        2,
      ),
      expectedStatus: '200 OK',
    },
    {
      id: 'delete-one',
      label: 'Delete Task',
      method: 'DELETE',
      path: `/api/tasks/${targetId}`,
      body: '',
      expectedStatus: '200 OK',
    },
    {
      id: 'err-empty-title',
      label: 'Validation Error (Empty Title)',
      method: 'POST',
      path: '/api/tasks',
      body: JSON.stringify({ title: '   ' }, null, 2),
      expectedStatus: '400 Bad Request',
    },
    {
      id: 'err-malformed-json',
      label: 'Malformed JSON Body',
      method: 'POST',
      path: '/api/tasks',
      body: '{"title": "missing closing brace"',
      expectedStatus: '400 Bad Request',
    },
    {
      id: 'err-not-found',
      label: 'Missing Resource ID',
      method: 'GET',
      path: '/api/tasks/nonexistent-task-id',
      body: '',
      expectedStatus: '404 Not Found',
    },
  ];

  const [selectedPresetId, setSelectedPresetId] = useState<string>('list-all');
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [path, setPath] = useState<string>('/api/tasks');
  const [requestBody, setRequestBody] = useState<string>('');
  const [activeResponse, setActiveResponse] = useState<HttpTraceEntry | null>(
    traces[0] ?? null,
  );
  const [isSending, setIsSending] = useState(false);

  const applyPreset = (preset: EndpointPreset) => {
    setSelectedPresetId(preset.id);
    setMethod(preset.method);
    setPath(preset.path);
    setRequestBody(preset.body);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;
    setIsSending(true);
    try {
      const trace = await executeRawApiRequest({
        method,
        path: path.trim() || '/api/tasks',
        rawBody: requestBody,
      });
      setActiveResponse(trace);
      if (
        (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') &&
        trace.status >= 200 &&
        trace.status < 300
      ) {
        onDataMutated();
      }
    } finally {
      setIsSending(false);
    }
  };

  const hasBodyEditor = method === 'POST' || method === 'PUT' || method === 'PATCH';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Preset Endpoints Collection */}
        <section
          aria-label="Endpoint presets"
          className="rounded-lg border border-slate-200 bg-white lg:col-span-4"
        >
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Endpoint Collection</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Select a route or error case to populate the request builder.
            </p>
          </div>
          <ul className="divide-y divide-slate-200">
            {presets.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <li key={preset.id}>
                  <button
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 ${
                      active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {preset.label}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
                        {preset.method} {preset.path}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                      {preset.expectedStatus.split(' ')[0]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Live Request Builder & Response Inspector */}
        <section
          aria-label="HTTP request runner"
          className="space-y-6 lg:col-span-8"
        >
          <form
            onSubmit={handleSend}
            className="rounded-lg border border-slate-200 bg-white"
          >
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-900">Request Builder</h2>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="sm:w-32">
                  <label htmlFor="api-method-select" className="sr-only">
                    HTTP Method
                  </label>
                  <select
                    id="api-method-select"
                    value={method}
                    onChange={(e) => setMethod(e.target.value as HttpMethod)}
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="PATCH">PATCH</option>
                    <option value="DELETE">DELETE</option>
                  </select>
                </div>

                <div className="flex-1">
                  <label htmlFor="api-path-input" className="sr-only">
                    Request Path
                  </label>
                  <input
                    id="api-path-input"
                    type="text"
                    value={path}
                    onChange={(e) => setPath(e.target.value)}
                    placeholder="/api/tasks"
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSending}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4" />
                  {isSending ? 'Sending...' : 'Send Request'}
                </button>
              </div>

              {hasBodyEditor && (
                <div>
                  <label
                    htmlFor="api-body-textarea"
                    className="mb-1.5 block text-xs font-medium text-slate-600"
                  >
                    JSON Request Body (application/json)
                  </label>
                  <textarea
                    id="api-body-textarea"
                    rows={6}
                    value={requestBody}
                    onChange={(e) => setRequestBody(e.target.value)}
                    spellCheck={false}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              )}
            </div>
          </form>

          {/* Response Viewer */}
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">Response</h3>
              {activeResponse && (
                <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                  <span className={`font-semibold ${statusTone(activeResponse.status)}`}>
                    HTTP {activeResponse.status}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-slate-600">{activeResponse.durationMs} ms</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-slate-500">
                    {activeResponse.method} {activeResponse.path}
                  </span>
                </div>
              )}
            </div>

            <div className="p-5">
              {activeResponse ? (
                <pre
                  data-testid="api-response-body"
                  className="max-h-80 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800"
                >
                  {typeof activeResponse.responseBody === 'string'
                    ? activeResponse.responseBody
                    : JSON.stringify(activeResponse.responseBody, null, 2)}
                </pre>
              ) : (
                <p className="text-sm text-slate-500">
                  Send a request above to inspect status codes and JSON payloads.
                </p>
              )}
            </div>
          </div>

          {/* Live Session HTTP History */}
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">
                Recent Requests ({traces.length})
              </h3>
            </div>
            {traces.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">
                No HTTP requests recorded in this session yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Method</th>
                      <th className="px-5 py-2.5 font-medium">Endpoint</th>
                      <th className="px-5 py-2.5 font-medium text-right">Status</th>
                      <th className="px-5 py-2.5 font-medium text-right">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {traces.slice(0, 12).map((trace) => (
                      <tr
                        key={trace.id}
                        onClick={() => setActiveResponse(trace)}
                        className="cursor-pointer hover:bg-slate-50"
                      >
                        <td className="px-5 py-2.5 font-mono font-semibold text-slate-800">
                          {trace.method}
                        </td>
                        <td className="px-5 py-2.5 font-mono text-slate-600">{trace.path}</td>
                        <td
                          className={`px-5 py-2.5 text-right font-mono font-semibold tabular-nums ${statusTone(
                            trace.status,
                          )}`}
                        >
                          {trace.status}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono text-slate-500 tabular-nums">
                          {trace.durationMs} ms
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
