import React from 'react';

/**
 * Renders an assistant message as clean structured text instead of raw
 * Markdown. Supports the subset the model/backend actually emit:
 * **bold**, *italic*, `code`, tables, "-" / "•" bullets, numbered lists
 * (with indented sub-lines grouped under each item), #-headings, and
 * blockquotes. Everything is rendered through React text nodes — no
 * raw HTML.
 */
function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g).filter(Boolean);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function splitTableRow(line) {
  // Drop the outer pipes, then split on unescaped pipes.
  const body = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return body.split(/(?<!\\)\|/).map(cell => cell.trim().replace(/\\\|/g, '|'));
}

function isTableSeparatorRow(cells) {
  return (
    cells.length > 0 &&
    cells.every(cell => /^:?-{2,}:?$/.test(cell.replace(/\s/g, '')))
  );
}

function parseBlocks(text) {
  const blocks = [];
  let list = null;
  let table = null;

  const flushList = () => {
    if (list) {
      blocks.push(list);
      list = null;
    }
  };
  const flushTable = () => {
    if (table) {
      blocks.push(table);
      table = null;
    }
  };
  const flushAll = () => {
    flushList();
    flushTable();
  };

  for (const rawLine of String(text).split('\n')) {
    const line = rawLine.trim();
    if (!line) {
      flushAll();
      continue;
    }

    // Markdown table row: | a | b | ...
    if (line.startsWith('|')) {
      flushList();
      const cells = splitTableRow(line);
      if (isTableSeparatorRow(cells)) {
        // Header delimiter row (---|---) — never rendered.
        if (!table) table = { type: 'table', headers: [], rows: [] };
        continue;
      }
      if (!table) {
        table = { type: 'table', headers: cells, rows: [] };
      } else {
        table.rows.push(cells);
      }
      continue;
    }
    flushTable();

    // Indented sub-line belonging to the current list item
    // (e.g. formatter output: "1. Deposit\n   Amount: ..." or
    // model output: "   - **Principal amount:** ...").
    if (/^\s{2,}\S/.test(rawLine) && list && list.items.length) {
      list.items[list.items.length - 1].subs.push(line.replace(/^[-*•]\s+/, ''));
      continue;
    }

    if (/^-{3,}$/.test(line) || /^\*{3,}$/.test(line)) {
      flushList();
      blocks.push({ type: 'rule' });
      continue;
    }

    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const quote = line.match(/^>\s?(.*)$/);

    if (bullet || numbered) {
      const type = bullet ? 'ul' : 'ol';
      if (!list || list.type !== type) {
        flushList();
        list = { type, items: [] };
      }
      list.items.push({ text: (bullet || numbered)[1], subs: [] });
      continue;
    }

    flushList();
    if (heading) {
      blocks.push({ type: 'heading', text: heading[1] });
    } else if (quote) {
      blocks.push({ type: 'paragraph', text: quote[1], quote: true });
    } else {
      blocks.push({ type: 'paragraph', text: line });
    }
  }
  flushAll();
  return blocks;
}

function renderTable(block, key) {
  const { headers, rows } = block;
  if (!headers.length) return null;
  return (
    <div className="msg-table-wrap" key={key}>
      <table className="msg-table">
        <thead>
          <tr>
            {headers.map((cell, idx) => (
              <th key={idx}>{renderInline(cell)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIdx) => (
            <tr key={rowIdx}>
              {headers.map((_, cellIdx) => (
                <td key={cellIdx}>{renderInline(row[cellIdx] || '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MessageText({ text }) {
  if (!text) return null;
  const blocks = parseBlocks(text);

  return (
    <div className="msg-text">
      {blocks.map((block, idx) => {
        if (block.type === 'table') {
          return renderTable(block, idx);
        }
        if (block.type === 'rule') {
          return <hr className="msg-rule" key={idx} />;
        }
        if (block.type === 'heading') {
          return (
            <p className="msg-heading" key={idx}>
              {renderInline(block.text)}
            </p>
          );
        }
        if (block.type === 'paragraph') {
          return (
            <p
              className={block.quote ? 'msg-paragraph msg-quote' : 'msg-paragraph'}
              key={idx}
            >
              {renderInline(block.text)}
            </p>
          );
        }
        const ListTag = block.type === 'ol' ? 'ol' : 'ul';
        return (
          <ListTag className="msg-list" key={idx}>
            {block.items.map((item, itemIdx) => (
              <li key={itemIdx}>
                <span>{renderInline(item.text)}</span>
                {item.subs.map((sub, subIdx) => (
                  <span className="msg-sub" key={subIdx}>
                    {renderInline(sub)}
                  </span>
                ))}
              </li>
            ))}
          </ListTag>
        );
      })}
    </div>
  );
}
