export const calon = ['Nama', 'Komisariat', 'Visi', 'Misi'];
export const pemilih = ['Username', 'Nama', 'Komisariat', 'Kata sandi'];
import writeExcel, { type Row } from 'write-excel-file/browser';
import { unzipSync, strFromU8, strToU8, zipSync } from 'fflate';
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
  const voterSheet = columns === pemilih;
  const filename = title + '.xlsx';
  // The fourth column is intentionally empty. Stored credentials are never exported.
  const worksheetRows: Row[] = voterSheet
    ? (rows.length ? rows : [[' ']]).map(([username, name, branch]) => [
        { value: String(username), type: String, format: '@' },
        name,
        branch,
      ])
    : rows;
  const workbook = writeExcel([header, ...worksheetRows], {
    sheet: title.slice(0, 31),
    columns: columns.map(() => ({ width: 24 })),
  });
  if (!voterSheet) {
    await workbook.toFile(filename);
    return;
  }

  const archive = unzipSync(new Uint8Array(await workbook.toArrayBuffer()));
  const path = 'xl/worksheets/sheet1.xml';
  const sheet = new DOMParser().parseFromString(
    strFromU8(archive[path]),
    'application/xml',
  );
  const textStyle = sheet.querySelector('c[r="A2"]')?.getAttribute('s');
  const textColumns = sheet.querySelectorAll('col[min="1"],col[min="4"]');
  if (!textStyle || textColumns.length !== 2)
    throw Error('Format templat pemilih tidak tersedia.');
  textColumns.forEach((column) => column.setAttribute('style', textStyle));
  archive[path] = strToU8(new XMLSerializer().serializeToString(sheet));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([zipSync(archive)], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  );
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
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
      const value =
        type === 's'
          ? shared[Number(raw)]
          : type === 'inlineStr'
            ? cell.querySelector('is')?.textContent || ''
            : raw;
      if (value === undefined) throw Error(invalid);
      if (!candidate && i > 0 && col === 3 && value !== '') {
        if (type === 'n')
          throw Error(
            'Kata sandi baris ' +
              row.getAttribute('r') +
              ' harus berformat Teks.',
          );
        values[col] = value;
      } else {
        values[col] = value.trim();
      }
    }
    if (!i) {
      if (
        header.some(
          (v, j) =>
            values[j] !== v &&
            (candidate ||
              !(
                (j === 0 && values[j] === 'Identitas') ||
                (j === 2 && values[j] === '') ||
                (j === 3 && ['', 'Password'].includes(values[j]))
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
    if (!candidate) {
      const [username, name, branch, password] = values;
      const rowNumber = row.getAttribute('r');
      if (username.length > 80 || name.length > 200 || branch.length > 200)
        throw Error('Isian terlalu panjang pada baris ' + rowNumber + '.');
      if (
        password &&
        ([...password].length < 8 ||
          new TextEncoder().encode(password).length > 72 ||
          password !== password.trim())
      )
        throw Error(
          'Kata sandi baris ' +
            rowNumber +
            ' harus minimal 8 karakter, maksimal 72 byte, dan tanpa spasi di awal atau akhir.',
        );
    }
    rows.push(values);
  });
  if (!rows.length) throw Error('Berkas kosong.');
  return rows;
}
