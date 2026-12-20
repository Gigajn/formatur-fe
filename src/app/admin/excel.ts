export const calon = ['Nama', 'Komisariat', 'Visi', 'Misi'];
export const pemilih = ['Username', 'Nama', 'Komisariat'];
import writeExcel from 'write-excel-file/browser';
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';
export async function download(
  title: string,
  columns: string[],
  rows: (string | number)[][] = [],
) {
  const header = columns.map((value) => ({
    value,
    fontWeight: 'bold' as const,
    backgroundColor: '#88152B',
    color: '#FFFFFF',
  }));
  const voterSheet = columns[0] === pemilih[0];
  const data = voterSheet
    ? rows.map(([username, ...fields]) => [
        { value: String(username), type: String, format: '@' },
        ...fields,
      ])
    : rows;
  // The blank styled cell gives Excel a text style for the entire username column.
  const content =
    voterSheet && !data.length
      ? [header, [{ value: ' ', type: String, format: '@' }]]
      : [header, ...data];
  const workbook = writeExcel(content, {
    sheet: title.slice(0, 31),
    columns: columns.map(() => ({ width: 24 })),
  });
  const filename = title + '.xlsx';
  if (!voterSheet || rows.length) {
    await workbook.toFile(filename);
    return;
  }
  await downloadVoterTemplate(await workbook.toArrayBuffer(), filename);
}

async function downloadVoterTemplate(buffer: ArrayBuffer, filename: string) {
  const files = unzipSync(new Uint8Array(buffer));
  const path = 'xl/worksheets/sheet1.xml';
  const sheet = new DOMParser().parseFromString(
    strFromU8(files[path]),
    'application/xml',
  );
  const usernameColumn = sheet.querySelector('col[min="1"][max="1"]');
  const textStyle = sheet.querySelector('c[r="A2"]')?.getAttribute('s');
  if (!usernameColumn || !textStyle)
    throw Error('Format templat pemilih tidak tersedia.');
  usernameColumn.setAttribute('style', textStyle);
  files[path] = strToU8(new XMLSerializer().serializeToString(sheet));
  const url = URL.createObjectURL(
    new Blob([zipSync(files)], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  );
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// The template contains one sheet with plain text and numbers. Ignore unrelated ZIP entries.
export async function parse(file: File, candidate: boolean) {
  if (!file.name.toLowerCase().endsWith('.xlsx') || file.size > 2000000)
    throw Error('Gunakan berkas .xlsx maksimal 2 MB.');
  const invalid =
    'Gunakan templat Excel dengan satu lembar, tanpa rumus atau makro.';
  let size = 0;
  const archive = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(entry) {
      if (
        entry.name === 'xl/worksheets/sheet1.xml' ||
        entry.name === 'xl/sharedStrings.xml'
      ) {
        size += entry.originalSize;
        if (size > 12000000) throw Error('Isi berkas terlalu besar.');
        return true;
      }
      if (
        /^xl\/worksheets\/sheet\d+\.xml$/.test(entry.name) ||
        entry.name.endsWith('.bin')
      )
        throw Error(invalid);
      return false;
    },
  });
  function xml(path: string) {
    if (!archive[path]) throw Error(invalid);
    const source = strFromU8(archive[path]);
    if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw Error(invalid);
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    if (doc.querySelector('parsererror,f')) throw Error(invalid);
    return doc;
  }
  const strings = 'xl/sharedStrings.xml';
  const shared = archive[strings]
    ? Array.from(
        xml(strings).querySelectorAll('si'),
        (n) => n.textContent || '',
      )
    : [];
  const sheet = xml('xl/worksheets/sheet1.xml');
  const header = candidate ? calon : pemilih;
  const entries = Array.from(sheet.querySelectorAll('sheetData > row'));
  if (!entries.length || entries.length > (candidate ? 501 : 2001))
    throw Error('Maksimal 500 calon atau 2.000 pemilih per berkas.');
  const rows: string[][] = [];
  entries.forEach((row, i) => {
    const values = header.map(() => '');
    for (const cell of Array.from(row.querySelectorAll('c'))) {
      const ref = cell.getAttribute('r') || '';
      const col = ref.charCodeAt(0) - 65;
      const type = cell.getAttribute('t') || 'n';
      const raw = cell.querySelector('v')?.textContent || '';
      if (
        !/^[A-Z]\d+$/.test(ref) ||
        col >= header.length ||
        !['s', 'n', 'inlineStr', 'str'].includes(type)
      )
        throw Error(invalid);
      if (!candidate && i > 0 && col === 0 && type === 'n' && raw !== '')
        throw Error(
          'Username baris ' + row.getAttribute('r') + ' harus berformat Text.',
        );
      const value =
        type === 's'
          ? shared[Number(raw)]
          : type === 'inlineStr'
            ? cell.querySelector('is')?.textContent || ''
            : raw;
      if (value === undefined) throw Error(invalid);
      values[col] = value.trim();
    }
    if (!i) {
      if (
        header.some(
          (v, j) =>
            values[j] !== v &&
            (candidate ||
              !(
                (j === 0 && values[j] === 'Identitas') ||
                (j === 2 && values[j] === '')
              )),
        )
      )
        throw Error('Judul kolom tidak sesuai templat.');
      return;
    }
    if (!values.some(Boolean)) return;
    if (candidate ? values.some((v) => !v) : !values[0] || !values[1])
      throw Error(
        'Data wajib belum lengkap pada baris ' + row.getAttribute('r'),
      );
    rows.push(values);
  });
  if (!rows.length) throw Error('Berkas kosong.');
  return rows;
}
