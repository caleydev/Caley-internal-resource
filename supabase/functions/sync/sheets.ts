// ----------------------------------------------------------------------------
// Google Sheets API v4 client (read-only).
//
// getTabNames() pulls only sheet titles (metadata, no cell values) so the
// keyword filter can run against tab names BEFORE any content is read.
// getTabValues() then pulls the actual cell values for indexing.
// ----------------------------------------------------------------------------

/** Sheet titles only — no cell content is fetched here. */
export async function getTabNames(token: string, spreadsheetId: string): Promise<string[]> {
  const params = new URLSearchParams({ fields: "sheets(properties(title))" });
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?${params}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!res.ok) throw new Error(`Sheets metadata failed for ${spreadsheetId}: ${res.status}`);
  const json = (await res.json()) as {
    sheets?: Array<{ properties?: { title?: string } }>;
  };
  return (json.sheets ?? [])
    .map((s) => s.properties?.title)
    .filter((t): t is string => !!t);
}

export interface TabValues {
  tabName: string;
  rows: string[][];
}

/** Fetches cell values for the given tabs via a single batchGet call. */
export async function getTabValues(
  token: string,
  spreadsheetId: string,
  tabNames: string[],
): Promise<TabValues[]> {
  if (tabNames.length === 0) return [];

  const params = new URLSearchParams();
  // Quote tab names to handle spaces/special chars in A1 ranges.
  for (const name of tabNames) params.append("ranges", `'${name.replace(/'/g, "''")}'`);
  params.set("majorDimension", "ROWS");
  params.set("valueRenderOption", "FORMATTED_VALUE");

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${params}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!res.ok) throw new Error(`Sheets batchGet failed for ${spreadsheetId}: ${res.status}`);

  const json = (await res.json()) as {
    valueRanges?: Array<{ range?: string; values?: string[][] }>;
  };

  // valueRanges come back in request order, so zip with tabNames.
  return (json.valueRanges ?? []).map((vr, i) => ({
    tabName: tabNames[i] ?? `Sheet${i + 1}`,
    rows: (vr.values ?? []).map((row) => row.map((cell) => String(cell ?? ""))),
  }));
}
