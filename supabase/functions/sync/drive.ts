// ----------------------------------------------------------------------------
// Google Drive API v3 client (read-only). Lists folder contents only — it
// never downloads file bytes (Sheets content goes through the Sheets API).
// ----------------------------------------------------------------------------

export const FOLDER_MIME = "application/vnd.google-apps.folder";
export const SHEET_MIME = "application/vnd.google-apps.spreadsheet";

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  owners?: Array<{ emailAddress?: string }>;
}

const FIELDS =
  "nextPageToken,files(id,name,mimeType,modifiedTime,webViewLink,owners(emailAddress))";

/** Lists immediate children of a folder, following pagination. */
export async function listChildren(
  token: string,
  folderId: string,
): Promise<DriveFile[]> {
  const files: DriveFile[] = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed = false`,
      fields: FIELDS,
      pageSize: "1000",
      // Required to traverse files in shared drives.
      supportsAllDrives: "true",
      includeItemsFromAllDrives: "true",
      corpora: "allDrives",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!res.ok) {
      throw new Error(`Drive list failed for folder ${folderId}: ${res.status}`);
    }
    const json = (await res.json()) as {
      files?: DriveFile[];
      nextPageToken?: string;
    };
    files.push(...(json.files ?? []));
    pageToken = json.nextPageToken;
  } while (pageToken);

  return files;
}
