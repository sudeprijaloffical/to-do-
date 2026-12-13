import React from 'react';

const SCHEMA_FIELDS = [
  {
    attribute: 'id',
    type: 'String (UUID v4)',
    constraints: 'Primary key, auto-generated via crypto.randomUUID()',
  },
  {
    attribute: 'title',
    type: 'String',
    constraints: 'Required, trimmed, 1 to 100 characters',
  },
  {
    attribute: 'description',
    type: 'String | null',
    constraints: 'Optional, trimmed, up to 2,000 characters',
  },
  {
    attribute: 'isCompleted',
    type: 'Boolean',
    constraints: 'Defaults to false',
  },
  {
    attribute: 'dueDate',
    type: 'ISO-8601 Timestamp | null',
    constraints: 'Optional valid date or timestamp',
  },
  {
    attribute: 'createdAt',
    type: 'ISO-8601 Timestamp',
    constraints: 'Auto-assigned on creation',
  },
  {
    attribute: 'updatedAt',
    type: 'ISO-8601 Timestamp',
    constraints: 'Auto-updated on every PUT / PATCH mutation',
  },
];

const ENDPOINT_CONTRACT = [
  {
    method: 'POST',
    path: '/api/tasks',
    purpose: 'Create a new task with validated title and optional metadata',
    statuses: '201 Created · 400 Bad Request · 500 Server Error',
  },
  {
    method: 'GET',
    path: '/api/tasks',
    purpose: 'Retrieve all tasks or filter with ?completed=true | false',
    statuses: '200 OK · 400 Bad Request · 500 Server Error',
  },
  {
    method: 'GET',
    path: '/api/tasks/:id',
    purpose: 'Fetch a single task resource by UUID',
    statuses: '200 OK · 404 Not Found · 500 Server Error',
  },
  {
    method: 'PUT',
    path: '/api/tasks/:id',
    purpose: 'Replace an existing task resource with validated fields',
    statuses: '200 OK · 400 Bad Request · 404 Not Found · 500 Server Error',
  },
  {
    method: 'PATCH',
    path: '/api/tasks/:id',
    purpose: 'Partially update title, description, isCompleted, or dueDate',
    statuses: '200 OK · 400 Bad Request · 404 Not Found · 500 Server Error',
  },
  {
    method: 'DELETE',
    path: '/api/tasks/:id',
    purpose: 'Permanently delete a task resource from SQLite persistence',
    statuses: '200 OK · 404 Not Found · 500 Server Error',
  },
];

export function SchemaView() {
  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Task Data Model</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Persisted in SQLite with WAL journaling and parameterized prepared statements.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-6 py-3 font-medium">Attribute</th>
                <th className="px-6 py-3 font-medium">Type</th>
                <th className="px-6 py-3 font-medium">Constraints & Behavior</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {SCHEMA_FIELDS.map((field) => (
                <tr key={field.attribute} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3 font-mono text-xs font-semibold text-slate-900">
                    {field.attribute}
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-slate-600">{field.type}</td>
                  <td className="px-6 py-3 text-sm text-slate-600">{field.constraints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">REST API Endpoints & Middleware</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Protected by express.json() body parsing, strict payload validation, and sanitized 500 global error handling.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-6 py-3 font-medium">Method</th>
                <th className="px-6 py-3 font-medium">Route</th>
                <th className="px-6 py-3 font-medium">Responsibility</th>
                <th className="px-6 py-3 font-medium">Status Codes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {ENDPOINT_CONTRACT.map((ep) => (
                <tr key={`${ep.method}-${ep.path}`} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3 font-mono text-xs font-semibold text-blue-700">
                    {ep.method}
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-slate-900">{ep.path}</td>
                  <td className="px-6 py-3 text-sm text-slate-600">{ep.purpose}</td>
                  <td className="px-6 py-3 font-mono text-xs text-slate-600 tabular-nums">
                    {ep.statuses}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
