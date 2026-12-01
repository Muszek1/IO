import React from 'react';

const STATUS_META = {
  DRAFT: { label: 'Szkic', className: 'badge badge-draft' },
  PUBLISHED: { label: 'Opublikowane', className: 'badge badge-published' },
  ARCHIVED: { label: 'Zarchiwizowane', className: 'badge badge-archived' }
};

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    label: status || 'Nieznany',
    className: 'badge'
  };
  return <span className={meta.className}>{meta.label}</span>;
}
