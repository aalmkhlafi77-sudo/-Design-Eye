import QRCode from 'qrcode';

export async function generateQrDataUrl(data: string, width = 260): Promise<string> {
  const safeData = data.trim() || 'https://example.com';
  return QRCode.toDataURL(safeData, {
    width,
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}
